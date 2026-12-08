// Downloads the licensed Wikimedia Commons food photos used for illustrative images,
// crops them to 4:3 WebP in public/food/ and writes src/config/food-photo-credits.json.
//   node scripts/fetch-food-photos.mjs <contact-sheet.jpg>
import fs from "node:fs";
import sharp from "sharp";
const pick = {
  jollof: "Jollof rice with vegetable.jpg",
  "fried-rice": "Fried rice in home.jpg",
  suya: "SuyavarietiesTX.JPG",
  shawarma: "Shawarma-sandwich-01.jpg",
  pizza: "Eq it-na pizza-margherita sep2005 sml.jpg",
  burger: "NCI Visuals Food Hamburger.jpg",
  "grilled-chicken": "Chicken Drumsticks on a Grill.jpg",
  plantain: "FRIED PLANTAIN FISH.jpg",
  "grilled-fish": "Grilled fish at restaurant in Tokyo.jpg",
  smoothie: "Kiwi Smoothie.jpg",
  "meat-pie": "Meat pie in Northern Nigeria.jpg",
  spaghetti: "Spaghetti Bolognese.jpg",
  "chicken-chips": "Chips and chicken with tomato sauce.jpg",
  "puff-puff": "Nigerian-puff-puff-recipe cropped.jpg",
  dessert: "Apple cake with vanilla ice cream 2.jpg",
  coffee: "A small cup of coffee.JPG",
  juice: "Pineapple Juice fruits-465832.jpg",
  ofada: "Ofada Rice and stew on leaf.jpg",
  "coconut-rice": "Coconut rice with crispies.jpg",
  "small-chops": "Small chops in a tray.jpg",
  amala: "Amala and Ewedu with fish and pomo stew and zobo.jpg",
  egusi: "Pounded Yam and Egusi Soup.jpg",
  akara: "Beans Ball-Akara.jpg",
  chapman: "Chapman in a punch bowl.jpg",
  doughnut: "Doughnut 1.jpg",
};
const titles = Object.values(pick)
  .map((t) => "File:" + t)
  .join("|");
const url = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(titles)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1200&format=json`;
const j = await (await fetch(url, { headers: { "User-Agent": "ChopNowDev/1.0 (image research)" } })).json();
const byTitle = {};
for (const p of Object.values(j.query.pages)) byTitle[p.title.slice(5)] = p;
const norm = Object.fromEntries((j.query.normalized || []).map((n) => [n.from.slice(5), n.to.slice(5)]));
const credits = {};
for (const [key, title] of Object.entries(pick)) {
  const p = byTitle[norm[title] || title];
  const i = p?.imageinfo?.[0];
  if (!i) {
    console.log("MISSING", key, title);
    continue;
  }
  const m = i.extmetadata || {};
  const res = await fetch(i.thumburl, { headers: { "User-Agent": "ChopNowDev/1.0 (image research)" } });
  if (!res.ok) {
    console.log("FAIL", key, res.status);
    continue;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  await sharp(buf)
    .rotate()
    .resize(960, 720, { fit: "cover", position: "attention" })
    .webp({ quality: 74 })
    .toFile(`public/food/${key}.webp`);
  credits[key] = {
    title: p.title.slice(5),
    author: (m.Artist?.value || "Unknown").replace(/<[^>]+>/g, "").trim(),
    license: m.LicenseShortName?.value || "",
    licenseUrl: m.LicenseUrl?.value || "",
    source: i.descriptionurl,
  };
  console.log("ok", key.padEnd(16), credits[key].license, "|", credits[key].author.slice(0, 30));
  await new Promise((r) => setTimeout(r, 400));
}
fs.writeFileSync("src/config/food-photo-credits.json", JSON.stringify(credits, null, 2));
// contact sheet for visual verification
const keys = Object.keys(credits);
const cols = 6,
  w = 240,
  h = 180;
const tiles = await Promise.all(
  keys.map(async (k, n) => ({
    input: await sharp(`public/food/${k}.webp`).resize(w, h).toBuffer(),
    left: (n % cols) * w,
    top: Math.floor(n / cols) * (h + 22),
  })),
);
const labels = keys
  .map(
    (k, n) =>
      `<text x="${(n % cols) * w + 6}" y="${Math.floor(n / cols) * (h + 22) + h + 16}" font-size="14" font-family="Arial">${k}</text>`,
  )
  .join("");
const rows = Math.ceil(keys.length / cols);
await sharp({ create: { width: cols * w, height: rows * (h + 22), channels: 3, background: "#fff" } })
  .composite([
    ...tiles,
    { input: Buffer.from(`<svg width="${cols * w}" height="${rows * (h + 22)}">${labels}</svg>`), left: 0, top: 0 },
  ])
  .jpeg({ quality: 70 })
  .toFile(process.argv[2]);
console.log("sheet written");
