'use client';
import { useState } from 'react';
import { Arrow, btnClass } from './ui';

/** Copies text (relative paths become absolute). `arrow` renders the brand pill + arrow circle. */
export function CopyButton({ text, label, done, arrow = false, variant = 'dark', size = 'md' }: {
  text: string; label: string; done: string; arrow?: boolean; variant?: 'dark' | 'light'; size?: 'md' | 'sm';
}) {
  const [ok, setOk] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text.startsWith('/') ? location.origin + text : text); setOk(true); setTimeout(() => setOk(false), 1800); } catch { /* clipboard blocked */ }
  };
  if (!arrow) {
    return <button type="button" className={`chip-btn${ok ? ' is-done' : ''}`} onClick={copy}><span aria-live="polite">{ok ? done : label}</span></button>;
  }
  return (
    <button type="button" className={btnClass({ variant, size })} onClick={copy}>
      <span className="btn-label" aria-live="polite">{ok ? done : label}</span>
      <Arrow />
    </button>
  );
}
