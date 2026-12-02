import { useState } from 'react';
import { BookOpen, CheckCircle2, FileWarning, Play, RotateCw, Sparkles, Target } from 'lucide-react';
import { EditorialHeader, RevealBlock } from './SectionTransitions';

export function ExperienceSection() {
  const [flipped, setFlipped] = useState(false);
  const [srsChoice, setSrsChoice] = useState<string>('Good');

  return (
    <section id="experience" className="relative bg-[#f4f8ff] py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealBlock>
          <EditorialHeader
            index="04"
            eyebrow="LEARNING EXPERIENCE"
            title="Học, luyện và sửa lỗi sai trong một không gian"
            subtitle="Lý thuyết, video, bài tập, flashcard SRS và sổ câu sai liên kết trực tiếp theo từng khái niệm."
          />
        </RevealBlock>

        {/* Compact Visual-First Bento Grid */}
        <div className="mt-10 grid gap-5 lg:grid-cols-12">
          {/* Card 1: Theory + Video + Mini Quiz (Span 7) */}
          <RevealBlock className="lg:col-span-7">
            <div className="flex h-full flex-col justify-between rounded-[26px] border border-[#dce8fb] bg-white p-6 shadow-[0_14px_36px_rgba(23,43,77,0.05)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#eaf2ff] px-3 py-1 text-xs font-bold text-[#4e88d9]">
                  <BookOpen className="h-3.5 w-3.5" />
                  LÝ THUYẾT · VIDEO · BÀI TẬP
                </span>
                <span className="font-mono text-xs text-[#6b7a99]">3 bước / 1 phiên học</span>
              </div>

              <h3 className="mt-3 font-['Space_Grotesk',sans-serif] text-xl font-bold text-[#172b4d]">
                Phiên học trực quan: Hiểu → Xem → Kiểm tra nhanh
              </h3>

              {/* Visual Mockup */}
              <div className="mt-5 grid gap-3.5 rounded-2xl border border-[#e3ecfb] bg-[#f7f9fc] p-3.5 sm:grid-cols-5">
                <div className="flex flex-col justify-between rounded-xl bg-gradient-to-br from-[#172b4d] to-[#2c4e86] p-4 text-white sm:col-span-3">
                  <div className="flex items-center justify-between text-[11px] text-[#a9c9f5]">
                    <span>Video bài giảng</span>
                    <span>08:42</span>
                  </div>
                  <div className="my-4 flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#4e88d9] text-white shadow-[0_0_20px_rgba(78,136,217,0.6)]">
                      <Play className="h-4 w-4 fill-current" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">Bước nhảy &amp; Điểm nút</p>
                      <p className="text-xs text-[#c9dcf7]">Chương 2 · Lượng – Chất</p>
                    </div>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                    <div className="h-full w-2/3 rounded-full bg-[#8fb8f5]" />
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-2 rounded-xl border border-[#e3ecfb] bg-white p-3.5 sm:col-span-2">
                  <span className="text-[11px] font-bold tracking-wider text-[#4e88d9] uppercase">Mini Quiz</span>
                  <p className="text-xs font-semibold leading-snug text-[#172b4d]">
                    Điều kiện để lượng đổi dẫn tới chất đổi?
                  </p>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1c7a5c]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Đạt ≥ 70% mở chặng
                  </div>
                </div>
              </div>
            </div>
          </RevealBlock>

          {/* Card 2: Interactive Flashcard SRS (Span 5) */}
          <RevealBlock delay={0.06} className="lg:col-span-5">
            <div className="flex h-full flex-col justify-between rounded-[26px] border border-[#dce8fb] bg-white p-6 shadow-[0_14px_36px_rgba(23,43,77,0.05)]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#fff3ea] px-3 py-1 text-xs font-bold text-[#c2632b]">
                  <Sparkles className="h-3.5 w-3.5" />
                  FLASHCARD SRS
                </span>
                <span className="text-xs font-medium text-[#6b7a99]">Bấm thẻ để lật</span>
              </div>

              <button
                type="button"
                onClick={() => setFlipped((v) => !v)}
                className="group my-4 flex min-h-[132px] w-full flex-col justify-between rounded-2xl border border-[#dce8fb] bg-gradient-to-br from-[#eaf2ff] via-white to-[#f4f8ff] p-4 text-left transition hover:border-[#4e88d9]"
              >
                <div className="flex w-full items-center justify-between text-[11px] font-bold text-[#4e88d9]">
                  <span>{flipped ? 'ĐÁP ÁN' : 'KHÁI NIỆM'}</span>
                  <RotateCw className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-90" />
                </div>
                <p className="font-['Space_Grotesk',sans-serif] text-base font-bold leading-snug text-[#172b4d]">
                  {flipped
                    ? 'Khoảng giới hạn lượng đổi chưa làm chất đổi căn bản.'
                    : 'Phạm trù “Độ” trong quy luật Lượng – Chất?'}
                </p>
                <span className="text-[11px] text-[#6b7a99]">Mức nhớ đang chọn: {srsChoice}</span>
              </button>

              <div className="grid grid-cols-4 gap-2">
                {['Again', 'Hard', 'Good', 'Easy'].map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setSrsChoice(label)}
                    className={`rounded-xl border px-2 py-2 text-center text-xs font-semibold transition ${
                      srsChoice === label
                        ? 'border-[#172b4d] bg-[#172b4d] text-white'
                        : 'border-[#e3ecfb] bg-[#f7f9fc] text-[#4c6188] hover:border-[#4e88d9]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </RevealBlock>

          {/* Card 3: Practice & Exam Simulation (Span 5) */}
          <RevealBlock delay={0.1} className="lg:col-span-5">
            <div className="flex h-full flex-col justify-between rounded-[26px] border border-[#dce8fb] bg-white p-6 shadow-[0_14px_36px_rgba(23,43,77,0.05)]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#bdeedc]/60 px-3 py-1 text-xs font-bold text-[#1c7a5c]">
                  <Target className="h-3.5 w-3.5" />
                  LUYỆN TẬP &amp; THI THỬ
                </span>
                <span className="text-xs text-[#6b7a99]">Xem giải thích ngay</span>
              </div>

              <h3 className="mt-3 font-['Space_Grotesk',sans-serif] text-lg font-bold text-[#172b4d]">
                Trắc nghiệm nhanh &amp; Đề thi mô phỏng
              </h3>

              <div className="mt-4 flex flex-col gap-2.5">
                {[
                  { name: 'Trắc nghiệm — Chương 2', meta: '40 câu · Tự do', score: '86%' },
                  { name: 'Đề thi thử giữa kỳ', meta: '50 câu · 45 phút', score: 'Mới' },
                ].map((row) => (
                  <div
                    key={row.name}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#e3ecfb] bg-[#f7f9fc] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#172b4d]">{row.name}</p>
                      <p className="text-xs text-[#6b7a99]">{row.meta}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#eaf2ff] px-2.5 py-0.5 text-xs font-bold text-[#4e88d9]">
                      {row.score}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </RevealBlock>

          {/* Card 4: Wrong-Item Notebook (Span 7) */}
          <RevealBlock delay={0.14} className="lg:col-span-7">
            <div className="flex h-full flex-col justify-between rounded-[26px] border border-[#dce8fb] bg-white p-6 shadow-[0_14px_36px_rgba(23,43,77,0.05)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#fee2e2] px-3 py-1 text-xs font-bold text-[#b91c1c]">
                  <FileWarning className="h-3.5 w-3.5" />
                  SỔ CÂU SAI TỰ ĐỘNG
                </span>
                <span className="text-xs text-[#6b7a99]">Tự lưu câu sai · Ôn tới khi Đã khắc phục</span>
              </div>

              <h3 className="mt-3 font-['Space_Grotesk',sans-serif] text-lg font-bold text-[#172b4d]">
                Khoanh vùng &amp; xử lý dứt điểm câu hay sai
              </h3>

              <div className="mt-4 overflow-hidden rounded-xl border border-[#e3ecfb]">
                <div className="grid grid-cols-12 bg-[#f4f8ff] px-4 py-2 text-[11px] font-bold text-[#4c6188]">
                  <span className="col-span-7">Câu hỏi</span>
                  <span className="col-span-2 text-center">Sai</span>
                  <span className="col-span-3 text-right">Trạng thái</span>
                </div>
                {[
                  { q: 'Vấn đề cơ bản của triết học?', times: 3, status: 'Chưa khắc phục', done: false },
                  { q: 'Phân biệt chất và thuộc tính?', times: 1, status: 'Đã khắc phục', done: true },
                ].map((item) => (
                  <div
                    key={item.q}
                    className="grid grid-cols-12 items-center border-t border-[#e3ecfb] bg-white px-4 py-2.5 text-xs sm:text-sm"
                  >
                    <span className="col-span-7 truncate pr-2 font-medium text-[#172b4d]">{item.q}</span>
                    <span className="col-span-2 text-center font-bold text-[#dc2626]">{item.times}</span>
                    <span className="col-span-3 text-right">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          item.done ? 'bg-[#bdeedc]/70 text-[#1c7a5c]' : 'bg-[#fee2e2] text-[#b91c1c]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </RevealBlock>
        </div>
      </div>
    </section>
  );
}
