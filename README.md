<p align="center"><img src="docs/assets/banner.svg" alt="Onion Type — Every draft leaves a little of itself behind" width="100%"></p>

<p align="center">
<a href="https://github.com/tamarin08/onion-type/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/tamarin08/onion-type?style=flat-square&color=984631&label=release"></a>
<img alt="Windows 10 and 11, x64" src="https://img.shields.io/badge/Windows-10%20%2F%2011%20%C2%B7%20x64-343c42?style=flat-square">
<img alt="Works offline" src="https://img.shields.io/badge/works-offline-5b7051?style=flat-square">
</p>

<p align="center"><strong>A quiet writing studio for finding what you almost meant.</strong><br>Keep the last draft beside you. Let it become a ghost beneath the next.</p>

<p align="center"><a href="https://github.com/tamarin08/onion-type/releases/latest/download/Onion-Type-Setup.exe"><strong>Download for Windows</strong></a> &nbsp; · &nbsp; <a href="https://tamarin08.github.io/onion-type/">Explore the website</a> &nbsp; · &nbsp; <a href="https://github.com/tamarin08/onion-type/releases">Release notes</a></p>

![Onion Type with a locked reference draft and an active writing pane](docs/assets/editor-literary.webp)

## A different way to revise

Onion Type is a **recursive writing tool**. Your previous pass stays in a locked reference pane, while a soft onion-skin copy sits beneath the active draft. Write through it, change direction, and begin another pass when you're ready.

- **Keep your reference steady.** The inactive draft starts locked; wake it when you want to edit it.
- **Shape the ghost.** Adjust softness, tint, alignment, and visibility without changing the reference text.
- **Keep your history.** Save snapshots and advance writing passes as the manuscript develops.
- **Make the room yours.** Choose Literary Chic, Digital Terminal, Aqua Lab, or Frutiger Metro, with typography and layout preferences.
- **Work offline.** The Windows edition includes its runtime, fonts, and local database. No account, Node.js installation, or database service is needed to write.
- **Take your words with you.** Export text, Markdown, HTML, or an Onion Type bundle. Import a bundle to carry both writing layers into a new installation.

## Install

1. Download **[Onion-Type-Setup.exe](https://github.com/tamarin08/onion-type/releases/latest/download/Onion-Type-Setup.exe)** from the latest release.
2. Run the installer and finish setup.
3. Open **Onion Type** from the Start menu or desktop shortcut.

**Requirements:** 64-bit Windows 10 or Windows 11. Installation and writing work offline after downloading the installer. This release is unsigned; Windows may display an unknown-publisher warning.

Your manuscripts and preferences live in `%APPDATA%\Onion Type\database`. Use **Onion Type bundle** export to back up or transfer a manuscript. Uninstalling the app does not deliberately remove that data folder. Existing documents from a separate web deployment are not bundled into the installer.

## Find your atmosphere

| Literary Chic | Digital Terminal |
| --- | --- |
| Warm paper, quiet margins, and editorial type. | Low light, phosphor green, and a focused workstation. |
| ![Literary Chic](docs/assets/editor-literary.webp) | ![Digital Terminal](docs/assets/editor-terminal.webp) |

The app also includes **Aqua Lab** and **Frutiger Metro**. See the [project website](https://tamarin08.github.io/onion-type/) for a closer look.

## Build the Windows app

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

The unpacked executable needs the files beside it; distribute the installer for a normal installation. The **Windows build** GitHub Actions workflow can build and verify an installer on a hosted Windows runner.

## How it is packaged

The interface uses **Next.js, React, and TipTap**. **Electron** starts the bundled standalone server on a loopback-only address. **PGlite** provides the disk-backed local PostgreSQL database. The desktop edition keeps application data outside the installation directory and waits for pending manuscript saves before closing the writing window.

See [DESKTOP.md](DESKTOP.md) for desktop details and [CONTRIBUTING.md](CONTRIBUTING.md) for development notes.

## Verification

The packaged application has been checked with external web access blocked: startup, bundled fonts, document creation and duplication, snapshots, pass advancement, text export, bundle export/import, preferences across restarts, and a final draft larger than 64 KB saved while closing. A simulated failed save keeps the window open so the draft can be retried. The installer payload passes an archive integrity check.

## License

Onion Type is released under [The Unlicense](LICENSE), dedicating its original code to the public domain. Third-party dependencies retain their own licenses.

## Feedback

Found an issue or have an idea? [Open an issue](https://github.com/tamarin08/onion-type/issues/new/choose). Include your Windows version and steps to reproduce the problem. Avoid attaching private manuscripts or database files.

---

<p align="center"><em>Write over what you almost meant.</em></p>
