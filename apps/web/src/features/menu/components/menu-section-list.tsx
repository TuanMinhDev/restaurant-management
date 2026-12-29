import { Box, Group, SimpleGrid, Title, UnstyledButton } from '@mantine/core';
import type { MenuCategory, MenuItem } from '@restaurant/shared';
import { useState } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchInput } from '@/components/ui/search-input';
import type { CartItem } from '@/features/cart/lib/cart-items';
import classes from './menu-section-list.module.css';
import { ProductCard } from './product-card';
import { ProductOptionsModal } from './product-options-modal';

interface MenuSectionListProps {
  menu: MenuCategory[];
  stickyTop: number;
  onAdd: (item: Omit<CartItem, 'key'>) => void;
}

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();

function filterMenu(menu: MenuCategory[], search: string) {
  const keyword = normalize(search.trim());
  if (!keyword) return menu;
  return menu
    .map((category) => ({
      ...category,
      products: category.products.filter(({ name }) => normalize(name).includes(keyword)),
    }))
    .filter(({ products }) => products.length > 0);
}

const getSectionId = (categoryId: number) => `category-${categoryId}`;

export function MenuSectionList({ menu, stickyTop, onAdd }: MenuSectionListProps) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<MenuItem | null>(null);
  const categories = filterMenu(menu, search);

  return (
    <Box>
      <Box className={classes.toolbar} style={{ top: stickyTop }}>
        <SearchInput placeholder="Tìm đồ uống" onSearch={setSearch} />
        <Group gap="xs" wrap="nowrap" className={classes.nav}>
          {categories.map(({ id, name }) => (
            <UnstyledButton
              key={id}
              className={classes.navItem}
              onClick={() => document.getElementById(getSectionId(id))?.scrollIntoView({ behavior: 'smooth' })}
            >
              {name}
            </UnstyledButton>
          ))}
        </Group>
      </Box>
      {categories.length === 0 && <EmptyState title="Không tìm thấy món phù hợp" />}
      {categories.map(({ id, name, products }) => (
        <Box
          key={id}
          id={getSectionId(id)}
          component="section"
          className={classes.section}
          style={{ scrollMarginTop: stickyTop + 112 }}
        >
          <Title order={2} fz={20} mb="sm">
            {name}
          </Title>
          <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="sm">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} onSelect={setSelected} />
            ))}
          </SimpleGrid>
        </Box>
      ))}
      {selected && <ProductOptionsModal product={selected} onAdd={onAdd} onClose={() => setSelected(null)} />}
    </Box>
  );
}
