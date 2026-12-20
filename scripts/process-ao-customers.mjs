/**
 * process-ao-customers.mjs
 * Post-processes generated character sprite images into 1600px HD transparent WebP files
 * under public/game/ao-customers/ao-case-XX.webp.
 *
 * Usage:
 *   node scripts/process-ao-customers.mjs 01=path/to/img1.jpg 02=path/to/img2.jpg
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUTPUT_DIR = path.join(ROOT, "public", "game", "ao-customers");
const TARGET_HEIGHT = 1600;

async function removeExteriorBackground(inputBuffer, tolerance = 28) {
  const { data, info } = await sharp(inputBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;
  const C = info.channels;
  const pixels = Buffer.from(data);

  const sampleCorner = (cx, cy) => {
    let r = 0, g = 0, b = 0, n = 0;
    for (let dy = 0; dy < 3; dy++) {
      for (let dx = 0; dx < 3; dx++) {
        const x = Math.min(W - 1, Math.max(0, cx + dx));
        const y = Math.min(H - 1, Math.max(0, cy + dy));
        const i = (y * W + x) * C;
        r += pixels[i];
        g += pixels[i + 1];
        b += pixels[i + 2];
        n++;
      }
    }
    return [r / n, g / n, b / n];
  };

  const corners = [
    sampleCorner(0, 0),
    sampleCorner(W - 3, 0),
    sampleCorner(0, H - 3),
    sampleCorner(W - 3, H - 3),
  ];
  const bgR = corners.reduce((s, c) => s + c[0], 0) / 4;
  const bgG = corners.reduce((s, c) => s + c[1], 0) / 4;
  const bgB = corners.reduce((s, c) => s + c[2], 0) / 4;

  const distAt = (idx) => {
    const i = idx * C;
    const dr = pixels[i] - bgR;
    const dg = pixels[i + 1] - bgG;
    const db = pixels[i + 2] - bgB;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  const visited = new Uint8Array(W * H);
  const isBgPixel = new Uint8Array(W * H);
  const queue = new Int32Array(W * H);
  let head = 0;
  let tail = 0;

  const tryPush = (x, y) => {
    const idx = y * W + x;
    if (visited[idx]) return;
    visited[idx] = 1;
    if (distAt(idx) <= tolerance) {
      isBgPixel[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < W; x++) {
    tryPush(x, 0);
    tryPush(x, H - 1);
  }
  for (let y = 0; y < H; y++) {
    tryPush(0, y);
    tryPush(W - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % W;
    const y = (idx - x) / W;
    if (x > 0) tryPush(x - 1, y);
    if (x + 1 < W) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y + 1 < H) tryPush(x, y + 1);
  }

  for (let idx = 0; idx < W * H; idx++) {
    if (isBgPixel[idx]) {
      pixels[idx * C + 3] = 0;
      continue;
    }
    const x = idx % W;
    const y = (idx - x) / W;
    const touchesBg =
      (x > 0 && isBgPixel[idx - 1]) ||
      (x + 1 < W && isBgPixel[idx + 1]) ||
      (y > 0 && isBgPixel[idx - W]) ||
      (y + 1 < H && isBgPixel[idx + W]);
    if (touchesBg) {
      const d = distAt(idx);
      if (d < tolerance + 22) {
        const factor = Math.max(0, Math.min(1, (d - tolerance) / 22));
        pixels[idx * C + 3] = Math.round(pixels[idx * C + 3] * factor);
      }
    }
  }

  return sharp(pixels, { raw: { width: W, height: H, channels: C } })
    .png()
    .toBuffer();
}

async function processSprite(srcPath, caseNum) {
  const inputBuf = fs.readFileSync(srcPath);
  const transparentPng = await removeExteriorBackground(inputBuf, 28);
  let trimmed;
  try {
    trimmed = await sharp(transparentPng)
      .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 })
      .png()
      .toBuffer();
  } catch {
    trimmed = transparentPng;
  }

  const meta = await sharp(trimmed).metadata();
  const targetWidth = Math.max(1, Math.round((meta.width * TARGET_HEIGHT) / meta.height));
  const outName = `ao-case-${String(caseNum).padStart(2, "0")}.webp`;
  const outPath = path.join(OUTPUT_DIR, outName);

  const outBuf = await sharp(trimmed)
    .resize(targetWidth, TARGET_HEIGHT, {
      kernel: sharp.kernel.lanczos3,
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp({ quality: 96, alphaQuality: 100, effort: 6 })
    .toBuffer();

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  await sharp(outBuf).toFile(outPath);
  const outMeta = await sharp(outPath).metadata();
  console.log(`[OK] ${outName}: ${outMeta.width}x${outMeta.height}px (${Math.round(outBuf.length / 1024)}KB)`);
}

async function main() {
  const entries = process.argv.slice(2);
  if (entries.length === 0) {
    console.error("Pass arguments as <caseNumber>=<imagePath>");
    process.exit(1);
  }
  for (const entry of entries) {
    const eq = entry.indexOf("=");
    if (eq === -1) continue;
    const caseNum = Number(entry.slice(0, eq));
    const srcPath = entry.slice(eq + 1);
    await processSprite(srcPath, caseNum);
  }
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
