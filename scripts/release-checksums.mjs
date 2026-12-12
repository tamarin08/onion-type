import { readdir, writeFile } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { createHash } from "node:crypto";
const files=(await readdir("release")).filter(name=>/\.(exe|dmg|AppImage|deb)$/.test(name)&&!name.includes("__uninstaller")).sort();
const lines=[];
for(const file of files){const hash=createHash("sha256");for await(const chunk of createReadStream(`release/${file}`))hash.update(chunk);lines.push(`${hash.digest("hex")}  ${file}`);}
await writeFile("release/SHA256SUMS.txt",lines.join("\n")+"\n");
console.log(`Hashed ${files.length} desktop package(s).`);
