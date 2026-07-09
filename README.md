# ShellyDiagnostic

ShellyDiagnostic is an Electron-based desktop application for working with Shelly device diagnostics.

## Requirements

Before running the project locally, install:

- Git
- Node.js
- npm

Recommended versions:

- Node.js 18 or newer
- npm 9 or newer

Check your versions:

```bash
node -v
npm -v
git --version
```

## Clone the project

To download the project from GitHub:

```bash
git clone https://github.com/AlphaComputer728/ShellyDiagnostic.git
cd ShellyDiagnostic
```

## Install dependencies

After cloning the project, install all required packages:

```bash
npm install
```

This creates the `node_modules/` folder locally.

The `node_modules/` folder is not included in GitHub because it is generated automatically.

## Run the app locally

Start the Electron app:

```bash
npm start
```

This runs:

```bash
electron .
```

## Build the app

Build files are created inside the `dist/` folder.

The `dist/` folder is not included in GitHub because it contains generated files and large binaries.

### Create an unpacked local build

```bash
npm run pack
```

### Build for Linux

```bash
npm run dist:linux
```

This creates a Linux build, usually an AppImage, inside the `dist/` folder.

### Build for Windows

```bash
npm run dist:windows
```

This creates a Windows installer/build inside the `dist/` folder.

For best results, build Windows packages on Windows.

Building Windows packages from Linux may require extra tools such as Wine.

### Build for macOS

```bash
npm run dist:mac
```

For best results, build macOS packages on macOS.

## Full fresh setup

Use these commands if you are starting from zero:

```bash
git clone https://github.com/AlphaComputer728/ShellyDiagnostic.git
cd ShellyDiagnostic
npm install
npm start
```

## Clean reinstall

If dependencies are broken, remove `node_modules` and reinstall:

```bash
rm -rf node_modules
npm install
npm start
```

If needed, also remove the lock file and reinstall:

```bash
rm -rf node_modules package-lock.json
npm install
npm start
```

Only do this if normal `npm install` does not work.

## Clean build

To remove old build files:

```bash
rm -rf dist
```

Then build again:

```bash
npm run pack
```

Or build for Linux:

```bash
npm run dist:linux
```

## Project structure

```text
ShellyDiagnostic/
├── src/
│   ├── main.js
│   ├── preload.js
│   ├── core/
│   ├── modules/
│   └── renderer/
├── scripts/
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

## Important files and folders

- `src/main.js` — Electron main process
- `src/preload.js` — Electron preload script
- `src/renderer/` — renderer/UI code
- `src/core/` — core application logic
- `src/modules/` — app modules
- `scripts/` — helper scripts
- `package.json` — project configuration and npm scripts
- `package-lock.json` — locked dependency versions
- `.gitignore` — files and folders ignored by Git

## Git ignore rules

The repository should not include generated or dependency folders.

Ignored folders:

```text
node_modules/
dist/
```

These are intentionally excluded:

- `node_modules/` is recreated with `npm install`
- `dist/` is recreated with the build commands

## Before pushing to GitHub

Check what Git will include:

```bash
git status
```

Make sure `dist/` and `node_modules/` are not tracked:

```bash
git ls-files | grep -E "^dist/|^node_modules/"
```

If this command prints nothing, that is correct.

## Push changes to GitHub

After editing the project:

```bash
git add .
git commit -m "Describe your change"
git push
```

## Troubleshooting

### GitHub rejects the push because of large files

Do not push `dist/` or `node_modules/`.

Make sure `.gitignore` contains:

```text
node_modules/
dist/
```

Then remove them from Git tracking if necessary:

```bash
git rm -r --cached --ignore-unmatch node_modules dist
git add .gitignore
git commit -m "Remove generated files from repository"
git push
```

### App does not start after cloning

Try reinstalling dependencies:

```bash
rm -rf node_modules
npm install
npm start
```

### Build command fails

First make sure dependencies are installed:

```bash
npm install
```

Then try:

```bash
npm run pack
```

Platform-specific builds may require additional system tools.

Examples:

- macOS builds usually work best on macOS
- Windows builds from Linux may require extra tools such as Wine
- Linux builds should be run on Linux

## License

Add a license if needed.
