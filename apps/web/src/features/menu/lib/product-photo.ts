const PHOTOS: [keyword: string, photo: string][] = [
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

export const getPhotoUrl = (photo: string) => `/menu/${photo}.webp`;

export function getProductPhoto(name: string) {
  const text = name.toLowerCase();
  const match = PHOTOS.find(([keyword]) => text.includes(keyword));
  return match ? getPhotoUrl(match[1]) : null;
}
