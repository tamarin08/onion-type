# Onion Type for Windows

## Install and run (Windows 10 or 11, x64)

1. On the Onion Type Home Menu, click **Windows app** to download **Onion-Type-Setup.exe**. If you already have the project files, use the same installer in `public/downloads/`.
2. Open your Downloads folder, double-click **Onion-Type-Setup.exe**, choose **Only for me**, and follow the installer to **Finish**. This build is unsigned, so Windows may show an unknown-publisher warning; proceed only if you trust the download.
3. Open **Start**, search for **Onion Type**, and launch it. Use that shortcut on subsequent launches, not the setup file. With the default per-user installation directory, the installed executable is `%LOCALAPPDATA%\Programs\Onion Type\Onion Type.exe`.

No terminal, separate Node.js installation, PostgreSQL service, or running web preview is needed to use the installed app.

## About the desktop edition

The Windows installer is available at `public/downloads/Onion-Type-Setup.exe` after the packaging script runs. It installs the Onion Type desktop application and creates Start Menu and desktop shortcuts. The app runs offline and stores its database in the current Windows user's application data folder (`%APPDATA%/Onion Type/database`), not inside the installation directory. Uninstalling the program does not deliberately remove that folder. Back up manuscripts using the **Onion Type bundle** export in the app.

## Build the installer

From the project root on Windows, with Node.js 22 or later installed:

```bash
npm ci
npm run desktop:build
```

This creates `release/Onion-Type-Setup.exe` and copies it to `public/downloads/Onion-Type-Setup.exe`. The installer targets 64-bit Windows 10 or later. Cross-building the installer on Linux requires Wine with 32-bit and 64-bit support (and an X display or Xvfb). It is intentionally unsigned unless code signing is separately configured; Windows SmartScreen may display a warning for unsigned applications.

The desktop app launches its bundled Next.js standalone server on a random loopback-only port using Electron's own Node runtime. PGlite provides a disk-persistent local PostgreSQL database; no external server or Node.js installation is required. The web preview continues to use the configured PostgreSQL connection. The installer does **not** copy the sandbox database or `.env` secrets, so the installed app starts with its own local Tutorial document. Export an `.onion.json` bundle in the web app and import it in the desktop app to transfer an existing manuscript.

## Verification

Run `npm run desktop:verify` after building. To test the packaged app, set `ONION_TEST_EXECUTABLE` to the absolute path of `release/win-unpacked/Onion Type.exe`. Verification uses a temporary profile inside the project and blocks external web access with a local proxy.

The desktop close operation waits for pending manuscript saves, including manuscripts larger than the browser keepalive limit. If saving fails, the window remains open so the draft can be retried.
