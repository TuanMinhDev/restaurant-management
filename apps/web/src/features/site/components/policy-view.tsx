import { Paper, Text, Title } from '@mantine/core';
import { InfoPage } from './info-page';
import classes from './info-page.module.css';

const POLICIES = [
  {
    id: 'ordering',
    title: 'Đặt hàng và thanh toán',
    items: [
      'Giá trên thực đơn là giá của chi nhánh bạn đang chọn và có thể khác nhau giữa các chi nhánh.',
      'Đơn được ghi nhận khi bạn bấm Đặt hàng và cửa hàng xác nhận. Đơn chuyển khoản được pha sau khi cửa hàng nhận tiền.',
      'Mỗi đơn dùng được một mã giảm giá, có thể dùng kèm điểm tích lũy.',
    ],
  },
  {
    id: 'delivery',
    title: 'Giao hàng',
    items: [
      'Cửa hàng giao trong khu vực ghi ở từng chi nhánh, qua tài xế Grab hoặc Xanh SM.',
      'Phí giao, mức đơn tối thiểu và mức miễn phí giao hiện trước khi bạn đặt.',
      'Nếu không liên lạc được với bạn khi giao, cửa hàng sẽ gọi lại để hẹn cách nhận.',
    ],
  },
  {
    id: 'refund',
    title: 'Hủy đơn, đổi trả và hoàn tiền',
    items: [
      'Bạn tự hủy được khi đơn còn chờ xác nhận. Sau đó hãy gọi chi nhánh.',
      'Nước pha sai, thiếu món hoặc có vấn đề về chất lượng: báo trong trang đơn hàng để được pha lại hoặc hoàn tiền.',
      'Đơn đã chuyển khoản bị hủy được hoàn về tài khoản đã chuyển.',
    ],
  },
  {
    id: 'privacy',
    title: 'Thông tin cá nhân',
    items: [
      'Cửa hàng lưu họ tên, số điện thoại, email và địa chỉ giao hàng để xử lý đơn của bạn.',
      'Giới tính và ngày sinh là không bắt buộc, chỉ dùng để gửi ưu đãi phù hợp như quà sinh nhật.',
      'Thông tin của bạn không được bán hay chia sẻ cho bên khác ngoài đơn vị giao hàng của đơn đó.',
    ],
  },
];

export function PolicyView() {
  return (
    <InfoPage
      title="Chính sách và điều khoản"
      lead="Các quy định khi bạn đặt nước tại Tiệm Trà, viết ngắn gọn để dễ đọc."
    >
      {POLICIES.map(({ id, title, items }) => (
        <Paper key={id} id={id} p="lg" className={classes.policy}>
          <Title order={2} fz={22}>
            {title}
          </Title>
          <ul>
            {items.map((item) => (
              <li key={item}>
                <Text>{item}</Text>
              </li>
            ))}
          </ul>
        </Paper>
      ))}
    </InfoPage>
  );
}
