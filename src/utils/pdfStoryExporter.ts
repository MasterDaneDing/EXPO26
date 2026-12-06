import { jsPDF } from 'jspdf';
import {
  APPS_SCRIPT_URL,
  BACK_PAGE_IMAGE_SRC,
  COVER_IMAGE_SRC,
  STORY_PAGES,
  STORY_TITLE,
} from '../data/storyData';
import { Character, PlacedCharacter } from '../types';

const PDF_W = 1200;
const PDF_H = 900;
const RENDER_SCALE = 2; // 2400 x 1800 crisp Retina iPad resolution

function createHiResCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = PDF_W * RENDER_SCALE;
  canvas.height = PDF_H * RENDER_SCALE;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(RENDER_SCALE, RENDER_SCALE);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return { canvas, ctx };
}

function drawOutlinedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fillColor: string,
  strokeColor: string,
  strokeWidth: number
) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle = strokeColor;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fillColor;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (src.startsWith('http://') || src.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function captureGifStaticFrame(gifImg: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = gifImg.naturalWidth || gifImg.width || 640;
  c.height = gifImg.naturalHeight || gifImg.height || 360;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(gifImg, 0, 0, c.width, c.height);
  return c;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawCharacterInBox(
  ctx: CanvasRenderingContext2D,
  char: Character,
  bodyImg: HTMLImageElement | null,
  headImg: HTMLImageElement | null,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  placed: PlacedCharacter,
  danceTiltRad = 0
) {
  const centerX = boxX + placed.x * boxW;
  const centerY = boxY + placed.y * boxH;
  const bodyScale = char.bodyScale ?? 1.0;
  const baseBodyW = boxW * 0.18;
  const baseBodyH = baseBodyW * (190 / 156);

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.scale(placed.scale * (placed.flipX ? -1 : 1), placed.scale);
  ctx.rotate(danceTiltRad);

  const bw = bodyImg ? bodyImg.naturalWidth || bodyImg.width || baseBodyW : baseBodyW;
  const bh = bodyImg ? bodyImg.naturalHeight || bodyImg.height || baseBodyH : baseBodyH;
  const fitScale = Math.min(baseBodyW / bw, baseBodyH / bh) * bodyScale;
  const drawW = bw * fitScale;
  const drawH = bh * fitScale;

  // Soft ground shadow right beneath the scaled body feet
  ctx.save();
  ctx.fillStyle = 'rgba(46, 35, 29, 0.2)';
  ctx.beginPath();
  ctx.ellipse(
    0,
    drawH * 0.47,
    drawW * 0.28,
    Math.max(4, 7 * bodyScale),
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  if (bodyImg) {
    ctx.drawImage(bodyImg, -drawW / 2, -drawH / 2, drawW, drawH);
  }

  if (headImg) {
    const neckLocalX =
      (char.neckX - 0.5) * baseBodyW * bodyScale +
      char.headOffsetX * (baseBodyW / 200);
    const neckLocalY =
      (char.neckY - 0.5) * baseBodyH * bodyScale +
      char.headOffsetY * (baseBodyW / 200);
    const targetHeadW = baseBodyW * 0.56 * char.baseHeadScale * char.headScale;
    const hw = headImg.naturalWidth || headImg.width || 100;
    const hh = headImg.naturalHeight || headImg.height || 100;
    const targetHeadH = (hh / hw) * targetHeadW;

    ctx.save();
    ctx.translate(neckLocalX, neckLocalY);
    ctx.rotate((char.headTilt * Math.PI) / 180 + danceTiltRad * 1.4);
    ctx.drawImage(
      headImg,
      -targetHeadW / 2,
      -targetHeadH * 0.84,
      targetHeadW,
      targetHeadH
    );
    ctx.restore();
  }

  ctx.restore();
}

async function ensureStoryFontsLoaded() {
  try {
    await document.fonts.load('48px "Bubbly Soda"');
    await document.fonts.ready;
  } catch {
    // ignore font load errors and fall back
  }
}

async function registerPdfFont(doc: jsPDF) {
  try {
    const resp = await fetch('/fonts/Bubbly-Soda.ttf');
    if (!resp.ok) return;
    const buf = await resp.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    const base64 = btoa(binary);
    doc.addFileToVFS('Bubbly-Soda.ttf', base64);
    doc.addFont('Bubbly-Soda.ttf', 'BubblySoda', 'normal');
    doc.setFont('BubblySoda');
  } catch {
    // ignore if offline
  }
}

function drawCoverCanvas(
  coverImg: HTMLImageElement | null,
  creatorName: string
): string {
  const { canvas, ctx } = createHiResCanvas();

  ctx.fillStyle = '#fff9ee';
  ctx.fillRect(0, 0, PDF_W, PDF_H);

  // Top yellow header
  ctx.fillStyle = '#fbbf24';
  roundRectPath(ctx, 44, 36, PDF_W - 88, 176, 26);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#2e231d';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 48px "Bubbly Soda", "Plus Jakarta Sans", sans-serif';
  const titleLines = wrapText(ctx, STORY_TITLE, PDF_W - 160);
  const lineH = 56;
  const startY = 124 - ((titleLines.length - 1) * lineH) / 2;
  titleLines.forEach((line, idx) => {
    drawOutlinedText(ctx, line, PDF_W / 2, startY + idx * lineH, '#2e231d', '#ffffff', 7);
  });

  // AsiaWorld-Expo Cover Art (16:9 centered cleanly)
  const artW = PDF_W - 110;
  const artH = Math.round(artW * (9 / 16));
  const artX = 55;
  const artY = 236;

  ctx.save();
  roundRectPath(ctx, artX, artY, artW, artH, 22);
  ctx.clip();
  if (coverImg) {
    ctx.drawImage(coverImg, artX, artY, artW, artH);
  } else {
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(artX, artY, artW, artH);
  }
  ctx.restore();

  roundRectPath(ctx, artX, artY, artW, artH, 22);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#2e231d';
  ctx.stroke();

  // Bottom Creator Line
  ctx.font = 'bold 28px "Bubbly Soda", "Plus Jakarta Sans", sans-serif';
  const byLine = creatorName.trim()
    ? `Story made by ${creatorName.trim()}`
    : 'Interactive Picture Storybook';
  drawOutlinedText(ctx, byLine, PDF_W / 2, artY + artH + 34, '#2e231d', '#ffffff', 5);

  return canvas.toDataURL('image/jpeg', 0.92);
}

function drawStoryPageCanvas(options: {
  pageNumber: number;
  text: string;
  aspectRatio: '16/9' | '4/3';
  bgDrawable: HTMLImageElement | HTMLCanvasElement | null;
  placements: PlacedCharacter[];
  characters: Character[];
  imageMap: Map<string, HTMLImageElement | null>;
  isDancePage?: boolean;
}): string {
  const {
    pageNumber,
    text,
    aspectRatio,
    bgDrawable,
    placements,
    characters,
    imageMap,
    isDancePage,
  } = options;

  const { canvas, ctx } = createHiResCanvas();

  // Cream page background
  ctx.fillStyle = '#fff9ee';
  ctx.fillRect(0, 0, PDF_W, PDF_H);

  // Reserve bottom caption strip so artwork is 0% cropped
  const captionH = 148;
  const captionY = PDF_H - captionH - 28;
  const topPad = 28;
  const maxArtH = captionY - topPad - 18;
  const maxArtW = PDF_W - 84;

  const targetRatio = aspectRatio === '16/9' ? 16 / 9 : 4 / 3;
  let artW = maxArtW;
  let artH = Math.round(artW / targetRatio);
  if (artH > maxArtH) {
    artH = maxArtH;
    artW = Math.round(artH * targetRatio);
  }
  const artX = Math.round((PDF_W - artW) / 2);
  const artY = topPad + Math.round((maxArtH - artH) / 2);

  // Draw illustration + characters clipped cleanly inside art frame
  ctx.save();
  roundRectPath(ctx, artX, artY, artW, artH, 22);
  ctx.clip();

  if (bgDrawable) {
    ctx.drawImage(bgDrawable, artX, artY, artW, artH);
  } else {
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(artX, artY, artW, artH);
  }

  const sorted = [...placements].sort((a, b) => a.zIndex - b.zIndex);
  sorted.forEach((pc, idx) => {
    const char = characters.find((c) => c.id === pc.charId);
    if (!char) return;
    const bodyUrl = char.recoloredBodyDataUrl || char.bodySrc;
    const bodyImg = imageMap.get(bodyUrl) || null;
    const headImg = imageMap.get(char.headDataUrl) || null;
    const tilt = isDancePage ? (idx % 2 === 0 ? -0.1 : 0.1) : 0;
    drawCharacterInBox(
      ctx,
      char,
      bodyImg,
      headImg,
      artX,
      artY,
      artW,
      artH,
      pc,
      tilt
    );
  });

  ctx.restore();

  // Frame border around art
  roundRectPath(ctx, artX, artY, artW, artH, 22);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#2e231d';
  ctx.stroke();

  // Story caption card
  const boxX = 48;
  const boxW = PDF_W - 96;
  ctx.fillStyle = '#2e231d';
  roundRectPath(ctx, boxX, captionY + 5, boxW, captionH, 22);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  roundRectPath(ctx, boxX, captionY, boxW, captionH, 22);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#2e231d';
  ctx.stroke();

  // Page number tab
  ctx.fillStyle = '#fbbf24';
  roundRectPath(ctx, boxX + 20, captionY - 18, 112, 36, 12);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = 'bold 20px "Bubbly Soda", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawOutlinedText(ctx, `Page ${pageNumber}`, boxX + 76, captionY, '#2e231d', '#ffffff', 4.5);

  // Story text in Bubbly Soda with white outline
  ctx.font = 'bold 31px "Bubbly Soda", "Plus Jakarta Sans", sans-serif';
  const lines = wrapText(ctx, text, boxW - 64);
  const lineH = 40;
  const startY =
    captionY + captionH / 2 - ((lines.length - 1) * lineH) / 2 + 6;
  lines.forEach((line, idx) => {
    drawOutlinedText(ctx, line, PDF_W / 2, startY + idx * lineH, '#2e231d', '#ffffff', 5.5);
  });

  return canvas.toDataURL('image/jpeg', 0.92);
}

function drawBackPageCanvas(backImg: HTMLImageElement | null): string {
  const { canvas, ctx } = createHiResCanvas();
  ctx.fillStyle = '#fff9ee';
  ctx.fillRect(0, 0, PDF_W, PDF_H);

  if (backImg) {
    const iw = backImg.naturalWidth || backImg.width || PDF_W;
    const ih = backImg.naturalHeight || backImg.height || PDF_H;
    const scale = Math.min(PDF_W / iw, PDF_H / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(backImg, (PDF_W - dw) / 2, (PDF_H - dh) / 2, dw, dh);
  }
  return canvas.toDataURL('image/jpeg', 0.93);
}

export function buildStoryPdfFileName(authorName?: string): string {
  const clean = (authorName || '').replace(/[\\/:*?"<>|]/g, '').trim();
  if (!clean) return 'My_Story.pdf';
  return `${clean}'s Story.pdf`;
}

export async function buildStorybookPdfDocument(options: {
  characters: Character[];
  placements: Record<number, PlacedCharacter[]>;
  authorName?: string;
}): Promise<jsPDF> {
  await ensureStoryFontsLoaded();

  const { characters, placements, authorName } = options;

  const urls = new Set<string>([
    COVER_IMAGE_SRC,
    BACK_PAGE_IMAGE_SRC,
    ...STORY_PAGES.map((p) => p.imageSrc),
  ]);
  characters.forEach((c) => {
    urls.add(c.recoloredBodyDataUrl || c.bodySrc);
    urls.add(c.headDataUrl);
  });

  const imageMap = new Map<string, HTMLImageElement | null>();
  await Promise.all(
    Array.from(urls).map(async (url) => {
      imageMap.set(url, await loadImage(url));
    })
  );

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'px',
    format: [PDF_W, PDF_H],
    hotfixes: ['px_scaling'],
    compress: true,
  });

  await registerPdfFont(doc);

  // 1. Cover Page
  const mainName = authorName?.trim() || characters[0]?.name || '';
  const coverData = drawCoverCanvas(imageMap.get(COVER_IMAGE_SRC) || null, mainName);
  doc.addImage(coverData, 'JPEG', 0, 0, PDF_W, PDF_H, undefined, 'MEDIUM');

  // 2. Pages 1 - 5
  for (const page of STORY_PAGES) {
    doc.addPage([PDF_W, PDF_H], 'landscape');
    const rawBg = imageMap.get(page.imageSrc) || null;
    const bgDrawable =
      page.isDancePage && rawBg ? captureGifStaticFrame(rawBg) : rawBg;

    const pageData = drawStoryPageCanvas({
      pageNumber: page.pageNumber,
      text: page.text,
      aspectRatio: page.aspectRatio,
      bgDrawable,
      placements: placements[page.pageNumber] || [],
      characters,
      imageMap,
      isDancePage: page.isDancePage,
    });
    doc.addImage(pageData, 'JPEG', 0, 0, PDF_W, PDF_H, undefined, 'MEDIUM');
  }

  // 3. Final Back Page (page6.jpeg)
  doc.addPage([PDF_W, PDF_H], 'landscape');
  const backData = drawBackPageCanvas(
    imageMap.get(BACK_PAGE_IMAGE_SRC) || null
  );
  doc.addImage(backData, 'JPEG', 0, 0, PDF_W, PDF_H, undefined, 'MEDIUM');

  return doc;
}

export async function saveStorybookPdfLocally(options: {
  characters: Character[];
  placements: Record<number, PlacedCharacter[]>;
  authorName?: string;
}): Promise<void> {
  const doc = await buildStorybookPdfDocument(options);
  doc.save(buildStoryPdfFileName(options.authorName));
}

export async function uploadStorybookPdfForQr(options: {
  characters: Character[];
  placements: Record<number, PlacedCharacter[]>;
  authorName?: string;
}): Promise<string> {
  const doc = await buildStorybookPdfDocument(options);
  const fileName = buildStoryPdfFileName(options.authorName);
  const dataUri = doc.output('datauristring');
  const prefix = 'data:application/pdf;base64,';
  const commaIdx = dataUri.indexOf(',');
  const pdfBase64 = dataUri.startsWith(prefix)
    ? dataUri.slice(prefix.length)
    : commaIdx >= 0
    ? dataUri.slice(commaIdx + 1)
    : dataUri;

  const response = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      fileName,
      mimeType: 'application/pdf',
      base64Data: pdfBase64,
    }),
  });

  if (!response.ok) {
    throw new Error(`Upload failed (${response.status})`);
  }

  const result = (await response.json()) as {
    viewUrl?: string;
    error?: string;
  };
  if (!result.viewUrl) {
    throw new Error(result.error || 'No viewUrl returned from server.');
  }

  return result.viewUrl;
}
