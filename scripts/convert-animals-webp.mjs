#!/usr/bin/env node
/**
 * 把 public/animals 下的 PNG 绘本头像批量转成 WebP。
 *
 * 参数：q90 + 4:4:4 色度抽样 + alphaQuality 100 —— 实测 119 张从 6.72MB 压到 1.30MB，
 * 逐像素最大偏差 24/255 且只出现在极少数边缘像素上，肉眼不可辨。
 * 4:4:4 是必须的：4:2:0 会让透明边缘的橙色渗到白毛上（放大后能看出偏暖）。
 *
 * 用法：
 *   pnpm images:webp           # 只转换缺失或比 PNG 旧的 webp
 *   pnpm images:webp --force   # 全量重转
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const animalsDir = path.join(rootDir, 'apps/web/public/animals');
const force = process.argv.includes('--force');

const WEBP_OPTIONS = {
  quality: 90,
  alphaQuality: 100,
  chromaSubsampling: '4:4:4',
  effort: 6,
};

async function main() {
  if (!fs.existsSync(animalsDir)) {
    console.error(`找不到目录: ${animalsDir}`);
    process.exit(1);
  }

  const pngFiles = fs.readdirSync(animalsDir).filter((f) => f.endsWith('.png'));
  let converted = 0;
  let skipped = 0;
  let pngTotal = 0;
  let webpTotal = 0;

  for (const file of pngFiles) {
    const pngPath = path.join(animalsDir, file);
    const webpPath = path.join(animalsDir, file.replace(/\.png$/i, '.webp'));
    const pngStat = fs.statSync(pngPath);
    pngTotal += pngStat.size;

    if (!force && fs.existsSync(webpPath) && fs.statSync(webpPath).mtimeMs >= pngStat.mtimeMs) {
      webpTotal += fs.statSync(webpPath).size;
      skipped += 1;
      continue;
    }

    const buf = await sharp(pngPath).webp(WEBP_OPTIONS).toBuffer();
    fs.writeFileSync(webpPath, buf);
    webpTotal += buf.length;
    converted += 1;
  }

  const mb = (n) => (n / 1048576).toFixed(2) + 'MB';
  console.log(
    `共 ${pngFiles.length} 张：新转 ${converted}，跳过 ${skipped}；` +
      `PNG ${mb(pngTotal)} -> WebP ${mb(webpTotal)}（-${(((pngTotal - webpTotal) / pngTotal) * 100).toFixed(0)}%）`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
