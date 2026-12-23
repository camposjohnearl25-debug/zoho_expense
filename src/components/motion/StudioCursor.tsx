import { useEffect, useRef, useState } from 'react';

interface StudioCursorProps {
  enabled: boolean;
}

export function StudioCursor({ enabled }: StudioCursorProps) {
  const dotRef = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: -100, y: -100 });
  const target = useRef({ x: -100, y: -100 });
  const [hovering, setHovering] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const canHover = typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!enabled || !canHover || reduced) {
      document.body.classList.remove('studio-cursor-active');
      return;
    }

    document.body.classList.add('studio-cursor-active');
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      target.current = { x: e.clientX, y: e.clientY };
      if (!visible) setVisible(true);
      const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      const interactive = Boolean(el?.closest('a, button, [role="button"], [data-cursor="expand"]'));
      setHovering(interactive);
    };

    const onLeave = () => setVisible(false);

    const tick = () => {
      pos.current.x += (target.current.x - pos.current.x) * 0.16;
      pos.current.y += (target.current.y - pos.current.y) * 0.16;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${pos.current.x - 16}px, ${pos.current.y - 16}px, 0) scale(${hovering ? 2.5 : 1})`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      document.body.classList.remove('studio-cursor-active');
    };
  }, [enabled, hovering, visible]);

  if (!enabled) return null;

  return (
    <div
      ref={dotRef}
      aria-hidden="true"
      className="fixed left-0 top-0 z-[9999] h-8 w-8 rounded-full border border-black bg-white pointer-events-none hidden md:block"
      style={{
        mixBlendMode: 'difference',
        opacity: visible ? 1 : 0,
        transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    />
  );
}
