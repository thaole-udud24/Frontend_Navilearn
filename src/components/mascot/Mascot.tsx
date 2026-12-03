import { useId, useMemo } from 'react';
import { motion, type TargetAndTransition } from 'framer-motion';

export type MascotExpression = 'happy' | 'excited' | 'thinking' | 'love' | 'sleepy';
export type MascotAnim = 'none' | 'floating' | 'bounce' | 'wave';

interface MascotProps {
  expression?: MascotExpression;
  anim?: MascotAnim;
  size?: number;
  className?: string;
}

// Body animation presets (framer-motion `animate`), ported from the 3D mascot system's 7 animation
// modes — only the 3 actually used anywhere in the app, kept as simple transform loops so a cute
// mascot stays cheap to render wherever it appears (no WebGL/Three.js in this app).
const BODY_ANIM: Record<MascotAnim, TargetAndTransition> = {
  none: { y: 0, rotate: 0 },
  floating: { y: [0, -4, 0], rotate: 0, transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' } },
  bounce: { y: [0, -10, 0], rotate: 0, transition: { duration: 0.6, repeat: Infinity, ease: 'easeInOut' } },
  wave: { y: 0, rotate: [-4, 4, -4], transition: { duration: 1.1, repeat: Infinity, ease: 'easeInOut' } },
};

/**
 * Cloudy — linh vật NaviLearn: cáo mây 3 cấp (tai, áo choàng, bụng mây) chuyển thể từ bộ
 * "Cloudy 3D Mascot System" (Three.js) thành SVG 2D tĩnh/animate nhẹ bằng framer-motion, để dùng
 * được ở mọi nơi trong app (widget nổi, màn chào/tạm biệt) mà không cần tải WebGL.
 * Màu áo choàng/tai đã đổi sang đúng cặp --primary/--primary-hover của hệ thống (xem tailwind.css).
 */
export function Mascot({ expression = 'happy', anim = 'floating', size = 64, className }: MascotProps) {
  const uid = useId();
  const gradId = `cloudy-cape-${uid}`;
  const face = useMemo(() => renderFace(expression), [expression]);

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
      animate={BODY_ANIM[anim]}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8fb8f5" />
          <stop offset="100%" stopColor="#4e88d9" />
        </linearGradient>
      </defs>
      {/* Hai tai */}
      <path d="M18 26 L13 9 L28 18 Z" fill={`url(#${gradId})`} stroke="#2e4f8e" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M46 26 L51 9 L36 18 Z" fill={`url(#${gradId})`} stroke="#2e4f8e" strokeWidth="2.2" strokeLinejoin="round" />
      {/* Áo choàng/đầu */}
      <path
        d="M13 38 C16 19, 48 19, 51 38 C44 45, 20 45, 13 38 Z"
        fill={`url(#${gradId})`}
        stroke="#2e4f8e"
        strokeWidth="2.2"
      />
      {/* Bụng mây trắng */}
      <ellipse cx="32" cy="45" rx="18" ry="11" fill="#FFFFFF" stroke="#2e4f8e" strokeWidth="2.2" />
      {face}
    </motion.svg>
  );
}

function renderFace(expression: MascotExpression) {
  switch (expression) {
    case 'excited':
      return (
        <>
          <path d="M20 32 Q24 27 28 32" stroke="#18234D" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M36 32 Q40 27 44 32" stroke="#18234D" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M27 35 Q32 42 37 35 Z" fill="#FF8FA8" stroke="#18234D" strokeWidth="1.6" />
          <path d="M44 20 L46 24 L50 25 L46 26 L44 30 L42 26 L38 25 L42 24 Z" fill="#f5a477" />
        </>
      );
    case 'thinking':
      return (
        <>
          <circle cx="25" cy="30" r="2.8" fill="#18234D" />
          <circle cx="41" cy="30" r="2.8" fill="#18234D" />
          <path d="M29 37 L35 36" stroke="#18234D" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case 'love':
      return (
        <>
          <circle cx="24" cy="31" r="3" fill="#FF5D8F" />
          <circle cx="40" cy="31" r="3" fill="#FF5D8F" />
          <path d="M28 36 Q30 39 32 36 Q34 39 36 36" stroke="#18234D" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    case 'sleepy':
      return (
        <>
          <path d="M20 31 Q24 35 28 31" stroke="#18234D" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M36 31 Q40 35 44 31" stroke="#18234D" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="32" cy="37" r="2.2" fill="#FF8FA8" stroke="#18234D" strokeWidth="1.4" />
        </>
      );
    case 'happy':
    default:
      return (
        <>
          <circle cx="24" cy="31" r="3" fill="#18234D" />
          <circle cx="40" cy="31" r="3" fill="#18234D" />
          <path d="M28 36 Q32 41 36 36 Z" fill="#FF8FA8" stroke="#18234D" strokeWidth="1.6" />
        </>
      );
  }
}
