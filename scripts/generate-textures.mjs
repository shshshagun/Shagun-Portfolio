// Draws every texture used by the site as original 16x16 pixel art.
// Run with: npm run textures
import { deflateSync, crc32 } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../public/textures/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

function rng(seed) {
  let s = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Tex {
  constructor(w = 16, h = 16) {
    this.w = w;
    this.h = h;
    this.d = Buffer.alloc(w * h * 4);
  }
  px(x, y, c, a = 255) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    this.d.set([...hex(c), a], (y * this.w + x) * 4);
    return this;
  }
  rect(x, y, w, h, c, a) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.px(i, j, c, a);
    return this;
  }
  noise(seed, palette, x = 0, y = 0, w = this.w, h = this.h) {
    const r = rng(seed);
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) this.px(i, j, palette[Math.floor(r() * palette.length)]);
    return this;
  }
  map(rows, key, ox = 0, oy = 0) {
    rows.forEach((row, y) => [...row].forEach((ch, x) => key[ch] && this.px(x + ox, y + oy, key[ch])));
    return this;
  }
  blit(src, ox, oy) {
    for (let y = 0; y < src.h; y++)
      for (let x = 0; x < src.w; x++) {
        const i = (y * src.w + x) * 4;
        if (src.d[i + 3]) src.d.copy(this.d, ((y + oy) * this.w + x + ox) * 4, i, i + 4);
      }
    return this;
  }
  outline(c) {
    const solid = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[(y * this.w + x) * 4 + 3] > 0;
    const edge = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (!solid(x, y) && (solid(x + 1, y) || solid(x - 1, y) || solid(x, y + 1) || solid(x, y - 1))) edge.push([x, y]);
    edge.forEach(([x, y]) => this.px(x, y, c));
    return this;
  }
  save(name) {
    const raw = Buffer.alloc((this.w * 4 + 1) * this.h);
    for (let y = 0; y < this.h; y++) this.d.copy(raw, y * (this.w * 4 + 1) + 1, y * this.w * 4, (y + 1) * this.w * 4);
    const chunk = (type, data) => {
      const body = Buffer.concat([Buffer.from(type), data]);
      const out = Buffer.alloc(body.length + 8);
      out.writeUInt32BE(data.length, 0);
      body.copy(out, 4);
      out.writeUInt32BE(crc32(body), body.length + 4);
      return out;
    };
    const head = Buffer.alloc(13);
    head.writeUInt32BE(this.w, 0);
    head.writeUInt32BE(this.h, 4);
    head.set([8, 6, 0, 0, 0], 8);
    writeFileSync(
      OUT + name + ".png",
      Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        chunk("IHDR", head),
        chunk("IDAT", deflateSync(raw, { level: 9 })),
        chunk("IEND", Buffer.alloc(0)),
      ]),
    );
  }
}

/* ---------- terrain ---------- */
const DIRT = ["#7a5638", "#6d4b30", "#85603f", "#74512f", "#5f4129"];
const GRASS = ["#5f9c3f", "#6bab47", "#548d38", "#74b550", "#64a343"];
const STONE = ["#7c7f80", "#757879", "#838687", "#7c7f80", "#6d7071"];
const DEEP = ["#46474f", "#3f4048", "#4d4e57", "#46474f", "#383941"];

const speckle = (name, pal, dark, n = 9) => {
  const t = new Tex().noise(name, pal);
  const r = rng(name + "!");
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * 14);
    const y = Math.floor(r() * 16);
    t.rect(x, y, 1 + Math.floor(r() * 3), 1, dark);
  }
  return t;
};
const dirt = () => speckle("dirt", DIRT, "#543820");
const stone = () => speckle("stone", STONE, "#626566", 11);
const deep = () => speckle("deep", DEEP, "#2e2f36", 13);

dirt().save("dirt");
new Tex().noise("grass", GRASS).save("grass_top");
{
  const t = dirt().noise("grassside", GRASS, 0, 0, 16, 3);
  [2, 1, 3, 1, 0, 2, 1, 1, 3, 2, 0, 1, 2, 1, 0, 3].forEach((n, x) => t.rect(x, 3, 1, n, n % 2 ? GRASS[0] : GRASS[2]));
  t.save("grass_side");
}
stone().save("stone");
deep().save("deepslate");
speckle("obsidian", ["#17131f", "#1d1728", "#120e19", "#231b33"], "#38284f", 8).save("obsidian");
new Tex().noise("sand", ["#dccf9b", "#d5c78f", "#e3d8a8", "#cfc088"]).save("sand");
new Tex().noise("path", ["#a28654", "#967a4a", "#ad915e", "#8c7143"]).save("path");
new Tex().noise("leaves", ["#3d7431", "#346629", "#48853a", "#2c5823"]).save("leaves");
new Tex().noise("wool", ["#ece9e1", "#e2dfd6", "#f4f2ec"]).save("wool");

const ORE = [
  [2, 2, 3, 2], [3, 4, 2, 1], [9, 1, 2, 2], [11, 3, 3, 2], [6, 7, 3, 2], [7, 9, 2, 1],
  [1, 10, 2, 3], [12, 9, 2, 2], [10, 12, 3, 2], [4, 13, 3, 1],
];
const ores = {
  gold: ["#f0c23b", "#fff0a0", "#b8861f"],
  diamond: ["#4fd6d2", "#c9fffb", "#25979a"],
  ruby: ["#dc3f3f", "#ff9a8f", "#8f1f25"],
  sapphire: ["#3d6be0", "#a9c4ff", "#1f3a94"],
  amethyst: ["#a55be0", "#e3bdff", "#64309a"],
  emerald: ["#35c668", "#b0ffc8", "#167a3b"],
  rose: ["#f56bb0", "#ffd0e8", "#a82f6e"],
};
for (const [name, [mid, hi, lo]] of Object.entries(ores)) {
  const t = stone();
  ORE.forEach(([x, y, w, h]) => t.rect(x, y + h, w, 1, "#55585a").rect(x, y, w, h, mid).px(x, y, hi).px(x + w - 1, y + h - 1, lo));
  t.save("ore_" + name);
}

{
  const t = new Tex().noise("planks", ["#a87b4a", "#a07343", "#b08452"]);
  [3, 7, 11, 15].forEach((y, i) => t.rect(0, y, 16, 1, "#6e4c29").rect(i % 2 ? 4 : 11, y - 3, 1, 3, "#6e4c29"));
  t.save("planks");
}
{
  const t = new Tex().noise("dark", ["#543c28", "#4c3522", "#5c432d"]);
  [3, 7, 11, 15].forEach((y, i) => t.rect(0, y, 16, 1, "#33230f").rect(i % 2 ? 4 : 11, y - 3, 1, 3, "#33230f"));
  t.save("dark_planks");
}
{
  const t = new Tex();
  const r = rng("log");
  for (let x = 0; x < 16; x++) {
    const c = ["#5d4629", "#533d22", "#674f30", "#4a361d"][Math.floor(r() * 4)];
    t.rect(x, 0, 1, 16, c);
    t.rect(x, Math.floor(r() * 14), 1, 2, "#3e2c16");
  }
  t.save("log");
}
{
  const t = new Tex().rect(0, 0, 16, 16, "#53565a");
  [[0, 0, 5, 4], [6, 0, 6, 3], [13, 0, 3, 5], [0, 5, 3, 5], [4, 5, 5, 4], [10, 4, 2, 5], [13, 6, 3, 4], [0, 11, 6, 5], [4, 10, 4, 0], [7, 10, 5, 6], [13, 11, 3, 5]]
    .forEach(([x, y, w, h], i) => h && t.noise("cob" + i, ["#83868a", "#777a7e", "#8e9195"], x, y, w, h));
  t.save("cobble");
}
{
  const t = new Tex().rect(0, 0, 16, 16, "#8f4636");
  for (let r = 0; r < 4; r++) t.rect(0, r * 4 + 3, 16, 1, "#c0b3a4").rect(r % 2 ? 3 : 11, r * 4, 1, 3, "#c0b3a4").rect(r % 2 ? 11 : 3, r * 4, 1, 3, "#a55644");
  t.save("brick");
}
{
  const t = new Tex().noise("glow", ["#e9b757", "#f6d583", "#d79b3b", "#fff0b8"]).rect(0, 0, 16, 1, "#8d5f22").rect(0, 15, 16, 1, "#8d5f22").rect(0, 0, 1, 16, "#8d5f22").rect(15, 0, 1, 16, "#8d5f22");
  t.save("lamp");
}
{
  const t = new Tex().rect(0, 0, 16, 16, "#a9d8e8").rect(0, 0, 16, 1, "#e6f7fb").rect(0, 0, 1, 16, "#e6f7fb").rect(15, 0, 1, 16, "#7fb4c6").rect(0, 15, 16, 1, "#7fb4c6");
  for (let i = 0; i < 5; i++) t.px(4 + i, 8 - i, "#ffffff").px(8 + i, 11 - i, "#ffffff");
  t.save("glass");
}
{
  const t = new Tex();
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const v = Math.sin((x / 16) * Math.PI * 2 + Math.sin((y / 16) * Math.PI * 2) * 2);
      t.px(x, y, v > 0.5 ? "#c07bf0" : v > -0.2 ? "#8f3fd6" : "#6322a8");
    }
  t.save("portal");
}
{
  const t = new Tex();
  t.rect(2, 0, 2, 16, "#8a6537").rect(12, 0, 2, 16, "#8a6537").rect(4, 0, 1, 16, "#4b351a").rect(14, 0, 1, 16, "#4b351a");
  [1, 5, 9, 13].forEach((y) => t.rect(1, y, 14, 2, "#a87f4a").rect(1, y + 2, 14, 1, "#4b351a"));
  t.save("ladder");
}

/* ---------- character ---------- */
const P = {
  H: "#1b1a22", h: "#2b2a36", S: "#c68b68", s: "#b57a58", P: "#6f2f47", E: "#2a1d1d", W: "#f3f1ec",
  L: "#a4504d", K: "#1f242c", k: "#2c333d", T: "#0f1a2c", N: "#23272f", n: "#1a1d24", B: "#0d0e12",
};
const face = new Tex(8, 8).map(["HHHhHHHH", "HHHHhHHH", "HHSSSSHH", "HSSSSSSH", "PWEPPEWP", "HSSSSSSH", "HSSLLSSH", "HHsSSsHH"], P);
const torso = new Tex(8, 12).map(
  ["KWWTTWWK", "KKWTTWKK", "KkWTTWkK", "KkkTTkkK", "KKkTTkKK", "KKKkkKKK", "KKKKkKKK", "KKKkKKKK", "KKKKkKKK", "KKKKKKKK", "KkkKKkkK", "KKKKKKKK"], P);
const arm = new Tex(4, 12).noise("arm", [P.K, P.K, P.k]).rect(0, 9, 4, 1, P.W).rect(0, 10, 4, 2, P.S);
const leg = new Tex(4, 12).noise("leg", [P.N, P.N, P.n]).rect(0, 10, 4, 2, P.B);
face.save("face");
torso.save("torso");
arm.save("arm");
leg.save("leg");
new Tex(8, 8).noise("hair", [P.H, P.H, P.h]).save("hair");
new Tex(8, 12).noise("blazer", [P.K, P.K, P.k]).save("blazer");
new Tex(16, 32).blit(face, 4, 0).blit(torso, 4, 8).blit(arm, 0, 8).blit(arm, 12, 8).blit(leg, 4, 20).blit(leg, 8, 20)
  .rect(3, 3, 1, 9, P.H).rect(12, 3, 1, 9, P.H).rect(4, 8, 1, 4, P.H).rect(11, 8, 1, 4, P.H).save("player");

/* ---------- items ---------- */
const DARK = "#1c1712";
const spans = (t, y0, rows, c) => (rows.forEach(([a, b], i) => t.rect(a, y0 + i, b - a + 1, 1, c)), t);

{
  const t = new Tex();
  for (let i = 0; i < 10; i++) t.px(2 + i, 13 - i, "#a87842").px(3 + i, 13 - i, "#7a5327");
  [[5, 2], [6, 2], [7, 2], [8, 2], [9, 3], [10, 3], [11, 4], [12, 5], [12, 6], [13, 7], [13, 8], [13, 9], [13, 10], [6, 3], [7, 3], [8, 3], [10, 4], [9, 4], [11, 5], [11, 6], [12, 7], [12, 8], [12, 9]]
    .forEach(([x, y], i) => t.px(x, y, i < 13 ? "#a6f3ee" : "#3fb9bb"));
  t.outline(DARK).save("item_pickaxe");
}
const gem = (name, [mid, hi, lo]) => {
  const t = spans(new Tex(), 3, [[4, 11], [3, 12], [2, 13], [2, 13], [3, 12], [4, 11], [5, 10], [6, 9], [7, 8]], mid);
  t.rect(4, 3, 4, 1, hi).rect(3, 4, 3, 2, hi).rect(6, 6, 1, 3, hi).rect(11, 5, 2, 2, lo).rect(9, 8, 2, 2, lo).px(8, 11, lo);
  t.outline(DARK).save("item_" + name);
};
gem("diamond", ores.diamond);
{
  const [mid, hi, lo] = ores.gold;
  spans(new Tex(), 5, [[5, 13], [4, 13], [3, 12], [3, 12], [2, 11], [2, 11]], mid).rect(5, 5, 9, 1, hi).rect(3, 7, 1, 2, hi).rect(2, 10, 10, 1, lo).rect(12, 7, 1, 2, lo).outline(DARK).save("item_gold");
}
{
  const [mid, hi, lo] = ores.ruby;
  spans(new Tex(), 3, [[6, 9], [5, 10], [4, 11], [3, 12], [3, 12], [3, 12], [4, 11], [5, 10], [6, 9]], mid).rect(5, 4, 2, 4, hi).rect(10, 6, 2, 4, lo).rect(7, 10, 3, 1, lo).outline(DARK).save("item_ruby");
}
{
  const [mid, hi, lo] = ores.emerald;
  spans(new Tex(), 2, [[6, 9], [5, 10], [4, 11], [4, 11], [4, 11], [4, 11], [4, 11], [4, 11], [4, 11], [5, 10], [6, 9]], mid).rect(6, 4, 2, 6, hi).rect(10, 5, 1, 6, lo).rect(7, 11, 3, 1, lo).outline(DARK).save("item_emerald");
}
new Tex().rect(3, 2, 10, 12, "#7d3b2e").rect(4, 3, 8, 9, "#99503f").rect(3, 2, 2, 12, "#5a261d").rect(5, 12, 8, 1, "#f2e7c9").rect(7, 5, 4, 1, "#e9c66b").rect(7, 7, 4, 1, "#e9c66b").outline(DARK).save("item_book");
new Tex().rect(2, 3, 12, 7, "#b3874f").rect(2, 3, 12, 1, "#cda06a").rect(2, 9, 12, 1, "#7f5a2d").rect(4, 5, 8, 1, "#4b351a").rect(4, 7, 6, 1, "#4b351a").rect(7, 10, 2, 5, "#7f5a2d").outline(DARK).save("item_sign");
new Tex().rect(3, 6, 10, 8, "#8b5a34").rect(4, 4, 8, 3, "#a26c40").rect(6, 2, 4, 1, "#5e3a1e").rect(5, 3, 1, 2, "#5e3a1e").rect(10, 3, 1, 2, "#5e3a1e").rect(3, 8, 10, 1, "#5e3a1e").rect(7, 7, 2, 3, "#ecc14c").rect(5, 11, 6, 2, "#754a29").outline(DARK).save("item_bag");
spans(new Tex(), 2, [[6, 9], [4, 11], [3, 12], [2, 13], [2, 13], [2, 13], [2, 13], [2, 13], [3, 12], [4, 11], [6, 9]], "#4a92cf")
  .rect(4, 4, 4, 3, "#63ad4a").rect(3, 6, 3, 2, "#63ad4a").rect(9, 7, 3, 3, "#63ad4a").rect(7, 10, 2, 1, "#63ad4a").rect(6, 3, 2, 1, "#e9f5ff").outline(DARK).save("item_globe");
new Tex().rect(4, 2, 8, 5, "#f0c23b").rect(5, 7, 6, 2, "#f0c23b").rect(7, 9, 2, 3, "#b8861f").rect(5, 12, 6, 2, "#b8861f").rect(2, 3, 2, 1, "#f0c23b").rect(2, 4, 1, 2, "#f0c23b").rect(3, 6, 1, 1, "#f0c23b").rect(12, 3, 2, 1, "#f0c23b").rect(13, 4, 1, 2, "#f0c23b").rect(12, 6, 1, 1, "#f0c23b").rect(5, 3, 1, 4, "#fff0a0").outline(DARK).save("item_trophy");

{
  const [mid, hi, lo] = ores.sapphire;
  spans(new Tex(), 3, [[5, 10], [4, 11], [3, 12], [3, 12], [3, 12], [3, 12], [3, 12], [4, 11], [5, 10]], mid).rect(5, 4, 3, 2, hi).rect(4, 6, 1, 3, hi).rect(10, 7, 2, 3, lo).rect(6, 10, 4, 2, lo).outline(DARK).save("item_sapphire");
}
{
  const [mid, hi, lo] = ores.amethyst;
  new Tex().rect(7, 2, 3, 11, mid).rect(3, 6, 3, 7, mid).rect(11, 5, 2, 8, mid).rect(7, 2, 1, 9, hi).rect(3, 6, 1, 5, hi).rect(11, 5, 1, 5, hi).rect(9, 5, 1, 8, lo).rect(5, 8, 1, 5, lo).rect(3, 12, 10, 1, lo).outline(DARK).save("item_amethyst");
}
{
  const [mid, hi, lo] = ores.rose;
  spans(new Tex(), 2, [[7, 8], [7, 8], [6, 9], [5, 10], [2, 13], [2, 13], [5, 10], [6, 9], [7, 8], [7, 8]], mid).rect(7, 3, 1, 4, hi).rect(4, 6, 3, 1, hi).rect(9, 7, 4, 1, lo).rect(8, 9, 1, 3, lo).outline(DARK).save("item_rose");
}
// A speech bubble with a tick, for the support assistant
new Tex().rect(2, 3, 12, 8, "#2fa58c").rect(2, 3, 12, 1, "#7fe0c9").rect(2, 10, 12, 1, "#1b6e5d").rect(4, 11, 3, 1, "#1b6e5d").rect(4, 12, 2, 1, "#1b6e5d")
  .rect(5, 7, 1, 1, "#ffffff").rect(6, 8, 1, 1, "#ffffff").rect(7, 8, 1, 1, "#ffffff").rect(8, 7, 1, 1, "#ffffff").rect(9, 6, 1, 1, "#ffffff").rect(10, 5, 1, 1, "#ffffff").outline(DARK).save("item_chat");
{
  // A tunnel mouth with a crack above it
  const t = new Tex().noise("tunnel", ["#8b8e91", "#7c7f82", "#96999c"], 2, 2, 12, 12);
  spans(t, 7, [[6, 9], [5, 10], [4, 11], [4, 11], [4, 11], [4, 11], [4, 11]], "#17131f");
  [[4, 2], [5, 3], [5, 4], [6, 5], [7, 5], [8, 4], [9, 5], [10, 6], [11, 6], [12, 7]].forEach(([x, y]) => t.px(x, y, "#e2543f"));
  t.outline(DARK).save("item_tunnel");
}
spans(new Tex(), 2, [[7, 8], [6, 9], [6, 10], [5, 10], [4, 11], [4, 12], [3, 12], [2, 13], [2, 13]], "#7c8794")
  .rect(7, 2, 2, 1, "#ffffff").rect(6, 3, 4, 2, "#ffffff").rect(5, 5, 2, 1, "#ffffff").rect(9, 5, 1, 1, "#ffffff")
  .rect(2, 11, 12, 3, "#3f8fd6").rect(4, 12, 4, 1, "#a9dcff").outline(DARK).save("item_mountain");
new Tex().rect(2, 2, 12, 12, "#f3ead2").rect(4, 9, 2, 4, "#dc3f3f").rect(7, 7, 2, 6, "#f0a43b").rect(10, 4, 2, 9, "#35a35a").rect(3, 13, 10, 1, "#4b351a").outline(DARK).save("item_chart");
new Tex().rect(6, 2, 7, 2, "#e0559a").rect(6, 2, 1, 9, "#e0559a").rect(12, 2, 1, 8, "#e0559a").rect(3, 10, 4, 3, "#e0559a").rect(9, 9, 4, 3, "#e0559a").rect(3, 10, 2, 1, "#ffb3d6").rect(9, 9, 2, 1, "#ffb3d6").outline(DARK).save("item_note");

spans(new Tex(), 4, [[3, 12], [2, 13], [2, 13], [2, 13], [3, 12], [4, 11], [5, 10], [6, 9], [7, 8]], "#e8384f").rect(7, 4, 2, 1, "#e8384f", 0).rect(4, 5, 2, 2, "#ffb3bd").rect(11, 7, 2, 1, "#a51d33").rect(9, 10, 2, 1, "#a51d33").outline(DARK).save("item_heart");

const chest = (t, y) => t.rect(1, y, 14, 8, "#a2703a").rect(1, y, 14, 1, "#c08d50").rect(1, y + 7, 14, 1, "#6d4720").rect(1, y, 1, 8, "#6d4720").rect(14, y, 1, 8, "#6d4720");
chest(new Tex(), 7).rect(1, 2, 14, 5, "#b27f45").rect(1, 2, 14, 1, "#d3a263").rect(1, 6, 14, 1, "#4b2f12").rect(1, 2, 1, 5, "#6d4720").rect(14, 2, 1, 5, "#6d4720").rect(7, 5, 2, 4, "#d9dde0").rect(7, 8, 2, 1, "#8a8f94").save("chest_closed");
chest(new Tex(), 7).rect(1, 0, 14, 4, "#8a5d2e").rect(1, 0, 14, 1, "#d3a263").rect(2, 4, 12, 3, "#2a1906").rect(3, 5, 10, 2, "#f0c23b").rect(5, 4, 2, 1, "#fff0a0").rect(9, 4, 3, 1, "#4fd6d2").rect(7, 0, 2, 2, "#d9dde0").save("chest_open");
console.log("textures written to public/textures");
