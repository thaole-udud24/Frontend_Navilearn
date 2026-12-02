export interface HeroNodeInfo {
  id: string;
  label: string;
  code: string;
  summary: string;
  metric: string;
}

export const HERO_NODES: HeroNodeInfo[] = [
  {
    id: 'goals',
    label: 'Mục tiêu',
    code: '01 / GOAL',
    summary: 'Thiết lập mục tiêu theo môn học, hạn thi và quỹ thời gian từng ngày trong tuần.',
    metric: '100% bám sát mục tiêu',
  },
  {
    id: 'journey',
    label: 'Lộ trình',
    code: '02 / JOURNEY',
    summary: 'Chia nhỏ theo chặng từ nền tảng đến nâng cao, tự động tái lập khi bạn bận.',
    metric: '3 chế độ khởi tạo',
  },
  {
    id: 'learning',
    label: 'Bài học',
    code: '03 / LEARN',
    summary: 'Kết hợp lý thuyết cô đọng, video hướng dẫn và ví dụ trực quan ngay trong một luồng.',
    metric: 'Lý thuyết + Video + Quiz',
  },
  {
    id: 'practice',
    label: 'Luyện tập',
    code: '04 / PRACTICE',
    summary: 'Flashcard SRS, đề thi thử và Sổ câu sai tự động gom lỗ hổng kiến thức.',
    metric: 'Lọc tự động câu sai',
  },
  {
    id: 'mastery',
    label: 'Làm chủ',
    code: '05 / MASTERY',
    summary: 'Đo độ thuần thục theo 4 tầng thực chất và đề xuất Next Best Action mỗi ngày.',
    metric: '4 tầng năng lực',
  },
];

export interface ChallengeItem {
  num: string;
  title: string;
  problem: string;
  solution: string;
  tag: string;
}

export const CHALLENGES: ChallengeItem[] = [
  {
    num: '01',
    title: 'Học dàn trải, mất phương hướng',
    problem: 'Đọc nhiều tài liệu rời rạc nhưng không biết khái niệm nào là gốc, phần nào phụ thuộc phần nào.',
    solution: 'Bản đồ tri thức (Knowledge Map) phân tầng điều kiện tiên quyết giúp bạn nhìn rõ toàn cảnh.',
    tag: 'Knowledge Map',
  },
  {
    num: '02',
    title: 'Lịch học cứng nhắc dễ đứt gãy',
    problem: 'Chỉ cần lỡ 2–3 buổi vì bận thi hoặc việc cá nhân là cả kế hoạch phía sau đổ vỡ.',
    solution: 'Adaptive Replan tự động sắp xếp lại phần còn lại mà vẫn bảo toàn lịch sử đã hoàn thành.',
    tag: 'Adaptive Replan',
  },
  {
    num: '03',
    title: 'Sai đi sai lại cùng một dạng câu',
    problem: 'Làm xong bài kiểm tra rồi bỏ qua lỗi sai, đến lúc thi thật vẫn vấp đúng chỗ cũ.',
    solution: 'Sổ câu sai tự động ghi nhận mọi câu làm sai và đưa vào chu kỳ ôn lại tới khi khắc phục.',
    tag: 'Wrong-Item Notebook',
  },
  {
    num: '04',
    title: 'Mở máy lên không biết học gì trước',
    problem: 'Mất 20 phút phân vân giữa đọc lại lý thuyết, làm đề hay ôn flashcard.',
    solution: 'Next Best Action tính toán ưu tiên từ hạn thi, mức làm chủ và độ trễ ôn tập để gợi ý đúng 1 việc.',
    tag: 'Next Best Action',
  },
];

export interface EcosystemPillar {
  id: string;
  index: string;
  name: string;
  headline: string;
  description: string;
  highlights: string[];
  badge: string;
}

export const ECOSYSTEM_PILLARS: EcosystemPillar[] = [
  {
    id: 'goals',
    index: '01',
    name: 'Goals',
    headline: 'Đặt mục tiêu đo được, không mơ hồ',
    description:
      'Gắn mục tiêu trực tiếp vào môn học và mốc thời gian thi thật. NaviLearn phân bổ quỹ phút học khả dụng theo từng thứ trong tuần.',
    highlights: ['Chọn môn & ngày thi mục tiêu', 'Cấu hình thời gian rảnh từng ngày', 'Cảnh báo sớm nguy cơ trễ hạn'],
    badge: 'Định hướng',
  },
  {
    id: 'journey',
    index: '02',
    name: 'Journey',
    headline: 'Lộ trình chia chặng rõ ràng, linh hoạt',
    description:
      'Mỗi lộ trình gồm các chặng mở khóa tuần tự theo quan hệ tiên quyết, giữ nhịp học ổn định mà không quá tải.',
    highlights: ['3 cách tạo: Manual, AI, Template', 'Theo dõi Planned / In Progress / Done', 'Tái lập thông minh khi lỡ buổi'],
    badge: 'Điều phối',
  },
  {
    id: 'learning',
    index: '03',
    name: 'Learning',
    headline: 'Không gian học tập liền mạch một điểm chạm',
    description:
      'Đi từ mục tiêu bài học, lý thuyết cô đọng, video minh họa đến kiểm tra nhanh ngay trong cùng một phiên học.',
    highlights: ['Lý thuyết cấu trúc + Video', 'Ghi chú & đánh dấu khái niệm trọng tâm', 'Mini-quiz xác nhận hiểu bài'],
    badge: 'Tiếp thu',
  },
  {
    id: 'practice',
    index: '04',
    name: 'Practice',
    headline: 'Luyện đúng chỗ yếu, nhớ sâu bằng SRS',
    description:
      'Kết hợp ngân hàng trắc nghiệm, bài thi thử tính giờ, Flashcard lặp lại ngắt quãng và Sổ câu sai tự động.',
    highlights: ['Flashcard SRS (Again / Hard / Good / Easy)', 'Thư viện đề thi thử chuẩn cấu trúc', 'Sổ câu sai theo dõi tới khi Đã khắc phục'],
    badge: 'Củng cố',
  },
  {
    id: 'mastery',
    index: '05',
    name: 'Mastery',
    headline: 'Biết chính xác mình đang đứng ở đâu',
    description:
      'Tổng hợp điểm thành thạo từng khái niệm, phát hiện kiến thức sắp rơi rụng và đề xuất hành động tối ưu tiếp theo.',
    highlights: ['4 tầng: Chưa học → Làm chủ', 'Giữ chuỗi ngày học (Learning Streak)', 'Next Best Action cá nhân hóa'],
    badge: 'Làm chủ',
  },
];

export interface JourneyMode {
  id: 'manual' | 'ai' | 'template';
  code: string;
  name: string;
  subtitle: string;
  description: string;
  bestFor: string;
  stages: { title: string; duration: string; status: 'done' | 'active' | 'planned'; note: string }[];
}

export const JOURNEY_MODES: JourneyMode[] = [
  {
    id: 'ai',
    code: '01 / AI-GENERATED',
    name: 'AI kiến tạo lộ trình',
    subtitle: 'Xếp lịch tự động theo hạn thi & quỹ thời gian',
    description: 'Phân rã đồ thị tiên quyết và tự động tái lập (Adaptive Replan) khi bạn lỡ buổi.',
    bestFor: 'Linh hoạt theo lịch bận',
    stages: [
      { title: 'Nền tảng & Đối tượng', duration: '45p', status: 'done', note: 'Quiz 90%' },
      { title: 'Hai nguyên lý cơ bản', duration: '60p', status: 'active', note: 'Hôm nay' },
      { title: 'Ôn tập & Đề tổng hợp', duration: '50p', status: 'planned', note: 'Trước thi 3 ngày' },
    ],
  },
  {
    id: 'template',
    code: '02 / ADMIN TEMPLATE',
    name: 'Lộ trình mẫu chuẩn hóa',
    subtitle: 'Bám sát đề cương & cấu trúc thi học phần',
    description: 'Áp dụng khung lộ trình đã kiểm chứng theo từng môn chỉ với một chạm.',
    bestFor: 'Ôn thi nhanh đúng trọng tâm',
    stages: [
      { title: 'Tổng quan đề cương', duration: '35p', status: 'done', note: 'Đúng tiến độ' },
      { title: '50 câu trắc nghiệm chương 2', duration: '40p', status: 'active', note: 'Chờ làm bài' },
      { title: 'Thi thử tổng hợp', duration: '60p', status: 'planned', note: 'Mở sau chặng 2' },
    ],
  },
  {
    id: 'manual',
    code: '03 / MANUAL',
    name: 'Tự thiết kế chủ động',
    subtitle: 'Tự chọn khái niệm & thời lượng mỗi ngày',
    description: 'Chọn trực tiếp từng điểm yếu từ Bản đồ tri thức để tập trung ôn sâu.',
    bestFor: 'Chủ động 100% nhịp học',
    stages: [
      { title: 'Quy luật Lượng – Chất', duration: '30p', status: 'done', note: 'Trọng tâm' },
      { title: '12 câu trong Sổ câu sai', duration: '25p', status: 'active', note: 'Ưu tiên cao' },
      { title: 'Flashcard SRS cuối tuần', duration: '20p', status: 'planned', note: 'Ngắt quãng' },
    ],
  },
];

export interface MasterySubjectDemo {
  id: string;
  name: string;
  readiness: number;
  streakDays: number;
  tiers: { label: string; count: number; pct: number; color: string }[];
  nbaTitle: string;
  nbaReason: string;
  nbaAction: string;
}

export const MASTERY_DEMOS: MasterySubjectDemo[] = [
  {
    id: 'triet',
    name: 'Triết học Mác – Lênin',
    readiness: 82,
    streakDays: 12,
    tiers: [
      { label: 'Làm chủ', count: 14, pct: 52, color: '#4e88d9' },
      { label: 'Hiểu rõ', count: 7, pct: 26, color: '#52c99a' },
      { label: 'Đang hình thành', count: 4, pct: 15, color: '#f5a477' },
      { label: 'Chưa học', count: 2, pct: 7, color: '#64748b' },
    ],
    nbaTitle: 'Ôn lại: Quy luật phủ định của phủ định',
    nbaReason: 'Điểm thành thạo 54% và có 3 câu sai chưa khắc phục từ lần kiểm tra trước.',
    nbaAction: 'Làm ngay phiên 20 phút',
  },
  {
    id: 'gt1',
    name: 'Giải tích 1',
    readiness: 68,
    streakDays: 9,
    tiers: [
      { label: 'Làm chủ', count: 9, pct: 36, color: '#4e88d9' },
      { label: 'Hiểu rõ', count: 8, pct: 32, color: '#52c99a' },
      { label: 'Đang hình thành', count: 5, pct: 20, color: '#f5a477' },
      { label: 'Chưa học', count: 3, pct: 12, color: '#64748b' },
    ],
    nbaTitle: 'Luyện tập: Đạo hàm hàm hợp & Vi phân',
    nbaReason: 'Là điều kiện tiên quyết cho chặng Khảo sát hàm số sắp tới hạn.',
    nbaAction: 'Luyện 15 câu trọng tâm',
  },
  {
    id: 'ctdl',
    name: 'Cấu trúc dữ liệu & Giải thuật',
    readiness: 91,
    streakDays: 19,
    tiers: [
      { label: 'Làm chủ', count: 18, pct: 69, color: '#4e88d9' },
      { label: 'Hiểu rõ', count: 5, pct: 19, color: '#52c99a' },
      { label: 'Đang hình thành', count: 2, pct: 8, color: '#f5a477' },
      { label: 'Chưa học', count: 1, pct: 4, color: '#64748b' },
    ],
    nbaTitle: 'Thi thử tổng hợp: Cây cân bằng & Đồ thị',
    nbaReason: 'Bạn đã đạt ngưỡng sẵn sàng 91% — đủ điều kiện làm đề mô phỏng 60 phút.',
    nbaAction: 'Bắt đầu đề thi thử',
  },
];
