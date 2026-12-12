<p align="center"><img src="docs/assets/banner.svg" alt="Onion Type — Every draft leaves a little of itself behind" width="100%"></p>

<p align="center">
<a href="https://github.com/tamarin08/onion-type/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/tamarin08/onion-type?style=flat-square&color=984631&label=release"></a>
<img alt="Windows, macOS, Linux" src="https://img.shields.io/badge/desktop-Windows%20%C2%B7%20macOS%20%C2%B7%20Linux-343c42?style=flat-square">
<img alt="Works offline" src="https://img.shields.io/badge/works-offline-5b7051?style=flat-square">
</p>

<p align="center"><strong>A quiet writing studio for finding what you almost meant.</strong><br>Keep the last draft beside you. Let it become a ghost beneath the next.</p>

<p align="center"><a href="https://github.com/tamarin08/onion-type/releases/latest"><strong>Download Onion Type</strong></a> &nbsp; · &nbsp; <a href="https://tamarin08.github.io/onion-type/">Explore the website</a> &nbsp; · &nbsp; <a href="https://github.com/tamarin08/onion-type/releases">Release notes</a></p>

![Onion Type with a locked reference draft and an active writing pane](docs/assets/editor-literary.webp)

## A different way to revise

Onion Type is a **recursive writing tool**. Your previous pass stays in a locked reference pane, while a soft onion-skin copy sits beneath the active draft. Write through it, change direction, and begin another pass when you're ready.

- **Keep your reference steady.** The inactive draft starts locked; wake it when you want to edit it.
- **Shape the ghost.** Adjust softness, tint, alignment, and visibility without changing the reference text.
- **Trace Forward.** Copy the reference into the active draft, with a snapshot of existing work before replacing it.
- **Clear the room.** Use native fullscreen to hide the taskbar or Dock.
- **Pause for a moment.** A small, dismissible mindful message follows the local calendar, entirely offline.
- **Keep your history.** Save snapshots and advance writing passes as the manuscript develops.
- **Make the room yours.** Choose Literary Chic, Digital Terminal, Aqua Lab, or Frutiger Metro, with typography and layout preferences.
- **Work offline.** The desktop editions include its runtime, fonts, and local database. No account, Node.js installation, or database service is needed to write.
- **Take your words with you.** Import and export Word DOCX, text, Markdown, HTML, and Onion Type bundles; export PDF with the native Save dialog. Add links, tables, headings, lists, and paragraph alignment. Import a bundle to carry both writing layers into a new installation.

## Install

Download the package for your computer from the **[latest release](https://github.com/tamarin08/onion-type/releases/latest)**.

| Platform | Package | Install |
| --- | --- | --- |
| Windows 10 / 11, x64 | `Onion-Type-Setup.exe` | Run setup, then open Onion Type from Start. |
| macOS 12+, Apple Silicon or Intel | Matching `mac-arm64.dmg` or `mac-x64.dmg` | Open the disk image and drag Onion Type into Applications. |
| Linux x64 | Downloads coming separately | Native builds and checks pass; build from source using [DESKTOP.md](DESKTOP.md). |

The packages are unsigned. Windows may show an unknown-publisher warning; macOS may require the [Open Anyway procedure](https://support.apple.com/en-us/102445). Linux AppImage requires FUSE, and Debian packages may need system dependencies. Once those platform requirements are present, writing works offline.

Documents stay in your operating system's application-data directory. See [DESKTOP.md](DESKTOP.md) for exact paths and install steps. Use **Onion Type bundle** export to back up or transfer both writing layers and snapshots.

## Find your atmosphere

| Literary Chic | Digital Terminal |
| --- | --- |
| Warm paper, quiet margins, and editorial type. | Low light, phosphor green, and a focused workstation. |
| ![Literary Chic](docs/assets/editor-literary.webp) | ![Digital Terminal](docs/assets/editor-terminal.webp) |

The app also includes **Aqua Lab** and **Frutiger Metro**. See the [project website](https://tamarin08.github.io/onion-type/) for a closer look.

## Build the desktop app

Install **Node.js 22 or later**, then run from the repository root:

```powershell
npm ci
npm run desktop:build
npm run desktop:verify
```

Or double-click `BUILD-WINDOWS.cmd` to install dependencies and create the installer. Building needs internet access to download dependencies and packaging tools. The resulting application works offline.

| Output | Location |
| --- | --- |
| Installer | `release/Onion-Type-Setup.exe` |
| Unpacked application | `release/win-unpacked/Onion Type.exe` |

The unpacked executable needs the files beside it; distribute the installer for a normal installation. The **Desktop builds** workflow builds and checks Windows x64, macOS Apple Silicon, macOS Intel, and Linux x64 on native runners. Run `npm run desktop:verify-alignment` and `npm run desktop:verify-features` for the alignment and Word/fullscreen/Trace Forward checks. Build on the target operating system; see [DESKTOP.md](DESKTOP.md) for all package locations.

## How it is packaged

The interface uses **Next.js, React, and TipTap**. **Electron** starts the bundled standalone server on a loopback-only address. **PGlite** provides the disk-backed local PostgreSQL database. The desktop edition keeps application data outside the installation directory and waits for pending manuscript saves before closing the writing window.

See [DESKTOP.md](DESKTOP.md) for desktop details and [CONTRIBUTING.md](CONTRIBUTING.md) for development notes.

## Verification

The packaged application has been checked with external web access blocked: startup, bundled fonts, document creation and duplication, snapshots, pass advancement, text export, bundle export/import, preferences across restarts, and a final draft larger than 64 KB saved while closing. A simulated failed save keeps the window open so the draft can be retried. The installer payload passes an archive integrity check.

## License

Onion Type is released under [The Unlicense](LICENSE), dedicating its original code to the public domain. Third-party dependencies retain their own licenses.

## Feedback

Found an issue or have an idea? [Open an issue](https://github.com/tamarin08/onion-type/issues/new/choose). Include your operating system version and steps to reproduce the problem. Avoid attaching private manuscripts or database files.

---

<p align="center"><em>Write over what you almost meant.</em></p>
