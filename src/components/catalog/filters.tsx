"use client";
import { usePathname, useRouter } from 'next/navigation';
import { useId, useState } from 'react';
type FilterOptions = Record<'danh-sach' | 'the-loai' | 'quoc-gia', ReadonlyArray<readonly [string, string]>>;
const labels = [['danh-sach', 'Danh mục'], ['the-loai', 'Thể loại'], ['quoc-gia', 'Quốc gia']] as const;
export function Filters({ options }: { options: FilterOptions }) {
  const pathname = usePathname(), router = useRouter();
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="catalog-filters">
    <button type="button" className="btn filter-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>{open ? 'Đóng bộ lọc' : 'Bộ lọc'}</button>
    <div id={id} className={`filters${open ? ' is-open' : ''}`}>
      {labels.map(([path, label]) => (
        <select
          key={path}
          aria-label={`Duyệt theo ${label.toLowerCase()}`}
          value={pathname.startsWith('/' + path + '/') ? pathname.split('/')[2] : ''}
          onChange={event => {
            if (event.target.value) router.push(`/${path}/${event.target.value}`);
          }}
        >
          <option value="">{label}</option>
          {options[path].map(([slug, title]) => <option key={slug} value={slug}>{title}</option>)}
        </select>
      ))}
    </div>
    </div>
  );
}
