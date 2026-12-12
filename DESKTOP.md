# Onion Type desktop

## Packages

Download a package from [GitHub Releases](https://github.com/tamarin08/onion-type/releases):

| Platform | Package | Install |
| --- | --- | --- |
| Windows 10/11, x64 | `Onion-Type-Setup.exe` | Run the installer; launch Onion Type from Start. |
| macOS 12+, Apple Silicon | `Onion-Type-1.1.0-mac-arm64.dmg` | Open the disk image and drag Onion Type into Applications. |
| macOS 12+, Intel | `Onion-Type-1.1.0-mac-x64.dmg` | Open the disk image and drag Onion Type into Applications. |
| Linux, x64 | `Onion-Type-1.1.0-linux-x86_64.AppImage` | Make the file executable, then launch it. AppImage requires FUSE support. |
| Debian/Ubuntu, x64 | `Onion-Type-1.1.0-linux-amd64.deb` | Install with the system package installer. System libraries may need to be installed first. |

The application includes its runtime, fonts, and embedded database and works offline. Packages are unsigned. macOS packages are not notarized; macOS may block the first launch. See [Apple's guidance for opening an app from an unidentified developer](https://support.apple.com/en-us/102445). Windows may display an unknown-publisher warning.

## Fullscreen

Use the fullscreen button in the app header or **F11**. On Mac, **Control–Command–F** and **Command–Shift–F** also toggle fullscreen. **Escape** leaves fullscreen. Native fullscreen hides the operating system taskbar or Dock and removes the app's aspect-ratio mat while active. Normal framing returns when fullscreen ends.

## Files and writing

- Import Word DOCX, text, Markdown, HTML, and Onion Type bundles (up to 10 MB, with a bounded manuscript text size).
- Word import keeps text, headings, emphasis, underline, paragraph alignment, hyperlinks, and tables. Images, headers/footers, and Word page layout are omitted.
- Export either draft or both as Word, PDF, HTML, Markdown, or text. Export an Onion Type bundle to preserve both layers and their drafting options.
- **Trace Forward** copies the reference text and formatting into the active draft. It keeps the reference and pass number unchanged. When the active draft contains work, confirm the operation; a snapshot is saved before replacement, and a failed backup leaves the active text intact.
- The writing room includes a supplied mindful message for each day. Messages are bundled locally, selected by the local date, and use February 28 on leap day. They require no account, network request, or AI call.

## Data and backups

The app stores its database outside the installation folder:

- Windows: `%APPDATA%\Onion Type\database`
- Mac: `~/Library/Application Support/Onion Type/database`
- Linux: `~/.config/Onion Type/database` (or the equivalent under `XDG_CONFIG_HOME`)

Export Onion Type bundles for backups and transfers. Uninstalling does not deliberately remove the data folder. Documents from a separate web deployment must be exported there and imported here.

## Build and verify

Use Node.js 22 or later on the target OS:

```sh
npm ci
npm run desktop:build
npm run desktop:verify
npm run desktop:verify-alignment
npm run desktop:verify-features
```

Native packages are written to `release/`. The build uses the current host architecture. `npm run desktop:build -- --dir` creates only an unpacked app for faster local testing. On Linux, the GUI checks need a display or Xvfb plus a window manager; the GitHub workflow demonstrates the setup. Test-only Linux launches disable Chromium's sandbox for the hosted runner, while the normal app keeps its default sandbox configuration.

Builds exclude environment files, earlier releases, and temporary test profiles. The test suite uses isolated profiles, never the normal manuscript database. The local service binds only to loopback and the renderer is restricted to that local service. Closing the writing window waits for pending manuscript saves; a failed save leaves the draft open.
