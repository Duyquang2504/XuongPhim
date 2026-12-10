import Link from 'next/link';

export function ServerPicker({ options, selected }: { options: { id: number; name: string; count: number; href: string }[]; selected: number }) {
  if (!options.length) return null;
  return <div className="server-picker">
    <span className="playback-control-label"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="3" y="3" width="18" height="7" rx="1.5" /><rect x="3" y="14" width="18" height="7" rx="1.5" /><path d="M6 6.5h2m-2 11h2" /></svg>Máy chủ</span>
    <div className="server-options" role="group" aria-label="Máy chủ">{options.map(option => <Link key={option.id} className={`server-choice${option.id === selected ? ' is-selected' : ''}`} href={option.href} scroll={false} prefetch={false} aria-current={option.id === selected ? 'true' : undefined}>
      <span className="server-choice-indicator" aria-hidden="true">{option.id === selected ? '✓' : ''}</span>
      <span>{option.name}</span><span className="server-episode-count">{option.count}<span className="sr-only"> tập</span></span>
    </Link>)}</div>
  </div>;
}
