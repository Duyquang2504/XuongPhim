import Link from 'next/link';
import { Brand } from './brand';
export function Footer() {
  return <footer><div><Link className="logo" href="/" aria-label="XưởngPhim — trang chủ"><Brand /></Link><div>Một bộ phim, một thế giới.</div></div><div>Dữ liệu phim: KKPhim<br />Phim yêu thích được lưu trên trình duyệt của bạn.</div></footer>;
}
