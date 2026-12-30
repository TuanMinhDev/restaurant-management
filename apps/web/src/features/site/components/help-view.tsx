'use client';

import { Accordion, Button, Paper, Text, Title } from '@mantine/core';
import {
  BIRTHDAY_GIFT,
  FREE_CUP_VALUE,
  POINT_VALUE,
  SPEND_PER_POINT,
  STAMPS_PER_FREE_CUP,
  formatCurrency,
} from '@restaurant/shared';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { InfoPage } from './info-page';
import classes from './info-page.module.css';

const GROUPS = [
  {
    title: 'Đặt hàng và giao hàng',
    questions: [
      {
        question: 'Tôi đặt nước như thế nào?',
        answer:
          'Chọn chi nhánh và hình thức nhận ở đầu trang Thực đơn, thêm món vào giỏ rồi bấm Đặt hàng. Bạn cần đăng nhập để đặt và theo dõi đơn.',
      },
      {
        question: 'Phí giao hàng tính ra sao?',
        answer:
          'Mỗi chi nhánh có phí giao, mức đơn tối thiểu và mức miễn phí giao riêng. Các mức này hiện ngay dưới ô chọn chi nhánh và ở trang Cửa hàng.',
      },
      {
        question: 'Ai giao nước cho tôi?',
        answer:
          'Cửa hàng gọi tài xế Grab hoặc Xanh SM khi nước pha xong. Trạng thái đơn chuyển sang Đang giao khi tài xế nhận nước.',
      },
      {
        question: 'Tôi hủy đơn được không?',
        answer:
          'Bạn tự hủy được khi đơn còn ở trạng thái Chờ xác nhận, bằng nút Hủy đơn trong trang đơn hàng. Sau khi cửa hàng đã xác nhận, hãy gọi chi nhánh để được hỗ trợ.',
      },
    ],
  },
  {
    title: 'Thanh toán',
    questions: [
      {
        question: 'Có những cách thanh toán nào?',
        answer:
          'Tiền mặt khi nhận nước hoặc chuyển khoản ngân hàng. Với chuyển khoản, trang đơn hàng hiện số tài khoản và nội dung cần ghi.',
      },
      {
        question: 'Đơn đã chuyển khoản mà bị hủy thì sao?',
        answer: 'Cửa hàng hoàn tiền về tài khoản bạn đã chuyển. Trang đơn hàng sẽ ghi rõ đơn đang được hoàn tiền.',
      },
    ],
  },
  {
    title: 'Điểm, thẻ tích cốc và quà',
    questions: [
      {
        question: 'Điểm tích như thế nào?',
        answer: `Mỗi ${formatCurrency(SPEND_PER_POINT)} tiền món được 1 điểm, hạng thành viên càng cao hệ số càng lớn. Mỗi điểm trừ được ${formatCurrency(POINT_VALUE)} khi đặt món.`,
      },
      {
        question: 'Thẻ tích cốc là gì?',
        answer: `Mỗi cốc nước trong đơn hoàn thành được một dấu. Đủ ${STAMPS_PER_FREE_CUP} dấu bạn nhận một mã tặng cốc trị giá đến ${formatCurrency(FREE_CUP_VALUE)}.`,
      },
      {
        question: 'Quà sinh nhật nhận ở đâu?',
        answer: `Thêm ngày sinh trong mục Tài khoản. Vào tháng sinh nhật bạn nhận mã giảm ${BIRTHDAY_GIFT.percent}%, tối đa ${formatCurrency(BIRTHDAY_GIFT.maxDiscount)}, xem ở trang Điểm và ưu đãi.`,
      },
    ],
  },
  {
    title: 'Tài khoản và góp ý',
    questions: [
      {
        question: 'Tôi muốn đổi mật khẩu hoặc địa chỉ giao hàng',
        answer: 'Vào mục Tài khoản để sửa thông tin cá nhân, lưu nhiều địa chỉ giao hàng và đổi mật khẩu.',
      },
      {
        question: 'Nước bị sai hoặc thiếu thì báo ở đâu?',
        answer:
          'Mở đơn hàng đó và dùng phần Báo vấn đề. Cửa hàng nhận được ngay và phản hồi cho bạn. Bạn cũng có thể chấm điểm đơn sau khi hoàn thành.',
      },
    ],
  },
];

export function HelpView() {
  return (
    <InfoPage title="Hỗ trợ" lead="Những câu khách hay hỏi nhất về đặt hàng, thanh toán và ưu đãi.">
      {GROUPS.map(({ title, questions }) => (
        <Paper key={title} p="lg">
          <Title order={2} fz={22} mb="xs">
            {title}
          </Title>
          <Accordion variant="separated" radius="lg">
            {questions.map(({ question, answer }) => (
              <Accordion.Item key={question} value={question}>
                <Accordion.Control>
                  <Text fw={600}>{question}</Text>
                </Accordion.Control>
                <Accordion.Panel>{answer}</Accordion.Panel>
              </Accordion.Item>
            ))}
          </Accordion>
        </Paper>
      ))}
      <div className={classes.cta}>
        <div>
          <Title order={2} fz={24}>
            Chưa thấy câu trả lời?
          </Title>
          <Text opacity={0.9}>Gọi thẳng chi nhánh gần bạn, số điện thoại có ở trang Cửa hàng.</Text>
        </div>
        <Button component={Link} href={ROUTES.stores} variant="white" radius="xl" size="md">
          Xem cửa hàng
        </Button>
      </div>
    </InfoPage>
  );
}
