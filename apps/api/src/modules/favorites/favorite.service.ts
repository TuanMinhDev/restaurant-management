import { prisma } from '../../config/database';
import { badRequest, notFound } from '../../lib/app-error';

const MAX_FAVORITES = 100;

export async function listFavoriteIds(userId: number) {
  const favorites = await prisma.favoriteProduct.findMany({
    where: { userId },
    select: { productId: true },
    orderBy: { createdAt: 'desc' },
  });
  return favorites.map(({ productId }) => productId);
}

export async function addFavorite(userId: number, productId: number) {
  if (!(await prisma.product.count({ where: { id: productId } }))) throw notFound('Không tìm thấy món');
  const key = { userId_productId: { userId, productId } };
  if (await prisma.favoriteProduct.count({ where: { userId, productId } })) return;
  if ((await prisma.favoriteProduct.count({ where: { userId } })) >= MAX_FAVORITES) {
    throw badRequest(`Lưu tối đa ${MAX_FAVORITES} món yêu thích`, 'FAVORITE_LIMIT');
  }
  await prisma.favoriteProduct.upsert({ where: key, create: { userId, productId }, update: {} });
}

export async function removeFavorite(userId: number, productId: number) {
  await prisma.favoriteProduct.deleteMany({ where: { userId, productId } });
}
