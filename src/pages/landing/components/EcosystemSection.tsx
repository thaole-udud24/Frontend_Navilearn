import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Target, Route, BookOpen, Award, Check } from 'lucide-react';
import { FadeUp, LineReveal, useResponsiveMotion } from './MotionPrimitives';

// ============================================================================
// SECTION 03: THE NAVILEARN ECOSYSTEM (INTERACTIVE MOTION KNOWLEDGE MAP)
// ============================================================================

const ECOSYSTEM_BRANCHES = [
  {
    id: 'goals',
    code: '01',
    name: 'MỤC TIÊU',
    viTitle: 'Thiết lập mục tiêu ôn thi',
    icon: Target,
    items: [
      'Thiết lập mục tiêu học tập cụ thể theo từng kỳ thi',
      'Chọn môn học từ danh mục chung hoặc tự tạo môn riêng',
      'Xác định điểm số mong muốn, số ngày ôn và thời lượng mỗi ngày',
    ],
    detailNote:
      'Hệ thống tự tính tổng quỹ giờ, đánh giá độ khả thi và không bao giờ tự ý giảm điểm mục tiêu của bạn.',
  },
  {
    id: 'journey',
    code: '02',
    name: 'LỘ TRÌNH',
    viTitle: 'Lộ trình & Kế hoạch từng ngày',
    icon: Route,
    items: [
      'Tạo lộ trình thủ công theo nhịp học cá nhân',
      'Sử dụng AI phân tích tài liệu và đề xuất lộ trình bám nguồn',
      'Sử dụng lộ trình mẫu chuẩn do Admin / Giảng viên công bố',
    ],
    detailNote:
      'Tách bạch Chặng kiến thức và Kế hoạch ngày; mọi đề xuất điều chỉnh luôn chờ bạn xác nhận.',
  },
  {
    id: 'learning',
    code: '03',
    name: 'HỌC TẬP',
    viTitle: 'Trình học đa định dạng có cấu trúc',
    icon: BookOpen,
    items: [
      'Học lý thuyết được tổ chức theo cấu trúc 4 cấp rõ ràng',
      'Xem video bài giảng gắn mốc chương và theo dõi tiến độ thực xem',
      'Làm bài tập vận dụng gắn trực tiếp với từng nội dung học',
    ],
    detailNote: 'Lưu tự động vị trí đang học trên từng block; báo lỗi câu hỏi ngay tại chỗ.',
  },
  {
    id: 'mastery',
    code: '04',
    name: 'LÀM CHỦ',
    viTitle: 'Luyện tập & Làm chủ kiến thức',
    icon: Award,
    items: [
      'Luyện tập theo chương, chủ đề hoặc từng Concept cụ thể',
      'Flashcard lặp lại ngắt quãng 4 mức độ ghi nhớ',
      'Sổ câu sai tự động gom lỗi & theo dõi mức độ làm chủ kiến thức',
    ],
    detailNote:
      'Mastery được tính từ tập bằng chứng làm bài thực tế, tách biệt hoàn toàn với tiến độ đọc lướt.',
  },
];

const MAP_NODES = [
  { id: 'goals', cx: 138, cy: 108, label: 'MỤC TIÊU', code: '01', path: 'M 320 220 C 235 220, 220 108, 138 108' },
  { id: 'journey', cx: 502, cy: 108, label: 'LỘ TRÌNH', code: '02', path: 'M 320 220 C 405 220, 420 108, 502 108' },
  { id: 'learning', cx: 138, cy: 332, label: 'HỌC TẬP', code: '03', path: 'M 320 220 C 235 220, 220 332, 138 332' },
  { id: 'mastery', cx: 502, cy: 332, label: 'LÀM CHỦ', code: '04', path: 'M 320 220 C 405 220, 420 332, 502 332' },
];

export function EcosystemSection({ externalBranchId }: { externalBranchId: string }) {
  const [activeId, setActiveId] = useState('goals');
  const [paused, setPaused] = useState(false);
  const { reduced } = useResponsiveMotion();

  useEffect(() => {
    if (externalBranchId && ECOSYSTEM_BRANCHES.some((b) => b.id === externalBranchId)) {
      setActiveId(externalBranchId);
    }
  }, [externalBranchId]);

  // Subtle auto-cycle through 4 pillars until user interacts
  useEffect(() => {
    if (paused || reduced) return;
    const timer = window.setInterval(() => {
      setActiveId((prev) => {
        const idx = ECOSYSTEM_BRANCHES.findIndex((b) => b.id === prev);
        return ECOSYSTEM_BRANCHES[(idx + 1) % ECOSYSTEM_BRANCHES.length].id;
      });
    }, 3800);
    return () => window.clearInterval(timer);
  }, [paused, reduced]);

  const activeBranch = ECOSYSTEM_BRANCHES.find((b) => b.id === activeId) || ECOSYSTEM_BRANCHES[0];

  const selectNode = (id: string) => {
    setPaused(true);
    setActiveId(id);
  };

  return (
    <section
      id="ecosystem"
      className="nl-swiss-grid bg-[var(--bg-secondary)] py-14 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-6 border-b border-[var(--border-primary)] pb-7 md:flex-row md:items-end">
          <div>
            <FadeUp>
              <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent-primary)]">
                <span className="h-px w-8 bg-[#4e88d9]" />
                <span>03 // HỆ SINH THÁI NAVILEARN</span>
              </div>
            </FadeUp>
            <h2 className="nl-heading mt-3 max-w-2xl text-[clamp(24px,3.2vw,36px)] font-bold leading-[1.15] text-[var(--text-primary)]">
              <LineReveal delay={0.04}>Mọi thứ bạn cần để đi từ học tập đến làm chủ kiến thức.</LineReveal>
            </h2>
          </div>
          <FadeUp delay={0.12}>
            <p className="max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
              Di chuột hoặc chạm vào từng nhánh trên bản đồ tri thức để khám phá cách bốn trụ cột vận hành khép kín.
            </p>
          </FadeUp>
        </div>

        {/* 1 bên hình (Trái 7 cols) — 1 bên chữ (Phải 5 cols) ngay từ md: */}
        <div className="mt-8 grid grid-cols-1 items-center gap-8 md:grid-cols-12">
          <div className="md:col-span-7">
            <div
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              className="hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-4 shadow-md shadow-[var(--shadow-color)] sm:block sm:p-6"
            >
              <div className="mb-2 flex items-center justify-between text-[11px] font-medium uppercase tracking-widest text-[var(--text-secondary)]">
                <span>BẢN ĐỒ TRI THỨC TƯƠNG TÁC</span>
                <span className="inline-flex items-center gap-1.5 text-[var(--accent-primary)]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#4e88d9]" />
                  {paused ? 'ĐANG CHỌN THỦ CÔNG' : 'CHUYỂN ĐỘNG TỰ ĐỘNG'}
                </span>
              </div>

              <svg
                viewBox="0 0 640 440"
                className="mx-auto h-auto w-full max-w-[500px] select-none"
                role="img"
                aria-label="Bản đồ hệ sinh thái NaviLearn gồm 4 nhánh Goals, Journey, Learning và Mastery"
              >
                <defs>
                  <radialGradient id="nlCoreGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#4e88d9" stopOpacity="0.28" />
                    <stop offset="65%" stopColor="#eaf2ff" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="nlCoreFill" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#264378" />
                    <stop offset="100%" stopColor="#172b4d" />
                  </linearGradient>
                  <linearGradient id="nlNodeActive" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#5e97e6" />
                    <stop offset="100%" stopColor="#3d76c7" />
                  </linearGradient>
                  <filter id="nlSoftShadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#172b4d" floodOpacity="0.10" />
                  </filter>
                  <filter id="nlBlueShadow" x="-25%" y="-25%" width="150%" height="150%">
                    <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#4e88d9" floodOpacity="0.32" />
                  </filter>
                </defs>

                {/* Ambient Core Radial Glow */}
                <circle cx="320" cy="220" r="188" fill="url(#nlCoreGlow)" />

                {/* Outer Rotating Orbital Ring + Satellite Dots */}
                <motion.g
                  style={{ originX: '320px', originY: '220px' }}
                  animate={reduced ? undefined : { rotate: 360 }}
                  transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
                >
                  <circle
                    cx="320"
                    cy="220"
                    r="158"
                    fill="none"
                    stroke="#8fb8f5"
                    strokeOpacity="0.5"
                    strokeWidth="1.2"
                    strokeDasharray="5 7"
                  />
                  <circle cx="320" cy="62" r="4.5" fill="#4e88d9" />
                  <circle cx="478" cy="220" r="3.5" fill="#8fb8f5" />
                  <circle cx="320" cy="378" r="4.5" fill="#4e88d9" />
                  <circle cx="162" cy="220" r="3.5" fill="#8fb8f5" />
                </motion.g>

                {/* Inner Counter-Rotating Ring */}
                <motion.g
                  style={{ originX: '320px', originY: '220px' }}
                  animate={reduced ? undefined : { rotate: -360 }}
                  transition={{ duration: 34, repeat: Infinity, ease: 'linear' }}
                >
                  <circle
                    cx="320"
                    cy="220"
                    r="102"
                    fill="none"
                    stroke="#172b4d"
                    strokeOpacity="0.10"
                    strokeWidth="1.1"
                    strokeDasharray="2 6"
                  />
                  <circle cx="392" cy="148" r="3" fill="#4e88d9" fillOpacity="0.65" />
                  <circle cx="248" cy="292" r="3" fill="#4e88d9" fillOpacity="0.65" />
                </motion.g>

                {/* Energy Flow Curved Connectors */}
                {MAP_NODES.map((node, idx) => {
                  const isActive = activeId === node.id;
                  return (
                    <g key={`line-${node.id}`}>
                      {/* Base curve */}
                      <path
                        d={node.path}
                        fill="none"
                        stroke={isActive ? '#4e88d9' : '#c3dbfb'}
                        strokeWidth={isActive ? 2.6 : 1.5}
                        strokeDasharray={isActive ? '6 5' : undefined}
                        className={isActive ? 'nl-dash-flow' : undefined}
                      />

                      {/* Moving glowing pulse orb along the connector */}
                      {!reduced && (
                        <>
                          <circle
                            r={isActive ? 5.5 : 3}
                            fill={isActive ? '#4e88d9' : '#8fb8f5'}
                            fillOpacity={isActive ? 0.35 : 0.25}
                          >
                            <animateMotion
                              dur={isActive ? '1.8s' : `${3.2 + idx * 0.4}s`}
                              repeatCount="indefinite"
                              path={node.path}
                            />
                          </circle>
                          <circle r={isActive ? 3.2 : 1.8} fill={isActive ? '#ffffff' : '#4e88d9'}>
                            <animateMotion
                              dur={isActive ? '1.8s' : `${3.2 + idx * 0.4}s`}
                              repeatCount="indefinite"
                              path={node.path}
                            />
                          </circle>
                        </>
                      )}
                    </g>
                  );
                })}

                {/* Central Core with Breathing Halo */}
                <g transform="translate(320, 220)">
                  <motion.circle
                    r="64"
                    fill="none"
                    stroke="#4e88d9"
                    strokeWidth="1.5"
                    animate={
                      reduced
                        ? undefined
                        : { scale: [0.96, 1.12, 0.96], opacity: [0.45, 0.12, 0.45] }
                    }
                    transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                  />
                  <circle r="54" fill="#eaf2ff" stroke="#4e88d9" strokeWidth="1.6" />
                  <circle r="44" fill="url(#nlCoreFill)" filter="url(#nlSoftShadow)" />
                  <text
                    y="-4"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="11"
                    fontWeight="700"
                    letterSpacing="1.2"
                  >
                    NAVILEARN
                  </text>
                  <text
                    y="11"
                    textAnchor="middle"
                    fill="#a9c9f5"
                    fontSize="8"
                    fontWeight="600"
                    letterSpacing="0.8"
                  >
                    LÕI VẬN HÀNH
                  </text>
                </g>

                {/* 4 Floating Interactive Pillar Nodes */}
                {MAP_NODES.map((node, idx) => {
                  const isActive = activeId === node.id;
                  const floatOffset = idx % 2 === 0 ? -4.5 : 4.5;
                  return (
                    <g key={node.id} transform={`translate(${node.cx}, ${node.cy})`}>
                      <motion.g
                        animate={
                          reduced
                            ? undefined
                            : { y: [0, floatOffset, 0] }
                        }
                        transition={{
                          duration: 3.6 + idx * 0.35,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        whileHover={reduced ? undefined : { scale: 1.05 }}
                        onMouseEnter={() => selectNode(node.id)}
                        onClick={() => selectNode(node.id)}
                        className="cursor-pointer"
                      >
                        {isActive && (
                          <motion.rect
                            x="-75"
                            y="-35"
                            width="150"
                            height="70"
                            rx="16"
                            fill="#4e88d9"
                            initial={false}
                            animate={{ opacity: [0.10, 0.22, 0.10] }}
                            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                          />
                        )}
                        <rect
                          x="-68"
                          y="-28"
                          width="136"
                          height="56"
                          rx="13"
                          fill={isActive ? 'url(#nlNodeActive)' : '#ffffff'}
                          stroke={isActive ? '#4e88d9' : '#dce8fb'}
                          strokeWidth={isActive ? 1.8 : 1.4}
                          filter={isActive ? 'url(#nlBlueShadow)' : 'url(#nlSoftShadow)'}
                        />
                        <text
                          x="-52"
                          y="-6"
                          fill={isActive ? '#dcebff' : '#4e88d9'}
                          fontSize="10"
                          fontWeight="700"
                          letterSpacing="1.5"
                        >
                          {node.code}
                        </text>
                        {/* Live status dot */}
                        <circle
                          cx="48"
                          cy="-10"
                          r="3.5"
                          fill={isActive ? '#52c99a' : '#dce8fb'}
                        />
                        <text
                          x="-52"
                          y="14"
                          fill={isActive ? '#ffffff' : '#172b4d'}
                          fontSize="13"
                          fontWeight="700"
                          letterSpacing="0.8"
                        >
                          {node.label}
                        </text>
                      </motion.g>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Mobile Vertical Knowledge Map */}
            <div className="relative space-y-3 border-l-2 border-[#4e88d9] pl-5 sm:hidden">
              {ECOSYSTEM_BRANCHES.map((branch) => {
                const isActive = activeId === branch.id;
                const Icon = branch.icon;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    onClick={() => selectNode(branch.id)}
                    className={`relative flex w-full items-center justify-between rounded-2xl border p-4 text-left transition-all duration-200 ${
                      isActive
                        ? 'border-[#4e88d9]/40 bg-[var(--surface-card)] shadow-md'
                        : 'border-[var(--border-primary)] bg-[var(--surface-card)]/85 shadow-sm'
                    }`}
                  >
                    <span
                      className={`absolute -left-[27px] h-3 w-3 rounded-full border-2 border-white ${
                        isActive ? 'bg-[#4e88d9]' : 'bg-[#a9c9f5]'
                      }`}
                    />
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-[var(--accent-primary)]">{branch.code}</span>
                      <div>
                        <div className="nl-heading text-sm font-bold text-[var(--text-primary)]">{branch.name}</div>
                        <div className="text-xs text-[var(--text-secondary)]">{branch.viTitle}</div>
                      </div>
                    </div>
                    <Icon className={`h-4 w-4 ${isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-5">
            <motion.div
              key={activeBranch.id}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-5 shadow-md shadow-[var(--shadow-color)] sm:p-6"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-primary)] pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-tertiary)] text-[var(--accent-primary)]">
                    <activeBranch.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold tracking-[0.16em] text-[var(--accent-primary)]">
                      NHÁNH {activeBranch.code} // {activeBranch.name}
                    </div>
                    <h3 className="nl-heading mt-0.5 text-xl font-bold text-[var(--text-primary)]">
                      {activeBranch.viTitle}
                    </h3>
                  </div>
                </div>
              </div>

              <ul className="mt-5 space-y-3">
                {activeBranch.items.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                    <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#4e88d9] text-white">
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 rounded-xl border border-[#4e88d9]/15 bg-[var(--bg-secondary)] px-4 py-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {activeBranch.detailNote}
              </div>

              <div className="mt-5 grid grid-cols-4 gap-1.5 border-t border-[var(--border-primary)] pt-4">
                {ECOSYSTEM_BRANCHES.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => selectNode(b.id)}
                    className={`rounded-lg py-2 text-center text-[11px] font-bold tracking-wider transition-colors duration-200 ${
                      activeId === b.id
                        ? 'bg-[#172b4d] text-white dark:bg-[#4e88d9]'
                        : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--accent-primary)]'
                    }`}
                  >
                    {b.name}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
