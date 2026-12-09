'use client';

import { useAccount } from '@/components/account/account-provider';
import { ContinueWatching } from './continue-watching';

export function WatchingPage() {
  const { user, ready } = useAccount();
  return <>
    <div className="eyebrow">Góc của bạn</div>
    <h1 className="page-title">Phim đang xem</h1>
    {!ready ? <p role="status">Đang tải tài khoản…</p> : user ? <ContinueWatching /> : <div className="notice"><h2>Đăng nhập để xem lịch sử</h2><p>Dùng nút Đăng nhập Google trên thanh đầu trang để mở danh sách phim đang xem của bạn.</p></div>}
  </>;
}
