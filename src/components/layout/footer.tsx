import Link from 'next/link';
import { Brand } from './brand';
export function Footer() {
  const groups = [
    { title:'Khám phá', links:[['/danh-sach/phim-le', 'Phim lẻ'], ['/danh-sach/phim-bo', 'Phim bộ'], ['/danh-sach/hoat-hinh', 'Hoạt hình'], ['/danh-sach/bom-tan-au-my', 'Bom tấn Âu Mỹ']] },
    { title:'Theo cảm hứng', links:[['/the-loai/hanh-dong', 'Hành động'], ['/the-loai/tinh-cam', 'Tình cảm'], ['/the-loai/hai-huoc', 'Hài hước'], ['/the-loai/khoa-hoc', 'Khoa học viễn tưởng']] },
    { title:'Góc của bạn', links:[['/dang-xem', 'Tiếp tục xem'], ['/yeu-thich', 'Phim yêu thích'], ['/', 'Về trang chủ']] },
  ];
  return <footer className="site-footer">
    <div className="footer-main">
      <div className="footer-brand">
        <Link className="logo" href="/" aria-label="XưởngPhim — trang chủ"><Brand /></Link>
        <p className="footer-tagline">Một bộ phim, một thế giới.</p>
        <p>Khám phá những câu chuyện mới, tìm lại bộ phim yêu thích và tận hưởng thời gian của riêng bạn.</p>
      </div>
      {groups.map(group => <nav className="footer-links" key={group.title} aria-label={group.title + ' ở chân trang'}>
        <h2>{group.title}</h2>
        {group.links.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
      </nav>)}
    </div>
    <div className="footer-bottom"><span>XưởngPhim · Không gian điện ảnh</span><span>Một khoảng nghỉ cho những câu chuyện hay.</span></div>
  </footer>;
}
