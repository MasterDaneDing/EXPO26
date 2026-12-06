export type FacePartKind = 'head' | 'hair' | 'eyes' | 'nose' | 'mouth';
export type DressTabKind = FacePartKind | 'glasses';

export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DressPart {
  id: string;
  kind: FacePartKind | 'body';
  src: string;
  w: number;
  h: number;
  tone?: 'light' | 'deep';
  scarf?: boolean;
  frame?: Frame;
}

export interface Adjust {
  x: number;
  y: number;
  s: number;
}

export type GlassesStyle =
  | 'round-black'
  | 'round-blue'
  | 'square-black'
  | 'square-blue';

export interface FaceBuildState {
  head: string | null;
  hair: string | null;
  eyes: string | null;
  nose: string | null;
  mouth: string | null;
  glasses: GlassesStyle | null;
  skin: string;
  adjust: Record<FacePartKind, Adjust>;
}

export function freshFaceAdjust(): Record<FacePartKind, Adjust> {
  return {
    head: { x: 0, y: 0, s: 1 },
    hair: { x: 0, y: 0, s: 1 },
    eyes: { x: 0, y: 0, s: 1 },
    nose: { x: 0, y: 0, s: 1 },
    mouth: { x: 0, y: 0, s: 1 },
  };
}

export function clampAdjust(a: Partial<Adjust> | null | undefined): Adjust {
  const s = typeof a?.s === 'number' && Number.isFinite(a.s) ? a.s : 1;
  const x = typeof a?.x === 'number' && Number.isFinite(a.x) ? a.x : 0;
  const y = typeof a?.y === 'number' && Number.isFinite(a.y) ? a.y : 0;
  return {
    x: Math.min(220, Math.max(-220, x)),
    y: Math.min(260, Math.max(-260, y)),
    s: Math.min(2.4, Math.max(0.2, s)),
  };
}

export interface BodyAsset {
  id: string;
  name: string;
  src: string;
  neckX: number;
  neckY: number;
  headScale: number;
  category: 'themed' | 'wardrobe';
  tone?: 'light' | 'deep';
}

export type FaceMode = 'build' | 'draw' | 'photo';

export interface Character {
  id: string;
  name: string;
  faceMode: FaceMode;
  headDataUrl: string;
  faceBuild?: FaceBuildState;
  drawnFaceDataUrl?: string;
  photoHeadDataUrl?: string;
  skinColor?: string;
  bodyId: string;
  bodySrc: string;
  recoloredBodyDataUrl?: string;
  headOffsetX: number;
  headOffsetY: number;
  headScale: number;
  headTilt: number;
  bodyScale?: number;
  neckX: number;
  neckY: number;
  baseHeadScale: number;
}

export interface PlacedCharacter {
  charId: string;
  x: number; // 0..1 stage X
  y: number; // 0..1 stage Y
  scale: number; // 0.45..2.2
  flipX: boolean;
  zIndex: number;
}

export interface StoryPageData {
  pageNumber: 1 | 2 | 3 | 4 | 5;
  title: string;
  imageSrc: string;
  aspectRatio: '16/9' | '4/3';
  text: string;
  isDancePage?: boolean;
}

export interface PagePlacementState {
  pageNumber: number;
  placed: PlacedCharacter[];
}
