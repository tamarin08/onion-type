import path from "node:path";
export function desktopExecutable(root = process.cwd()) {
  if (process.env.ONION_TEST_EXECUTABLE) return process.env.ONION_TEST_EXECUTABLE;
  if (process.platform === "darwin") return path.join(root, process.arch === "arm64" ? "release/mac-arm64" : "release/mac", "Onion Type.app/Contents/MacOS/Onion Type");
  return path.join(root, process.platform === "linux" ? "release/linux-unpacked/onion-type" : "release/win-unpacked/Onion Type.exe");
}
export const desktopArgs = process.platform === "linux" ? ["--disable-gpu", "--no-sandbox"] : ["--disable-gpu"];
