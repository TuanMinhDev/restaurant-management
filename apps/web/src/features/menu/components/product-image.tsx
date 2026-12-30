import { IconCup } from '@tabler/icons-react';
import Image from 'next/image';
import { getImageUrl } from '@/lib/cloudinary';
import classes from './product-image.module.css';

const IMAGE_SIZE = 320;

interface ProductImageProps {
  imageUrl: string | null;
  size?: number;
}

export function ProductImage({ imageUrl, size = IMAGE_SIZE }: ProductImageProps) {
  if (!imageUrl) {
    return (
      <div className={classes.placeholder}>
        <IconCup size="40%" stroke={1} />
      </div>
    );
  }
  return (
    <Image
      src={getImageUrl(imageUrl, size * 2)}
      alt=""
      width={size}
      height={size}
      unoptimized
      className={classes.photo}
    />
  );
}
