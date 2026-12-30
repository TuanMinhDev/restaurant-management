import { prisma } from '../../src/config/database';
import { findMenuPhotoUrl, isMenuPhotoUrl } from './menu-photos';

async function linkProducts() {
  const products = await prisma.product.findMany({ select: { id: true, name: true, imageUrl: true } });
  let linked = 0;
  for (const { id, name, imageUrl } of products) {
    const photoUrl = findMenuPhotoUrl(name);
    const canReplace = !imageUrl || isMenuPhotoUrl(imageUrl);
    if (!photoUrl || !canReplace || photoUrl === imageUrl) continue;
    await prisma.product.update({ where: { id }, data: { imageUrl: photoUrl } });
    linked += 1;
  }
  console.log(`Đã gắn ảnh trong kho cho ${linked} món, giữ nguyên ${products.length - linked} món`);
}

linkProducts().finally(() => prisma.$disconnect());
