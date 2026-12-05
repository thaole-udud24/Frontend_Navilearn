import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { createGoogleNonce, googleClientId, loadGoogleIdentity } from '@/lib/googleIdentity';
import { ApiError, toApiError } from '@/services/apiError';
import type { GoogleAuthPayload } from '@/services/account/account.auth.types';

interface GoogleSignInButtonProps {
  intent: 'login' | 'link';
  onCredential: (payload: GoogleAuthPayload, signal: AbortSignal) => Promise<void>;
}

type Status = 'loading' | 'ready' | 'submitting' | 'complete' | 'unavailable';
const validGoogleClientId =
  googleClientId && /^[\w-]+\.apps\.googleusercontent\.com$/.test(googleClientId)
    ? googleClientId
    : undefined;

function credentialErrorMessage(error: unknown, intent: GoogleSignInButtonProps['intent']) {
  const apiError = error instanceof ApiError ? error : toApiError(error);
  switch (apiError.code) {
    case 'GOOGLE_ACCOUNT_LINK_REQUIRED':
      return 'Email này đã có tài khoản NaviLearn. Hãy đăng nhập bằng mật khẩu rồi liên kết Google trong Hồ sơ.';
    case 'GOOGLE_EMAIL_MISMATCH':
      return 'Hãy chọn tài khoản Google có cùng email với tài khoản NaviLearn của bạn.';
    case 'GOOGLE_EMAIL_UNTRUSTED':
      return 'Hãy dùng địa chỉ Gmail hoặc Google Workspace đã xác minh.';
    case 'GOOGLE_ACCOUNT_ALREADY_LINKED':
      return 'Tài khoản Google hoặc tài khoản NaviLearn này đã được liên kết với một tài khoản khác.';
    case 'GOOGLE_ACCOUNT_CHANGED':
      return 'Thông tin tài khoản đã thay đổi. Vui lòng thử lại.';
    case 'GOOGLE_TOKEN_INVALID':
      return 'Phiên xác minh Google không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.';
    case 'GOOGLE_NOT_CONFIGURED':
      return 'Máy chủ chưa bật đăng nhập bằng Google.';
    case 'ACCOUNT_LOCKED':
    case 'ACCOUNT_TEMP_LOCKED':
    case 'AUTH_IN_PROGRESS':
    case 'FORBIDDEN':
      return apiError.message;
    case 'EMAIL_NOT_VERIFIED':
      return 'Hãy xác minh email NaviLearn trước khi tiếp tục.';
    case 'RATE_LIMITED':
      return 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.';
    case 'NETWORK_ERROR':
      if (!apiError.status) return 'Không kết nối được máy chủ. Vui lòng thử lại.';
      break;
  }
  if (apiError.status === 429) return 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.';
  return intent === 'link'
    ? 'Không thể liên kết tài khoản Google. Vui lòng thử lại.'
    : 'Không thể đăng nhập bằng Google. Vui lòng thử lại.';
}

export function GoogleSignInButton({ intent, onCredential }: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const credentialHandler = useRef(onCredential);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string>();
  const canCreateNonce = typeof window !== 'undefined' && Boolean(window.crypto?.subtle);

  useEffect(() => {
    credentialHandler.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    const container = containerRef.current;
    const clientId = validGoogleClientId;
    if (!clientId || !container || !canCreateNonce) return;

    const controller = new AbortController();
    const { signal } = controller;
    let submitted = false;

    async function submit(payload: GoogleAuthPayload) {
      setError(undefined);
      setStatus('submitting');
      try {
        await credentialHandler.current(payload, signal);
        if (!signal.aborted) setStatus('complete');
      } catch (error) {
        if (signal.aborted) return;
        setError(credentialErrorMessage(error, intent));
        setStatus('loading');
        setAttempt((current) => current + 1);
      }
    }

    // GIS has one global callback. Use a new state and nonce after each submitted attempt.
    void Promise.all([loadGoogleIdentity(), createGoogleNonce()])
      .then(([identity, { nonce, nonceVerifier }]) => {
        if (signal.aborted) return;
        identity.initialize({
          client_id: clientId,
          ux_mode: 'popup',
          nonce,
          callback: ({ credential, state }) => {
            if (signal.aborted || submitted || state !== nonce) return;
            if (!credential) {
              setError('Google chưa gửi thông tin xác minh. Vui lòng thử lại.');
              return;
            }
            submitted = true;
            void submit({ credential, nonceVerifier });
          },
        });
        identity.renderButton(container, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          text: 'signin_with',
          logo_alignment: 'left',
          locale: 'vi',
          state: nonce,
          // Google caps the rendered width at 400px — clamp to container width so it never overflows narrow cards.
          width: Math.min(400, Math.max(180, container.clientWidth || 240)),
        });
        setStatus('ready');
      })
      .catch(() => {
        if (signal.aborted) return;
        setError('Không tải được dịch vụ đăng nhập Google. Vui lòng kiểm tra kết nối và thử lại.');
        setStatus('unavailable');
      });

    return () => {
      controller.abort();
      container.replaceChildren();
    };
  }, [attempt, canCreateNonce, intent]);

  if (!googleClientId) {
    return <p className="text-center text-xs text-muted-foreground">Đăng nhập bằng Google chưa được bật.</p>;
  }
  if (!validGoogleClientId || !canCreateNonce) {
    return (
      <p role="alert" className="text-center text-sm text-danger">
        {validGoogleClientId
          ? 'Đăng nhập bằng Google cần kết nối HTTPS hoặc localhost.'
          : 'Đăng nhập bằng Google chưa được cấu hình đúng.'}
      </p>
    );
  }

  return (
    <div className="flex min-h-10 w-full flex-col items-center gap-2">
      <div
        ref={containerRef}
        className="flex w-full max-w-full items-center justify-center overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
        hidden={status === 'submitting' || status === 'complete' || status === 'unavailable'}
      />
      {status === 'loading' || status === 'submitting' ? (
        <p role="status" className="text-xs text-muted-foreground">
          {status === 'loading' ? 'Đang tải đăng nhập Google…' : 'Đang xác minh tài khoản Google…'}
        </p>
      ) : null}
      {error && (
        <p role="alert" className="text-center text-sm text-danger">
          {error}
        </p>
      )}
      {status === 'unavailable' && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setError(undefined);
            setStatus('loading');
            setAttempt((current) => current + 1);
          }}
        >
          Thử tải lại Google
        </Button>
      )}
    </div>
  );
}
