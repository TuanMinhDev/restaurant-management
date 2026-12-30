export interface PhotoCredit {
  photo: string;
  title: string;
  author: string;
  license: string;
  url: string;
}

export const PHOTO_CREDITS: PhotoCredit[] = [
  {
    photo: 'tiramisu',
    title: 'Tiramisu - Raffaele Diomede',
    author: 'Raffaele Diomede',
    license: 'CC BY 2.0',
    url: 'https://commons.wikimedia.org/wiki/File:Tiramisu_-_Raffaele_Diomede.jpg',
  },
  {
    photo: 'croissant',
    title: 'Croissant-newspaper-and-tea',
    author: 'Petr Kratochvil',
    license: 'CC0',
    url: 'https://commons.wikimedia.org/wiki/File:Croissant-newspaper-and-tea.jpg',
  },
];
