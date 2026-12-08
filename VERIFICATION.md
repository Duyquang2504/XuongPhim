# Kiểm tra chuyển API sang KKPhim

Ngày: 09/12/2026. Tài liệu: https://kkphim.com/api-document.

## Đã xác minh

- `npm test`: **18/18 pass**. Gồm proxy allowlist, query/bộ lọc/limit, upstream lỗi và 404, schema KKPhim cổ điển/v1, phân trang lồng, CDN ảnh tương đối, tập phim ngoài movie, taxonomy và tương thích yêu thích cũ.
- `npm run typecheck`: pass.
- `npm run lint`: pass.
- API demo được chuyển sang schema KKPhim, đã kiểm tra qua HTTP local.
- Kiểm tra trực tiếp 8 endpoint KKPhim: mới cập nhật, danh sách phim bộ, phim theo thể loại, phim theo quốc gia, tìm kiếm, danh sách thể loại, danh sách quốc gia, chi tiết phim. Tất cả trả HTTP 200 và chuẩn hóa dữ liệu thành công.
- API `/the-loai` trả 26 thể loại; `/quoc-gia` trả 36 quốc gia tại thời điểm kiểm tra.
- Chi tiết phim `lightyear-canh-sat-vu-tru` trả hai server với link nhúng. Chưa xác minh phát video trong trình duyệt.
- Phim không tồn tại đã kiểm tra trả HTTP 404 từ KKPhim.

## Giới hạn môi trường

- `npm run build`: Turbopack **Compiled successfully**; bước chạy worker TypeScript bị chặn bởi `spawn EPERM`. Kiểm tra TypeScript độc lập phía trên đã pass, nhưng chưa xác minh được toàn bộ production build.
- `npm run test:e2e`: không chạy được vì Playwright bị chặn tạo tiến trình (`spawn EPERM`). Kịch bản đã cập nhật cho API và thể loại mới, chưa được xác minh bằng trình duyệt.
- Chưa triển khai hosting mới. Không khẳng định chuyển API sẽ loại bỏ cơ chế phát hiện DevTools của player bên ngoài.

## Chạy kiểm tra trên máy của bạn

```powershell
npm run check
npx playwright install chromium
npm run test:e2e
```

Chạy `npm run dev:demo` để kiểm tra bằng dữ liệu mẫu hoặc `npm run dev` để dùng KKPhim thật. Nếu có `.env.local`, đổi `MOVIE_API_BASE_URL=https://phimapi.com` rồi khởi động lại. Không thêm `/api` vào giá trị này.
