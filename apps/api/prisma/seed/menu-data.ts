import type { ProductLabel } from '@restaurant/shared';

interface SeedProduct {
  name: string;
  description: string;
  basePrice: number;
  label?: ProductLabel;
  groups?: (keyof typeof optionGroups)[];
}

const free = (...names: string[]) => names.map((name) => ({ name, extraPrice: 0 }));

export const optionGroups = {
  size: {
    name: 'Size',
    minSelect: 1,
    maxSelect: 1,
    options: [
      { name: 'Size M', extraPrice: 0 },
      { name: 'Size L', extraPrice: 7000 },
    ],
  },
  sugar: {
    name: 'Độ ngọt',
    minSelect: 1,
    maxSelect: 1,
    options: free('100% đường', '70% đường', '50% đường', '30% đường', 'Không đường'),
  },
  ice: {
    name: 'Đá',
    minSelect: 1,
    maxSelect: 1,
    options: free('Đá bình thường', 'Ít đá', 'Không đá', 'Đá riêng'),
  },
  temperature: {
    name: 'Nóng hoặc đá',
    minSelect: 1,
    maxSelect: 1,
    options: free('Uống đá', 'Uống ít đá', 'Uống nóng'),
  },
  topping: {
    name: 'Topping',
    minSelect: 0,
    maxSelect: 3,
    options: [
      { name: 'Trân châu đen', extraPrice: 6000 },
      { name: 'Trân châu trắng', extraPrice: 8000 },
      { name: 'Thạch trái cây', extraPrice: 6000 },
      { name: 'Kem phô mai', extraPrice: 12000 },
      { name: 'Pudding trứng', extraPrice: 10000 },
    ],
  },
};

const TEA_GROUPS: SeedProduct['groups'] = ['size', 'sugar', 'ice', 'topping'];

export const menuData: { name: string; products: SeedProduct[] }[] = [
  {
    name: 'Trà sữa',
    products: [
      {
        name: 'Trà sữa trân châu',
        description: 'Trà đen ủ đậm, sữa béo và trân châu đen nấu trong ngày',
        basePrice: 35000,
        label: 'BEST_SELLER',
        groups: TEA_GROUPS,
      },
      {
        name: 'Trà sữa ô long',
        description: 'Ô long rang thơm, vị sữa nhẹ',
        basePrice: 38000,
        groups: TEA_GROUPS,
      },
      {
        name: 'Trà sữa matcha',
        description: 'Matcha đánh tay với sữa béo',
        basePrice: 42000,
        groups: TEA_GROUPS,
      },
      {
        name: 'Sữa tươi trân châu đường đen',
        description: 'Sữa tươi không trà, trân châu ngâm đường đen',
        basePrice: 45000,
        label: 'RECOMMENDED',
        groups: ['size', 'ice', 'topping'],
      },
    ],
  },
  {
    name: 'Trà trái cây',
    products: [
      {
        name: 'Trà đào cam sả',
        description: 'Trà đen, đào miếng, cam tươi và sả',
        basePrice: 39000,
        label: 'BEST_SELLER',
        groups: TEA_GROUPS,
      },
      { name: 'Trà vải', description: 'Trà lài và vải ngâm', basePrice: 39000, groups: TEA_GROUPS },
      { name: 'Trà chanh', description: 'Trà lài, chanh tươi vắt tại quầy', basePrice: 25000, groups: TEA_GROUPS },
      {
        name: 'Trà dâu',
        description: 'Dâu tây tươi dầm cùng trà lài',
        basePrice: 42000,
        label: 'NEW',
        groups: TEA_GROUPS,
      },
    ],
  },
  {
    name: 'Cà phê',
    products: [
      {
        name: 'Cà phê sữa đá',
        description: 'Robusta pha phin, sữa đặc',
        basePrice: 29000,
        label: 'BEST_SELLER',
        groups: ['temperature'],
      },
      { name: 'Bạc xỉu', description: 'Nhiều sữa, ít cà phê', basePrice: 32000, groups: ['temperature'] },
      { name: 'Cà phê đen', description: 'Robusta pha phin, vị đậm', basePrice: 25000, groups: ['temperature'] },
      {
        name: 'Cà phê muối',
        description: 'Cà phê sữa phủ lớp kem mặn',
        basePrice: 35000,
        label: 'NEW',
        groups: ['temperature'],
      },
      { name: 'Latte', description: 'Espresso và sữa tươi đánh nóng', basePrice: 45000, groups: ['temperature'] },
    ],
  },
  {
    name: 'Nước ép và sinh tố',
    products: [
      { name: 'Nước ép cam tươi', description: 'Cam vắt nguyên chất, không thêm đường', basePrice: 42000 },
      { name: 'Nước ép dưa hấu', description: 'Dưa hấu ép lạnh, không thêm nước', basePrice: 35000 },
      { name: 'Sinh tố bơ', description: 'Bơ sáp xay cùng sữa đặc', basePrice: 49000 },
      { name: 'Sinh tố xoài', description: 'Xoài chín xay cùng sữa đặc', basePrice: 45000 },
    ],
  },
  {
    name: 'Đá xay',
    products: [
      { name: 'Matcha đá xay', description: 'Matcha, sữa tươi và kem sữa', basePrice: 52000, groups: ['sugar'] },
      { name: 'Cookie đá xay', description: 'Bánh quy cacao xay cùng sữa tươi', basePrice: 55000, groups: ['sugar'] },
    ],
  },
  {
    name: 'Bánh ăn kèm',
    products: [
      { name: 'Bánh tiramisu', description: 'Kem phô mai và cà phê', basePrice: 45000 },
      { name: 'Bánh croissant bơ', description: 'Nướng lại trước khi giao', basePrice: 32000 },
    ],
  },
];
