import { IconCup } from '@tabler/icons-react';
import Image from 'next/image';
import { getImageUrl } from '@/lib/cloudinary';
import { getProductPhoto } from '../lib/product-photo';
import classes from './product-image.module.css';

const IMAGE_SIZE = 320;

interface ProductImageProps {
  name: string;
  imageUrl: string | null;
}

export function ProductImage({ name, imageUrl }: ProductImageProps) {
  const src = imageUrl ? getImageUrl(imageUrl, IMAGE_SIZE * 2) : getProductPhoto(name);
  if (!src) {
    return (
      <div className={classes.placeholder}>
        <IconCup size="40%" stroke={1} />
      </div>
    );
  }
  return <Image src={src} alt="" width={IMAGE_SIZE} height={IMAGE_SIZE} unoptimized className={classes.photo} />;
}
