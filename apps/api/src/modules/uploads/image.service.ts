import { prisma } from '../../config/database';
import { deleteFromCloudinary } from '../../lib/cloudinary';

export async function releaseImage(url: string | null) {
  if (!url) return false;
  if (await prisma.product.count({ where: { imageUrl: url } })) return false;
  return deleteFromCloudinary(url);
}
