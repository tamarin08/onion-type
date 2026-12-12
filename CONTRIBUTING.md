# Working on Onion Type

Use Node.js 22 or later and `npm ci` to install the locked dependencies.

## Desktop builds

```powershell
npm run typecheck
npm run desktop:build
npm run desktop:verify
npm run desktop:verify-alignment
npm run desktop:verify-features
```

Verification launches the packaged app with an isolated profile under `work/`. It does not use your normal manuscript database. It checks offline workflows, save failure recovery, long-draft persistence, and preferences across a restart.

## Browser development

The browser edition requires a PostgreSQL connection in `DATABASE_URL` and the schema in `src/db/schema.ts`. Run `npm run dev` after configuring that connection. The desktop edition initializes its embedded schema automatically on startup; the desktop build is the simplest path for testing this repository as shipped.

## Repository layout

- `src/`: interface, editor, API routes, and schema
- `desktop/`: Electron shell, installer integration, and icon
- `scripts/`: build and verification
- `docs/`: static GitHub Pages site and screenshots
- `.github/`: Windows build workflow and issue templates

Keep outputs, environment files, database folders, test profiles, and installers out of Git. Publish binaries as release assets. The website is served from `main:/docs` and uses relative asset URLs.

For interface changes, include screenshots and describe the behavior. For editor or save changes, verify persistence with the packaged app. Native build jobs run on Windows, macOS Apple Silicon, macOS Intel, and Ubuntu. On Linux, run the desktop checks under Xvfb with a window manager. Use `npm run desktop:build -- --dir` for a local unpacked test build. Keep pending drafts intact when a save fails.
