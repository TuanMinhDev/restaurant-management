# Quyết định và phạm vi

## Đã chốt ngày 26/12/2026

| Điểm | Quyết định |
|---|---|
| Quy mô | Một chuỗi, nhiều chi nhánh |
| Kênh bán | Mang đi, giao hàng, tại quầy, tại bàn |
| Giao hàng | Grab hoặc Xanh SM (đổi ngày 29/12/2026) |
| Thanh toán | Tiền mặt, chuyển khoản do nhân viên xác nhận |
| Trạng thái đơn | Cố định theo loại đơn trong `packages/shared/src/constants/orders.ts` |

## Luật đang áp dụng

- Giá luôn tính ở API. Tổng tiền khách thấy khác giá hiện tại thì đơn bị từ chối để khách xem lại.
- Khách chỉ hủy được đơn chờ xác nhận. Đơn đã pha chế cần quyền "Hủy đơn đã chế biến".
- Đơn phải thu tiền rồi mới hoàn thành được.
- Hoàn tiền chỉ áp dụng cho đơn đã hủy hoặc đã hoàn thành, và hoàn toàn bộ.
- Doanh thu tính theo ngày hoàn thành, giờ Việt Nam, không gồm đơn đã hoàn tiền.
- Quản lý chỉ tạo và sửa tài khoản cấp dưới trong chi nhánh của mình.

## Giai đoạn 2: nhân sự và ca làm (27/12/2026)

- Chấm công đúng mạng cửa hàng và đúng ca thì tự ghi nhận. Trường hợp khác tạo yêu cầu chờ quản lý duyệt.
- Được vào ca sớm nhất 30 phút trước giờ. Trễ hoặc về sớm trong 5 phút không bị tính. Hai số này sửa được theo chi nhánh.
- Giờ công chỉ tính trong khung giờ ca, trừ giờ nghỉ giữa ca. Làm thêm phải xin và được duyệt.
- Nghỉ phép tính theo ngày. Duyệt nghỉ thì các ca trùng ngày được gỡ.
- Đổi ca cần đồng nghiệp đồng ý, sau đó quản lý duyệt.
- Không ai tự duyệt yêu cầu của mình.
- Ngày làm việc bắt đầu lúc 04:00, ca qua đêm thuộc ngày bắt đầu ca.

### Tính năng thêm ngoài đặc tả

- Tự xếp ca từ đăng ký: ưu tiên vị trí ít người làm được, chia đều giờ, tối đa 48 giờ mỗi tuần, tránh giờ bận, ngày nghỉ và ca trùng.
- Nhắc tự động: sắp vào ca, chưa vào ca, quên ra ca, sắp hết hạn đăng ký, hợp đồng sắp hết hạn, checklist quá giờ.
- Xuất bảng công ra Excel.
- Thông báo nội bộ có xác nhận đã đọc.
- Checklist mở ca, giữa ca và đóng ca.

### Chạy trên Vercel (29/12/2026)

- Web và API chung một dự án, một địa chỉ. Vercel không giữ tiến trình chạy liên tục nên bỏ Socket.IO.
- Khi đơn, thực đơn, thông báo hoặc quyền thay đổi, API tăng số phiên bản trong bảng `change_signals`. Người đã đăng nhập hỏi `/api/sync` mỗi 5 giây, khách chưa đăng nhập mỗi 60 giây, chỉ tải lại phần có thay đổi. Tab bị ẩn thì không hỏi.
- Việc nhắc tự động chạy tối đa một lần mỗi phút, khi có nhân viên đang mở trang. Không ai mở trang thì không tạo lời nhắc.
- Số lần đăng nhập sai lưu ở bảng `rate_limits` để mọi máy chủ dùng chung.

## Chưa làm

- GPS, mã QR và đăng ký thiết bị khi chấm công.
- Tệp đính kèm cho đơn nghỉ, ảnh minh chứng cho checklist.
- Nghỉ nửa ngày.

## Giai đoạn 3: kho và mua hàng (27/12/2026)

- Trừ kho theo công thức khi pha chế bấm bắt đầu làm món. Làm lại thì trừ thêm và ghi riêng. Kho thiếu hàng vẫn cho pha, tồn chuyển âm và báo người phụ trách.
- Có kho tổng và kho chi nhánh. Hàng chuyển kho đi qua trạng thái đang vận chuyển, nhận thiếu phải ghi lý do.
- Giá vốn tính bình quân, gồm chi phí nhập. Lô hết hạn sớm được xuất trước.
- Người đếm kiểm kê không thấy tồn hệ thống. Chênh lệch phải có lý do và chỉ áp dụng khi quản lý duyệt.
- Sửa công thức tạo phiên bản mới, đơn cũ giữ công thức cũ.
- Đặt hàng phải có đề xuất đã duyệt. Nhận đủ hàng thì đơn đóng và sinh công nợ, trả được nhiều lần.

## Giai đoạn 4: làm thêm, KPI, tiền lương (27/12/2026)

- Lương theo giờ, theo ca hoặc theo tháng. Một ca chuẩn là 8 giờ. Hệ số làm thêm đặt theo từng người.
- Bảng lương chỉ lập từ bảng công đã chốt, qua các bước: nháp, chờ duyệt, đã duyệt, đã trả. Nhân viên xác nhận đã nhận.
- KPI: A từ 90 điểm được 100% thưởng, B từ 75 được 70%, C từ 60 và D không có thưởng. Tiêu chí thiếu số liệu thì bỏ qua, không tính 0 điểm.
- Không ai tự chấm, tự duyệt hoặc tự đổi lương của mình. Riêng admin được duyệt mục của mình vì không có cấp trên.

## Giai đoạn 5: vận hành và khách hàng (27/12/2026)

- Muốn thu tiền mặt phải mở ca tiền. Mỗi người một ca. Chốt ca lệch phải ghi lý do và chờ người khác duyệt.
- Một bàn chỉ có một lượt khách. Mỗi lượt gọi món là một đơn, trả chung hoặc trả riêng. Trả đủ mới đóng bàn.
- Giữ bàn mặc định 90 phút. Khách đặt trước tối đa 60 ngày, cùng lúc tối đa 3 lượt.
- 20.000đ tiền thực trả được 1 điểm, nhân theo hạng. 1 điểm trừ 1.000đ. Hạng tính theo chi tiêu 365 ngày: Bạc 2 triệu, Vàng 5 triệu, Kim cương 15 triệu.
- Mỗi đơn dùng một mã giảm giá. Hủy đơn thì trả lại lượt dùng mã và điểm.
- Đánh giá trong 30 ngày sau khi đơn hoàn thành. Đánh giá từ 2 sao trở xuống báo quản lý.
- Tiền bồi thường khiếu nại trả bằng mã giảm giá riêng, hạn 30 ngày.
- Sự cố có chọn thiết bị thì thiết bị chuyển sang hỏng. Chi phí sửa tự tạo khoản chi chờ duyệt.

## Giai đoạn 6: báo cáo và gợi ý (27/12/2026)

- Lãi ròng = doanh thu trừ nguyên liệu đã dùng, hao hụt kho, lương đã duyệt và chi phí đã duyệt. Trang Lãi lỗ báo khi tháng còn thiếu bảng lương hoặc còn khoản chi chờ duyệt.
- Dự báo dùng công thức thống kê, không dùng dịch vụ AI: lấy số bán cùng thứ của 4 tuần gần nhất, tuần gần tính nặng hơn. Trang có ghi độ đúng khi thử lại với 7 ngày vừa rồi.
- Gợi ý xếp ca lấy giờ đông nhất của ca chia cho số đơn một người phục vụ được, mặc định 15 đơn mỗi giờ.
- Các ngưỡng cảnh báo bất thường nằm ở `apps/api/src/modules/insights/anomaly.service.ts`.

## Chuyển sang cửa hàng nước (28/12/2026)

- Khách đặt trên web mặc định là giao tận nơi, đổi được sang đến lấy. Nhân viên bán tại quầy theo ba kiểu: tại quán, mang đi, giao hàng.
- Mỗi đơn có số gọi khách, đếm lại từ 1 mỗi ngày theo từng chi nhánh.
- Phí giao cố định theo chi nhánh. Chi nhánh đặt được giá trị đơn giao tối thiểu và mức miễn phí giao, tính trên tiền món trước khi giảm giá.
- Size, độ ngọt, đá và topping là lựa chọn của món. Kho trừ nguyên liệu, ly và nắp theo đúng lựa chọn.
- Hết topping hoặc size thì báo một lần theo tên, áp dụng cho mọi món của chi nhánh đó.
- Bán tại quầy thu tiền ngay khi tạo đơn, có tính tiền thối. Đơn giao thu tiền khi giao hoặc thu trước.
- Ảnh món lưu trên Cloudinary, API ký rồi mới tải lên. Đổi hoặc bỏ ảnh không xóa ảnh cũ trên Cloudinary.
- Tính năng bàn và đặt bàn được giữ lại cho chi nhánh có chỗ ngồi.

## Giao hàng qua Grab, Xanh SM (29/12/2026)

- Bỏ phần người giao của quán: chia đơn, tiền thu hộ, vai trò Giao hàng.
- Nhân viên chọn Grab hoặc Xanh SM cho từng đơn giao, phải chọn trước khi bấm bắt đầu giao. Khách không chọn.
- Hệ thống chỉ ghi nhận bên giao, chưa gọi tài xế tự động. Phí giao khách trả vẫn theo mức của chi nhánh.
- Đơn chọn chuyển khoản phải trả tiền trước khi giao. Đơn tiền mặt phải bấm thu tiền trước khi hoàn thành.

## Database trên TiDB Cloud (29/12/2026)

- Giao dịch chạy ở mức `READ COMMITTED`. TiDB lấy dữ liệu từ lúc mở giao dịch, nên ở mức mặc định thì đọc sau khi khóa vẫn có thể ra số cũ.
- Giao dịch bị kẹt khóa được chạy lại tối đa 5 lần. Vì vậy code trong giao dịch không được gửi tín hiệu thay đổi hoặc gọi dịch vụ ngoài; làm việc đó sau khi giao dịch xong.
- Mỗi câu lệnh tới TiDB mất khoảng 45 ms từ Việt Nam. Tránh chạy câu lệnh trong vòng lặp; khi đưa lên máy chủ nên đặt API ở Singapore, cùng nơi với database.

## Chưa làm

- Cần tài khoản hoặc khóa của chủ dự án: cổng thanh toán, hóa đơn điện tử, đơn vị giao hàng ngoài, bản đồ và phí giao theo khoảng cách, SMS, email, đặt lại mật khẩu khi quên.
- Combo và mua kèm, đơn đặt trước, đơn nhóm, lên lịch đổi giá.
- Thuế thu nhập và bảo hiểm trong bảng lương.
- Khách tự gọi món bằng mã QR tại bàn. Dùng điểm khi trả tiền tại bàn.
- Ứng dụng điện thoại riêng. Web hiện dùng được trên điện thoại.

## Nên xem lại theo thực tế quán

- Hệ số làm thêm, thang thưởng KPI, tỷ lệ tích điểm và mức hạng khách.
- Ngưỡng cảnh báo bất thường và số đơn một người phục vụ được mỗi giờ.

## Đổi tên thành Tiệm Trà (29/12/2026)

- Tên thương hiệu đổi từ Tiệm Nước sang Tiệm Trà. Tên hiện ở một chỗ duy nhất: `apps/web/src/config/brand.ts`.
- Ảnh món mẫu được dán tem logo Tiệm Trà lên thân cốc. Đây là ảnh ghép từ ảnh giấy phép tự do, không phải ảnh chụp sản phẩm của quán.
- Mỗi món có trang chi tiết riêng tại `/products/<id>`. Bấm vào ảnh món ở trang đặt nước sẽ mở trang này, dấu cộng vẫn mở chọn nhanh.

## Bộ nhận diện riêng (30/12/2026)

- Nhân vật của quán là cô bé hai búi tóc, có mầm trà trên đầu, mặc tạp dề xanh. Dùng cho logo, icon app, hình in trên cốc và các màn hình trống.
- Ảnh món là hình dựng 3D cốc giấy của quán (in nhân vật, chữ Tiệm Trà, dải sóng xanh ở đáy) đặt trên cùng một phong cảnh đồi trà. Mọi món dùng chung một khung hình.
- Toàn bộ hình là tự làm, không dùng hình của thương hiệu khác. Riêng hai ảnh bánh là ảnh giấy phép tự do, có ghi nguồn ở trang Nguồn ảnh.

## Đổi sang xanh nước biển và đưa ảnh món vào kho ảnh (30/12/2026)

- Màu chủ đạo đổi từ xanh lá sang xanh nước biển `#0a78ad`. Cốc, ống hút, tạp dề nhân vật và nền ảnh (cảnh biển) đổi theo. Màu xanh lá chỉ còn ở trạng thái "thành công" và ở mầm trà trên đầu nhân vật.
- Ảnh món không còn nằm trong mã nguồn web. Ảnh món mẫu nằm ở thư mục `drink-shop/menu` và ảnh bìa ở `drink-shop/brand/hero` trong kho ảnh Cloudinary, mã nguồn chỉ còn icon của app. Lệnh `npm run db:photos` gắn ảnh mẫu vào món chưa có ảnh riêng. Ảnh trong `drink-shop/brand` không xóa được từ app. Món không có ảnh thì hiện biểu tượng cốc.
- Đổi ảnh hoặc bỏ ảnh của món thì ảnh cũ bị xóa khỏi kho, trừ khi còn món khác dùng. Tải ảnh lên rồi đóng form không lưu thì ảnh đó cũng được dọn.
- Thêm chức năng xóa món: chỉ xóa được món chưa có đơn hàng và chưa có công thức, ảnh trong kho bị xóa theo. Món đã bán thì chuyển sang Đang ẩn.

## Làm đầy phần khách hàng (30/12/2026)

- Trang chủ có băng chuyền ưu đãi (thẻ tích cốc, quà sinh nhật, phí giao của chi nhánh đang chọn), dải tiện ích và dải món có nhãn. Nội dung băng chuyền lấy từ quy tắc ưu đãi trong mã, chưa có màn hình cho quản lý tự tạo banner.
- Các trang cần đăng nhập của khách nằm chung một khu tài khoản có thanh bên: thông tin cá nhân, đơn của tôi, điểm và ưu đãi, món yêu thích, thông báo, đặt bàn.
- Món yêu thích lưu ở bảng `favorite_products`, mỗi khách tối đa 100 món. Xóa món hoặc tài khoản thì dòng yêu thích tự mất.
- Thêm trang Cửa hàng, Về Tiệm Trà, Hỗ trợ, Chính sách. Nội dung chính sách là bản viết sẵn theo cách hệ thống đang chạy, chủ quán cần đọc lại trước khi dùng thật.
- Trên điện thoại có thanh tab ở đáy; trang thanh toán và trang chi tiết món ẩn thanh này để nhường chỗ cho nút đặt hàng.

## Mã QR chuyển khoản (30/12/2026)

- Mã QR theo chuẩn VietQR được tạo ngay trong app từ ngân hàng, số tài khoản của chi nhánh, số tiền và mã đơn. Không gọi dịch vụ tạo ảnh QR bên ngoài nên số tài khoản không rời khỏi hệ thống.
- Mã ngân hàng lấy theo tên trong danh sách `BANKS`. Tên ngân hàng không có trong danh sách thì không hiện QR, khách vẫn thấy số tài khoản để tự nhập.
- Hệ thống chưa tự biết tiền đã về. Nhân viên vẫn phải kiểm tra tài khoản rồi bấm xác nhận.

## Chọn chi nhánh ở trang đặt hàng (30/12/2026)

- Khách đổi được chi nhánh ngay ở trang đặt hàng, cho cả đến lấy và giao tận nơi. Chi nhánh đang đóng hoặc tạm ngừng nhận đơn thì không chọn được.
- Trang chỉ hiện chi nhánh đang chọn. Bấm Đổi thì mở bảng chọn có ô tìm kiếm và bộ lọc còn đủ món. Chi nhánh còn đủ món xếp trước, thiếu món xếp sau, chưa nhận đơn xếp cuối.
- Chi nhánh đang chọn hết món hoặc chưa nhận đơn thì trang gợi ý một chi nhánh còn đủ món kèm tạm tính. Việc còn hay hết dùng chung cách kiểm tra với lúc tạo đơn, dựa vào nút Hết món của nhân viên, chưa tính theo tồn kho nguyên liệu.
- Đổi chi nhánh ở trang chủ và trang Cửa hàng cũng mang giỏ hàng theo.
- Đổi chi nhánh thì giỏ hàng đi theo và tính lại theo giá của chi nhánh mới. Giỏ có sẵn ở chi nhánh kia được đổi chỗ, không bị mất. Món chi nhánh mới không bán thì báo đỏ và phải bỏ ra mới đặt được.

## Ghi chú theo món và ghi chú cả đơn (30/12/2026)

- Mỗi món trong giỏ có ghi chú riêng, thêm và sửa được ngay trong giỏ, ở trang đặt hàng và ở màn tạo đơn của nhân viên. Cả đơn có một ghi chú chung.
- Cùng một món nhưng ghi chú khác nhau thì nằm ở hai dòng. Sửa cho giống nhau thì hai dòng gộp lại.
- Màn pha chế và hóa đơn in hiện cả hai loại ghi chú, tem cốc chỉ in ghi chú của món.

## Access token và refresh token (30/12/2026)

- Đăng nhập tạo hai token: access token sống 15 phút, refresh token sống 7 ngày. Mỗi lần gia hạn thì 7 ngày được tính lại, nên chỉ ai không vào app 7 ngày liền mới phải đăng nhập lại.
- Hai token nằm trong cookie HttpOnly, mã JavaScript trên trang không đọc được. Cơ sở dữ liệu chỉ lưu bản băm SHA-256.
- Mỗi lần gia hạn đổi cả hai token. Refresh token cũ bị dùng lại sau 30 giây thì phiên đó bị hủy, vì có thể token đã bị lộ.
- Access token vẫn được kiểm tra trong cơ sở dữ liệu, nên khóa tài khoản hoặc đổi quyền có hiệu lực ngay, không phải chờ hết 15 phút.

## Hiển thị trên điện thoại, iPad và máy tính (30/12/2026)

- Bảng không đủ chỗ thì tự chuyển thành thẻ một hoặc hai cột, dựa vào bề rộng thật của bảng. Riêng lịch xếp ca 7 ngày vẫn vuốt ngang trên điện thoại và iPad dọc.
- Trên màn cảm ứng, ô nhập dùng chữ 16px để iPhone không tự phóng to trang, nút chính cao tối thiểu 38px.
- Nút lưu của form dài luôn nằm ở đáy hộp thoại. Màn tạo đơn có đơn hàng nằm cạnh thực đơn từ iPad dọc trở lên.
