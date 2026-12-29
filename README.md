# Tiệm Nước

Hệ thống đặt đồ uống giao tận nơi, bán tại quầy và quản lý chuỗi cửa hàng nước. Đặc tả đầy đủ: [docs/business-specification.md](docs/business-specification.md). Phạm vi đã làm và các quyết định: [docs/decisions.md](docs/decisions.md).

## Chạy lần đầu

Cần Node.js 22.9 trở lên và Docker (có `docker-compose`).

1. `npm install`
2. Chép `.env.example` thành `.env` rồi điền. Chỉ có 3 dòng: database, Cloudinary, mật khẩu tài khoản mẫu.
3. `npm run db:migrate`
4. `npm run db:seed` nếu database còn trống và cần dữ liệu mẫu
5. `npm run dev`

Web: http://localhost:3100. API: http://localhost:4000. MySQL trên máy: cổng 3307.

## Database

- `DATABASE_URL` là database chính, đang dùng TiDB Cloud. Địa chỉ phải có `?sslaccept=strict` để bật kết nối mã hóa.
- MySQL trong Docker (`npm run db:up`) chỉ dùng để chạy test và tạo migration mới. Muốn chạy app hoàn toàn trên máy thì gán `DATABASE_URL` bằng `LOCAL_DATABASE_URL` trong [apps/api/local-database.ts](apps/api/local-database.ts).
- `npm run db:migrate` chạy trên database chính. `npm run db:migrate:dev` chỉ chạy trên MySQL ở máy.

## Các trang chính

| Trang | Ai dùng |
|---|---|
| `/` | Khách đặt nước giao tận nơi hoặc đến lấy |
| `/dashboard/counter` | Nhân viên bán cho khách tại cửa hàng, hoặc nhận đơn giao qua điện thoại |
| `/dashboard/kitchen` | Quầy pha chế |
| `/dashboard/orders` | Đơn hàng, chọn Grab hoặc Xanh SM cho đơn giao |
| `/queue` | Màn hình gọi số đặt ở quầy, cần đăng nhập tài khoản nhân viên |

## Ảnh món

Ảnh lưu trên Cloudinary. Vào Dashboard của Cloudinary, mục API Keys, chép dòng `CLOUDINARY_URL` vào `.env` rồi chạy lại API. Khi chưa điền, nút tải ảnh báo chưa cấu hình và món dùng hình vẽ có sẵn.

## Tài khoản mẫu

Mật khẩu là giá trị `SEED_PASSWORD` trong `.env`.

| Vai trò | Số điện thoại |
|---|---|
| Admin | 0900000001 |
| Quản lý Quận 1 | 0900000002 |
| Nhân viên Quận 1 | 0900000003 |
| Pha chế Quận 1 | 0900000004 |
| Khách hàng | 0900000005 |
| Thu ngân Quận 1 | 0900000006 |
| Kho Quận 1 | 0900000007 |

Muốn có số liệu để xem báo cáo, dự báo và gợi ý xếp ca, chạy thêm `npm run db:seed:history`. Lệnh này tạo 6 tuần đơn hàng, chấm công và chi phí giả; mã đơn bắt đầu bằng `LS`.

Trước khi thu tiền mặt, mỗi người phải mở ca tiền ở trang Thu ngân.

Dữ liệu mẫu không được tạo khi `NODE_ENV=production`.

## Bật chấm công tự động

Vào Chấm công, mục Mạng và quy định, thêm địa chỉ mạng của cửa hàng. Khi chưa có địa chỉ nào, mọi lượt chấm công đều chờ quản lý duyệt.

## Đưa lên máy chủ

- Chạy `npm run db:migrate` trước khi chạy code mới.
- Chạy `npm run build` rồi `npm run start`. Muốn chạy riêng thì dùng `npm run start:api` và `npm run start:web`.
- Web phải chạy bằng `npm run start:web`. File `apps/web/server.mjs` ghi lại địa chỉ mạng thật của người dùng; chạy thẳng `next start` thì địa chỉ này có thể bị giả.
- Web và API có thể chạy ở hai nơi. Biến cần khai báo:

| Nơi chạy | Biến | Giá trị |
|---|---|---|
| Web | `API_URL` | Địa chỉ API, phải có trước khi build |
| API | `DATABASE_URL`, `CLOUDINARY_URL` | Như trong `.env` |
| API | `WEB_ORIGIN` | Địa chỉ web, không có dấu `/` ở cuối |
| API | `TRUSTED_PROXIES` | Địa chỉ proxy đứng trước API, chỉ cần khi có proxy ngoài máy |

- API chạy việc nhắc tự động mỗi phút trong cùng tiến trình.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy API và web |
| `npm run start` | Chạy bản đã build |
| `npm run format` | Định dạng code |
| `npm run db:migrate` | Chạy các migration chưa chạy và tạo lại Prisma Client |
| `npm run db:seed:history` | Tạo số liệu mẫu 6 tuần, không dùng trên máy chủ thật |
| `npm run test` | Test API trên database `restaurant_management_test` |
| `npm run typecheck` | Kiểm tra kiểu |
| `npm run lint` | Kiểm tra quy tắc code |
| `npm run build` | Build cả hai ứng dụng |

## Cấu trúc

Cả dự án dùng chung một `package.json`, một `node_modules` và một `.env` ở thư mục gốc. Cài thêm thư viện thì chạy `npm install` ở gốc.

- `apps/api`: Express, Prisma, Socket.IO. Mỗi nghiệp vụ một thư mục trong `src/modules`.
- `apps/web`: Next.js, Mantine, React Query. Mỗi nghiệp vụ một thư mục trong `src/features`; phần dùng chung ở `src/components`.
- `packages/shared`: quyền, luồng trạng thái đơn, schema kiểm tra dữ liệu và kiểu dùng chung.

## Quy ước

- Mỗi feature có một file `*.keys.ts`; component chỉ dùng React Query qua hook.
- File theo kebab-case, component theo PascalCase, tối đa 300 dòng.
- Không viết comment trong code.
- Mỗi migration chỉ phục vụ một tính năng, đặt tên `YYYYMMDDHHMMSS_ten_tinh_nang`, đầu file SQL ghi việc làm, ngày và mức an toàn. Không sửa migration đã chạy; cần đổi thì thêm migration mới.
- Bảng mới có mã tự tăng thì thêm `/*T![auto_id_cache] AUTO_ID_CACHE=1 */` vào cuối lệnh `CREATE TABLE` để mã tăng tuần tự trên TiDB. MySQL bỏ qua phần này.
