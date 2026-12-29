'use client';

import { PERMISSIONS } from '@restaurant/shared';
import { PageHeader } from '@/components/layout/page-header';
import { RouteTabs } from '@/components/ui/route-tabs';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { BranchOptionPanel } from './branch-option-panel';
import { BranchProductPanel } from './branch-product-panel';
import { CategoryPanel } from './category-panel';
import { ProductPanel } from './product-panel';

export function MenuManagementView() {
  const { can } = usePermissions();
  const canManage = can(PERMISSIONS.MENU_MANAGE);
  const products = {
    value: 'products',
    label: 'Đồ uống và món kèm',
    content: <ProductPanel canManage={canManage} />,
  };
  const branch = { value: 'branch', label: 'Giá và tình trạng', content: <BranchProductPanel /> };
  return (
    <>
      <PageHeader title="Thực đơn" />
      <RouteTabs
        tabs={[
          ...(canManage ? [products, branch] : [branch, products]),
          {
            value: 'options',
            label: 'Size và topping',
            content: <BranchOptionPanel />,
            isHidden: !can(PERMISSIONS.MENU_AVAILABILITY),
          },
          { value: 'categories', label: 'Danh mục', content: <CategoryPanel canManage={canManage} /> },
        ]}
      />
    </>
  );
}
