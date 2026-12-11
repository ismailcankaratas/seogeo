import Link from 'next/link';

/* Brand primitives, ported from the personal site (Kicker.astro, Button.astro, Icon.astro). */

const PATHS = {
  sparkle: 'M12 3.5c.6 4.4 2.9 6.9 8 8.5-5.1 1.6-7.4 4.1-8 8.5-.6-4.4-2.9-6.9-8-8.5 5.1-1.6 7.4-4.1 8-8.5z',
  window: 'M3.5 5.5h17v13h-17zM3.5 9.5h17M6.5 7.5h.01M9 7.5h.01',
  globe: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM3.5 12h17M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5S14.3 18.1 12 20.5M12 3.5C9.7 5.9 8.6 8.7 8.6 12s1.1 6.1 3.4 8.5',
  phone: 'M8 3.5h8a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1zM11 17.5h2',
  desktop: 'M3.5 5h17v11h-17zM9 20h6M12 16v4',
  bot: 'M7 8.5h10a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6.5a2 2 0 0 1 2-2zM12 8.5V5M12 5h.01M9.5 13h.01M14.5 13h.01M9.5 16h5',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  external: 'M8 16 16 8M9.5 8H16v6.5',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  doc: 'M6.5 3.5h7l4 4v13h-11zM13.5 3.5v4h4M9 12h6M9 15.5h6',
  copy: 'M8.5 8.5h10v11h-10zM5.5 15.5v-11h10',
  plus: 'M12 5v14M5 12h14',
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Section label: blue circle with an asterisk + short text. */
export function Kicker({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={`kicker ${className}`}>
      <span className="kicker-icon" aria-hidden="true">
        <svg viewBox="0 0 16 16" fill="currentColor">
          <rect x="6.7" y="0.5" width="2.6" height="15" rx="1.3" />
          <rect x="6.7" y="0.5" width="2.6" height="15" rx="1.3" transform="rotate(45 8 8)" />
          <rect x="6.7" y="0.5" width="2.6" height="15" rx="1.3" transform="rotate(90 8 8)" />
          <rect x="6.7" y="0.5" width="2.6" height="15" rx="1.3" transform="rotate(135 8 8)" />
        </svg>
      </span>
      {children}
    </p>
  );
}

export const Arrow = () => (
  <span className="btn-arrow" aria-hidden="true">
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M4 10h12M11 5l5 5-5 5" /></svg>
  </span>
);

type BtnStyle = { variant?: 'dark' | 'light'; size?: 'md' | 'sm'; block?: boolean; className?: string };
const btnClass = ({ variant = 'dark', size = 'md', block, className = '' }: BtnStyle) =>
  ['btn', variant === 'light' && 'btn-light', size === 'sm' && 'btn-sm', block && 'btn-block', className].filter(Boolean).join(' ');

/** Pill label + attached black arrow circle, as a link. */
export function BtnLink({ href, label, ...s }: { href: string; label: string } & BtnStyle) {
  return (
    <Link href={href} className={btnClass(s)}>
      <span className="btn-label">{label}</span>
      <Arrow />
    </Link>
  );
}

export { btnClass };

/** Lime highlighter stroke behind text (personal site `.hl`). */
export const Hl = ({ children }: { children: React.ReactNode }) => <span className="hl">{children}</span>;

/** Hand-drawn arrow used next to Caveat notes. */
export function HandArrow({ className = '', flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg className={`hand-arrow ${className}`} viewBox="0 0 64 40" fill="none" aria-hidden="true" focusable="false" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M3 8c14-6 34-4 46 10 3 4 5 9 6 14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M46 27l9 6 3-11" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
