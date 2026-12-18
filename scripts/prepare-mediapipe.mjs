import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';

const WASM_SRC = path.resolve('node_modules/@mediapipe/tasks-vision/wasm');
const OUT_DIR = path.resolve('public/mediapipe');
const WASM_DEST = path.join(OUT_DIR, 'wasm');
const MODEL_DEST = path.join(OUT_DIR, 'hand_landmarker.task');
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

if (!fs.existsSync(WASM_SRC)) {
  console.error('Missing node_modules/@mediapipe/tasks-vision/wasm. Run npm install first.');
  process.exit(1);
}

fs.mkdirSync(WASM_DEST, { recursive: true });
fs.cpSync(WASM_SRC, WASM_DEST, { recursive: true });
console.log(`Copied MediaPipe WASM files -> ${WASM_DEST}`);

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https
      .get(url, (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          file.close();
          fs.rmSync(dest, { force: true });
          downloadFile(res.headers.location, dest).then(resolve, reject);
          return;
        }
        if (res.statusCode !== 200) {
          file.close();
          fs.rmSync(dest, { force: true });
          reject(new Error(`HTTP ${res.statusCode} downloading ${url}`));
          return;
        }
        res.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve();
        });
      })
      .on('error', (err) => {
        file.close();
        fs.rmSync(dest, { force: true });
        reject(err);
      });
  });
}

if (!fs.existsSync(MODEL_DEST) || fs.statSync(MODEL_DEST).size < 100000) {
  console.log(`Downloading hand_landmarker.task (float16) -> ${MODEL_DEST}`);
  await downloadFile(MODEL_URL, MODEL_DEST);
  console.log(`Downloaded hand_landmarker.task (${fs.statSync(MODEL_DEST).size} bytes)`);
} else {
  console.log(`Using cached ${MODEL_DEST}`);
}
