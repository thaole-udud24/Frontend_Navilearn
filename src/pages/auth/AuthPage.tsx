import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowLeft, GraduationCap, Moon, Sun } from 'lucide-react';
import { toast } from 'sonner';

import { cn } from '@/lib/utils';
import { cardEntrance, popIn, springTransition, textLineReveal } from '@/lib/motion';
import { APP_FOOTER_TEXT } from '@/constants/app';
import { ROLES } from '@/constants/enums';
import { PATHS } from '@/routes/paths';
import { useAuthStore } from '@/hooks/useAuth';
import { ApiError, toApiError } from '@/services/apiError';
import { login, loginWithGoogle, register as registerApi, resendOtp } from '@/services/account/account.auth.api';
import type { GoogleAuthPayload, LoginResponse } from '@/services/account/account.auth.types';
import type { LoginFormValues, RegisterFormValues } from '@/schemas/auth';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';
import { OverlayPanel } from './OverlayPanel';
import { ForgotPasswordView } from './ForgotPasswordView';
import { ResetPasswordView } from './ResetPasswordView';
import { OtpView } from './OtpView';
import { OtpOverlayPanel } from './OtpOverlayPanel';

// AnimatedBackground is particle/canvas-only decoration — lazy-load it and show a plain CSS
// gradient (rendered unconditionally below, in the same spot) while its chunk is loading so
// there is no layout shift (spec step 8).
const AnimatedBackground = lazy(() => import('./AnimatedBackground'));

type Mode = 'login' | 'register';
// 'verify' = confirm the email of a freshly registered account; 'otp' = confirm the code of "forgot password".
type View = Mode | 'forgot' | 'otp' | 'reset' | 'verify';

function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 1023px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const handler = () => setIsMobile(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return isMobile;
}

/** A wrong email/password always gets the same generic phrase, so it reveals nothing about whether the
 * account exists (spec step 8). Account-state errors (temporary lock, admin lock) are safe to explain
 * because they are only returned after the password was correct or after repeated failures. */
function toFriendlyMessage(error: unknown, kind: 'login' | 'register'): string {
  const apiErr = toApiError(error);
  if (apiErr.code === 'NETWORK_ERROR') return 'Không kết nối được máy chủ, vui lòng thử lại';
  if (apiErr.code === 'RATE_LIMITED') return 'Bạn thao tác quá nhanh, vui lòng thử lại sau';
  if (kind === 'login') {
    if (apiErr.code === 'ACCOUNT_TEMP_LOCKED' || apiErr.code === 'ACCOUNT_LOCKED') return apiErr.message;
    return 'Email hoặc mật khẩu không đúng';
  }
  if (apiErr.code === 'EMAIL_EXISTS') return 'Email này đã được sử dụng';
  return apiErr.message || 'Có lỗi xảy ra, vui lòng thử lại';
}

export default function AuthPage() {
  const navigate = useNavigate();
  const startSession = useAuthStore((s) => s.startSession);
  const reduced = Boolean(useReducedMotion());
  const isMobile = useIsMobile();

  const [view, setView] = useState<View>(() =>
    new URLSearchParams(window.location.search).get('mode') === 'register' ? 'register' : 'login',
  );
  const [dark, setDark] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [verifyEmailAddress, setVerifyEmailAddress] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const authInProgress = useRef(false);

  // An admin-sent reset link looks like /login?resetToken=...: jump straight to the new-password step.
  useEffect(() => {
    const token = searchParams.get('resetToken');
    if (!token) return;
    setResetToken(token);
    setResetEmail('');
    setView('reset');
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (searchParams.get('mode')) setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  const mvX = useMotionValue(0);
  const mvY = useMotionValue(0);
  const springX = useSpring(mvX, { stiffness: 50, damping: 20 });
  const springY = useSpring(mvY, { stiffness: 50, damping: 20 });
  const parallaxEnabled = !reduced && !isMobile;

  useEffect(() => {
    if (!parallaxEnabled) return;
    function handleMove(e: MouseEvent) {
      mvX.set((e.clientX / window.innerWidth - 0.5) * 24);
      mvY.set((e.clientY / window.innerHeight - 0.5) * 24);
    }
    window.addEventListener('mousemove', handleMove);
    return () => window.removeEventListener('mousemove', handleMove);
  }, [parallaxEnabled, mvX, mvY]);

  const redirectTimerRef = useRef<number | null>(null);
  const passwordLoginRef = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      passwordLoginRef.current?.abort();
      if (redirectTimerRef.current !== null) window.clearTimeout(redirectTimerRef.current);
    },
    [],
  );

  async function completeAuth(result: LoginResponse) {
    startSession(result);
    setRevealing(true);
    redirectTimerRef.current = window.setTimeout(() => {
      navigate(result.user.role === ROLES.ADMIN ? PATHS.admin.root : PATHS.student.root);
    }, 650);
  }

  async function handleLoginSubmit(values: LoginFormValues) {
    if (authInProgress.current) throw new Error('Đang xử lý đăng nhập. Vui lòng chờ.');
    authInProgress.current = true;
    const controller = new AbortController();
    passwordLoginRef.current = controller;
    try {
      const result = await login({ email: values.identifier, password: values.password }, controller.signal);
      if (!controller.signal.aborted) await completeAuth(result);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (toApiError(error).code === 'EMAIL_NOT_VERIFIED') {
        // The password was right but the email was never confirmed: send a fresh code and continue there.
        const email = values.identifier;
        setVerifyEmailAddress(email);
        setView('verify');
        try {
          await resendOtp(email, 'verify');
          toast.info('Email chưa được xác minh. Mã xác minh mới đã được gửi.');
        } catch (resendError) {
          const error = toApiError(resendError);
          if (error.code === 'OTP_COOLDOWN') toast.info('Nhập mã xác minh vừa được gửi tới email của bạn.');
          else toast.error('Chưa gửi được mã xác minh mới. Bạn có thể thử gửi lại.');
        }
        return;
      }
      throw new Error(toFriendlyMessage(error, 'login'));
    } finally {
      passwordLoginRef.current = null;
      authInProgress.current = false;
    }
  }

  async function handleGoogleSignIn(payload: GoogleAuthPayload, signal: AbortSignal) {
    if (authInProgress.current) {
      throw new ApiError('Đang xử lý đăng nhập. Vui lòng chờ.', 'AUTH_IN_PROGRESS');
    }
    authInProgress.current = true;
    try {
      const result = await loginWithGoogle(payload, signal);
      if (!signal.aborted) await completeAuth(result);
    } finally {
      authInProgress.current = false;
    }
  }

  async function handleRegisterSubmit(values: RegisterFormValues) {
    try {
      await registerApi({ email: values.email, password: values.password, fullName: values.fullName });
    } catch (error) {
      throw new Error(toFriendlyMessage(error, 'register'));
    }
    setVerifyEmailAddress(values.email);
    setView('verify');
  }

  const mode: Mode = view === 'register' ? 'register' : 'login';

  return (
    <div
      className={cn(
        'tw-scope relative min-h-screen w-full overflow-x-hidden overflow-y-auto bg-background',
        dark && 'dark',
      )}
    >
      <Background reduced={reduced} springX={springX} springY={springY} />

      <Link
        to="/"
        className="absolute left-4 top-4 z-20 inline-flex h-9 items-center gap-1.5 rounded-full border border-border/60 bg-card/85 px-3.5 text-xs font-semibold text-foreground shadow-card backdrop-blur transition-colors hover:bg-card"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Về trang chủ</span>
      </Link>

      <ThemeToggle dark={dark} onToggle={() => setDark((d) => !d)} />

      <div className="relative z-10 min-h-screen w-full">
        <AnimatePresence mode="wait">
          {view === 'login' || view === 'register' ? (
            <motion.div
              key="auth-card"
              variants={cardEntrance}
              initial="hidden"
              animate="visible"
              exit={{ opacity: 0 }}
              className="min-h-screen w-full"
            >
              {/* Desktop: true 50/50 full-screen split, overlay swaps sides via `layout` FLIP animation. */}
              <div className="hidden min-h-screen grid-cols-2 lg:grid">
                {mode === 'login' ? (
                  <>
                    <FormHalf key="form" mode={mode}>{renderForm(mode, !isMobile)}</FormHalf>
                    <OverlayHalf key="overlay" mode={mode} />
                  </>
                ) : (
                  <>
                    <OverlayHalf key="overlay" mode={mode} />
                    <FormHalf key="form" mode={mode}>{renderForm(mode, !isMobile)}</FormHalf>
                  </>
                )}
              </div>

              {/* Mobile/tablet: single column with a Tabs-style mode switch. */}
              <div className="flex min-h-screen flex-col justify-center gap-6 p-6 py-10 lg:hidden">
                <Logo />
                <MobileModeSwitch mode={mode} onChange={(m) => setView(m)} />
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={mode}
                    initial={{ opacity: 0, x: mode === 'login' ? -30 : 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: mode === 'login' ? 30 : -30 }}
                    transition={{ duration: 0.3 }}
                  >
                    {renderForm(mode, isMobile)}
                  </motion.div>
                </AnimatePresence>
                <p className="text-center text-xs text-muted-foreground">{APP_FOOTER_TEXT}</p>
              </div>
            </motion.div>
          ) : view === 'otp' || view === 'verify' ? (
            <motion.div
              key="otp-view"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.3 }}
              className="grid min-h-screen grid-cols-1 md:grid-cols-2"
            >
              <div className="flex min-h-screen items-center overflow-y-auto p-8 lg:p-16">
                <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
                  <OtpView
                    email={view === 'verify' ? verifyEmailAddress : resetEmail}
                    onBack={() => setView('login')}
                    onChangeEmail={() => setView(view === 'verify' ? 'register' : 'forgot')}
                    purpose={view === 'verify' ? 'verify' : 'reset'}
                    onVerified={(token) => {
                      if (view === 'verify') {
                        toast.success('Xác minh email thành công. Bạn có thể đăng nhập.');
                        setView('login');
                      } else {
                        setResetToken(token ?? '');
                        setView('reset');
                      }
                    }}
                  />
                  <p className="text-center text-xs text-muted-foreground">{APP_FOOTER_TEXT}</p>
                </div>
              </div>
              <OtpOverlayPanel onBackToLogin={() => setView('login')} />
            </motion.div>
          ) : (
            <motion.div
              key="sub-view"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.3 }}
              className="grid min-h-screen grid-cols-1 md:grid-cols-2"
            >
              <div className="flex min-h-screen items-center overflow-y-auto p-8 lg:p-16">
                <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
                  {view === 'forgot' && (
                    <ForgotPasswordView
                      onBack={() => setView('login')}
                      onSent={(email) => {
                        setResetEmail(email);
                        setView('otp');
                      }}
                    />
                  )}
                  {view === 'reset' && (
                    <ResetPasswordView
                      resetToken={resetToken}
                      onBack={() => setView('otp')}
                      onDone={() => setView('login')}
                    />
                  )}
                  <p className="text-center text-xs text-muted-foreground">{APP_FOOTER_TEXT}</p>
                </div>
              </div>
              <OtpOverlayPanel onBackToLogin={() => setView('login')} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {revealing && (
          <motion.div
            initial={{ clipPath: 'circle(0% at 50% 100%)' }}
            animate={{ clipPath: 'circle(150% at 50% 100%)' }}
            transition={{ duration: 0.6, ease: 'easeInOut' }}
            className="fixed inset-0 z-[100] bg-primary"
          />
        )}
      </AnimatePresence>
    </div>
  );

  function renderForm(m: Mode, visibleLayout: boolean) {
    return m === 'login' ? (
      <LoginForm
        onSubmit={handleLoginSubmit}
        onGoogleSignIn={visibleLayout && !revealing ? handleGoogleSignIn : undefined}
        onForgotPassword={() => setView('forgot')}
        onSwitchToRegister={() => setView('register')}
      />
    ) : (
      <RegisterForm onSubmit={handleRegisterSubmit} onSwitchToLogin={() => setView('login')} />
    );
  }

  function OverlayHalf({ mode: m }: { mode: Mode }) {
    return (
      <motion.div layout transition={springTransition} className="relative">
        <OverlayPanel mode={m} onSwitch={() => setView(m === 'login' ? 'register' : 'login')} />
      </motion.div>
    );
  }
}

function FormHalf({ mode, children }: { mode: Mode; children: ReactNode }) {
  return (
    <motion.div
      layout
      transition={springTransition}
      className="relative flex min-h-screen items-center justify-center bg-card p-10"
    >
      <div className="flex w-full max-w-sm flex-col items-center gap-6">
        <Logo />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={mode}
            initial={{ opacity: 0, x: mode === 'login' ? -40 : 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: mode === 'login' ? 40 : -40 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            {children}
          </motion.div>
        </AnimatePresence>
        <p className="text-center text-xs text-muted-foreground">{APP_FOOTER_TEXT}</p>
      </div>
    </motion.div>
  );
}

function Logo() {
  return (
    <motion.div
      variants={popIn}
      initial="hidden"
      animate="visible"
      className="flex flex-col items-center gap-2"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
        <GraduationCap className="h-8 w-8" />
      </span>
      <div className="overflow-hidden">
        <motion.span
          variants={textLineReveal}
          className="block text-[28px] font-extrabold tracking-tight text-foreground"
        >
          NaviLearn
        </motion.span>
      </div>
      <p className="text-xs text-muted-foreground">Học thông minh · Tiến xa hơn</p>
    </motion.div>
  );
}

function ThemeToggle({ dark, onToggle }: { dark: boolean; onToggle: () => void }) {
  // Material/iOS-style "theme ripple": a solid circle in the *target* theme's background grows
  // from the button to cover the screen, the real `dark` class flips while fully hidden behind
  // it, then the same circle shrinks away again to reveal the page already in its new theme.
  const [ripple, setRipple] = useState<{ x: number; y: number; toDark: boolean } | null>(null);

  function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    setRipple({ x, y, toDark: !dark });
    window.setTimeout(onToggle, 320);
    window.setTimeout(() => setRipple(null), 640);
  }

  const maxRadius = typeof window !== 'undefined' ? Math.hypot(window.innerWidth, window.innerHeight) : 2000;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label={dark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
        className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-card/80 text-foreground shadow-card backdrop-blur transition-colors hover:bg-card"
      >
        <AnimatePresence mode="wait" initial={false}>
          {dark ? (
            <motion.span
              key="sun"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
            >
              <Sun className="h-4 w-4" />
            </motion.span>
          ) : (
            <motion.span
              key="moon"
              initial={{ rotate: 90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -90, opacity: 0 }}
            >
              <Moon className="h-4 w-4" />
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {ripple && (
          <motion.div
            key="theme-ripple"
            className={cn(
              'fixed inset-0 z-[90] pointer-events-none',
              ripple.toDark ? 'bg-[#0f1629]' : 'bg-[#f7faff]',
            )}
            initial={{ clipPath: `circle(0px at ${ripple.x}px ${ripple.y}px)` }}
            animate={{
              clipPath: [
                `circle(0px at ${ripple.x}px ${ripple.y}px)`,
                `circle(${maxRadius}px at ${ripple.x}px ${ripple.y}px)`,
                `circle(0px at ${ripple.x}px ${ripple.y}px)`,
              ],
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.64, times: [0, 0.5, 1], ease: 'easeInOut' }}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function MobileModeSwitch({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  return (
    <div className="relative flex rounded-control bg-muted p-1">
      {(['login', 'register'] as const).map((m) => (
        <button
          key={m}
          type="button"
          onClick={() => onChange(m)}
          className={cn(
            'relative z-10 flex-1 rounded-badge px-3 py-2 text-sm font-medium transition-colors',
            mode === m ? 'text-foreground' : 'text-muted-foreground',
          )}
        >
          {m === 'login' ? 'Đăng nhập' : 'Đăng ký'}
        </button>
      ))}
      <motion.div
        layoutId="mobile-tab-indicator"
        transition={springTransition}
        className="absolute inset-y-1 w-[calc(50%-4px)] rounded-badge bg-card shadow-card"
        style={{ left: mode === 'login' ? 4 : '50%' }}
      />
    </div>
  );
}

function Background({
  reduced,
  springX,
  springY,
}: {
  reduced: boolean;
  springX: ReturnType<typeof useSpring>;
  springY: ReturnType<typeof useSpring>;
}) {
  const x = useTransform(springX, (v) => v);
  const y = useTransform(springY, (v) => v);

  return (
    <div className="absolute inset-0 overflow-hidden bg-[linear-gradient(135deg,#eef1f8,#e6eaf2)]">
      {!reduced && (
        <>
          <motion.div
            className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-primary/30 blur-3xl"
            animate={{ x: [0, 60, -40, 0], y: [0, 40, -30, 0] }}
            transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute right-[-10%] top-1/3 h-80 w-80 rounded-full bg-[#6D4AFF]/25 blur-3xl"
            animate={{ x: [0, -50, 30, 0], y: [0, -30, 40, 0] }}
            transition={{ duration: 30, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute bottom-[-15%] left-1/3 h-72 w-72 rounded-full bg-primary-hover/25 blur-3xl"
            animate={{ x: [0, 40, -30, 0], y: [0, -20, 30, 0] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          />

          <Suspense fallback={null}>
            <motion.div style={{ x, y }} className="absolute inset-0">
              <AnimatedBackground />
            </motion.div>
          </Suspense>
        </>
      )}
    </div>
  );
}
