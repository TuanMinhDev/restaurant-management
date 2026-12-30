'use client';

import { Button, Paper, Text, Title } from '@mantine/core';
import { IconCup, IconHeartHandshake, IconLeaf } from '@tabler/icons-react';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { InfoPage } from './info-page';
import classes from './info-page.module.css';

const VALUES = [
  {
    icon: IconLeaf,
    title: 'Nguyên liệu rõ ràng',
    text: 'Trà ủ trong ngày, trái cây cắt mới, sữa và topping đều có công thức định lượng cho từng cốc.',
  },
  {
    icon: IconCup,
    title: 'Pha khi bạn đặt',
    text: 'Quầy chỉ bắt đầu pha khi nhận đơn, nên cốc đến tay bạn luôn là cốc vừa làm.',
  },
  {
    icon: IconHeartHandshake,
    title: 'Nghe khách nói',
    text: 'Sau mỗi đơn bạn có thể chấm điểm hoặc gửi góp ý, cửa hàng đọc và trả lời từng cái.',
  },
];

const STEPS = [
  'Chọn chi nhánh gần bạn và hình thức nhận: giao tận nơi hoặc đến lấy.',
  'Chọn món, chỉnh mức đường, mức đá và topping theo ý.',
  'Thanh toán bằng tiền mặt hoặc chuyển khoản, rồi theo dõi đơn ngay trên trang.',
];

export function AboutView() {
  return (
    <InfoPage
      title="Về Tiệm Trà"
      lead="Một tiệm nước nhỏ bán trà sữa, trà trái cây, cà phê và nước ép, đặt nhanh trên mạng và giao tận nơi."
    >
      <div className={classes.cards}>
        {VALUES.map(({ icon: Icon, title, text }) => (
          <article key={title} className={classes.card}>
            <span className={classes.cardIcon}>
              <Icon size={24} stroke={1.8} />
            </span>
            <Title order={2} fz={20}>
              {title}
            </Title>
            <Text size="sm" c="dimmed" mt={6}>
              {text}
            </Text>
          </article>
        ))}
      </div>
      <Paper p="lg">
        <Title order={2} fz={22} mb="md">
          Đặt nước trong ba bước
        </Title>
        <ol className={classes.steps}>
          {STEPS.map((step) => (
            <li key={step}>
              <Text pt={5}>{step}</Text>
            </li>
          ))}
        </ol>
      </Paper>
      <div className={classes.cta}>
        <div>
          <Title order={2} fz={24}>
            Hôm nay bạn uống gì?
          </Title>
          <Text opacity={0.9}>Xem thực đơn và đặt cốc đầu tiên.</Text>
        </div>
        <Button component={Link} href={ROUTES.home} variant="white" radius="xl" size="md">
          Xem thực đơn
        </Button>
      </div>
    </InfoPage>
  );
}
