import { FadeUp, LineReveal, StaggerGrid, StaggerItem } from './MotionPrimitives';

// ============================================================================
// SECTION 02: THE PROBLEM (1 BÊN TIÊU ĐỀ + ĐỒ HỌA PHÂN MẢNH / 1 BÊN 4 VẤN ĐỀ)
// ============================================================================

export function ProblemSection() {
  const problems = [
    {
      num: '01',
      lead: 'Học nhiều',
      body: 'nhưng không biết mình thực sự hiểu đến đâu.',
      tag: 'Thiếu bằng chứng làm chủ',
    },
    {
      num: '02',
      lead: 'Có nhiều tài liệu',
      body: 'nhưng không biết bắt đầu từ đâu.',
      tag: 'Quá tải đề cương & slide',
    },
    {
      num: '03',
      lead: 'Thiếu một lộ trình',
      body: 'học tập có định hướng và quỹ thời gian thực tế.',
      tag: 'Học dàn trải không trọng tâm',
    },
    {
      num: '04',
      lead: 'Làm sai',
      body: 'nhưng không biết mình đang yếu kiến thức nào.',
      tag: 'Lặp lại cùng một lỗ hổng',
    },
  ];

  return (
    <section id="problem" className="bg-white py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-start gap-10 md:grid-cols-12 md:gap-12">
          <div className="md:col-span-5">
            <FadeUp>
              <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.18em] text-[#4e88d9]">
                <span className="h-px w-8 bg-[#4e88d9]" />
                <span>02 // VẤN ĐỀ THƯỜNG GẶP</span>
              </div>
            </FadeUp>

            <h2 className="nl-heading mt-4 text-[clamp(24px,3.2vw,36px)] font-bold leading-[1.15] text-[#172b4d]">
              <LineReveal delay={0.05}>Bạn học.</LineReveal>
              <LineReveal delay={0.12}>Bạn luyện tập.</LineReveal>
              <LineReveal delay={0.19} className="mt-1.5 text-[#4e88d9]">
                Nhưng bạn có biết mình đã làm chủ được gì chưa?
              </LineReveal>
            </h2>

            <FadeUp delay={0.22}>
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-[#172b4d]/68">
                Hoàn thành một bài giảng không đồng nghĩa với việc bạn đã làm chủ khái niệm đó. Kiến thức rời rạc dễ biến mất ngay trước kỳ thi.
              </p>
            </FadeUp>

            {/* Đồ họa đường nét hình học minh họa kiến thức rời rạc đang tìm điểm kết nối */}
            <FadeUp delay={0.28}>
              <div className="mt-8 rounded-2xl border border-[#172b4d]/8 bg-[#f7f9fc] p-5 shadow-sm transition-shadow duration-200 hover:shadow-md">
                <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-[#172b4d]/45">
                  <span>KIẾN THỨC RỜI RẠC</span>
                  <span>CHƯA CÓ HƯỚNG ĐI RÕ RÀNG</span>
                </div>
                <svg viewBox="0 0 360 110" className="h-auto w-full" aria-hidden="true">
                  <line x1="36" y1="74" x2="112" y2="34" stroke="#a9c9f5" strokeWidth="1.2" strokeDasharray="4 5" />
                  <line
                    x1="112"
                    y1="34"
                    x2="210"
                    y2="82"
                    stroke="#172b4d"
                    strokeOpacity="0.18"
                    strokeWidth="1.2"
                    strokeDasharray="3 6"
                  />
                  <line
                    x1="210"
                    y1="82"
                    x2="314"
                    y2="36"
                    stroke="#4e88d9"
                    strokeOpacity="0.55"
                    strokeWidth="1.4"
                    className="nl-dash-flow"
                  />

                  <circle cx="36" cy="74" r="6" fill="#172b4d" />
                  <rect x="105" y="27" width="14" height="14" fill="#ffffff" stroke="#4e88d9" strokeWidth="1.5" />
                  <circle cx="210" cy="82" r="7" fill="#eaf2ff" stroke="#4e88d9" strokeWidth="1.5" />
                  <polygon points="314,26 324,36 314,46 304,36" fill="#4e88d9" />

                  <text x="36" y="96" textAnchor="middle" fill="#172b4d" fillOpacity="0.55" fontSize="9" fontWeight="600">
                    Slide
                  </text>
                  <text x="112" y="18" textAnchor="middle" fill="#172b4d" fillOpacity="0.55" fontSize="9" fontWeight="600">
                    Ghi chú
                  </text>
                  <text x="210" y="102" textAnchor="middle" fill="#172b4d" fillOpacity="0.55" fontSize="9" fontWeight="600">
                    Kiểm tra?
                  </text>
                  <text x="314" y="62" textAnchor="middle" fill="#4e88d9" fontSize="9" fontWeight="700">
                    Làm chủ?
                  </text>
                </svg>
              </div>
            </FadeUp>
          </div>

          <StaggerGrid className="border-t border-[#172b4d]/8 md:col-span-7">
            {problems.map((item) => (
              <StaggerItem key={item.num}>
                <div className="group flex flex-col justify-between gap-3 border-b border-[#172b4d]/8 px-2 py-6 transition-colors duration-200 hover:bg-[#f7f9fc]/70 sm:flex-row sm:items-baseline sm:py-8">
                  <div className="flex items-baseline gap-4">
                    <span className="nl-heading shrink-0 text-sm font-bold text-[#4e88d9] transition-transform duration-200 group-hover:translate-x-0.5">
                      {item.num}
                    </span>
                    <p className="nl-heading text-lg font-semibold leading-snug text-[#172b4d] sm:text-xl lg:text-2xl">
                      <span className="rounded-md bg-[#eaf2ff] px-1.5 py-0.5 text-[#4e88d9]">{item.lead}</span>{' '}
                      {item.body}
                    </p>
                  </div>

                  <span className="shrink-0 self-start rounded-full border border-[#172b4d]/10 bg-[#f7f9fc] px-3 py-1 text-[11px] font-medium text-[#172b4d]/70 transition-colors duration-200 group-hover:border-[#4e88d9]/30 group-hover:bg-white sm:self-center">
                    {item.tag}
                  </span>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </div>
    </section>
  );
}
