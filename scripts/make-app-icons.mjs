// Generates the app icons in public/icons from the ChopNow logo mark.
// Run once: node scripts/make-app-icons.mjs
import sharp from "sharp";

const mark = (
  pad,
) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${32 + pad * 2} ${32 + pad * 2}">
  <rect x="${-pad}" y="${-pad}" width="${32 + pad * 2}" height="${32 + pad * 2}" fill="#1f4d3a"/>
  <path d="M7 15.5h18a9 9 0 0 1-18 0Z" fill="#ffffff"/>
  <path d="M12.5 7.5c-1.2 1.4 1.2 2.6 0 4M16.5 6.5c-1.2 1.4 1.2 2.6 0 4M20.5 7.5c-1.2 1.4 1.2 2.6 0 4" fill="none" stroke="#e8692a" stroke-width="1.6" stroke-linecap="round"/>
</svg>`;

for (const [name, size, pad] of [
  ["icon-192.png", 192, 2],
  ["icon-512.png", 512, 2],
  ["maskable-512.png", 512, 8], // extra safe area for Android's round/squircle masks
  ["apple-touch-icon.png", 180, 3],
]) {
  await sharp(Buffer.from(mark(pad)))
    .resize(size, size)
    .png()
    .toFile(`public/icons/${name}`);
  console.log("wrote", name);
}
