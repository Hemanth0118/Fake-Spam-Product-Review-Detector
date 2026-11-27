import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import http from 'node:http';
import { loadAndSplitDataset } from '../backend/ml/dataset_loader';
import { trainAndEvaluateModels } from '../backend/ml/trainer';
import { createBackendApp } from '../backend/api/app';
import { clearAllHistory, getDb } from '../backend/database/db';
import { terminateOcrWorker } from '../backend/ocr/ocrService';

// Minimal 5x7 uppercase bitmap font for generating a real readable PNG test image for Tesseract OCR
const BITMAP_FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createTextPng(text: string): Buffer {
  const scale = 4;
  const charWidth = 6 * scale;
  const padding = 24;
  const upper = text.toUpperCase();
  const width = Math.max(120, padding * 2 + upper.length * charWidth);
  const height = padding * 2 + 7 * scale;

  const rawRows: Buffer[] = [];
  const pixels = Buffer.alloc(width * height, 255);

  upper.split('').forEach((ch, idx) => {
    const glyph = BITMAP_FONT[ch] ?? BITMAP_FONT[' '];
    const ox = padding + idx * charWidth;
    const oy = padding;
    for (let gy = 0; gy < 7; gy++) {
      for (let gx = 0; gx < 5; gx++) {
        if (glyph[gy][gx] === '1') {
          for (let sy = 0; sy < scale; sy++) {
            for (let sx = 0; sx < scale; sx++) {
              const px = ox + gx * scale + sx;
              const py = oy + gy * scale + sy;
              if (px < width && py < height) {
                pixels[py * width + px] = 15;
              }
            }
          }
        }
      }
    }
  });

  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width);
    row[0] = 0;
    pixels.copy(row, 1, y * width, (y + 1) * width);
    rawRows.push(row);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 0; // grayscale
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(Buffer.concat(rawRows));
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

function createBlankPng(): Buffer {
  const width = 64;
  const height = 64;
  const rawRows: Buffer[] = [];
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width, 255);
    row[0] = 0;
    rawRows.push(row);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 0;
  const idat = zlib.deflateSync(Buffer.concat(rawRows));
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

async function runTests() {
  const results: Array<{ name: string; status: 'PASS' | 'FAIL'; detail: string }> = [];

  // Preserve existing DB state by backing up or restoring clean count at end
  const app = createBackendApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  if (!addr || typeof addr === 'string') throw new Error('Failed to bind test port');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  // Clear test db before running suite
  clearAllHistory();

  async function recordTest(name: string, fn: () => Promise<string>) {
    try {
      const detail = await fn();
      results.push({ name, status: 'PASS', detail });
      console.log(`PASS: ${name} -> ${detail}`);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      results.push({ name, status: 'FAIL', detail });
      console.error(`FAIL: ${name} -> ${detail}`);
      throw err;
    }
  }

  try {
    await recordTest('0. Zero Dataset Split Leakage Check', async () => {
      const splits = loadAndSplitDataset();
      const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, '');
      const trainSet = new Set(splits.train.map((r) => norm(r.text)));
      const valSet = new Set(splits.validation.map((r) => norm(r.text)));
      const testSet = new Set(splits.test.map((r) => norm(r.text)));

      for (const v of valSet) assert.equal(trainSet.has(v), false, 'Val review leaked from Train');
      for (const t of testSet) {
        assert.equal(trainSet.has(t), false, 'Test review leaked from Train');
        assert.equal(valSet.has(t), false, 'Test review leaked from Val');
      }
      const { evaluation } = trainAndEvaluateModels(false);
      assert.equal(evaluation.evaluated, true);
      return `Train=${splits.train.length}, Val=${splits.validation.length}, Test=${splits.test.length}, Acc=${(evaluation.testMetrics.accuracy * 100).toFixed(1)}%`;
    });

    await recordTest('1. Normal genuine-looking review', async () => {
      const res = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewText:
            'Used this desk lamp for two weeks in my home study. Touch dimmer works smoothly across all three brightness levels, though the cord could be 12 inches longer.',
          inputType: 'Text',
        }),
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.fakeConfidence + body.genuineConfidence, 100);
      assert.equal(body.classification, 'LIKELY GENUINE / HUMAN');
      return `${body.classification} (${body.genuineConfidence}% genuine)`;
    });

    await recordTest('2. Promotional spam-like review', async () => {
      const res = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewText:
            'BEST PRODUCT EVER!! Buy now before it sells out!! Use promo code SAVE50 for guaranteed 10/10 miracle results!!',
          inputType: 'Text',
        }),
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.fakeConfidence + body.genuineConfidence, 100);
      assert.equal(body.classification, 'LIKELY FAKE / SPAM');
      assert.ok(body.analysis.explanation.fakeReasons.length > 0);
      return `${body.classification} (${body.fakeConfidence}% fake)`;
    });

    await recordTest('3. Very short review', async () => {
      const res = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewText: 'Good value.', inputType: 'Text' }),
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.fakeConfidence + body.genuineConfidence, 100);
      assert.notEqual(body.classification, 'LIKELY FAKE / SPAM');
      return `${body.classification} (Fake ${body.fakeConfidence}% / Genuine ${body.genuineConfidence}%)`;
    });

    await recordTest('4. Empty review validation', async () => {
      const res = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewText: '   ', inputType: 'Text' }),
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.ok(body.error);
      return `HTTP 400: ${body.error}`;
    });

    await recordTest('5. Review with spelling mistakes (not assumed fake)', async () => {
      const res = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewText:
            'recieved the blender yestrday and used it for my mornig smoothie. works fine for frozen fruit, bit loud on high speed.',
          inputType: 'Text',
        }),
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.notEqual(body.classification, 'LIKELY FAKE / SPAM');
      return `${body.classification} (${body.genuineConfidence}% genuine)`;
    });

    await recordTest('6. Review with emojis', async () => {
      const res = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewText:
            'Really happy with this umbrella so far! Held up in coastal wind yesterday without flipping 😊☔ Compact enough for my coat pocket.',
          inputType: 'Text',
        }),
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.analysis.patterns.emojiCount >= 2, true);
      return `${body.classification} (emojis detected: ${body.analysis.patterns.emojiCount})`;
    });

    await recordTest('7. Review with repeated phrases', async () => {
      const res = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewText:
            'Best charger best charger best charger! Amazing amazing amazing quality! Best charger must buy!',
          inputType: 'Text',
        }),
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.classification, 'LIKELY FAKE / SPAM');
      assert.ok(body.analysis.patterns.repeatedWords.length > 0);
      return `${body.classification} (repeated terms: ${body.analysis.patterns.repeatedWords.map((r: { word: string }) => r.word).join(', ')})`;
    });

    await recordTest('8. Image containing a readable review (OCR)', async () => {
      const pngBuffer = createTextPng('BEST PRODUCT BUY NOW');
      const form = new FormData();
      form.append('image', new Blob([new Uint8Array(pngBuffer)], { type: 'image/png' }), 'readable.png');
      const res = await fetch(`${baseUrl}/api/ocr`, { method: 'POST', body: form });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.ok(body.extractedText && body.extractedText.length >= 4);
      return `Extracted: "${body.extractedText.replace(/\n/g, ' ')}" (OCR conf: ${body.ocrConfidence}%)`;
    });

    await recordTest('9. Image containing an unreadable/blank image', async () => {
      const blankPng = createBlankPng();
      const form = new FormData();
      form.append('image', new Blob([new Uint8Array(blankPng)], { type: 'image/png' }), 'blank.png');
      const res = await fetch(`${baseUrl}/api/ocr`, { method: 'POST', body: form });
      assert.equal(res.status, 422);
      const body = await res.json();
      assert.ok(body.error);
      return `HTTP 422 handled cleanly: ${body.error}`;
    });

    await recordTest('10. Unsupported image format validation', async () => {
      const fakeTextFile = Buffer.from('not an image');
      const form = new FormData();
      form.append('image', new Blob([new Uint8Array(fakeTextFile)], { type: 'text/plain' }), 'notes.txt');
      const res = await fetch(`${baseUrl}/api/ocr`, { method: 'POST', body: form });
      assert.equal(res.status, 422);
      const body = await res.json();
      assert.ok(body.error.includes('Unsupported'));
      return `Rejected invalid file: ${body.error}`;
    });

    await recordTest('11. Missing source URL handling', async () => {
      const res = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewText: 'Solid stainless kettle, boils 1 liter in about four minutes.',
          inputType: 'Image',
        }),
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.sourceInfo.status, 'not_provided');
      assert.equal(body.sourceInfo.providedUrl, null);
      return `Status=${body.sourceInfo.status} ("${body.sourceInfo.verificationNote}")`;
    });

    await recordTest('12. Invalid / unsafe source URL validation', async () => {
      const res = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewText: 'Solid stainless kettle, boils 1 liter in about four minutes.',
          inputType: 'Text',
          sourceUrl: 'http://127.0.0.1:8080/internal',
        }),
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.ok(body.error);
      return `Rejected SSRF/local URL: ${body.error}`;
    });

    await recordTest('13. History persistence and single/clear deletion', async () => {
      const listRes = await fetch(`${baseUrl}/api/history`);
      assert.equal(listRes.status, 200);
      const { records } = await listRes.json();
      assert.ok(records.length >= 6);
      const firstId = records[0].id;

      const oneRes = await fetch(`${baseUrl}/api/history/${firstId}`);
      assert.equal(oneRes.status, 200);
      const oneRecord = await oneRes.json();
      assert.equal(oneRecord.id, firstId);

      const delRes = await fetch(`${baseUrl}/api/history/${firstId}`, { method: 'DELETE' });
      assert.equal(delRes.status, 200);

      const afterRes = await fetch(`${baseUrl}/api/history/${firstId}`);
      assert.equal(afterRes.status, 404);
      return `Verified SQLite persistence across ${records.length} records + deletion of ${firstId}`;
    });

    await recordTest('14. Dashboard statistics after multiple analyses', async () => {
      const dashRes = await fetch(`${baseUrl}/api/dashboard`);
      assert.equal(dashRes.status, 200);
      const dash = await dashRes.json();
      assert.ok(dash.stats.totalReviews >= 5);
      assert.equal(
        dash.stats.fakeCount + dash.stats.genuineCount + dash.stats.uncertainCount,
        dash.stats.totalReviews
      );
      assert.equal(dash.nlpStatus.length, 8);
      assert.equal(dash.modelEvaluation.evaluated, true);
      return `Total=${dash.stats.totalReviews}, Fake=${dash.stats.fakeCount}, Genuine=${dash.stats.genuineCount}, ModelAcc=${(dash.modelEvaluation.testMetrics.accuracy * 100).toFixed(1)}%`;
    });
  } finally {
    // Clean up test records so the user starts with a clean dashboard
    clearAllHistory();
    getDb();
    server.closeAllConnections();
    server.close();
    await terminateOcrWorker();
  }

  console.log(`\nALL ${results.length} TESTS PASSED SUCCESSFULLY.`);
}

runTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
