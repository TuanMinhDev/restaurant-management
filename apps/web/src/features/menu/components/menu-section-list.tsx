import { Box, Group, Title, UnstyledButton } from '@mantine/core';
import { type MenuCategory, type MenuItem, getDefaultOptions } from '@restaurant/shared';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchInput } from '@/components/ui/search-input';
import { flyToCart } from '@/features/cart/lib/fly-to-cart';
import type { CartItem } from '@/features/cart/lib/cart-items';
import { useActiveSection } from '@/hooks/use-active-section';
import classes from './menu-section-list.module.css';
import { ProductCard } from './product-card';
import { ProductImage } from './product-image';
import { ProductOptionsModal } from './product-options-modal';

interface MenuSectionListProps {
  menu: MenuCategory[];
  stickyTop: number;
  quantities: Record<number, number>;
  isCompact?: boolean;
  hasQuickAdd?: boolean;
  getProductHref?: (product: MenuItem) => string;
  renderAction?: (product: MenuItem) => ReactNode;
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

const TOOLBAR_HEIGHT = 124;

const getSectionId = (categoryId: number) => `category-${categoryId}`;

function getDefaultOptionIds({ optionGroups }: MenuItem) {
  const defaults = optionGroups.map((group) => ({ group, options: getDefaultOptions(group) }));
  const isComplete = defaults.every(
    ({ group, options }) => options.length >= group.minSelect && options.every(({ isAvailable }) => isAvailable),
  );
  return isComplete ? defaults.flatMap(({ options }) => options.map(({ id }) => id)) : null;
}

export function MenuSectionList({
  menu,
  stickyTop,
  quantities,
  isCompact,
  hasQuickAdd,
  getProductHref,
  renderAction,
  onAdd,
}: MenuSectionListProps) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<MenuItem | null>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const categories = filterMenu(menu, search);
  const offset = stickyTop + TOOLBAR_HEIGHT;
  const activeId = useActiveSection(
    categories.map(({ id }) => getSectionId(id)),
    offset,
  );

  useEffect(() => {
    const chip = navRef.current?.querySelector<HTMLElement>('[data-active]');
    if (chip) navRef.current?.scrollTo({ left: chip.offsetLeft - 16, behavior: 'smooth' });
  }, [activeId]);

  const quickAdd = (product: MenuItem, source: HTMLElement) => {
    const optionIds = product.optionGroups.length === 0 ? [] : hasQuickAdd ? getDefaultOptionIds(product) : null;
    if (!optionIds) return setSelected(product);
    onAdd({ productId: product.id, productName: product.name, optionIds, quantity: 1, note: null });
    flyToCart(source);
  };

  return (
    <Box>
      <Box className={classes.toolbar} style={{ top: stickyTop }}>
        <SearchInput placeholder="Tìm đồ uống" size="md" onSearch={setSearch} />
        <Group ref={navRef} gap="xs" wrap="nowrap" className={classes.nav}>
          {categories.map(({ id, name, products }) => (
            <UnstyledButton
              key={id}
              className={classes.navItem}
              data-active={activeId === getSectionId(id) || undefined}
              onClick={() => document.getElementById(getSectionId(id))?.scrollIntoView({ behavior: 'smooth' })}
            >
              {products[0] && (
                <span className={classes.thumbnail}>
                  <ProductImage imageUrl={products[0].imageUrl} />
                </span>
              )}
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
          style={{ scrollMarginTop: offset }}
        >
          <Group gap="xs" align="baseline" mb="sm">
            <Title order={2} fz={isCompact ? 20 : 26}>
              {name}
            </Title>
            <span className={classes.total}>{products.length} món</span>
          </Group>
          <div className={classes.grid} data-compact={isCompact || undefined}>
            {products.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                quantity={quantities[product.id] ?? 0}
                href={getProductHref?.(product)}
                action={renderAction?.(product)}
                onOpen={setSelected}
                onQuickAdd={quickAdd}
              />
            ))}
          </div>
        </Box>
      ))}
      {selected && <ProductOptionsModal product={selected} onAdd={onAdd} onClose={() => setSelected(null)} />}
    </Box>
  );
}
