# Bật đăng nhập và tiếp tục xem

Website vẫn chạy khi chưa cấu hình Supabase. Để bật tính năng thật, làm các bước dưới đây.

## 1. Tạo Supabase

Tạo project Free tại https://supabase.com/dashboard (chọn Singapore nếu có). Lưu mật khẩu database riêng; ứng dụng không cần mật khẩu này.

Mở SQL Editor, dán toàn bộ `supabase/migrations/001_watch_progress.sql` rồi Run một lần. Script bật Row Level Security: người dùng chỉ đọc/ghi lịch sử của chính họ; khách không có quyền truy cập.

## 2. Bật Google

Trong Supabase > Authentication > Sign In / Providers > Google, lấy Callback URL (dạng `https://PROJECT.supabase.co/auth/v1/callback`).

Trong https://console.cloud.google.com/ tạo/chọn project, vào Google Auth Platform:

1. Cấu hình Branding và Audience (External), thông tin liên hệ; chỉ dùng quyền cơ bản email/profile/openid.
2. Tạo OAuth Client loại Web application. Authorized JavaScript origins: địa chỉ production Vercel của bạn và `http://localhost:3000` nếu chạy local.
3. Authorized redirect URIs: **Callback URL của Supabase** ở trên.
4. Dán Client ID và Client Secret vào provider Google trong Supabase rồi bật provider. Client Secret chỉ điền trong Supabase, không đưa vào code hoặc biến NEXT_PUBLIC.
5. Khi Google còn ở chế độ Testing, thêm email của bạn và bạn bè vào Test users. Chuyển sang In production để mọi người đăng nhập (làm theo yêu cầu Google hiển thị nếu có).

Trong Supabase > Authentication > URL Configuration:

- Site URL: `https://TEN-WEBSITE.vercel.app`
- Redirect URLs: `https://TEN-WEBSITE.vercel.app/auth/callback` và `http://localhost:3000/auth/callback`.
- Nếu đổi domain hoặc thử preview deployment, thêm chính xác callback URL của domain đó.

## 3. Cấu hình Vercel

Trong Supabase > Project Settings > API / API Keys, lấy Project URL và publishable key. Trong Vercel > Project > Settings > Environment Variables thêm:

```env
NEXT_PUBLIC_SUPABASE_URL=https://PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Chọn môi trường Production (và Preview nếu cần), sau đó deploy code mới / Redeploy. Next.js đưa biến NEXT_PUBLIC vào bundle lúc build nên phải build lại sau khi thêm hoặc sửa biến.

Để chạy local, điền hai giá trị này vào `.env.local`, rồi `npm run dev`.

Không dùng secret key hay service_role key. Hai giá trị public ở trên được thiết kế dùng trong trình duyệt; quyền truy cập do Supabase Auth và RLS kiểm soát. Không cần cấu hình SMTP.

## 4. Kiểm tra thật

### Khi local đăng nhập được nhưng production không được

Với domain hiện tại, trong **Authentication → URL Configuration** đặt:

- Site URL: `https://xuongphimreal.vercel.app`
- Redirect URLs: thêm chính xác `https://xuongphimreal.vercel.app/auth/callback` và giữ callback localhost đang dùng.

Nếu sau khi chọn Google, URL trở thành `https://xuongphimreal.vercel.app/?code=...`, mã đã quay về trang chủ thay vì callback. Ứng dụng có xử lý dự phòng để chuyển mã sang `/auth/callback` cùng domain và hoàn tất PKCE. Vẫn cần cấu hình Redirect URLs đúng, đặc biệt khi dùng preview hoặc domain khác: mã xác minh được lưu theo origin và không chuyển được giữa localhost, preview và production.

Trong Google Cloud, Authorized redirect URI là callback **Supabase** (`https://PROJECT.supabase.co/auth/v1/callback`), còn `/auth/callback` của website nằm trong danh sách Redirect URLs **Supabase**. Nếu Google hiện `redirect_uri_mismatch`, kiểm tra URI ở Google Cloud; nếu `access_denied` khi ứng dụng còn Testing, kiểm tra Test users.

Sau khi đổi biến `NEXT_PUBLIC_SUPABASE_URL` hoặc `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` trên Vercel, cần Redeploy. Các biến này được đưa vào mã JavaScript lúc build. Không gửi mã `code`, token hoặc client secret khi báo lỗi.

1. Đăng nhập Google trên domain production, kiểm tra tên tài khoản và nút Đăng xuất.
2. Mở phim có HLS, phát tới khoảng 04:50 rồi tạm dừng. Về trang chủ: mục Tiếp tục xem phải hiện phim/tập và thời gian.
3. Mở lại phim: trình phát nhảy tới thời điểm đã lưu. Đăng nhập cùng tài khoản trên thiết bị khác để kiểm tra đồng bộ.
4. Đăng xuất: lịch sử cá nhân biến mất. Đăng nhập tài khoản khác: không thấy lịch sử tài khoản trước.
5. Nếu dùng iframe, website chỉ nhớ tập đã mở và hiển thị thông báo giới hạn; không thể đọc thời gian của trình phát bên ngoài.

Tiến độ HLS được ghi mỗi 15 giây trong lúc xem, khi tạm dừng, chuyển tập, hoặc khi tab ẩn. Đóng trình duyệt đột ngột / mất mạng có thể mất những giây cuối. Phim xem từ 95% trở lên sẽ ẩn khỏi Tiếp tục xem. Mỗi phim lưu tập gần nhất; trình phát cần nguồn HLS cho phép CORS. Nếu nguồn chặn phát trực tiếp, tự chuyển sang iframe hoặc dùng nút chuyển thủ công.

Hiện tại xác thực và dữ liệu cá nhân chỉ chạy ở client qua SDK Supabase; các trang phim công khai vẫn dùng Next.js như cũ. Chưa có trang quản trị hay API riêng cần cookie phiên phía server.
