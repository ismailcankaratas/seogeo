'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import type { Dict, Lang } from '@/lib/i18n';
import { trText, trTitle } from '@/lib/checks-tr';
import { Arrow, HandArrow, Icon } from './ui';

interface Row { id: string; group: string; title: string; status: 'pass' | 'warn' | 'fail' | 'info'; summary: string }

export function AuditForm({ t, lang }: { t: Dict; lang: Lang }) {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [device, setDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle');
  const [rows, setRows] = useState<Row[]>([]);
  const [prog, setProg] = useState({ done: 0, total: 0 });
  const [queued, setQueued] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  const fail = (key: string, rate?: { scope?: string; retryAfterSec?: number }) => {
    const min = String(Math.max(1, Math.ceil((rate?.retryAfterSec ?? 60) / 60)));
    const rateMsg = (rate?.scope === 'host' ? t.errHostLimit : rate?.scope === 'global' ? t.errGlobalLimit : rate?.retryAfterSec ? t.errRateIn : t.errRate).replace('{min}', min);
    setErr(key === 'invalid' ? t.errInvalid : key === 'private' ? t.errPrivate : key === 'rate' ? rateMsg : key === 'optout' ? t.errOptOut : key === 'audits_disabled' ? t.errDisabled : key === 'busy' ? t.errBusy : t.errGeneric);
    setPhase('idle'); setQueued(null);
  };

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (phase === 'running' || !url.trim()) return;
    setErr(null); setQueued(null); setRows([]); setProg({ done: 0, total: 0 }); setPhase('running');
    abort.current = new AbortController();
    try {
      const res = await fetch('/api/audit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url, device }), signal: abort.current.signal });
      if (!res.ok || !res.body) { const j = (await res.json().catch(() => ({}))) as { error?: string; scope?: string; retryAfterSec?: number }; return fail(j.error ?? 'generic', j); }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      let finished = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i: number;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const block = buf.slice(0, i); buf = buf.slice(i + 2);
          const event = /^event: (.+)$/m.exec(block)?.[1];
          const data = JSON.parse(/^data: (.+)$/m.exec(block)?.[1] ?? 'null');
          if (event === 'queued') setQueued(data.position);
          else if (event === 'started') setQueued(null);
          else if (event === 'context') setProg({ done: 0, total: data.total });
          else if (event === 'check') { setRows((r) => [data as Row, ...r]); setProg({ done: data.done, total: data.total }); }
          else if (event === 'done') { finished = true; setPhase('done'); router.push(`/r/${data.id}?lang=${lang}`); }
          else if (event === 'error') { return fail(data?.code === 'busy' || data?.code === 'private' ? data.code : 'generic'); }
        }
      }
      if (!finished) fail('generic');
    } catch (x) {
      if ((x as Error).name !== 'AbortError') fail('generic');
    }
  }

  const running = phase !== 'idle';
  const pct = prog.total ? Math.round((prog.done / prog.total) * 100) : 0;
  const label: Record<Row['status'], string> = { pass: t.s_pass, warn: t.s_warn, fail: t.s_fail, info: t.s_info };

  return (
    <>
      <form className="form" onSubmit={start} aria-busy={running}>
        <label className="sr-only" htmlFor="url">{t.urlLabel}</label>
        <div className="urlbar">
          <span className="urlbar-icon" aria-hidden="true"><Icon name="globe" size={20} /></span>
          <input id="url" name="url" type="text" inputMode="url" autoComplete="url" autoCapitalize="off" spellCheck={false} placeholder={t.urlPlaceholder}
            value={url} onChange={(e) => setUrl(e.target.value)} disabled={running} required aria-invalid={err ? true : undefined} aria-describedby={err ? 'err' : undefined} />
          <button className="btn btn-ink urlbar-go" type="submit" disabled={running}>
            <span className="btn-label">{running ? t.analyzing : t.analyze}</span>
            <Arrow />
          </button>
        </div>
        <div className="form-row">
          <fieldset className="seg" disabled={running}>
            <legend className="sr-only">{t.device}</legend>
            {(['mobile', 'desktop'] as const).map((d) => (
              <label key={d}>
                <input type="radio" name="device" value={d} checked={device === d} onChange={() => setDevice(d)} />
                <Icon name={d === 'mobile' ? 'phone' : 'desktop'} size={16} />
                {d === 'mobile' ? t.mobile : t.desktop}
              </label>
            ))}
          </fieldset>
          <p className="hand hand-note" aria-hidden="true"><HandArrow flip />{t.handUrl}</p>
        </div>
        {err && <p id="err" className="err" role="alert"><Icon name="x" size={16} />{err}</p>}
      </form>

      {running && (
        <section className="live card" aria-label={t.liveTitle}>
          <div className="live-head">
            <p className="kicker-sm"><span className="dot-live" aria-hidden="true" />{t.liveTitle}</p>
            <p className="live-count" aria-live="polite">{queued !== null ? `${t.queued} · ${queued}` : prog.total ? `${prog.done}/${prog.total} ${t.checksDone}` : t.fetching}{phase === 'done' ? ` · ${t.openReport}` : ''}</p>
          </div>
          <div className="track" role="progressbar" aria-label={t.liveTitle} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${Math.max(pct, 3)}%` }} /></div>
          <ul className="ledger">
            {rows.map((r) => (
              <li key={r.id}>
                <span className={`chip ${r.status}`}>{label[r.status]}</span>
                <span className="ledger-text"><span className="t">{trTitle(lang, r.id, r.title)}</span><span className="s">{trText(lang, r.summary)}</span></span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
