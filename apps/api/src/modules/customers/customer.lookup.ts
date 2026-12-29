import { type CustomerLookup, ROLES, getLoyaltyTier } from '@restaurant/shared';
import { type DbClient, prisma } from '../../config/database';
import { getYearlySpend } from '../promotions/loyalty.service';

export const findCustomerByPhone = (db: DbClient, phone: string | null) =>
  phone
    ? db.user.findFirst({
        where: { phone, status: 'ACTIVE', roles: { some: { role: { code: ROLES.CUSTOMER } } } },
        select: { id: true, fullName: true, phone: true },
      })
    : null;

export async function lookupCustomer(phone: string): Promise<CustomerLookup | null> {
  const user = await findCustomerByPhone(prisma, phone);
  if (!user) return null;
  const [profile, spend] = await Promise.all([
    prisma.customerProfile.findUnique({ where: { userId: user.id } }),
    getYearlySpend(prisma, user.id),
  ]);
  return {
    id: user.id,
    name: user.fullName,
    phone: user.phone,
    points: profile?.points ?? 0,
    tier: getLoyaltyTier(spend),
  };
}
