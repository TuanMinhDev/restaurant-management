'use client';

import { Anchor, Box, Container, Group, List, ListItem, Text, Title } from '@mantine/core';
import Image from 'next/image';
import { PHOTO_CREDITS } from '../lib/photo-credits';
import { getPhotoUrl } from '../lib/product-photo';

const THUMBNAIL_SIZE = 56;

export function PhotoCreditsView() {
  return (
    <Container size="sm" py="xl">
      <Title order={1} fz={30}>
        Nguồn ảnh
      </Title>
      <Text mt="xs" mb="lg">
        Ảnh đã được tách nền, chỉnh sáng và ghép lên cùng một mặt bàn. Các ảnh ghi CC BY-SA, kể cả bản đã chỉnh, được
        chia sẻ lại theo cùng giấy phép.
      </Text>
      <List listStyleType="none" spacing="md">
        {PHOTO_CREDITS.map(({ photo, title, author, license, url }) => (
          <ListItem key={photo}>
            <Group wrap="nowrap" align="center">
              <Image src={getPhotoUrl(photo)} alt="" width={THUMBNAIL_SIZE} height={THUMBNAIL_SIZE} unoptimized />
              <Box>
                <Anchor href={url} target="_blank" rel="noreferrer" size="sm" fw={600}>
                  {title}
                </Anchor>
                <Text size="xs" c="dimmed">
                  {author}, {license}
                </Text>
              </Box>
            </Group>
          </ListItem>
        ))}
      </List>
    </Container>
  );
}
