import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import '@/styles/ai-answer.css';

type AiAnswerProps = {
  text: string;
  className?: string;
};

/** Render model output as text-based Markdown; raw HTML is never interpreted. */
export function AiAnswer({ text, className = '' }: AiAnswerProps) {
  return (
    <div className={`ai-answer min-w-0 break-words leading-relaxed ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
