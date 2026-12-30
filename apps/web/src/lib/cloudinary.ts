const UPLOAD_SEGMENT = '/image/upload/';
const BRAND_FOLDER = 'drink-shop/brand';

export const getImageUrl = (url: string, size: number) =>
  url.replace(UPLOAD_SEGMENT, `${UPLOAD_SEGMENT}c_fill,w_${size},h_${size},f_auto,q_auto/`);

export function getBrandImageUrl(name: string) {
  const account = process.env.CLOUDINARY_URL;
  if (!account) return null;
  return `https://res.cloudinary.com/${new URL(account).hostname}${UPLOAD_SEGMENT}f_auto,q_auto/${BRAND_FOLDER}/${name}`;
}
