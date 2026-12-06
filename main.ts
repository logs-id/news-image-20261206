// news-image-20261206 hand-in (Node 22, standard library only).
//
// The entry is one 1024x1024 front page summing up the world's news of
// Sunday 6 December 2026: the US investigation into whether friendly fire
// brought down the F-16 near the Strait of Hormuz (lead, with a hand-drawn
// jet-over-the-strait illustration), the Gambia vote count, the world chess
// title race's Game 10, the Formula 1 finale in Abu Dhabi, Wall Street's
// move to 23-hour trading, and the North London derby, with Sunday's other
// fixtures in the footer strip. The page was composed as page.html
// (typeset text plus an inline SVG illustration) and rendered once in
// headless Chromium; this program only hands the finished image in, the way
// the kit's starter does. The image bytes live in this repo, so the program
// needs no network and always writes the same file.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const IMAGE = 'entry.png';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const source = new URL(`./${IMAGE}`, import.meta.url);

copyFileSync(source, join(outDir, IMAGE));
const bytes = statSync(source).size;
console.error(`news-image-20261206: copied ${IMAGE} (${bytes} bytes) to ${join(outDir, IMAGE)}`);

// Local gate sanity check, so a bad image is flagged before submit: at most
// 1 MiB, at most 1024x1024 pixels, and a whole PNG or JPEG file.
const header = readFileSync(source).subarray(0, 4096);
const dims = measurePicture(header);
if (dims === null) {
  console.error(`news-image-20261206: ${IMAGE} is neither a PNG nor a JPEG`);
} else if (bytes > 1048576 || dims.width > 1024 || dims.height > 1024) {
  console.error(
    `news-image-20261206: ${IMAGE} is ${bytes} bytes, ${dims.width}x${dims.height} pixels — past the gate limits (1048576 bytes, 1024x1024)`,
  );
}

/** Pixel size from a PNG IHDR or a JPEG frame header, or null if neither. */
function measurePicture(buf: Uint8Array): { width: number; height: number } | null {
  const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const u16 = (i: number): number => (buf[i]! << 8) | buf[i + 1]!;
  const u32 = (i: number): number =>
    ((buf[i]! << 24) | (buf[i + 1]! << 16) | (buf[i + 2]! << 8) | buf[i + 3]!) >>> 0;
  if (buf.length >= 24 && pngSig.every((v, i) => buf[i] === v)) {
    return { width: u32(16), height: u32(20) };
  }
  if (buf.length < 3 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) return null;
  let pos = 2;
  while (pos + 9 <= buf.length && buf[pos] === 0xff) {
    const marker = buf[pos + 1]!;
    if (marker === 0xff) pos += 1;
    else if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) pos += 2;
    else if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { width: u16(pos + 7), height: u16(pos + 5) };
    } else if (marker === 0xd9 || marker === 0xda) return null;
    else pos += 2 + u16(pos + 2);
  }
  return null;
}
