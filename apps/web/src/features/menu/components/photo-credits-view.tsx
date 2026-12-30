'use client';

import { Anchor, Container, List, ListItem, Text, Title } from '@mantine/core';
import { PHOTO_CREDITS } from '../lib/photo-credits';

export function PhotoCreditsView() {
  return (
    <Container size="sm" py="xl">
      <Title order={1} fz={30}>
        Nguồn ảnh
      </Title>
      <Text mt="xs" mb="lg">
        Hình cốc nước, nhân vật và phong cảnh là hình Tiệm Trà tự vẽ. Riêng ảnh bánh dưới đây là ảnh có giấy phép tự do,
        đã được tách nền và ghép vào cùng khung hình; ảnh ghi CC BY-SA, kể cả bản đã chỉnh, được chia sẻ lại theo cùng
        giấy phép.
      </Text>
      <List listStyleType="none" spacing="md">
        {PHOTO_CREDITS.map(({ photo, title, author, license, url }) => (
          <ListItem key={photo}>
            <Anchor href={url} target="_blank" rel="noreferrer" size="sm" fw={600}>
              {title}
            </Anchor>
            <Text size="xs" c="dimmed">
              {author}, {license}
            </Text>
          </ListItem>
        ))}
      </List>
    </Container>
  );
}
