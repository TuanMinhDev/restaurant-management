type RecipeLine = [code: string, quantity: number, wastePercent?: number, optionName?: string];

const sweetness = (full: number): RecipeLine[] => [
  ['DUONG', full, 0, '100% đường'],
  ['DUONG', full * 0.7, 0, '70% đường'],
  ['DUONG', full * 0.5, 0, '50% đường'],
  ['DUONG', full * 0.3, 0, '30% đường'],
];

const ice: RecipeLine[] = [
  ['DA-VIEN', 200, 10, 'Đá bình thường'],
  ['DA-VIEN', 100, 10, 'Ít đá'],
  ['DA-VIEN', 200, 10, 'Đá riêng'],
];

const sizeCups: RecipeLine[] = [
  ['LY-M', 1, 0, 'Size M'],
  ['LY-L', 1, 0, 'Size L'],
  ['ONG-HUT', 1],
];

const toppings: RecipeLine[] = [
  ['TRAN-CHAU-DEN', 50, 5, 'Trân châu đen'],
  ['TRAN-CHAU-TRANG', 50, 5, 'Trân châu trắng'],
  ['THACH', 50, 0, 'Thạch trái cây'],
  ['KEM-SUA', 30, 0, 'Kem phô mai'],
  ['PUDDING', 15, 0, 'Pudding trứng'],
];

const coffeeCups: RecipeLine[] = [
  ['LY-M', 1, 0, 'Uống đá'],
  ['ONG-HUT', 1, 0, 'Uống đá'],
  ['DA-VIEN', 180, 10, 'Uống đá'],
  ['LY-M', 1, 0, 'Uống ít đá'],
  ['ONG-HUT', 1, 0, 'Uống ít đá'],
  ['DA-VIEN', 90, 10, 'Uống ít đá'],
  ['LY-GIAY', 1, 0, 'Uống nóng'],
];

const servedInCup: RecipeLine[] = [
  ['LY-M', 1],
  ['ONG-HUT', 1],
];

const milkTea = [...sweetness(25), ...ice, ...sizeCups, ...toppings];
const fruitTea = [...sweetness(20), ...ice, ...sizeCups, ...toppings];

export const recipes: Record<string, RecipeLine[]> = {
  'Trà sữa trân châu': [
    ['TRA-DEN', 7],
    ['BOT-SUA', 35],
    ['TRAN-CHAU-DEN', 50, 5],
    ['TRA-DEN', 3, 0, 'Size L'],
    ['BOT-SUA', 12, 0, 'Size L'],
    ...milkTea,
  ],
  'Trà sữa ô long': [
    ['TRA-O-LONG', 7],
    ['BOT-SUA', 35],
    ['TRA-O-LONG', 3, 0, 'Size L'],
    ['BOT-SUA', 12, 0, 'Size L'],
    ...milkTea,
  ],
  'Trà sữa matcha': [
    ['MATCHA', 5],
    ['BOT-SUA', 35],
    ['MATCHA', 2, 0, 'Size L'],
    ['BOT-SUA', 12, 0, 'Size L'],
    ...milkTea,
  ],
  'Sữa tươi trân châu đường đen': [
    ['SUA-TUOI', 220],
    ['DUONG-DEN', 30],
    ['TRAN-CHAU-DEN', 60, 5],
    ['SUA-TUOI', 80, 0, 'Size L'],
    ...ice,
    ...sizeCups,
    ...toppings,
  ],
  'Trà đào cam sả': [
    ['TRA-DEN', 5],
    ['DAO-NGAM', 60],
    ['SIRO-DAO', 20],
    ['CAM', 40, 20],
    ['SA', 10],
    ['DAO-NGAM', 20, 0, 'Size L'],
    ...fruitTea,
  ],
  'Trà vải': [['TRA-LAI', 5], ['VAI-NGAM', 60], ['SIRO-VAI', 20], ['VAI-NGAM', 20, 0, 'Size L'], ...fruitTea],
  'Trà chanh': [['TRA-LAI', 5], ['CHANH', 30, 30], ['CHANH', 10, 30, 'Size L'], ...fruitTea],
  'Trà dâu': [['TRA-LAI', 5], ['DAU-TAY', 60, 8], ['DAU-TAY', 20, 8, 'Size L'], ...fruitTea],
  'Cà phê sữa đá': [['CA-PHE', 20], ['SUA-DAC', 35], ...coffeeCups],
  'Bạc xỉu': [['CA-PHE', 10], ['SUA-DAC', 35], ['SUA-TUOI', 80], ...coffeeCups],
  'Cà phê đen': [['CA-PHE', 20], ['DUONG', 10], ...coffeeCups],
  'Cà phê muối': [['CA-PHE', 20], ['SUA-DAC', 25], ['KEM-SUA', 30], ...coffeeCups],
  Latte: [['CA-PHE', 18], ['SUA-TUOI', 180], ...coffeeCups],
  'Nước ép cam tươi': [['CAM', 350, 10], ...servedInCup],
  'Nước ép dưa hấu': [['DUA-HAU', 400, 30], ...servedInCup],
  'Sinh tố bơ': [['BO', 150, 30], ['SUA-DAC', 40], ['DA-VIEN', 150, 10], ...servedInCup],
  'Sinh tố xoài': [['XOAI', 160, 25], ['SUA-DAC', 30], ['DA-VIEN', 150, 10], ...servedInCup],
  'Matcha đá xay': [
    ['MATCHA', 8],
    ['SUA-TUOI', 120],
    ['KEM-SUA', 25],
    ['DA-VIEN', 220, 10],
    ...sweetness(20),
    ...servedInCup,
  ],
  'Cookie đá xay': [
    ['BANH-QUY', 40],
    ['SUA-TUOI', 120],
    ['KEM-SUA', 25],
    ['DA-VIEN', 220, 10],
    ...sweetness(20),
    ...servedInCup,
  ],
  'Bánh tiramisu': [
    ['TIRAMISU', 1],
    ['HOP-GIAY', 1],
  ],
  'Bánh croissant bơ': [
    ['CROISSANT', 1],
    ['HOP-GIAY', 1],
  ],
};
