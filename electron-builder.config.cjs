const path = require("node:path");

module.exports = {
  appId: "com.oniontype.writer",
  productName: "Onion Type",
  executableName: "Onion Type",
  extraMetadata: {
    name: "onion-type-desktop",
    version: require("./package.json").version,
    description: "A recursive writing tool",
    author: "Onion Type",
    main: "desktop/main.cjs",
  },
  directories: { output: "release", buildResources: "desktop/assets" },
  files: ["desktop/**/*", "package.json", "LICENSE", "!node_modules/**/*"],
  afterPack: "desktop/after-pack.cjs",
  asar: true,
  npmRebuild: false,
  nodeGypRebuild: false,
  win: {
    icon: path.join("desktop", "assets", "icon.ico"),
    target: [{ target: "nsis", arch: ["x64"] }],
    signExecutable: false,
    artifactName: "Onion-Type-Setup.exe",
  },
  nsis: {
    oneClick: false,
    perMachine: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: "Onion Type",
    runAfterFinish: true,
    include: path.join("desktop", "installer.nsh"),
    installerIcon: path.join("desktop", "assets", "icon.ico"),
    uninstallerIcon: path.join("desktop", "assets", "icon.ico"),
  },
};
