import fs from 'node:fs';
import path from 'node:path';

const srcDir = path.resolve('dist');
const destDir = path.resolve('app/src/main/assets/public');

if (!fs.existsSync(srcDir)) {
  console.error('dist/ not found. Run npm run build first.');
  process.exit(1);
}

fs.rmSync(destDir, { recursive: true, force: true });
fs.mkdirSync(destDir, { recursive: true });
fs.cpSync(srcDir, destDir, { recursive: true });
console.log(`Synced dist/ -> ${destDir}`);
