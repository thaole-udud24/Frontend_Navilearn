import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Mascot } from './Mascot';

interface MascotTransitionOverlayProps {
  visible: boolean;
  mode: 'welcome' | 'farewell';
  /** First name only, kept short so the line never wraps on mobile. */
  name?: string;
}

const COPY: Record<MascotTransitionOverlayProps['mode'], { title: (name?: string) => string; sub: string }> = {
  welcome: {
    title: (name) => (name ? `Chào ${name}!` : 'Chào mừng trở lại!'),
    sub: 'Cloudy đã sẵn sàng đồng hành cùng bạn hôm nay',
  },
  farewell: {
    title: () => 'Tạm biệt, hẹn gặp lại!',
    sub: 'Cloudy sẽ chờ bạn ở đây nhé',
  },
};

export function MascotTransitionOverlay({ visible, mode, name }: MascotTransitionOverlayProps) {
  const copy = COPY[mode];
  const isWelcome = mode === 'welcome';
  const reducedMotion = useReducedMotion();
  const origin = isWelcome ? '50% 100%' : '50% 0%';
  const closedCircle = { clipPath: `circle(0% at ${origin})` };
  const openCircle = { clipPath: `circle(150% at ${origin})` };
  const mascotEntrance = isWelcome ? { scale: 0.4, opacity: 0 } : { scale: 0.55, y: -40, opacity: 0 };
  const zoomOut = !isWelcome && !reducedMotion;

  useEffect(() => {
    if (!visible || isWelcome) return;
    const root = document.getElementById('root');
    if (!root) return;
    const wasInert = root.inert;
    root.inert = true;
    return () => {
      root.inert = wasInert;
    };
  }, [visible, isWelcome]);

  return createPortal(
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={reducedMotion ? false : closedCircle}
          animate={reducedMotion ? { opacity: 1 } : openCircle}
          exit={reducedMotion ? { opacity: 0 } : closedCircle}
          transition={{ duration: reducedMotion ? 0 : isWelcome ? 0.6 : 0.42, ease: 'easeInOut' }}
          className="tw-scope fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-primary px-6"
          role="status"
        >
          <motion.div
            initial={reducedMotion ? false : mascotEntrance}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={zoomOut ? { ...mascotEntrance, transition: { duration: 0.24, ease: 'easeIn' } } : undefined}
            transition={{ delay: 0.15, type: 'spring', stiffness: 220, damping: 16 }}
          >
            <Mascot
              expression={isWelcome ? 'excited' : 'love'}
              anim={reducedMotion ? 'none' : isWelcome ? 'bounce' : 'wave'}
              size={120}
            />
          </motion.div>
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: isWelcome ? 0.3 : 0.2 }}
            className="text-center text-primary-foreground"
          >
            <p className="text-lg font-extrabold">{copy.title(name)}</p>
            <p className="text-sm opacity-90">{copy.sub}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
