import Image from 'next/image';
import { getImageUrl } from '@/lib/cloudinary';
import { DrinkIllustration } from './drink-illustration';

const IMAGE_SIZE = 320;

interface ProductImageProps {
  name: string;
  imageUrl: string | null;
}

export function ProductImage({ name, imageUrl }: ProductImageProps) {
  if (!imageUrl) return <DrinkIllustration name={name} />;
  return (
    <Image
      src={getImageUrl(imageUrl, IMAGE_SIZE * 2)}
      alt=""
      width={IMAGE_SIZE}
      height={IMAGE_SIZE}
      unoptimized
      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
    />
  );
}
