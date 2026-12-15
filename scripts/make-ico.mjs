// Convert a WebP source to a multi-size .ico (16, 32, 48) with proper per-size PNGs
import fs from "node:fs";
import sharp from "sharp";

const SRC = "app/icon.webp";
const sizes = [16, 32, 48];

const pngs = [];
for (const size of sizes) {
  pngs.push(
    await sharp(SRC)
      .resize(size, size, { fit: "cover" })
      .ensureAlpha()
      .png()
      .toBuffer()
  );
}

const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(sizes.length, 4); // count

const dirEntries = [];
let offset = 6 + sizes.length * 16;

for (let i = 0; i < sizes.length; i++) {
  const size = sizes[i];
  const png = pngs[i];
  const entry = Buffer.alloc(16);
  entry.writeUInt8(size === 256 ? 0 : size, 0);
  entry.writeUInt8(size === 256 ? 0 : size, 1);
  entry.writeUInt8(0, 2); // color count
  entry.writeUInt8(0, 3); // reserved
  entry.writeUInt16LE(1, 4); // planes
  entry.writeUInt16LE(32, 6); // bit count
  entry.writeUInt32LE(png.length, 8); // bytes in resource
  entry.writeUInt32LE(offset, 12); // image offset
  dirEntries.push(entry);
  offset += png.length;
}

const out = Buffer.concat([header, ...dirEntries, ...pngs]);
fs.writeFileSync("app/favicon.ico", out);
console.log("favicon.ico written:", out.length, "bytes for sizes", sizes.join("/"));
