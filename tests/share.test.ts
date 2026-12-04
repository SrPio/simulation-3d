import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { MESSAGES, setLanguage, type MessageKey } from '../src/core/i18n.ts';
import { PINS } from '../src/core/pins.ts';
import { STAMPS } from '../src/core/stamps.ts';
import { SHARE_CARDS, SHARE_CARD_IDS, SHARE_FOR, SITE_HOST, SITE_URL, fitLines, headlineTokens, qrModules, shareText, shareUrl } from '../src/home/share/shareCard.ts';

test('every share card has its texts in both languages and points at the site', () => {
  assert.equal(SITE_URL, `https://${SITE_HOST}/`);
  for (const id of SHARE_CARD_IDS) {
    for (const language of ['es', 'en'] as const) {
      for (const part of ['headline', 'invite', 'cta', 'text']) {
        const text = MESSAGES[language][`share.${id}.${part}` as MessageKey];
        assert.ok(text, `${language} share.${id}.${part}`);
      }
      // The headline highlights one group of words; the shared text ends with the card's address.
      assert.match(MESSAGES[language][`share.${id}.headline` as MessageKey], /\{[^}]+\}/);
      setLanguage(language);
      assert.ok(shareText(id).endsWith(shareUrl(id)));
    }
    assert.ok(shareUrl(id).startsWith(SITE_URL) && shareUrl(id).includes(`ref=${SHARE_CARDS[id].ref}`));
    assert.match(SHARE_CARDS[id].file, /\.png$/);
  }
  setLanguage('es');
  // The new easter egg's card, as the user worded it.
  assert.equal(MESSAGES.es['share.easter-egg.headline'], '¡Encontré el nuevo {easter egg}!');
  assert.equal(MESSAGES.en['share.easter-egg.headline'], 'I found the new {easter egg}!');
});

test('the album offers a card only on stickers and pins that exist', () => {
  for (const [id, card] of Object.entries(SHARE_FOR.stamp)) {
    assert.ok(STAMPS.some((stamp) => stamp.id === id), id);
    assert.ok(SHARE_CARD_IDS.includes(card));
  }
  for (const [id, card] of Object.entries(SHARE_FOR.pin)) {
    assert.ok(PINS.some((pin) => pin.id === id), id);
    assert.ok(SHARE_CARD_IDS.includes(card));
  }
});

test('headlines split into words, keep the highlighted group whole and fit their width', () => {
  const tokens = headlineTokens('¡Encontré el nuevo {easter egg}!');
  assert.deepEqual(tokens.map((token) => token.text), ['¡Encontré', 'el', 'nuevo', 'easter egg!']);
  assert.deepEqual(tokens.map((token) => token.mark), [false, false, false, true]);
  const measure = (text: string) => text.length * 10;
  const lines = fitLines(tokens, measure, 130);
  for (const line of lines) {
    const text = line.map((token) => token.text).join(' ');
    // A line only overflows when a single token is wider than the width.
    assert.ok(measure(text) <= 130 || line.length === 1, text);
  }
  assert.deepEqual(lines.map((line) => line.map((token) => token.text).join(' ')), ['¡Encontré el', 'nuevo', 'easter egg!']);
  assert.deepEqual(lines.flat(), tokens);
});

test("the QR code is a square of a QR version's size with the three finder patterns", () => {
  for (const id of SHARE_CARD_IDS) {
    const modules = qrModules(shareUrl(id));
    const size = modules.length;
    assert.ok(size >= 21 && (size - 21) % 4 === 0, `size ${size}`);
    assert.ok(modules.every((row) => row.length === size));
    // Each finder: a dark 7×7 ring round a light ring round a dark 3×3 middle.
    for (const [top, left] of [[0, 0], [0, size - 7], [size - 7, 0]]) {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
          assert.equal(modules[top + r][left + c], ring !== 2, `finder ${top},${left} at ${r},${c}`);
        }
      }
    }
  }
});

test('the share drawings are small transparent WebPs', async () => {
  for (const id of SHARE_CARD_IDS) {
    const data = await readFile(new URL(`../public/${SHARE_CARDS[id].art}`, import.meta.url));
    assert.ok(data.length < 150 * 1024, `${id} ${data.length} bytes`);
    assert.equal(data.toString('ascii', 0, 4), 'RIFF');
    assert.equal(data.toString('ascii', 8, 12), 'WEBP');
    // Extended format with its alpha flag set.
    assert.equal(data.toString('ascii', 12, 16), 'VP8X');
    assert.ok(data[20] & 0x10, 'alpha');
  }
});
