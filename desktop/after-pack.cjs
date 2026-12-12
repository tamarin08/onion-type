"use strict";

const fs = require("node:fs");
const path = require("node:path");

/**
 * Electron-builder's file copier excludes nested node_modules and preserves
 * Turbopack symlinks. A Windows installer must instead contain real files.
 * Copy the complete Next standalone server with symlinks dereferenced.
 */
module.exports = async function afterPack(context) {
  const root = context.packager.projectDir;
  const standalone = path.join(root, ".next", "standalone");
  const resources = context.electronPlatformName === "darwin"
    ? path.join(context.appOutDir, context.packager.appInfo.productFilename + ".app", "Contents", "Resources")
    : path.join(context.appOutDir, "resources");
  const target = path.join(resources, "server");
  if (!fs.existsSync(path.join(standalone, "server.js"))) {
    throw new Error("Next standalone output is missing. Run npm run build first.");
  }

  fs.rmSync(target, { recursive: true, force: true });
  fs.mkdirSync(target, { recursive: true });
  fs.cpSync(standalone, target, {
    recursive: true,
    dereference: true,
    filter(source) {
      const name = path.basename(source);
      const relative = path.relative(standalone, source);
      // Tracing a disk database can accidentally discover profiles from earlier
      // verification runs. Only ship the standalone runtime, never local data.
      const first = relative.split(path.sep)[0];
      if (first && ![".next", "node_modules", "package.json", "server.js", "public"].includes(first)) return false;
      const previousDownloads = path.join("public", "downloads");
      return name !== ".env" && !name.startsWith(".env.") &&
        relative !== previousDownloads && !relative.startsWith(previousDownloads + path.sep);
    },
  });
  fs.cpSync(path.join(root, ".next", "static"), path.join(target, ".next", "static"), { recursive: true });
  fs.cpSync(path.join(root, "public"), path.join(target, "public"), {
    recursive: true,
    filter(source) {
      const relative = path.relative(path.join(root, "public"), source);
      return relative !== "downloads" && !relative.startsWith(`downloads${path.sep}`);
    },
  });
  console.log("Copied complete standalone runtime (environment and installer excluded).");
};
