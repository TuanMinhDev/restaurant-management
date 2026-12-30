import { getMenuPhotoUrl } from '../../src/lib/cloudinary';

const MENU_PHOTOS: [keyword: string, photo: string][] = [
  ['đường đen', 'brown-sugar-milk'],
  ['ô long', 'oolong-milk-tea'],
  ['matcha đá xay', 'matcha-frappe'],
  ['cookie', 'cookie-frappe'],
  ['matcha', 'matcha-milk-tea'],
  ['trà sữa', 'pearl-milk-tea'],
  ['trân châu', 'pearl-milk-tea'],
  ['đào', 'peach-tea'],
  ['vải', 'lychee-tea'],
  ['dâu', 'strawberry-tea'],
  ['chanh', 'lemon-tea'],
  ['cam', 'orange-juice'],
  ['dưa hấu', 'watermelon-juice'],
  ['bạc xỉu', 'white-coffee'],
  ['cà phê sữa', 'iced-milk-coffee'],
  ['cà phê muối', 'salted-coffee'],
  ['latte', 'latte'],
  ['cappuccino', 'latte'],
  ['cà phê', 'black-coffee'],
  ['sinh tố bơ', 'avocado-smoothie'],
  ['xoài', 'mango-smoothie'],
  ['tiramisu', 'tiramisu'],
  ['croissant', 'croissant'],
];

const MENU_PHOTO_NAMES = [...new Set(MENU_PHOTOS.map(([, photo]) => photo))];

export function findMenuPhotoUrl(productName: string) {
  const text = productName.toLowerCase();
  const match = MENU_PHOTOS.find(([keyword]) => text.includes(keyword));
  return match ? getMenuPhotoUrl(match[1]) : null;
}

export const isMenuPhotoUrl = (url: string) => MENU_PHOTO_NAMES.some((photo) => url === getMenuPhotoUrl(photo));
