'use client';

import { Tabs } from '@mantine/core';
import { PERMISSIONS } from '@restaurant/shared';
import { PageHeader } from '@/components/layout/page-header';
import { usePermissions } from '@/features/auth/hooks/use-auth';
import { BranchOptionPanel } from './branch-option-panel';
import { BranchProductPanel } from './branch-product-panel';
import { CategoryPanel } from './category-panel';
import { ProductPanel } from './product-panel';

export function MenuManagementView() {
  const { can } = usePermissions();
  const canManage = can(PERMISSIONS.MENU_MANAGE);
  return (
    <>
      <PageHeader title="Thực đơn" />
      <Tabs defaultValue={canManage ? 'products' : 'branch'} keepMounted={false}>
        <Tabs.List mb="lg">
          <Tabs.Tab value="products">Đồ uống và món kèm</Tabs.Tab>
          <Tabs.Tab value="categories">Danh mục</Tabs.Tab>
          <Tabs.Tab value="branch">Giá và tình trạng theo chi nhánh</Tabs.Tab>
          {can(PERMISSIONS.MENU_AVAILABILITY) && <Tabs.Tab value="options">Size và topping</Tabs.Tab>}
        </Tabs.List>
        <Tabs.Panel value="products">
          <ProductPanel canManage={canManage} />
        </Tabs.Panel>
        <Tabs.Panel value="categories">
          <CategoryPanel canManage={canManage} />
        </Tabs.Panel>
        <Tabs.Panel value="branch">
          <BranchProductPanel />
        </Tabs.Panel>
        <Tabs.Panel value="options">
          <BranchOptionPanel />
        </Tabs.Panel>
      </Tabs>
    </>
  );
}
