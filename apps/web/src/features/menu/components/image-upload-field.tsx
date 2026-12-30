import { Button, FileButton, Group, Text } from '@mantine/core';
import { IconPhoto } from '@tabler/icons-react';
import Image from 'next/image';
import { getImageUrl } from '@/lib/cloudinary';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { menuApi } from '../api/menu.api';

const PREVIEW_SIZE = 72;

interface ImageUploadFieldProps {
  value: string | null;
  savedUrl: string | null;
  onChange: (url: string | null) => void;
}

export function ImageUploadField({ value, savedUrl, onChange }: ImageUploadFieldProps) {
  const replace = (url: string | null) => {
    if (value && value !== savedUrl) void menuApi.releaseImage(value);
    onChange(url);
  };
  const upload = useApiMutation({ mutationFn: menuApi.uploadImage, onSuccess: ({ url }) => replace(url) });
  return (
    <Group>
      {value && (
        <Image
          src={getImageUrl(value, PREVIEW_SIZE * 2)}
          alt="Ảnh món"
          width={PREVIEW_SIZE}
          height={PREVIEW_SIZE}
          unoptimized
          style={{ objectFit: 'cover', borderRadius: 6 }}
        />
      )}
      <FileButton accept="image/jpeg,image/png,image/webp" onChange={(file) => file && upload.mutate(file)}>
        {(props) => (
          <Button {...props} variant="default" loading={upload.isPending} leftSection={<IconPhoto size={16} />}>
            {value ? 'Đổi ảnh' : 'Tải ảnh lên'}
          </Button>
        )}
      </FileButton>
      {value ? (
        <Button variant="subtle" color="red" onClick={() => replace(null)}>
          Bỏ ảnh
        </Button>
      ) : (
        <Text size="xs" c="dimmed">
          JPG, PNG hoặc WebP, tối đa 3 MB. Ảnh được lưu vào kho ảnh của quán
        </Text>
      )}
    </Group>
  );
}
