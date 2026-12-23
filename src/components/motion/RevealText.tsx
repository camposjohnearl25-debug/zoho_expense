import { cn } from '@/src/lib/cn';

interface RevealTextProps {
  text: string;
  mode?: 'word' | 'letter';
  className?: string;
  delayStart?: number;
  stagger?: number;
}

export function RevealText({
  text,
  mode = 'word',
  className,
  delayStart = 0,
  stagger = mode === 'letter' ? 28 : 45,
}: RevealTextProps) {
  const parts = mode === 'letter' ? text.split('') : text.split(' ');
  return (
    <span className={cn('inline-flex flex-wrap', mode === 'letter' ? 'gap-0' : 'gap-x-[0.26em]', className)}>
      {parts.map((part, i) => (
        <span key={`${part}-${i}`} className="inline-block overflow-hidden align-bottom pb-[0.06em] -mb-[0.06em]">
          <span
            className="inline-block animate-reveal opacity-0"
            style={{ animationDelay: `${delayStart + i * stagger}ms` }}
          >
            {part === ' ' ? '\u00A0' : part}
          </span>
        </span>
      ))}
    </span>
  );
}
