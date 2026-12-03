import { AnimatePresence, motion } from 'framer-motion';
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

/**
 * Hiệu ứng chào mừng (đăng nhập thành công) / tạm biệt (đăng xuất thành công) dùng chung một kiểu
 * chuyển cảnh — clipPath wipe màu primary đã có sẵn ở AuthPage — chỉ khác linh vật Cloudy + câu chữ,
 * để không phải dựng 2 hệ hiệu ứng riêng biệt cho 2 chiều đăng nhập/đăng xuất.
 */
export function MascotTransitionOverlay({ visible, mode, name }: MascotTransitionOverlayProps) {
  const copy = COPY[mode];
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ clipPath: 'circle(0% at 50% 100%)' }}
          animate={{ clipPath: 'circle(150% at 50% 100%)' }}
          exit={{ clipPath: 'circle(0% at 50% 100%)' }}
          transition={{ duration: 0.6, ease: 'easeInOut' }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-primary"
        >
          <motion.div
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.15, type: 'spring', stiffness: 220, damping: 16 }}
          >
            <Mascot
              expression={mode === 'welcome' ? 'excited' : 'love'}
              anim={mode === 'welcome' ? 'bounce' : 'wave'}
              size={120}
            />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-center text-primary-foreground"
          >
            <p className="text-lg font-extrabold">{copy.title(name)}</p>
            <p className="text-sm opacity-90">{copy.sub}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
