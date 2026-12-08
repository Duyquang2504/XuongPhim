import Link from 'next/link';
export function Notice({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="notice"><h2>{title}</h2>{children}<Link className="btn primary" href="/">Khám phá phim</Link></div>;
}
