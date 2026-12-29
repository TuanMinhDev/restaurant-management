# Đặc tả nghiệp vụ hệ thống đặt đồ ăn và quản lý nhà hàng

> Phiên bản: 1.0\
> Ngày tổng hợp: 26/12/2026\
> Phạm vi: Ứng dụng khách hàng đặt đồ ăn, ứng dụng nhân viên và trang
> quản trị vận hành nhà hàng.\
> Định hướng: Thiết kế sẵn khả năng quản lý một hoặc nhiều chi nhánh; có
> thể mở rộng thành nền tảng phục vụ nhiều nhà hàng.

------------------------------------------------------------------------

## 1. Mục tiêu hệ thống

Xây dựng một hệ thống thống nhất để:

-   Cho phép khách hàng xem thực đơn, đặt món, thanh toán và theo dõi
    đơn hàng.
-   Hỗ trợ nhân viên đăng ký ca làm, quản lý xếp lịch, chấm công và theo
    dõi hiệu suất.
-   Quản lý quy trình tiếp nhận đơn, chế biến, đóng gói, phục vụ và giao
    hàng.
-   Quản lý nguyên liệu, hàng hóa, kho, nhà cung cấp, mua hàng và kiểm
    kê.
-   Quản lý KPI, bảng công, lương, thưởng và các khoản phụ cấp/khấu trừ.
-   Theo dõi doanh thu, chi phí, giá vốn, công nợ và hiệu quả kinh
    doanh.
-   Quản lý công việc, checklist, tài sản, thiết bị và sự cố vận hành.
-   Cung cấp báo cáo và nhật ký để kiểm soát hoạt động, hạn chế sai sót
    và thất thoát.

## 2. Đối tượng sử dụng và phân quyền

### 2.1. Các vai trò

  -----------------------------------------------------------------------
  Vai trò                             Phạm vi
  ----------------------------------- -----------------------------------
  Admin                               Quản trị toàn hệ thống, cấu hình,
                                      người dùng, chi nhánh, phân quyền
                                      và báo cáo tổng hợp

  Quản lý                             Quản lý hoạt động tại chi nhánh
                                      được giao; duyệt lịch, công, kho,
                                      đơn và nghiệp vụ vận hành

  Nhân viên                           Thực hiện công việc theo vị trí;
                                      đăng ký ca, chấm công, xử lý đơn và
                                      xem thông tin cá nhân

  Nhân viên làm đồ (bếp)              Tiếp nhận yêu cầu chế biến, cập
                                      nhật tiến độ, báo thiếu nguyên liệu
                                      và sự cố món

  Khách hàng                          Đặt món, thanh toán, theo dõi đơn,
                                      đánh giá và sử dụng ưu đãi
  -----------------------------------------------------------------------

Có thể bổ sung các nhóm quyền nghiệp vụ như thu ngân, nhân viên kho,
đóng gói, phục vụ hoặc shipper. Đây có thể là chức danh/vị trí công việc
hoặc quyền được gán thêm cho tài khoản, không nhất thiết phải tạo role
cấp cao mới.

### 2.2. Nguyên tắc phân quyền

-   Phân quyền theo vai trò (RBAC), đồng thời giới hạn dữ liệu theo chi
    nhánh.
-   Admin có thể xem và quản lý toàn hệ thống.
-   Quản lý chỉ thao tác trong chi nhánh được phân công, trừ khi được
    cấp quyền bổ sung.
-   Nhân viên chỉ xem dữ liệu cá nhân và thực hiện nghiệp vụ được cấp.
-   Nhân viên bếp chỉ xem các đơn/món cần chế biến và chức năng liên
    quan.
-   Khách hàng chỉ truy cập dữ liệu tài khoản, địa chỉ và đơn hàng của
    chính mình.
-   Các thao tác nhạy cảm như duyệt bảng công, điều chỉnh tồn kho, hoàn
    tiền, sửa lương phải được giới hạn quyền và lưu nhật ký.
-   Quyền cần được cấu hình theo hành động: xem, tạo, sửa, xóa, duyệt,
    xuất dữ liệu.

------------------------------------------------------------------------

## 3. Quản lý hệ thống và chi nhánh

### 3.1. Quản lý tài khoản

-   Tạo, cập nhật, khóa và mở khóa tài khoản.
-   Đặt lại mật khẩu và quản lý phiên đăng nhập.
-   Gán vai trò, quyền và chi nhánh.
-   Theo dõi trạng thái tài khoản.
-   Quản lý thiết bị đăng nhập nếu bật chính sách kiểm soát thiết bị.
-   Lưu lịch sử đăng nhập, đăng xuất và hoạt động bất thường.

### 3.2. Quản lý chi nhánh

-   Tạo và cập nhật thông tin chi nhánh.
-   Quản lý tên, địa chỉ, số điện thoại, giờ hoạt động.
-   Gán quản lý phụ trách.
-   Thiết lập khu vực phục vụ, phí giao hàng và bán kính giao hàng.
-   Thiết lập danh sách IP mạng được phép chấm công.
-   Quản lý kho riêng, menu, giá bán và chính sách riêng của chi nhánh.
-   Bật/tạm ngừng nhận đơn theo chi nhánh.
-   Xem báo cáo và so sánh hiệu quả giữa các chi nhánh.

### 3.3. Cấu hình chung

-   Cấu hình trạng thái đơn hàng.
-   Cấu hình ca làm, quy tắc chấm công và thời gian cho phép.
-   Cấu hình KPI và xếp loại.
-   Cấu hình thuế, phí, phương thức thanh toán.
-   Cấu hình thông báo.
-   Cấu hình chính sách hủy đơn, hoàn tiền và đổi món.
-   Cấu hình đơn vị tính, danh mục hàng hóa và định mức kho.

------------------------------------------------------------------------

## 4. Quản lý nhân sự

### 4.1. Hồ sơ nhân viên

-   Tạo và cập nhật hồ sơ nhân viên.
-   Lưu họ tên, ảnh đại diện, số điện thoại, email và thông tin liên hệ
    cần thiết.
-   Lưu ngày bắt đầu làm việc, trạng thái làm việc và chi nhánh.
-   Quản lý chức danh/vị trí: phục vụ, thu ngân, bếp, đóng gói, kho,
    quản lý.
-   Quản lý loại hình làm việc và thỏa thuận lương.
-   Quản lý kỹ năng, vị trí có thể đảm nhiệm và cấp độ nghiệp vụ.
-   Lưu lịch sử điều chuyển chi nhánh, thay đổi vị trí và mức lương.
-   Ghi nhận khen thưởng, vi phạm và biên bản liên quan.
-   Quản lý trạng thái: đang làm, tạm nghỉ, nghỉ phép, đã nghỉ việc.

### 4.2. Quản lý hợp đồng và hồ sơ

-   Lưu thông tin hợp đồng/thỏa thuận làm việc.
-   Theo dõi ngày bắt đầu, ngày kết thúc và tình trạng hợp đồng.
-   Nhắc hạn hợp đồng hoặc giấy tờ cần cập nhật.
-   Lưu tài liệu đính kèm theo quyền truy cập.
-   Ghi nhận lịch sử cập nhật hồ sơ.

### 4.3. Nghỉ phép và nghỉ đột xuất

-   Nhân viên gửi yêu cầu nghỉ phép/nghỉ đột xuất.
-   Chọn ngày, thời gian và lý do.
-   Đính kèm minh chứng nếu chính sách yêu cầu.
-   Quản lý duyệt hoặc từ chối, kèm lý do.
-   Theo dõi số ngày phép còn lại nếu doanh nghiệp áp dụng.
-   Cập nhật lịch làm và cảnh báo ca bị thiếu người.
-   Lưu lịch sử yêu cầu và kết quả xử lý.

------------------------------------------------------------------------

## 5. Đăng ký ca và xếp lịch làm việc

### 5.1. Nhân viên đăng ký ca

-   Xem thời gian mở đăng ký ca theo tuần/tháng.
-   Xem danh sách ca có thể đăng ký.
-   Xem nhu cầu nhân sự theo từng ca và vị trí.
-   Đăng ký một hoặc nhiều ca mong muốn.
-   Đăng ký ngày không thể làm hoặc khung giờ không phù hợp.
-   Ghi chú nguyện vọng và lý do.
-   Hủy/sửa đăng ký khi chưa hết hạn đăng ký và chưa được chốt.
-   Theo dõi trạng thái: chờ duyệt, được xếp lịch, từ chối, danh sách dự
    phòng.
-   Nhận thông báo khi lịch chính thức được công bố.

### 5.2. Quản lý tạo ca và nhu cầu nhân sự

-   Tạo mẫu ca: sáng, chiều, tối hoặc ca tùy chỉnh.
-   Cấu hình giờ bắt đầu, giờ kết thúc và thời gian nghỉ giữa ca.
-   Thiết lập số lượng nhân sự cần cho từng vị trí.
-   Thiết lập yêu cầu kỹ năng cho từng ca.
-   Thiết lập thời hạn đăng ký và thời hạn công bố lịch.
-   Tạo lịch theo ngày, tuần hoặc tháng.
-   Sao chép lịch từ tuần trước để chỉnh sửa.

### 5.3. Quản lý xếp lịch chính thức

-   Xem tổng hợp đăng ký của toàn bộ nhân viên.
-   Xem số người đăng ký so với nhu cầu từng ca.
-   Duyệt hoặc từ chối nguyện vọng.
-   Chủ động xếp nhân viên vào ca.
-   Phân bổ nhân viên theo vị trí và kỹ năng.
-   Cảnh báo trùng ca, thiếu người hoặc vượt giới hạn giờ làm đã cấu
    hình.
-   Cân đối số giờ và số ca giữa nhân viên.
-   Đưa nhân viên vào danh sách dự phòng.
-   Công bố lịch chính thức.
-   Gửi thông báo lịch mới hoặc lịch thay đổi.
-   Lưu phiên bản và lịch sử chỉnh sửa lịch.
-   Cho phép nhân viên xác nhận đã xem lịch.

### 5.4. Đổi ca và tìm người thay thế

-   Nhân viên gửi yêu cầu đổi ca.
-   Chọn ca muốn đổi và nhân viên đề xuất đổi cùng.
-   Nhân viên còn lại xác nhận đồng ý.
-   Quản lý kiểm tra điều kiện và phê duyệt.
-   Hệ thống kiểm tra trùng lịch, vị trí và kỹ năng.
-   Cập nhật lịch chính thức sau khi được duyệt.
-   Hỗ trợ quản lý tìm nhân viên dự phòng khi có người nghỉ đột xuất.
-   Ghi nhận người yêu cầu, người xác nhận và người duyệt.

### 5.5. Tăng ca và làm thêm

-   Nhân viên gửi đề nghị tăng ca hoặc quản lý tạo yêu cầu.
-   Ghi nhận ngày, khung giờ và lý do.
-   Quản lý duyệt trước hoặc xác nhận theo quy trình của cửa hàng.
-   Đối chiếu thời gian tăng ca với dữ liệu chấm công.
-   Chuyển dữ liệu đã duyệt sang bảng công và tính lương.

### 5.6. Bàn giao ca

-   Ghi nhận tiền quỹ đầu ca/cuối ca.
-   Bàn giao đơn hàng đang xử lý.
-   Bàn giao nguyên liệu và hàng hóa cần theo dõi.
-   Ghi nhận thiết bị, tài sản và tình trạng cửa hàng.
-   Ghi nhận sự cố, công việc chưa hoàn thành.
-   Nhân viên giao và nhận ca xác nhận.
-   Quản lý kiểm tra và xác nhận khi cần.

------------------------------------------------------------------------

## 6. Chấm công và quản lý thời gian làm việc

### 6.1. Chấm công vào/ra

-   Nhân viên chấm công vào ca và kết thúc ca trên ứng dụng.
-   Hệ thống đối chiếu lịch làm đã được quản lý công bố.
-   Kiểm tra IP public của kết nối với danh sách IP được phép của chi
    nhánh.
-   Kiểm tra tài khoản, chi nhánh, thời gian và thiết bị theo chính
    sách.
-   Ghi nhận thời điểm gửi yêu cầu và kết quả xác minh.
-   Quản lý xem và duyệt yêu cầu chấm công theo quy trình.
-   Ghi nhận trạng thái: chờ duyệt, hợp lệ, từ chối, ngoại lệ.
-   Cảnh báo chấm công ngoài ca, sai chi nhánh hoặc không có lịch.
-   Cho phép gửi yêu cầu chấm công ngoại lệ khi mất mạng hoặc có sự cố.

### 6.2. Quy trình chấm công bằng IP

1.  Nhân viên mở ứng dụng và chọn chấm công vào/ra.
2.  Backend tự xác định IP kết nối; không tin IP do ứng dụng tự khai
    báo.
3.  Hệ thống đối chiếu IP với danh sách IP public đã cấu hình cho chi
    nhánh.
4.  Kiểm tra lịch làm, tài khoản và các điều kiện khác.
5.  Nếu hợp lệ, tạo bản ghi chấm công hoặc yêu cầu chờ duyệt.
6.  Quản lý kiểm tra và phê duyệt theo chính sách.
7.  Bản ghi được duyệt mới được tính vào bảng công chính thức.

**Lưu ý kỹ thuật và kiểm soát gian lận:**

-   IP public chỉ xác định kết nối mạng, không chứng minh tuyệt đối
    người lao động đang ở trong cửa hàng.
-   Không cho ứng dụng tự gửi một chuỗi IP để tự xác nhận vị trí.
-   Cần xử lý trường hợp IP động, nhiều đường truyền, mạng dự phòng hoặc
    nhà mạng thay đổi IP.
-   Có thể kết hợp thiết bị đã đăng ký, GPS/geofence hoặc QR thay đổi
    theo ca.
-   GPS/QR cũng cần biện pháp chống giả mạo phù hợp; không coi một tín
    hiệu đơn lẻ là bằng chứng tuyệt đối.
-   Có cơ chế chấm công ngoại lệ và lưu bằng chứng/lý do để tránh mất
    công chính đáng.

### 6.3. Duyệt và điều chỉnh công

-   Quản lý xem danh sách chấm công chờ duyệt.
-   Xem giờ dự kiến, giờ ghi nhận và lịch làm.
-   Duyệt hoặc từ chối kèm lý do.
-   Nhân viên gửi yêu cầu bổ sung công hoặc sửa công.
-   Quản lý xem xét và phê duyệt.
-   Lưu giá trị cũ, giá trị mới, người sửa, người duyệt và thời điểm.
-   Không cho sửa âm thầm dữ liệu công đã khóa.

### 6.4. Tổng hợp bảng công

-   Tổng số ngày và ca làm.
-   Tổng giờ làm thường.
-   Tổng giờ tăng ca đã duyệt.
-   Số lần đi muộn, về sớm.
-   Số ca thiếu chấm công.
-   Số ngày nghỉ có phép/không phép theo chính sách.
-   Trạng thái bảng công: đang tổng hợp, chờ duyệt, đã khóa.
-   Nhân viên xem bảng công cá nhân.
-   Nhân viên gửi khiếu nại bảng công.
-   Quản lý chốt bảng công theo kỳ.

------------------------------------------------------------------------

## 7. KPI và đánh giá hiệu suất

### 7.1. Quản lý bộ chỉ tiêu KPI

-   Tạo mẫu KPI theo vị trí: phục vụ, thu ngân, bếp, kho, quản lý.
-   Cấu hình trọng số và mục tiêu cho từng tiêu chí.
-   Cấu hình kỳ đánh giá: ngày, tuần, tháng.
-   Cấu hình ngưỡng xếp loại và quy tắc tính điểm.
-   Áp dụng mẫu KPI theo chi nhánh hoặc nhóm nhân viên.
-   Lưu phiên bản KPI để không làm thay đổi kết quả kỳ đã chốt.

### 7.2. KPI theo vị trí

**Nhân viên phục vụ/thu ngân:** - Số đơn xử lý. - Thời gian tiếp nhận và
phục vụ. - Tỷ lệ nhập sai đơn. - Tỷ lệ đơn hoàn thành. - Đánh giá khách
hàng. - Chuyên cần và tuân thủ quy trình.

**Nhân viên bếp:** - Số món hoàn thành. - Thời gian chế biến. - Tỷ lệ
món đạt chất lượng. - Tỷ lệ làm sai/làm lại. - Tuân thủ vệ sinh và an
toàn thực phẩm. - Chuyên cần.

**Nhân viên kho:** - Độ chính xác kiểm kê. - Tỷ lệ sai lệch nhập/xuất. -
Thời gian xử lý yêu cầu cấp hàng. - Tỷ lệ hàng hư hỏng/hết hạn. - Tuân
thủ quy trình kho.

**Quản lý:** - Doanh thu và hiệu quả chi nhánh. - Tỷ lệ đơn thành
công. - Kiểm soát chi phí và giá vốn. - Hiệu suất nhân sự. - Độ chính
xác tồn kho. - Chất lượng dịch vụ và phản hồi khách hàng.

### 7.3. Tính điểm và đánh giá

-   Tự động lấy dữ liệu từ đơn hàng, bếp, chấm công, kho và checklist.
-   Cho phép quản lý đánh giá thủ công với lý do và minh chứng.
-   Tính điểm theo trọng số.
-   Xếp loại theo ngưỡng do Admin cấu hình.
-   Hiển thị KPI cá nhân, đội nhóm và chi nhánh.
-   So sánh kết quả theo kỳ.
-   Xếp hạng nhân viên.
-   Nhân viên xem chi tiết cách tính điểm.
-   Nhân viên gửi khiếu nại kết quả.
-   Quản lý phản hồi và chốt KPI.
-   Ghi nhận thưởng KPI theo chính sách.

**Nguyên tắc:** Chỉ tiêu phải phù hợp với vị trí, khối lượng công việc
và chất lượng. Không đánh giá chỉ bằng tốc độ; cần tính đến độ chính
xác, an toàn thực phẩm và trải nghiệm khách hàng.

------------------------------------------------------------------------

## 8. Quản lý lương, thưởng và phụ cấp

-   Cấu hình mức lương theo giờ, ca hoặc tháng.
-   Cấu hình phụ cấp và chính sách tăng ca.
-   Tính lương từ bảng công đã duyệt.
-   Tính thưởng KPI, thưởng nóng và các khoản thưởng khác.
-   Ghi nhận khoản khấu trừ có căn cứ và được phê duyệt.
-   Quản lý tạm ứng.
-   Tạo bảng lương theo kỳ.
-   Quản lý trạng thái: nháp, chờ duyệt, đã duyệt, đã thanh toán.
-   Admin/quản lý có quyền phù hợp để duyệt bảng lương.
-   Nhân viên xem phiếu lương cá nhân.
-   Xuất bảng lương và phiếu lương.
-   Lưu lịch sử điều chỉnh và thanh toán.

------------------------------------------------------------------------

## 9. Quản lý thực đơn và sản phẩm

### 9.1. Danh mục món ăn

-   Tạo danh mục và nhóm món.
-   Tạo/sửa/ẩn món ăn.
-   Quản lý tên, mô tả, hình ảnh và giá bán.
-   Quản lý giá theo chi nhánh.
-   Quản lý trạng thái còn món/tạm hết.
-   Thiết lập thời gian bán theo khung giờ.
-   Gắn nhãn món mới, bán chạy, đề xuất.
-   Quản lý thứ tự hiển thị.

### 9.2. Tùy chọn món

-   Quản lý size, topping và lựa chọn thêm.
-   Cấu hình giá cộng thêm.
-   Cấu hình lựa chọn bắt buộc/tùy chọn.
-   Cấu hình số lượng tối đa/tối thiểu.
-   Ghi chú yêu cầu chế biến.
-   Quản lý combo và món đi kèm.

### 9.3. Giá bán và trạng thái menu

-   Cấu hình giá bán theo chi nhánh.
-   Lên lịch thay đổi giá.
-   Tạm dừng món khi hết nguyên liệu.
-   Đồng bộ trạng thái món với ứng dụng khách hàng.
-   Lưu lịch sử thay đổi giá và người thực hiện.

------------------------------------------------------------------------

## 10. Quản lý đơn hàng và bán hàng

### 10.1. Kênh bán hàng

-   Đơn đặt qua ứng dụng khách hàng.
-   Đơn tại quầy.
-   Đơn tại bàn.
-   Đơn mang đi.
-   Đơn giao hàng.
-   Đơn đặt trước.
-   Đơn nhóm nếu cửa hàng hỗ trợ.

### 10.2. Tiếp nhận và xử lý đơn

-   Tiếp nhận đơn mới.
-   Kiểm tra món, giá, topping, ghi chú và địa chỉ.
-   Xác nhận hoặc từ chối đơn theo chính sách.
-   Chuyển yêu cầu chế biến tới bếp.
-   Theo dõi trạng thái từng món và toàn đơn.
-   Đóng gói và bàn giao.
-   Hoàn thành đơn.
-   Hủy đơn và ghi nhận lý do.
-   Xử lý đổi món, thiếu món, sai món và khiếu nại.
-   Lưu lịch sử trạng thái và người thao tác.

### 10.3. Trạng thái đơn hàng tham khảo

-   Chờ xác nhận.
-   Đã xác nhận.
-   Chờ chế biến.
-   Đang chế biến.
-   Đã chế biến xong.
-   Đang đóng gói.
-   Sẵn sàng giao/nhận.
-   Đang giao.
-   Đã hoàn thành.
-   Đã hủy.
-   Yêu cầu hoàn tiền/đang xử lý hoàn tiền.

Trạng thái thực tế cần được cấu hình theo loại đơn. Không phải mọi đơn
đều đi qua tất cả trạng thái.

### 10.4. Thanh toán và hóa đơn

-   Hỗ trợ tiền mặt, chuyển khoản, ví điện tử hoặc cổng thanh toán tích
    hợp.
-   Ghi nhận trạng thái thanh toán.
-   Đối soát giao dịch.
-   In hoặc gửi hóa đơn điện tử/biên nhận theo phạm vi tích hợp.
-   Quản lý hoàn tiền.
-   Quản lý thanh toán một phần nếu nghiệp vụ cần.
-   Lưu lịch sử giao dịch.

### 10.5. Thu ngân và tiền quỹ

-   Mở ca thu ngân và ghi nhận tiền quỹ đầu ca.
-   Ghi nhận doanh thu theo phương thức thanh toán.
-   Ghi nhận khoản thu/chi tại quầy.
-   Đối soát tiền mặt cuối ca.
-   Ghi nhận chênh lệch và giải trình.
-   Quản lý xác nhận và khóa ca thu ngân.
-   Xuất báo cáo đối soát.

------------------------------------------------------------------------

## 11. Màn hình bếp và quản lý chế biến (Kitchen Display System)

-   Hiển thị đơn mới theo thời gian thực.
-   Phân loại đơn theo trạng thái và mức độ ưu tiên.
-   Hiển thị chi tiết món, số lượng, topping và ghi chú.
-   Chia món theo khu vực/trạm chế biến nếu cần.
-   Nhân viên bếp nhận món hoặc nhận đơn.
-   Cập nhật đang chế biến.
-   Cập nhật hoàn thành từng món.
-   Báo món hết nguyên liệu.
-   Báo món lỗi, làm lại hoặc hủy sau chế biến.
-   Theo dõi thời gian chế biến.
-   Cảnh báo đơn quá thời gian mục tiêu.
-   Lưu người thực hiện và lịch sử thao tác.
-   Gửi trạng thái về màn hình nhân viên và khách hàng.

------------------------------------------------------------------------

## 12. Quản lý công thức và định lượng món ăn

-   Tạo công thức cho từng món.
-   Khai báo nguyên liệu, định lượng và đơn vị.
-   Quản lý phiên bản công thức.
-   Khai báo tỷ lệ hao hụt sơ chế.
-   Tính giá vốn nguyên liệu theo giá nhập.
-   Tính giá vốn món và biên lợi nhuận ước tính.
-   Liên kết công thức với sản phẩm bán.
-   Tính nhu cầu nguyên liệu dự kiến từ đơn hàng.
-   Ghi nhận nguyên liệu thực tế sử dụng khi có quy trình kiểm soát.
-   Ghi nhận món làm lại, món hỏng và nguyên liệu tiêu hao.
-   So sánh định lượng chuẩn với mức tiêu hao thực tế.

------------------------------------------------------------------------

## 13. Quản lý kho và hàng hóa

### 13.1. Danh mục hàng hóa/nguyên liệu

-   Mã hàng, tên hàng và nhóm hàng.
-   Đơn vị tính và quy đổi đơn vị.
-   Nhà cung cấp mặc định.
-   Giá nhập tham khảo.
-   Mức tồn tối thiểu/tối đa.
-   Hạn sử dụng và số lô.
-   Vị trí lưu kho.
-   Trạng thái đang sử dụng/ngừng sử dụng.
-   Phân biệt nguyên liệu, bao bì, hàng bán, vật tư và công cụ dụng cụ.

### 13.2. Quản lý nhiều kho

-   Tạo kho tổng và kho chi nhánh.
-   Phân quyền người phụ trách kho.
-   Theo dõi tồn theo từng kho.
-   Theo dõi tồn theo lô/hạn sử dụng khi cần.
-   Điều chuyển hàng giữa các kho.
-   Theo dõi hàng đang vận chuyển/chưa xác nhận nhận.

### 13.3. Nhập kho

-   Tạo phiếu nhập.
-   Nhập từ đơn mua hàng/nhà cung cấp.
-   Nhập hàng điều chuyển.
-   Nhập hàng trả lại hoặc điều chỉnh được duyệt.
-   Ghi số lượng đặt, số lượng nhận và số lượng đạt chất lượng.
-   Ghi giá nhập, chi phí liên quan và chứng từ.
-   Ghi nhận lô, hạn sử dụng.
-   Kiểm tra chất lượng hàng nhận.
-   Nhân viên lập phiếu, người có quyền duyệt.
-   Cập nhật tồn sau khi phiếu được duyệt.

### 13.4. Xuất kho

-   Xuất cấp nguyên liệu cho bếp.
-   Xuất bán hàng hóa.
-   Xuất điều chuyển.
-   Xuất dùng nội bộ.
-   Xuất hàng hỏng/hết hạn.
-   Xuất trả nhà cung cấp.
-   Ghi lý do, số lượng, người nhận và người duyệt.
-   Lưu chứng từ và lịch sử.

### 13.5. Kiểm kê

-   Tạo đợt kiểm kê theo kho hoặc nhóm hàng.
-   Phân công nhân viên kiểm kê.
-   Chốt thời điểm/số liệu kiểm kê theo quy trình.
-   Nhập số lượng thực tế.
-   So sánh tồn hệ thống và tồn thực tế.
-   Ghi nhận thừa, thiếu, hư hỏng và nguyên nhân.
-   Yêu cầu giải trình chênh lệch.
-   Quản lý duyệt điều chỉnh.
-   Tạo biên bản và lưu lịch sử kiểm kê.

### 13.6. Cảnh báo và kiểm soát tồn kho

-   Cảnh báo dưới định mức tối thiểu.
-   Cảnh báo hàng sắp hết hạn.
-   Cảnh báo hàng hết hạn.
-   Cảnh báo tồn kho âm hoặc biến động bất thường.
-   Cảnh báo nguyên liệu tiêu hao vượt định mức.
-   Gợi ý nhập hàng theo tồn kho và nhu cầu bán.
-   Báo cáo hàng chậm luân chuyển.
-   Hỗ trợ nguyên tắc FEFO (hết hạn trước xuất trước) hoặc FIFO theo
    loại hàng.

### 13.7. Điều chuyển kho/chi nhánh

1.  Chi nhánh gửi yêu cầu điều chuyển.
2.  Kho nguồn kiểm tra khả năng đáp ứng.
3.  Người có quyền duyệt yêu cầu.
4.  Kho nguồn lập phiếu xuất điều chuyển.
5.  Hàng được ghi nhận đang vận chuyển.
6.  Kho nhận xác nhận số lượng thực tế.
7.  Hệ thống cập nhật tồn hai bên và ghi nhận chênh lệch nếu có.

------------------------------------------------------------------------

## 14. Quản lý nhà cung cấp và mua hàng

-   Quản lý hồ sơ nhà cung cấp.
-   Quản lý sản phẩm và bảng giá từng nhà cung cấp.
-   Lưu lịch sử giá nhập.
-   So sánh giá và chất lượng nhà cung cấp.
-   Tạo đề xuất mua hàng từ cảnh báo tồn kho.
-   Nhân viên lập yêu cầu mua.
-   Quản lý duyệt yêu cầu.
-   Tạo đơn đặt hàng.
-   Theo dõi xác nhận và tiến độ giao hàng.
-   Nhận hàng và đối chiếu với đơn đặt.
-   Ghi nhận hàng thiếu, sai hoặc không đạt chất lượng.
-   Quản lý hóa đơn đầu vào.
-   Theo dõi công nợ phải trả và lịch thanh toán.
-   Đánh giá nhà cung cấp theo chất lượng, giá và thời gian giao.

------------------------------------------------------------------------

## 15. Quản lý bàn, đặt bàn và phục vụ tại chỗ

-   Quản lý khu vực và sơ đồ bàn.
-   Thiết lập sức chứa từng bàn.
-   Trạng thái bàn: trống, đã đặt, đang phục vụ, chờ dọn.
-   Khách đặt bàn trước.
-   Nhân viên xác nhận đặt bàn.
-   Check-in khách đến.
-   Gán đơn hàng vào bàn.
-   Gộp bàn, tách bàn hoặc chuyển bàn theo quyền.
-   Theo dõi thời gian sử dụng bàn.
-   Hủy đặt bàn và ghi nhận lý do.
-   Quản lý danh sách khách chờ nếu cửa hàng hỗ trợ.

------------------------------------------------------------------------

## 16. Quản lý giao hàng

-   Quản lý thông tin người giao hàng/shipper.
-   Phân công người giao đơn.
-   Ghi nhận thời điểm nhận và bàn giao đơn.
-   Cập nhật trạng thái đang giao/đã giao/giao thất bại.
-   Lưu thông tin người nhận và địa chỉ giao.
-   Ghi nhận phí giao hàng và khoản thu hộ nếu có.
-   Xử lý giao lại hoặc hoàn đơn.
-   Theo dõi thời gian giao.
-   Đối soát tiền thu hộ.
-   Có thể tích hợp bản đồ, định vị và đơn vị vận chuyển bên ngoài.

------------------------------------------------------------------------

## 17. Quản lý khách hàng và chăm sóc khách hàng

-   Quản lý hồ sơ khách hàng.
-   Quản lý địa chỉ giao hàng.
-   Xem lịch sử đơn và giá trị mua.
-   Phân nhóm khách hàng.
-   Quản lý điểm thành viên.
-   Quản lý cấp độ thành viên.
-   Ghi nhận đánh giá món ăn và dịch vụ.
-   Tiếp nhận phản hồi, khiếu nại.
-   Theo dõi trạng thái xử lý khiếu nại.
-   Gửi thông báo chương trình ưu đãi.
-   Quản lý yêu cầu xóa/cập nhật dữ liệu theo chính sách riêng tư.

------------------------------------------------------------------------

## 18. Khuyến mãi và chương trình khách hàng thân thiết

-   Tạo mã giảm giá theo số tiền hoặc phần trăm.
-   Tạo voucher theo chi nhánh, món hoặc nhóm khách hàng.
-   Cấu hình thời gian hiệu lực.
-   Cấu hình giá trị đơn tối thiểu và giới hạn lượt sử dụng.
-   Tạo combo.
-   Chương trình mua X tặng Y.
-   Khuyến mãi theo khung giờ/ngày.
-   Tích điểm theo đơn hàng đủ điều kiện.
-   Đổi điểm lấy ưu đãi.
-   Quản lý lịch sử phát hành và sử dụng voucher.
-   Kiểm soát điều kiện áp dụng và tránh sử dụng trùng trái quy định.

------------------------------------------------------------------------

## 19. Quản lý công việc, checklist và sự cố

### 19.1. Giao việc

-   Quản lý tạo công việc.
-   Gán người hoặc nhóm phụ trách.
-   Thiết lập hạn hoàn thành và mức độ ưu tiên.
-   Đính kèm hướng dẫn/tài liệu.
-   Cập nhật tiến độ.
-   Gửi nhắc việc.
-   Ghi nhận kết quả và người xác nhận.
-   Theo dõi công việc trễ hạn.

### 19.2. Checklist vận hành

**Checklist mở cửa:** - Kiểm tra vệ sinh. - Kiểm tra nguyên liệu và tủ
bảo quản. - Kiểm tra thiết bị. - Kiểm tra khu vực phục vụ. - Kiểm tra
tiền quỹ đầu ca. - Xác nhận cửa hàng sẵn sàng hoạt động.

**Checklist trong ca:** - Vệ sinh định kỳ. - Bổ sung nguyên liệu. - Kiểm
tra chất lượng món. - Kiểm tra khu vực khách hàng. - Theo dõi nhiệt độ
thiết bị bảo quản nếu áp dụng.

**Checklist đóng cửa:** - Kiểm kê hàng quan trọng. - Đối soát tiền
quỹ. - Xử lý đơn còn tồn. - Vệ sinh khu vực bếp và cửa hàng. - Tắt thiết
bị theo quy trình. - Khóa và bàn giao cửa hàng.

-   Cho phép chụp ảnh minh chứng.
-   Ghi nhận người thực hiện, thời gian và người kiểm tra.
-   Cảnh báo checklist chưa hoàn thành.

### 19.3. Quản lý sự cố

-   Ghi nhận sự cố về đơn hàng, khách hàng, nhân sự, kho hoặc thiết bị.
-   Phân loại mức độ nghiêm trọng.
-   Gán người xử lý.
-   Đính kèm hình ảnh/tài liệu.
-   Theo dõi tiến độ và thời hạn xử lý.
-   Ghi nhận nguyên nhân và phương án khắc phục.
-   Quản lý xác nhận hoàn tất.
-   Lưu lịch sử sự cố.

------------------------------------------------------------------------

## 20. Quản lý tài sản và bảo trì thiết bị

-   Quản lý danh mục tài sản, thiết bị.
-   Gán tài sản cho chi nhánh/khu vực/người phụ trách.
-   Lưu mã tài sản, ngày mua, giá trị và tình trạng.
-   Ghi nhận bảo hành.
-   Lập lịch bảo trì định kỳ.
-   Nhân viên báo hỏng.
-   Quản lý tạo yêu cầu sửa chữa.
-   Theo dõi chi phí sửa chữa.
-   Ghi nhận lịch sử bảo trì.
-   Cảnh báo lịch bảo dưỡng sắp đến.
-   Theo dõi thanh lý hoặc ngừng sử dụng.

------------------------------------------------------------------------

## 21. Thông báo và trao đổi nội bộ

-   Thông báo lịch làm mới hoặc thay đổi.
-   Thông báo yêu cầu đăng ký ca.
-   Thông báo duyệt/từ chối nghỉ phép, đổi ca.
-   Thông báo chấm công bất thường.
-   Thông báo KPI và bảng lương.
-   Thông báo đơn hàng mới cho nhân viên liên quan.
-   Thông báo món hết hàng cho bếp và phục vụ.
-   Thông báo tồn kho thấp cho quản lý/kho.
-   Thông báo công việc và checklist.
-   Thông báo sự cố.
-   Đánh dấu đã đọc/chưa đọc.
-   Lưu lịch sử gửi và trạng thái nhận.
-   Có thể bổ sung nhóm trao đổi nội bộ theo chi nhánh.

------------------------------------------------------------------------

## 22. Báo cáo và phân tích

### 22.1. Báo cáo bán hàng

-   Doanh thu theo ngày, tuần, tháng, năm.
-   Doanh thu theo chi nhánh và ca.
-   Doanh thu theo nhân viên/thu ngân.
-   Số đơn thành công, hủy và hoàn tiền.
-   Giá trị đơn trung bình.
-   Món bán chạy và bán chậm.
-   Doanh thu theo kênh bán.
-   Hiệu quả chương trình khuyến mãi.

### 22.2. Báo cáo kho

-   Nhập, xuất, tồn.
-   Giá trị tồn kho.
-   Hàng dưới định mức.
-   Hàng sắp hết hạn/hết hạn.
-   Chênh lệch kiểm kê.
-   Hao hụt và hư hỏng.
-   Tồn kho theo chi nhánh.
-   Lịch sử biến động từng mặt hàng.

### 22.3. Báo cáo nhân sự

-   Số lượng nhân viên theo chi nhánh/vị trí.
-   Lịch làm và mức độ đáp ứng nhân sự.
-   Giờ công, ca làm, tăng ca.
-   Đi muộn, về sớm, nghỉ phép.
-   KPI theo cá nhân/nhóm/chi nhánh.
-   Chi phí nhân sự.
-   Tình trạng nghỉ việc và biến động nhân sự.

### 22.4. Báo cáo tài chính quản trị

-   Tổng tiền nhập hàng.
-   Giá vốn hàng bán.
-   Chi phí nhân sự.
-   Chi phí vận hành.
-   Chi phí marketing.
-   Thu/chi và công nợ.
-   Lợi nhuận gộp và lợi nhuận ước tính.
-   Đối soát theo phương thức thanh toán.

Các báo cáo lợi nhuận chỉ chính xác khi dữ liệu giá vốn, chi phí, hoàn
tiền và tồn kho được ghi nhận đầy đủ. Báo cáo quản trị không mặc nhiên
thay thế sổ sách kế toán hoặc báo cáo thuế.

### 22.5. Xuất dữ liệu

-   Xuất Excel/CSV/PDF theo quyền.
-   Lọc theo thời gian, chi nhánh, nhân viên và trạng thái.
-   Lưu lịch sử người xuất dữ liệu.
-   Giới hạn dữ liệu nhạy cảm theo vai trò.

------------------------------------------------------------------------

## 23. Nhật ký hệ thống và kiểm soát

-   Lưu lịch sử đăng nhập và đăng xuất.
-   Lưu người tạo/sửa/xóa/duyệt dữ liệu.
-   Lưu giá trị trước và sau khi chỉnh sửa đối với dữ liệu quan trọng.
-   Lưu lý do hủy đơn, hoàn tiền, điều chỉnh kho và sửa công.
-   Lưu lịch sử thay đổi quyền.
-   Lưu lịch sử thay đổi giá và công thức món.
-   Lưu lịch sử duyệt phiếu nhập/xuất/kiểm kê.
-   Tìm kiếm nhật ký theo người dùng, thời gian và loại nghiệp vụ.
-   Không cho người dùng thông thường tự xóa nhật ký kiểm soát.

------------------------------------------------------------------------

## 24. Dashboard theo vai trò

### 24.1. Admin

-   Tổng doanh thu toàn hệ thống.
-   Doanh thu và hiệu quả từng chi nhánh.
-   Tổng số đơn và trạng thái đơn.
-   Tổng số nhân viên.
-   Tình trạng chấm công.
-   KPI tổng hợp.
-   Giá trị tồn kho và cảnh báo kho.
-   Chi phí, giá vốn và lợi nhuận ước tính.
-   Các yêu cầu đang chờ duyệt.

### 24.2. Quản lý chi nhánh

-   Doanh thu trong ngày/ca.
-   Đơn mới và đơn đang xử lý.
-   Nhân viên đang làm và nhân viên chưa đến ca.
-   Yêu cầu chấm công chờ duyệt.
-   Đăng ký ca và lịch làm.
-   Tình trạng kho và nguyên liệu sắp hết.
-   Checklist chưa hoàn thành.
-   Sự cố đang xử lý.
-   KPI nhân viên.
-   Đối soát tiền quỹ.

### 24.3. Nhân viên

-   Lịch làm cá nhân.
-   Đăng ký ca và trạng thái duyệt.
-   Chấm công vào/ra.
-   Tổng giờ công.
-   KPI cá nhân.
-   Phiếu lương.
-   Công việc được giao.
-   Thông báo.
-   Yêu cầu nghỉ phép/đổi ca và lịch sử.

### 24.4. Nhân viên bếp

-   Đơn chờ chế biến.
-   Đơn đang chế biến.
-   Món cần ưu tiên.
-   Thời gian xử lý.
-   Món hoàn thành.
-   Thông báo món hết nguyên liệu.
-   Báo món lỗi/làm lại.
-   Checklist vệ sinh và an toàn.

### 24.5. Khách hàng

-   Thực đơn và danh mục món.
-   Giỏ hàng.
-   Đơn hàng hiện tại.
-   Lịch sử đơn.
-   Địa chỉ giao hàng.
-   Voucher và điểm thành viên.
-   Đánh giá và hỗ trợ.

------------------------------------------------------------------------

## 25. Quy trình nghiệp vụ liên thông quan trọng

### 25.1. Quy trình đăng ký ca đến tính lương

1.  Admin/quản lý thiết lập ca và nhu cầu nhân sự.
2.  Nhân viên đăng ký ca và ngày không thể làm.
3.  Quản lý xem đăng ký, cân đối vị trí và số giờ.
4.  Quản lý xếp lịch chính thức và công bố.
5.  Nhân viên xác nhận đã xem lịch.
6.  Nhân viên chấm công vào/ra theo quy định IP và ca.
7.  Quản lý duyệt công và xử lý ngoại lệ.
8.  Hệ thống tổng hợp bảng công.
9.  Quản lý/Admin duyệt và khóa bảng công.
10. Hệ thống tính lương, tăng ca và thưởng KPI.
11. Nhân viên xem phiếu lương.

### 25.2. Quy trình đơn hàng đến trừ kho và KPI

1.  Khách hàng tạo đơn.
2.  Hệ thống kiểm tra giá, khuyến mãi và điều kiện bán.
3.  Nhân viên xác nhận đơn.
4.  Bếp nhận và chế biến món.
5.  Nhân viên bếp cập nhật tiến độ và hoàn thành.
6.  Đơn được đóng gói/giao/hoàn thành.
7.  Hệ thống ghi nhận doanh thu và dữ liệu KPI.
8.  Hệ thống ghi nhận tiêu hao nguyên liệu theo công thức và quy tắc
    xuất kho đã cấu hình.
9.  Các trường hợp làm lại, hủy sau chế biến hoặc thất thoát được ghi
    nhận riêng.
10. Dữ liệu được đưa vào báo cáo bán hàng, kho và hiệu suất.

### 25.3. Quy trình cảnh báo thiếu hàng đến nhập kho

1.  Hệ thống kiểm tra tồn kho và định mức.
2.  Khi tồn xuống dưới mức tối thiểu, tạo cảnh báo.
3.  Nhân viên kho lập đề xuất mua hàng.
4.  Quản lý kiểm tra và duyệt.
5.  Tạo đơn đặt hàng nhà cung cấp.
6.  Nhà cung cấp giao hàng.
7.  Nhân viên kiểm tra số lượng, chất lượng, lô và hạn sử dụng.
8.  Quản lý duyệt phiếu nhập.
9.  Tồn kho được cập nhật.
10. Công nợ nhà cung cấp được ghi nhận nếu phát sinh.

### 25.4. Quy trình bàn giao ca

1.  Nhân viên kết thúc ca và thực hiện checklist.
2.  Đối soát tiền quỹ, đơn đang xử lý và nguyên liệu cần bàn giao.
3.  Ghi nhận sự cố hoặc công việc chưa hoàn thành.
4.  Nhân viên ca tiếp theo kiểm tra và xác nhận nhận bàn giao.
5.  Quản lý kiểm tra các mục chưa khớp.
6.  Lưu biên bản bàn giao và lịch sử.

------------------------------------------------------------------------

## 26. Danh sách module tổng thể

    STT Module                Phạm vi chức năng
  ----- --------------------- -------------------------------------
      1 Authentication        Đăng nhập, đăng xuất, xác thực
      2 User Management       Tài khoản người dùng
      3 Role & Permission     Vai trò, quyền, phạm vi dữ liệu
      4 Branch Management     Chi nhánh, cấu hình cửa hàng
      5 Employee Management   Hồ sơ và quá trình làm việc
      6 Contract Management   Hợp đồng và hồ sơ nhân sự
      7 Shift Management      Đăng ký ca, xếp lịch, đổi ca
      8 Attendance            Chấm công IP, duyệt công, bảng công
      9 Leave Management      Nghỉ phép, nghỉ đột xuất
     10 Overtime              Đăng ký và duyệt tăng ca
     11 Handover              Bàn giao ca
     12 KPI Management        Chỉ tiêu, kết quả, đánh giá
     13 Payroll               Lương, thưởng, phụ cấp, tạm ứng
     14 Product/Menu          Danh mục món và thực đơn
     15 Order Management      Đặt món và xử lý đơn
     16 Payment               Thanh toán, hoàn tiền, đối soát
     17 Cashier               Thu ngân và tiền quỹ
     18 Kitchen Display       Màn hình bếp và chế biến
     19 Recipe Management     Công thức, định lượng, giá vốn
     20 Inventory             Kho, nhập, xuất, tồn, kiểm kê
     21 Stock Transfer        Điều chuyển kho
     22 Supplier              Nhà cung cấp
     23 Purchase Management   Đề xuất mua và đơn đặt hàng
     24 Table Management      Bàn, khu vực, đặt bàn
     25 Delivery Management   Giao hàng và đối soát
     26 Customer Management   Hồ sơ và lịch sử khách hàng
     27 Promotion             Voucher, combo, khuyến mãi
     28 Loyalty               Điểm và cấp độ thành viên
     29 Task Management       Giao việc và theo dõi
     30 Checklist             Checklist mở/đóng cửa, vệ sinh
     31 Incident Management   Sự cố và xử lý
     32 Asset Management      Tài sản và thiết bị
     33 Maintenance           Bảo trì, sửa chữa
     34 Notification          Thông báo
     35 Reports & Analytics   Báo cáo và thống kê
     36 Audit Log             Nhật ký hệ thống

------------------------------------------------------------------------

## 27. Đề xuất cấu trúc dữ liệu

Tên bảng/collection tham khảo, cần chuẩn hóa thêm theo hệ quản trị cơ sở
dữ liệu và thiết kế kỹ thuật.

### 27.1. Tài khoản và tổ chức

-   `users`
-   `roles`
-   `permissions`
-   `role_permissions`
-   `user_roles`
-   `branches`
-   `branch_members`
-   `branch_networks`
-   `user_devices`

### 27.2. Nhân sự và lịch làm

-   `employees`
-   `employee_positions`
-   `employee_contracts`
-   `shift_templates`
-   `shift_periods`
-   `shift_requirements`
-   `shift_registrations`
-   `shift_assignments`
-   `shift_change_requests`
-   `leave_requests`
-   `overtime_requests`
-   `attendance_records`
-   `attendance_requests`
-   `attendance_approvals`
-   `timesheets`
-   `handover_records`

### 27.3. KPI và lương

-   `kpi_templates`
-   `kpi_criteria`
-   `kpi_targets`
-   `kpi_results`
-   `kpi_reviews`
-   `kpi_appeals`
-   `payroll_periods`
-   `payrolls`
-   `payroll_items`
-   `salary_adjustments`
-   `bonus_records`
-   `salary_advances`

### 27.4. Thực đơn và đơn hàng

-   `categories`
-   `products`
-   `product_variants`
-   `toppings`
-   `product_toppings`
-   `combos`
-   `orders`
-   `order_items`
-   `order_status_logs`
-   `payments`
-   `refunds`
-   `cash_sessions`
-   `cash_transactions`
-   `kitchen_tasks`
-   `kitchen_status_logs`

### 27.5. Kho và mua hàng

-   `inventory_items`
-   `inventory_categories`
-   `units`
-   `unit_conversions`
-   `warehouses`
-   `stock_balances`
-   `stock_transactions`
-   `stock_receipts`
-   `stock_issues`
-   `stock_transfers`
-   `stock_transfer_items`
-   `stocktakes`
-   `stocktake_items`
-   `stock_lots`
-   `recipes`
-   `recipe_items`
-   `suppliers`
-   `purchase_requests`
-   `purchase_orders`
-   `purchase_order_items`
-   `supplier_invoices`
-   `supplier_payments`

### 27.6. Khách hàng và vận hành

-   `customers`
-   `customer_addresses`
-   `reviews`
-   `loyalty_accounts`
-   `loyalty_transactions`
-   `vouchers`
-   `voucher_usages`
-   `tables`
-   `table_reservations`
-   `deliveries`
-   `tasks`
-   `task_assignments`
-   `checklists`
-   `checklist_items`
-   `checklist_submissions`
-   `incidents`
-   `assets`
-   `maintenance_records`
-   `notifications`
-   `notification_reads`
-   `audit_logs`

------------------------------------------------------------------------

## 28. Nguyên tắc nghiệp vụ và dữ liệu cần tuân thủ

-   Dữ liệu đơn hàng, thanh toán, chấm công và giao dịch kho cần có lịch
    sử trạng thái.
-   Không xóa cứng các giao dịch đã phát sinh; ưu tiên hủy, đảo giao
    dịch hoặc điều chỉnh có nhật ký.
-   Phiếu nhập/xuất/điều chuyển chỉ cập nhật tồn chính thức theo trạng
    thái được duyệt.
-   Tồn kho cần được tính từ giao dịch kho hoặc cơ chế cân đối có kiểm
    soát, tránh nhiều nơi tự sửa số lượng.
-   Phải phân biệt tồn thực tế, tồn khả dụng, tồn đang giữ cho đơn và
    hàng đang điều chuyển.
-   Chỉ tính lương từ bảng công đã được duyệt/khóa theo quy trình.
-   KPI phải có nguồn dữ liệu, công thức, kỳ áp dụng và lịch sử phiên
    bản.
-   Hoàn tiền, hủy đơn sau chế biến và hàng hỏng phải có lý do, người
    duyệt và tác động tài chính/kho rõ ràng.
-   Các thao tác quản trị quan trọng phải có audit log.
-   Dữ liệu cá nhân, lương và thông tin khách hàng cần được giới hạn
    truy cập.
-   Cần có sao lưu, phân quyền API, xác thực, kiểm soát truy cập và quy
    trình phục hồi dữ liệu.

------------------------------------------------------------------------

## 29. Lộ trình triển khai đề xuất

### Giai đoạn 1 --- Nền tảng bán hàng

-   Authentication và phân quyền.
-   Quản lý chi nhánh.
-   Quản lý món ăn/thực đơn.
-   Giỏ hàng và đặt hàng.
-   Quản lý đơn hàng.
-   Thanh toán cơ bản.
-   Màn hình bếp.
-   Thông báo đơn hàng.

### Giai đoạn 2 --- Nhân sự và lịch làm

-   Hồ sơ nhân viên.
-   Đăng ký ca.
-   Quản lý xếp lịch chính thức.
-   Đổi ca và nghỉ phép.
-   Chấm công IP và duyệt ngoại lệ.
-   Bảng công.
-   Bàn giao ca.

### Giai đoạn 3 --- Kho và mua hàng

-   Danh mục nguyên liệu.
-   Quản lý kho và định mức.
-   Nhập/xuất/điều chuyển.
-   Kiểm kê.
-   Công thức và định lượng món.
-   Nhà cung cấp và mua hàng.
-   Cảnh báo tồn kho.

### Giai đoạn 4 --- KPI và tài chính nhân sự

-   KPI theo vị trí.
-   Đánh giá và khiếu nại KPI.
-   Tính lương.
-   Thưởng, phụ cấp và tăng ca.
-   Báo cáo hiệu suất nhân sự.

### Giai đoạn 5 --- Quản trị vận hành nâng cao

-   Thu ngân và đối soát quỹ.
-   Quản lý bàn và đặt bàn.
-   Giao hàng.
-   Khách hàng thân thiết và khuyến mãi.
-   Công việc, checklist và sự cố.
-   Tài sản và bảo trì.
-   Báo cáo quản trị toàn diện.

### Giai đoạn 6 --- Tối ưu và mở rộng

-   Quản lý nhiều chi nhánh nâng cao.
-   Dự báo nhu cầu nguyên liệu.
-   Phân tích hiệu quả món ăn.
-   Đề xuất lịch nhân sự theo nhu cầu bán.
-   Phát hiện bất thường trong kho và vận hành.
-   Tích hợp đối tác giao hàng, thanh toán và hóa đơn theo nhu cầu.

------------------------------------------------------------------------

## 30. Phạm vi cần xác nhận trước khi phát triển

Tài liệu này là danh mục nghiệp vụ tổng hợp. Trước khi thiết kế
database/API và giao diện chính thức, cần chốt:

1.  Hệ thống phục vụ một cửa hàng, chuỗi chi nhánh hay nhiều nhà hàng
    độc lập.
2.  Có bán tại bàn, mang đi, giao hàng hay đủ cả ba.
3.  Có quản lý shipper nội bộ hay kết nối đơn vị vận chuyển.
4.  Có cần quản lý thu ngân, tiền quỹ và công nợ chi tiết không.
5.  Quy trình chấm công IP: tự động ghi nhận hay luôn cần quản lý duyệt.
6.  Có dùng GPS, QR theo ca hoặc đăng ký thiết bị ngoài IP không.
7.  Chính sách lương, tăng ca, nghỉ phép và KPI thực tế.
8.  Cách trừ kho: khi xác nhận chế biến, khi hoàn thành món hay theo
    phiếu xuất kho.
9.  Có kho tổng và điều chuyển giữa chi nhánh không.
10. Có cần tích hợp hóa đơn điện tử, cổng thanh toán và đơn vị giao hàng
    không.

**Kết luận:** Hệ thống nên được thiết kế theo hướng module hóa, phân
quyền theo vai trò và chi nhánh, dùng chung dữ liệu giữa bán hàng, bếp,
kho và nhân sự. Những nghiệp vụ quan trọng nhất cần liên thông là đăng
ký ca → xếp lịch → chấm công → bảng công → lương; đơn hàng → chế biến →
tiêu hao kho → doanh thu/KPI; cảnh báo tồn → đề xuất mua → duyệt mua →
nhập kho → kiểm kê.
