// Unified Motion Design System for NaviLearn Landing Page
// Aligned with 60fps transform/opacity-only animations and responsive intensity.

export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;

export const MOTION_DURATION = {
  micro: 0.2,
  fade: 0.48,
  text: 0.64,
  section: 0.6,
  counter: 1.0,
} as const;

export const MOTION_STAGGER = {
  line: 0.09,
  card: 0.09,
  item: 0.08,
} as const;

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.15,
} as const;
