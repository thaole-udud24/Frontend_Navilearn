// ============================================================================
// DESIGN TOKENS & EXPERIMENTAL EDITORIAL STYLES (LIGHT + SOFT MIDNIGHT BLUE)
// ============================================================================

export const EDITORIAL_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap');

  :root {
    --nl-primary: var(--accent-primary, #4e88d9);
    --nl-primary-fg: #ffffff;
    --nl-primary-soft: var(--primary-soft, #eaf2ff);
    --nl-primary-hover: var(--accent-hover, #367cc8);
    --nl-bg: var(--bg-secondary, #f7f9fc);
    --nl-surface: var(--surface-card, #ffffff);
    --nl-navy: var(--text-primary, #172b4d);
    --nl-secondary: #a9c9f5;
  }

  .nl-editorial {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    background-color: var(--bg-primary, #ffffff);
    color: var(--text-primary, #172b4d);
  }

  .nl-heading {
    font-family: 'Space Grotesk', 'Inter', sans-serif;
    letter-spacing: -0.03em;
  }

  .nl-swiss-grid-hero {
    background-size:
      72px 72px,
      72px 72px,
      216px 216px,
      216px 216px,
      72px 72px;
    background-image:
      linear-gradient(to right, var(--grid-line-hero) 1px, transparent 1px),
      linear-gradient(to bottom, var(--grid-line-hero) 1px, transparent 1px),
      linear-gradient(to right, var(--grid-line-major) 1px, transparent 1px),
      linear-gradient(to bottom, var(--grid-line-major) 1px, transparent 1px),
      radial-gradient(circle at 0 0, var(--grid-node) 1px, transparent 1.2px);
  }

  .nl-swiss-grid {
    background-size: 72px 72px;
    background-image:
      linear-gradient(to right, var(--grid-line-soft) 1px, transparent 1px),
      linear-gradient(to bottom, var(--grid-line-soft) 1px, transparent 1px);
  }

  @keyframes nl-grid-pulse {
    0%, 100% { opacity: 0.25; transform: scale(0.9); }
    50% { opacity: 0.85; transform: scale(1.15); }
  }

  .nl-grid-node-pulse {
    animation: nl-grid-pulse 6s ease-in-out infinite;
  }

  .nl-hero-atmosphere {
    background-color: var(--bg-hero, #f6f9fe);
  }

  @keyframes nl-orbit-spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  @keyframes nl-orbit-spin-rev {
    from { transform: rotate(360deg); }
    to { transform: rotate(0deg); }
  }

  @keyframes nl-pulse-line {
    0%, 100% { stroke-dashoffset: 0; }
    50% { stroke-dashoffset: 24; }
  }

  @keyframes nl-float-gentle {
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(-6px); }
  }

  @keyframes nl-text-shimmer {
    0% { background-position: 0% 50%; }
    50% { background-position: 100% 50%; }
    100% { background-position: 0% 50%; }
  }

  .nl-keyword-shimmer {
    background: linear-gradient(110deg, #4e88d9 0%, #2f69be 45%, #6aa2ee 75%, #4e88d9 100%);
    background-size: 200% auto;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: nl-text-shimmer 10s ease-in-out infinite;
  }

  [data-theme='dark'] .nl-keyword-shimmer,
  .dark .nl-keyword-shimmer {
    background: linear-gradient(110deg, #79a9ec 0%, #a7ccfa 48%, #679ce4 78%, #79a9ec 100%);
    background-size: 200% auto;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }

  .nl-spin-slow {
    animation: nl-orbit-spin 42s linear infinite;
    transform-origin: center;
  }

  .nl-spin-rev {
    animation: nl-orbit-spin-rev 30s linear infinite;
    transform-origin: center;
  }

  .nl-dash-flow {
    stroke-dasharray: 6 6;
    animation: nl-pulse-line 3.8s ease-in-out infinite;
  }

  .nl-float {
    animation: nl-float-gentle 4.5s ease-in-out infinite;
  }

  html { scroll-behavior: smooth; }

  @media (prefers-reduced-motion: reduce) {
    .nl-spin-slow,
    .nl-spin-rev,
    .nl-dash-flow,
    .nl-float,
    .nl-keyword-shimmer,
    .nl-grid-node-pulse {
      animation: none !important;
    }
  }
`;
