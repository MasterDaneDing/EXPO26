import { BodyAsset, PlacedCharacter, StoryPageData } from '../types';

export const STORY_TITLE = "Let's learn about Tung Chung Catholic School!";

export const COVER_IMAGE_SRC = '/assets/aistudio/page1_72191220.jpeg';
export const BACK_PAGE_IMAGE_SRC = '/assets/aistudio/page6_f26434ce.jpeg';

export const APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbwJnEGEVgWmj6U-N5AyEyMKy_nxwjfzHLXRm6gMhogTnOzDMx14lzazTSesDh87vgqI/exec';

export const STORY_PAGES: StoryPageData[] = [
  {
    pageNumber: 1,
    title: 'AsiaWorld-Expo',
    imageSrc: '/assets/aistudio/page1_72191220.jpeg',
    aspectRatio: '16/9',
    text: 'Oh look! That is me! I am at Asia World Expo! I want to learn about Tung Chung Catholic School!',
  },
  {
    pageNumber: 2,
    title: 'Tung Chung Bus Terminus',
    imageSrc: '/assets/aistudio/page2_126be4d0.jpeg',
    aspectRatio: '4/3',
    text: 'How can I get there? There are many different buses in Tung Chung that can go there, such as the 37, 37H and E36A!',
  },
  {
    pageNumber: 3,
    title: 'Riding the Bus with TCCS Man',
    imageSrc: '/assets/aistudio/page3_6079e26f.jpeg',
    aspectRatio: '4/3',
    text: 'TCCS Man can fly, but loves to take the bus.',
  },
  {
    pageNumber: 4,
    title: 'Welcome to TCCS',
    imageSrc: '/assets/aistudio/page4_f1a5801d.jpeg',
    aspectRatio: '4/3',
    text: 'Welcome to Tung Chung Catholic School. We hope to see you again! And remember:',
  },
  {
    pageNumber: 5,
    title: 'Dance Celebration',
    imageSrc: '/assets/aistudio/page5_7adbe037.gif',
    aspectRatio: '16/9',
    text: '立己愛人 — Let us learn, love, and dance together!',
    isDancePage: true,
  },
];

export const DEFAULT_CHAR_SPOTS: Record<number, { x: number; y: number; scale: number }> = {
  1: { x: 0.38, y: 0.72, scale: 1.0 },
  2: { x: 0.56, y: 0.72, scale: 0.96 },
  3: { x: 0.32, y: 0.72, scale: 1.05 },
  4: { x: 0.44, y: 0.74, scale: 0.95 },
  5: { x: 0.5, y: 0.72, scale: 1.05 },
};

export function createInitialPlacements(mainCharId: string): Record<number, PlacedCharacter[]> {
  const result: Record<number, PlacedCharacter[]> = {};
  for (const page of STORY_PAGES) {
    const spot = DEFAULT_CHAR_SPOTS[page.pageNumber] || { x: 0.5, y: 0.72, scale: 1 };
    result[page.pageNumber] = [
      {
        charId: mainCharId,
        x: spot.x,
        y: spot.y,
        scale: spot.scale,
        flipX: false,
        zIndex: 1,
      },
    ];
  }
  return result;
}

export const THEMED_BODIES: BodyAsset[] = [
  {
    id: 'school-hero',
    name: 'Red Star Tunic',
    src: '/make-you-bodies/school-hero.png',
    neckX: 0.5,
    neckY: 0.22,
    headScale: 1.0,
    category: 'themed',
  },
  {
    id: 'sunny-overalls',
    name: 'Sunny Overalls',
    src: '/make-you-bodies/sunny-overalls.png',
    neckX: 0.5,
    neckY: 0.22,
    headScale: 1.0,
    category: 'themed',
  },
  {
    id: 'sporty-tracksuit',
    name: 'Sporty Tracksuit',
    src: '/make-you-bodies/sporty-tracksuit.png',
    neckX: 0.5,
    neckY: 0.22,
    headScale: 1.0,
    category: 'themed',
  },
  {
    id: 'pink-cardigan',
    name: 'Berry Cardigan',
    src: '/make-you-bodies/pink-cardigan.png',
    neckX: 0.5,
    neckY: 0.22,
    headScale: 1.0,
    category: 'themed',
  },
  {
    id: 'explorer-vest',
    name: 'Lantau Explorer',
    src: '/make-you-bodies/explorer-vest.png',
    neckX: 0.5,
    neckY: 0.22,
    headScale: 1.0,
    category: 'themed',
  },
  {
    id: 'rainbow-sweater',
    name: 'Rainbow Sweater',
    src: '/make-you-bodies/rainbow-sweater.png',
    neckX: 0.5,
    neckY: 0.22,
    headScale: 1.0,
    category: 'themed',
  },
  {
    id: 'artist-apron',
    name: 'Artist Apron',
    src: '/make-you-bodies/artist-apron.png',
    neckX: 0.5,
    neckY: 0.22,
    headScale: 1.0,
    category: 'themed',
  },
  {
    id: 'cape-superstar',
    name: 'Sky Superstar',
    src: '/make-you-bodies/cape-superstar.png',
    neckX: 0.5,
    neckY: 0.22,
    headScale: 1.0,
    category: 'themed',
  },
];

const WARDROBE_NAMES: string[] = [
  'Red Tee & Yellow Shorts',
  'Sunshine Tee & Green Shorts',
  'Sky Blue Tee',
  'Green Stripe Tee',
  'Orange Star Tee',
  'Blue Overalls',
  'Cherry Tee & Blue Shorts',
  'Teddy Bear Tee',
  'Green Hoodie',
  'Blue Stripe Tee',
  'Yellow Tee & Purple Shorts',
  'Sailor Shirt',
  'Red Car Tee',
  'Orange Tee & Green Shorts',
  'Frog Tee',
  'Red Raglan Tee',
  'Navy Polo',
  'Green Stripe Polo',
  'Red Pocket Tee',
  'Blue Stripe Overalls',
  'Red Polo & Yellow Shorts',
  'Yellow Polo',
  'Green Stripe Shirt',
  'Sky Polo',
  'White Tee, Orange Trim',
  'Sky Pocket Shirt',
  'Green Raglan Tee',
  'Red Hoodie',
  'Sunshine Stripe Tee',
  'White Car Tee',
  'Blue Overalls & Red Shoes',
  'White Star Tee',
  'Mint Pocket Shirt',
  'Sailor Shirt & Khaki Shorts',
  'Orange Tee & Yellow Shorts',
  'Baby Blue Tee',
  'Teddy Bear Sweater',
  'Red Stripe Tee',
  'Green Pocket Shirt',
  'Blue Button Pyjamas',
  'Red Tee',
  'Royal Blue Tee',
  'Forest Green Tee',
  'Yellow Tee & Red Shorts',
  'Yellow Tee & Teal Shorts',
  'Sky Tee & Stripe Socks',
  'Sand Pocket Shirt',
  'Orange Hoodie',
  'Grey Hoodie',
  'White Polo & Stripe Socks',
  'Blue Henley',
  'Brown Explorer Vest',
  'Pink Collar Dress',
  'Lilac Dress',
  'Yellow Button Dress',
  'Rose Tunic Dress',
  'Green Floral Dress',
  'Bright Red Tee',
  'Cobalt Tee',
  'Sunshine Tee',
  'Blue Stripe Polo',
  'Green Tee & Khaki Shorts',
  'Orange Tee & Brown Shorts',
  'Sky Polo & Khaki Shorts',
  'Sand Shirt & Red Shoes',
  'Cherry Tee & Navy Shorts',
  'Mint Cargo Outfit',
  'Blue Overalls & Yellow Shirt',
  'Blue Breton Stripe',
  'Yellow Hoodie',
  'White Tank & Red Shorts',
  'Navy Tee & Grey Trousers',
  'Pink Party Dress',
  'Purple Daisy Dress',
  'Buttercup Dress',
  'Pink Floral Set',
  'Teal Tunic & Scarf',
];

export const WARDROBE_BODIES: BodyAsset[] = WARDROBE_NAMES.map((name, idx) => {
  const num = String(idx + 1).padStart(3, '0');
  return {
    id: `make-you-${num}`,
    name,
    src: `/make-you-bodies/${num}.png`,
    neckX: 0.5,
    neckY: 0.05,
    headScale: 1.0,
    category: 'wardrobe',
    tone: idx + 1 >= 41 ? 'deep' : 'light',
  };
});

export const ALL_BODIES: BodyAsset[] = [...THEMED_BODIES, ...WARDROBE_BODIES];
