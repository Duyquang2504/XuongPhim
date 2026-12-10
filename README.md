# XưởngPhim — Next.js

Web phim dùng **Next.js App Router + React + TypeScript**, giữ giao diện và các chức năng của phiên bản trước: trang chủ, danh mục/thể loại/quốc gia, tìm kiếm, phân trang, chi tiết, chọn server/tập, trình phát nhúng và yêu thích.

## 1. Cài đặt

Cần Node.js **22.13+** và npm. Mở terminal tại thư mục dự án:

```powershell
npm install
```

Lần đầu cần Internet để tải thư viện. Dự án có `package-lock.json`; dùng `npm ci` nếu muốn cài đúng phiên bản trong lockfile. Kết quả kiểm tra gần nhất ở `VERIFICATION.md`.

## 2. Chạy thử bằng dữ liệu mẫu

```powershell
npm run dev:demo
```

Mở **http://localhost:3000**. Một lệnh chạy Next.js và API mẫu tại cổng nội bộ tự chọn. Không cần API thật, tài khoản hay cấu hình môi trường. Trình phát demo chỉ hiển thị nội dung mẫu, không phát video thật. Nhấn Ctrl+C để dừng.

Bạn có thể kiểm tra từng phần theo thứ tự này:

| Phần | Địa chỉ | Cần kiểm tra |
|---|---|---|
| Server | `/api/health` | JSON có `status: "ok"` |
| Trang chủ | `/` | Banner, các hàng phim, giao diện điện thoại |
| Danh sách | `/danh-sach/phim-bo` | Trang trước/sau, chọn thể loại/quốc gia |
| Thể loại | `/the-loai/hanh-dong` | Tiêu đề và lựa chọn bộ lọc |
| Quốc gia | `/quoc-gia/han-quoc` | Điều hướng đúng URL |
| Tìm kiếm | `/tim-kiem?q=đêm` | Giữ từ khóa khi chuyển trang và quay lại |
| Chi tiết | `/phim/dem-dien-anh` | Thông tin, mô tả, chọn server, yêu thích |
| Xem phim | `/xem/dem-dien-anh/0` | Chuyển tập/server; tải lại giữ lựa chọn |
| Yêu thích | `/yeu-thich` | Thêm/xóa, tải lại, đồng bộ giữa các tab |
| Rỗng | `/tim-kiem?q=rong` | Thông báo không tìm thấy phim |
| Lỗi API | `/tim-kiem?q=loi-api` | Thông báo lỗi và nút thử lại |
| Không tồn tại | `/trang-khong-ton-tai` | Trang 404 |

Nếu cổng 3000 đang dùng:

```powershell
npm run dev:demo -- --port 3001
```

## 3. Chạy với nguồn phim thật

Dừng chế độ demo rồi chạy:

```powershell
npm run dev
```

Mặc định server lấy dữ liệu **KKPhim** từ `https://phimapi.com`, cache 60 giây và timeout 15 giây, theo [tài liệu KKPhim](https://kkphim.com/api-document). Không cần `.env.local` nếu dùng cấu hình này. Để thay đổi cấu hình:

```powershell
Copy-Item .env.example .env.local
```

- `MOVIE_API_BASE_URL`: origin API, chỉ đọc ở server. Giá trị mới là `https://phimapi.com`, **không thêm `/api` hoặc `/v1/api`**. Nếu máy bạn còn `.env.local` dùng nguồn cũ, hãy đổi giá trị này và khởi động lại server.
- `SITE_URL`: URL công khai dùng cho metadata/canonical. Đổi thành domain thật khi triển khai.

Phát phim dùng `episodes[].server_data[].link_embed` của KKPhim và phụ thuộc chính sách của player. Ứng dụng không tải xuống hay proxy luồng video, không tự chuyển sang `link_m3u8`. Đổi nguồn dữ liệu không đảm bảo player mới cho phép mở DevTools.

Thể loại và quốc gia lấy từ API; danh sách cấu hình tại `src/config/catalog.ts` chỉ là dự phòng khi hai endpoint này lỗi. Slug hài hước của KKPhim là `hai-huoc`.

| Chức năng | Endpoint upstream |
|---|---|
| Mới cập nhật | `/danh-sach/phim-moi-cap-nhat?page=1` |
| Danh sách | `/v1/api/danh-sach/{slug}?page=1` |
| Thể loại / quốc gia | `/the-loai`, `/quoc-gia` |
| Phim theo thể loại | `/v1/api/the-loai/{slug}?page=1` |
| Phim theo quốc gia | `/v1/api/quoc-gia/{slug}?page=1` |
| Tìm kiếm | `/v1/api/tim-kiem?keyword=...&page=1&limit=24` |
| Chi tiết và tập phim | `/phim/{slug}` |

Proxy nội bộ thêm tiền tố `/api`, ví dụ `/api/phim/lightyear-canh-sat-vu-tru`. Các endpoint `/api/films/...` và `/api/film/...` của nguồn cũ không còn được sử dụng. Proxy chỉ chấp nhận các endpoint ứng dụng cần và các query được cho phép, không chuyển tiếp URL tùy ý.

Lớp chuẩn hóa hỗ trợ danh sách cổ điển và v1 (`data.items`), phân trang `data.params.pagination`, đường dẫn ảnh tương đối/CDN, và tập phim nằm ngoài `movie`. Khi phản hồi không có `totalPages`, tổng trang được tính từ `totalItems / totalItemsPerPage`.

## 4. Cấu trúc mã

```text
src/
  app/                 Route, layout, metadata, loading, error, 404
    api/               Proxy API và health check
    danh-sach/[slug]/
    the-loai/[slug]/
    quoc-gia/[slug]/
    tim-kiem/
    phim/[slug]/
    xem/[slug]/[episode]/
    yeu-thich/
  components/
    layout/            Header và footer
    movies/            Card, grid, banner và ảnh dự phòng
    catalog/           Danh sách, bộ lọc, phân trang
    player/            Trình phát và danh sách tập
    favorites/         Store trình duyệt, nút lưu và trang yêu thích
    ui/                Thông báo dùng chung
  services/            Gọi API ở server, cache và kiểm tra phản hồi
  server/              Allowlist proxy và xử lý phim không tồn tại
  lib/                 Chuẩn hóa dữ liệu, URL, phân trang, dữ liệu lưu cũ
  config/              Danh mục/thể loại/quốc gia
  types/               Kiểu Movie và MovieList
  styles/              CSS tách khỏi giao diện
scripts/               API mẫu và lệnh chạy demo
tests/                 Kiểm tra dữ liệu/proxy và trình duyệt
legacy/                Mã cũ để đối chiếu, không dùng khi chạy Next.js
```

Các trang dữ liệu render ở server. Client components chỉ xử lý tương tác như yêu thích, bộ lọc và ảnh lỗi. Metadata tên/mô tả/ảnh riêng cho từng phim được tạo ở server. Trang tìm kiếm, xem phim và yêu thích đặt `noindex`.

Yêu thích vẫn dùng khóa `phim-dem:favorites` và định dạng tương thích bản cũ. Dữ liệu chỉ tiếp tục xuất hiện nếu dùng cùng trình duyệt và origin (giao thức, domain, cổng). Chuyển từ domain cũ sang localhost không tự chuyển localStorage.

Các module `.mjs` ở `lib` và `server` chạy được bằng Node mà không cần cài thư viện; `.d.mts` đi kèm cung cấp kiểu cho TypeScript. Không có tài khoản, cơ sở dữ liệu hay đồng bộ yêu thích giữa thiết bị.

## 5. Kiểm tra

```powershell
npm test
npm run typecheck
npm run lint
npm run build
```

`npm test` kiểm tra proxy, dữ liệu bất thường, URL nhúng, chỉ số tập/server và tương thích yêu thích cũ. Không gọi nguồn phim thật.

Kiểm tra trình duyệt trên desktop và màn hình điện thoại bằng API mẫu:

```powershell
npx playwright install chromium
npm run test:e2e
```

Playwright tự chạy bản demo tại cổng 3100, không cần mở `npm run dev` trước. Các kịch bản ở `tests/e2e/movie.spec.ts` kiểm tra điều hướng, tìm kiếm, phân trang, server/tập, yêu thích và các trạng thái lỗi. Lệnh `npm run check` chạy lint, TypeScript, unit test và build; E2E chạy riêng.

## 6. Chạy bản production

```powershell
npm run build
npm start
```

Deploy dưới dạng ứng dụng Next.js trên Vercel hoặc máy chủ Node.js. Cấu hình có `output: 'standalone'` cho đóng gói server. Nếu tự chạy `.next/standalone/server.js`, cần copy `.next/static` vào `.next/standalone/.next/static` (và `public` nếu sau này thêm thư mục này).

### Đối chiếu giao diện local và deploy

Chạy local, rồi mở terminal khác:

```powershell
npm run ui:compare -- http://localhost:3000 https://xuongphimreal.vercel.app
```

Lệnh dùng cùng Chromium, viewport 390/1366/1920 × 900 và device scale 1 để đo font, header, banner, nút và thẻ phim. Ảnh chụp cùng báo cáo CSS nằm ở `test-results/ui-comparison/`. `changes: {}` nghĩa là các thuộc tính được đo khớp nhau; không phải kiểm tra mọi trạng thái hay mọi điểm ảnh. Nội dung phim thay đổi cũng có thể làm chiều cao khác nhau. Có thể truyền thêm URL thứ ba để so sánh cả dev, production local và deploy trong cùng lần chạy.

Khi đối chiếu bằng mắt trên cùng máy, đặt zoom cả hai địa chỉ về 100% bằng `Ctrl+0`, dùng cùng kích thước cửa sổ và cùng trạng thái DevTools. Zoom có thể được lưu riêng cho từng địa chỉ. Nếu vẫn khác, thử tải lại bằng `Ctrl+Shift+R` và kiểm tra bản deploy có đúng commit đang chạy local. Deploy dùng `npm ci` theo lockfile; không sửa kích thước riêng theo hostname hoặc môi trường để bù chênh lệch chưa xác định.

### Vercel

`vercel.json` chọn Next.js, cài bằng `npm ci` và kiểm tra TypeScript trước build. `.vercelignore` loại bản build cũ, mã legacy, cache và file `.env` khỏi gói upload CLI. Metadata tự lấy production domain từ Vercel nếu không cấu hình `SITE_URL`.

- Production `MOVIE_API_BASE_URL`: `https://phimapi.com` (cũng là mặc định nếu không đặt).
- Để trống `SITE_URL` trên Vercel cho đến khi cần ghi đè tên miền. Không đặt nó thành `localhost`.
- Không đặt `MOVIE_DEMO_MODE=true` trên hosting thật.
- Kết nối tài khoản Vercel để agent triển khai, hoặc deploy từ terminal của bạn bằng `npx vercel --prod`. CLI sẽ hướng dẫn đăng nhập/chọn project; không cần GitHub cho cách upload này.
- Chỉ coi web đã lên mạng khi deployment báo thành công và có URL production. Cấu hình local không có nghĩa là đã publish.

Pipeline Cloudflare Worker cũ trong `dist` không còn là bản build hiện hành. `.openai/hosting.json` được giữ làm thông tin tham chiếu; không có cấu hình adapter Cloudflare hoặc triển khai Sites mới trong lần chuyển đổi này. Chưa publish bản Next.js lên hosting.

Tài liệu tham khảo: [Next.js App Router](https://nextjs.org/docs/app), [Route Handlers](https://nextjs.org/docs/app/api-reference/file-conventions/route).
# Đăng nhập và tiếp tục xem

Xem [SUPABASE_SETUP.md](SUPABASE_SETUP.md) để bật đăng nhập Google và lưu tiến độ bằng Supabase trên Vercel.

## Nguồn phát bổ sung

Phần chọn tập trên trang chi tiết và trang xem có hộp chọn Phần / Máy chủ.
Máy chủ gộp các bản phát KKPhim (KK) và NguồnC (NC), chỉ hiển thị bản có tập phát.
NguồnC dùng `https://phim.nguonc.com/api/film/{slug}`; có thể đổi origin qua
`NGUONC_API_BASE_URL` (không thêm `/api`). Phim được đối chiếu bằng slug và danh tính phim.
Nguồn không có tập hoặc lỗi kết nối được ẩn; URL cũ tự chuyển sang máy chủ còn khả dụng.

Lịch sử xem giữ nguyên bảng Supabase hiện tại: mã server 0–999 dành cho KKPhim,
1000–1999 dành cho NguồnC. Khoảng mã cố định giúp “Tiếp tục xem” mở đúng nguồn
mà không phụ thuộc số server của nguồn còn lại. Trình phát nhúng NguồnC chỉ
nhớ tập đã mở; khả năng lưu phút xem phụ thuộc việc nguồn cung cấp HLS.

Tìm kiếm và kết quả nhanh dùng cả hai nguồn, gộp các bản trùng và ưu tiên phim
phù hợp với từ khóa. Các trang API NguồnC được gom về cùng kích thước 24 phim
với KKPhim trước khi ghép kết quả; không bỏ các trang API nằm giữa. Phim chỉ có
trên NguồnC vẫn mở được trang chi tiết và trình phát hiện tại.

Nếu NguồnC chỉ mất sau khi deploy, kiểm tra biến môi trường Production
`NGUONC_API_BASE_URL=https://phim.nguonc.com` rồi redeploy. Bỏ trống biến này
cũng dùng đúng nguồn mặc định; URL có hậu tố `/api` được chuẩn hóa tự động.
Mở `/api/health?check=nguonc` trên bản deploy để kiểm tra trực tiếp từ máy chủ:
`nguonc.code` phân biệt `HTTP_403`, `HTTP_429`, `TIMEOUT`, `ENOTFOUND`,
`INVALID_JSON`, v.v. Lỗi nguồn cũng được ghi ở runtime log với tiền tố `[NguonC]`.
