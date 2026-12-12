"use strict";
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");

(async () => {
  const directory = path.join(__dirname, "../desktop/assets");
  const png = await sharp(path.join(directory, "icon.svg")).resize(1024, 1024).png().toBuffer();
  fs.writeFileSync(path.join(directory, "icon.png"), png);
  const icoPng = await sharp(png).resize(256, 256).png().toBuffer();
  // Windows ICO supports a PNG payload. Width/height 0 means 256 pixels.
  const header = Buffer.alloc(22);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header.writeUInt16LE(1, 10);
  header.writeUInt16LE(32, 12);
  header.writeUInt32LE(icoPng.length, 14);
  header.writeUInt32LE(22, 18);
  fs.writeFileSync(path.join(directory, "icon.ico"), Buffer.concat([header, icoPng]));
  console.log("Generated desktop icon in PNG and ICO formats.");
})().catch((error) => { console.error(error); process.exitCode = 1; });
