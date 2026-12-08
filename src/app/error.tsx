"use client";
import Link from 'next/link';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="notice" role="alert">
      <div className="eyebrow">Kết nối tạm gián đoạn</div>
      <h2>Chưa tải được phim</h2>
      <p>Nguồn phim hiện chưa phản hồi hoặc dữ liệu không hợp lệ. Vui lòng thử lại sau.</p>
      <button className="btn primary" onClick={reset}>Thử lại</button>
      <Link className="btn" href="/yeu-thich">Phim đã lưu</Link>
    </div>
  );
}
