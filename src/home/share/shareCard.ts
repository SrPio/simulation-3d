import qrcode from 'qrcode-generator';
import { t, type MessageKey } from '../../core/i18n.ts';
import { FONT } from '../../scene/canvasText.ts';
import { HEAD_OUTLINE } from '../../ui/silhouettes.ts';

/**
 * Pictures to share on social networks, earned in the world: a 9:16 card (1080 × 1920) painted on a canvas in the
 * page's language, with the user's drawing, a line inviting others to come and look, the site's address and a QR code
 * to it. Nothing is fetched but the drawing under public/share/. The pure parts (cards, address, line fitting, QR
 * modules) are tested in Node; drawShareCard needs a browser.
 */
export const SITE_HOST = '3d-andres-jaramillo.is-a.dev';
export const SITE_URL = `https://${SITE_HOST}/`;

export const CARD = { width: 1080, height: 1920 } as const;

/**
 * The cards there are. Each: its drawing (public/, cut out by scripts/season_pins.ts), the `ref` its QR and links
 * carry so visits from it can be told apart, the name of the saved file, and its texts `share.<id>.*`
 * (headline with the highlighted words in braces, invite, cta, text).
 */
export const SHARE_CARDS = {
  'easter-egg': { art: 'share/easter-egg.webp', ref: 'share-easter', file: 'easter-egg-3d-andres-jaramillo.png' },
} as const;
export type ShareCardId = keyof typeof SHARE_CARDS;
export const SHARE_CARD_IDS = Object.keys(SHARE_CARDS) as ShareCardId[];

/** The got stickers and pins that offer a card to share in the album. */
export const SHARE_FOR = {
  stamp: { 'easter-egg': 'easter-egg' },
  pin: { 'easter-hoverboard': 'easter-egg' },
} as const satisfies Record<'stamp' | 'pin', Record<string, ShareCardId>>;

export function isShareCardId(id: string): id is ShareCardId {
  return id in SHARE_CARDS;
}

/** The address a card points at (its QR and its links). */
export function shareUrl(id: ShareCardId): string {
  return `${SITE_URL}?ref=${SHARE_CARDS[id].ref}`;
}

/** The text that goes with a card when it is shared, ending with its address. */
export function shareText(id: ShareCardId): string {
  return t(`share.${id}.text` as MessageKey, { url: shareUrl(id) });
}

/** A word of a headline and whether it is highlighted (written between braces in the text). */
export type Token = { text: string; mark: boolean };

/** Splits a headline into words; words between { and } are marked (a group in braces stays one token). */
export function headlineTokens(text: string): Token[] {
  const tokens: Token[] = [];
  for (const part of text.split(/(\{[^}]*\})/)) {
    if (!part) continue;
    if (part.startsWith('{')) tokens.push({ text: part.slice(1, -1), mark: true });
    else for (const word of part.split(/\s+/)) if (word) tokens.push({ text: word, mark: false });
  }
  // Punctuation stuck to a highlighted group ("{EASTER EGG}!") rides with it, unmarked.
  return tokens.reduce<Token[]>((out, token) => {
    const last = out[out.length - 1];
    if (last && !token.mark && /^[!?.,:;)»]+$/.test(token.text)) {
      out[out.length - 1] = { ...last, text: last.text + token.text };
    } else out.push(token);
    return out;
  }, []);
}

/** Greedy lines of tokens no wider than `width`, measured with `measure` (a space between tokens). */
export function fitLines(tokens: Token[], measure: (text: string) => number, width: number): Token[][] {
  const lines: Token[][] = [];
  let line: Token[] = [];
  for (const token of tokens) {
    const next = [...line, token];
    if (line.length && measure(next.map((item) => item.text).join(' ')) > width) {
      lines.push(line);
      line = [token];
    } else line = next;
  }
  if (line.length) lines.push(line);
  return lines;
}

/** The QR code's modules for `text` (true = dark), medium error correction. */
export function qrModules(text: string): boolean[][] {
  const code = qrcode(0, 'M');
  code.addData(text);
  code.make();
  const count = code.getModuleCount();
  return Array.from({ length: count }, (_, row) => Array.from({ length: count }, (_, col) => code.isDark(row, col)));
}

/** A small seeded random, so every card is painted the same. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const COLORS = {
  top: '#2a1d4d',
  bottom: '#110c21',
  pink: '#ff5fa8',
  pinkSoft: '#ff9fcb',
  cyan: '#2ad4ff',
  yellow: '#ffd35c',
  violet: '#a98cf0',
  ink: '#1b1430',
  white: '#ffffff',
} as const;

const font = (weight: number, size: number) => `${weight} ${size}px ${FONT}`;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`share art ${src}`));
    image.src = src;
  });
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

/** The night-violet ground of the world with its faint dot grid and two soft glows. */
function paintBackground(g: CanvasRenderingContext2D): void {
  const { width: W, height: H } = CARD;
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, COLORS.top);
  sky.addColorStop(1, COLORS.bottom);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  const glow = (x: number, y: number, r: number, color: string) => {
    const radial = g.createRadialGradient(x, y, 0, x, y, r);
    radial.addColorStop(0, color);
    radial.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = radial;
    g.fillRect(0, 0, W, H);
  };
  glow(700, 820, 620, 'rgba(255, 95, 168, 0.34)');
  glow(260, 1300, 560, 'rgba(42, 212, 255, 0.2)');
  g.fillStyle = 'rgba(255, 255, 255, 0.07)';
  for (let y = 27; y < H; y += 54) {
    for (let x = 27; x < W; x += 54) {
      g.beginPath();
      g.arc(x, y, 2.2, 0, Math.PI * 2);
      g.fill();
    }
  }
}

/** The character's head (the loading screen's outline) and the card's two tags along the top. */
function paintTop(g: CanvasRenderingContext2D): void {
  const size = 78;
  const scale = size / HEAD_OUTLINE.height;
  g.save();
  g.translate(78, 62);
  g.scale(scale, scale);
  const head = new Path2D(HEAD_OUTLINE.d);
  g.shadowColor = COLORS.cyan;
  g.shadowBlur = 18 / scale;
  g.fillStyle = COLORS.white;
  g.fill(head);
  g.restore();
  g.font = font(700, 34);
  g.fillStyle = COLORS.white;
  g.textBaseline = 'middle';
  g.letterSpacing = '3px';
  g.fillText('ANDRÉS JARAMILLO', 78 + HEAD_OUTLINE.width * scale + 22, 102);
  // The tag on the right: a cyan pill.
  const tag = t('share.tag');
  g.font = font(700, 28);
  const w = g.measureText(tag).width + 48;
  roundRect(g, 1002 - w, 76, w, 54, 27);
  g.strokeStyle = COLORS.cyan;
  g.lineWidth = 3;
  g.shadowColor = COLORS.cyan;
  g.shadowBlur = 14;
  g.stroke();
  g.shadowBlur = 0;
  g.fillStyle = COLORS.cyan;
  g.fillText(tag, 1002 - w + 24, 104);
  g.letterSpacing = '0px';
}

/** The headline in capitals, as large as fits in three lines, the highlighted words on a pink marker band. */
function paintHeadline(g: CanvasRenderingContext2D, text: string, top: number): number {
  const tokens = headlineTokens(text.toUpperCase());
  const width = 940;
  let size = 150;
  let lines: Token[][] = [];
  for (; size >= 80; size -= 4) {
    g.font = font(700, size);
    lines = fitLines(tokens, (line) => g.measureText(line).width, width);
    if (lines.length <= 3) break;
  }
  const leading = size * 1.02;
  g.textBaseline = 'alphabetic';
  lines.forEach((line, row) => {
    const baseline = top + size * 0.86 + row * leading;
    const full = line.map((token) => token.text).join(' ');
    let x = (CARD.width - g.measureText(full).width) / 2;
    const space = g.measureText(' ').width;
    for (const token of line) {
      const marked = token.mark ? token.text.replace(/[!?.,:;)»]+$/, '') : '';
      const w = g.measureText(token.text).width;
      if (marked) {
        // A slightly tilted marker band behind the highlighted words, as on the promo's captions.
        const mw = g.measureText(marked).width;
        g.save();
        g.translate(x + mw / 2, baseline - size * 0.32);
        g.rotate(-0.025);
        roundRect(g, -mw / 2 - 18, -size * 0.42, mw + 36, size * 0.8, 14);
        g.fillStyle = COLORS.pink;
        g.shadowColor = 'rgba(255, 95, 168, 0.7)';
        g.shadowBlur = 30;
        g.fill();
        g.restore();
      }
      g.fillStyle = COLORS.white;
      g.shadowColor = 'rgba(10, 6, 24, 0.55)';
      g.shadowBlur = 0;
      g.shadowOffsetY = 6;
      g.fillText(token.text, x, baseline);
      g.shadowOffsetY = 0;
      x += w + space;
    }
  });
  return top + size * 0.86 + (lines.length - 1) * leading + size * 0.25;
}

/** Bits of pink shell and cyan sparkles round the drawing, kept off the texts. */
function paintConfetti(g: CanvasRenderingContext2D, top: number, bottom: number): void {
  const random = seeded(31);
  const shells = [COLORS.pinkSoft, COLORS.yellow, COLORS.violet, COLORS.pink];
  for (let k = 0; k < 16; k++) {
    const left = k % 2 === 0;
    const x = left ? 40 + random() * 170 : 870 + random() * 170;
    const y = top + random() * (bottom - top);
    const s = 16 + random() * 22;
    g.save();
    g.translate(x, y);
    g.rotate(random() * Math.PI * 2);
    g.beginPath();
    g.moveTo(-s, -s * 0.4);
    g.lineTo(-s * 0.2, -s * 0.8);
    g.lineTo(s * 0.4, -s * 0.3);
    g.lineTo(s, s * 0.1);
    g.lineTo(s * 0.1, s * 0.7);
    g.lineTo(-s * 0.6, s * 0.4);
    g.closePath();
    g.fillStyle = shells[k % shells.length];
    g.strokeStyle = COLORS.ink;
    g.lineWidth = 4;
    g.fill();
    g.stroke();
    g.restore();
  }
  g.fillStyle = COLORS.cyan;
  g.shadowColor = COLORS.cyan;
  g.shadowBlur = 16;
  for (let k = 0; k < 10; k++) {
    const left = k % 2 === 1;
    const x = left ? 60 + random() * 200 : 840 + random() * 190;
    const y = top + random() * (bottom - top);
    const r = 10 + random() * 14;
    g.beginPath();
    for (let p = 0; p < 8; p++) {
      const a = p / 8 * Math.PI * 2;
      const d = p % 2 === 0 ? r : r * 0.28;
      g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    g.closePath();
    g.fill();
  }
  g.shadowBlur = 0;
}

/** The drawing with a white die-cut edge like the album's pins and a soft shadow. */
function paintArt(g: CanvasRenderingContext2D, art: HTMLImageElement, top: number, height: number): void {
  const scale = height / art.naturalHeight;
  const w = art.naturalWidth * scale;
  const x = (CARD.width - w) / 2 + 40;
  const edge = 12;
  const cut = document.createElement('canvas');
  cut.width = Math.ceil(w + edge * 2);
  cut.height = Math.ceil(height + edge * 2);
  const c = cut.getContext('2d')!;
  c.drawImage(art, edge, edge, w, height);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = COLORS.white;
  c.fillRect(0, 0, cut.width, cut.height);
  g.save();
  g.shadowColor = 'rgba(8, 4, 20, 0.6)';
  g.shadowBlur = 40;
  g.shadowOffsetY = 18;
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * Math.PI * 2;
    g.drawImage(cut, x - edge + Math.cos(a) * edge, top - edge + Math.sin(a) * edge);
    if (k === 0) g.shadowColor = 'rgba(0,0,0,0)';
  }
  g.restore();
  g.drawImage(art, x, top, w, height);
}

/** The panel along the bottom: the invite, the address and the way in, and the QR code beside them. */
function paintPanel(g: CanvasRenderingContext2D, id: ShareCardId, top: number): void {
  const { width: W } = CARD;
  const x = 56;
  const w = W - x * 2;
  const h = 1868 - top;
  roundRect(g, x, top, w, h, 44);
  g.fillStyle = '#160f2a';
  g.shadowColor = 'rgba(42, 212, 255, 0.35)';
  g.shadowBlur = 40;
  g.fill();
  g.shadowBlur = 0;
  g.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  g.lineWidth = 3;
  g.stroke();
  // The QR code on a white tile (dark modules on light read with every scanner).
  const tile = 292;
  const tx = x + w - tile - 40;
  const ty = top + (h - tile) / 2;
  roundRect(g, tx, ty, tile, tile, 30);
  g.fillStyle = COLORS.white;
  g.fill();
  const modules = qrModules(shareUrl(id));
  const quiet = 20;
  const cell = (tile - quiet * 2) / modules.length;
  g.fillStyle = COLORS.ink;
  modules.forEach((row, r) => row.forEach((dark, col) => {
    if (dark) g.fillRect(tx + quiet + col * cell, ty + quiet + r * cell, cell + 0.4, cell + 0.4);
  }));
  // The words on the left.
  const left = x + 44;
  const width = tx - left - 36;
  g.textBaseline = 'alphabetic';
  g.fillStyle = COLORS.white;
  g.font = font(600, 46);
  const invite = fitLines(headlineTokens(t(`share.${id}.invite` as MessageKey)), (line) => g.measureText(line).width, width);
  // The column (invite, address pill, way in) is centred in the panel, so a longer invite (Spanish takes three lines)
  // never pushes the last line out of it.
  const block = 36 + (invite.length - 1) * 56 + 12 + 26 + 64 + 30 + 40;
  let y = top + Math.max(30, (h - block) / 2) + 36;
  for (const line of invite) {
    g.fillText(line.map((token) => token.text).join(' '), left, y);
    y += 56;
  }
  // The address in a cyan pill, then the way in.
  y += 12 + 26 - 56;
  g.font = font(700, 33);
  const pillW = Math.min(width, g.measureText(SITE_HOST).width + 44);
  roundRect(g, left, y, pillW, 64, 32);
  g.fillStyle = 'rgba(42, 212, 255, 0.14)';
  g.fill();
  g.strokeStyle = COLORS.cyan;
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = COLORS.cyan;
  g.textBaseline = 'middle';
  g.fillText(SITE_HOST, left + 22, y + 33, pillW - 44);
  y += 64 + 30 + 20;
  g.font = font(700, 36);
  g.fillStyle = COLORS.pinkSoft;
  g.fillText(`${t(`share.${id}.cta` as MessageKey)}  →`, left, y);
}

/** Paints a card in the page's language and gives it as a PNG. */
export async function drawShareCard(id: ShareCardId): Promise<Blob> {
  // Imported here: the fonts module brings the fallback's CSS, which the Node tests of the pure parts cannot load.
  const { fontsReady } = await import('../../core/fonts.ts');
  await fontsReady();
  const art = await loadImage(`${import.meta.env.BASE_URL}${SHARE_CARDS[id].art}`);
  const canvas = document.createElement('canvas');
  canvas.width = CARD.width;
  canvas.height = CARD.height;
  const g = canvas.getContext('2d')!;
  paintBackground(g);
  paintTop(g);
  const below = paintHeadline(g, t(`share.${id}.headline` as MessageKey), 190);
  const artTop = Math.max(below + 10, 600);
  const panelTop = 1470;
  paintConfetti(g, artTop + 40, panelTop - 40);
  paintArt(g, art, artTop, panelTop + 160 - artTop);
  paintPanel(g, id, panelTop);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('share card'))), 'image/png'));
}
