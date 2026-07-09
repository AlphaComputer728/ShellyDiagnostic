const path = require('path');
const fs = require('fs/promises');
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const { DiagnosticEngine } = require('./core/DiagnosticEngine');

const engine = new DiagnosticEngine();

function createWindow() {
  const win = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 920,
    minHeight: 650,
    title: 'ShellyDiag',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('shelly:detect', async (_event, payload = {}) => {
  return engine.detectDevice(payload);
});

ipcMain.handle('diagnostics:runSafe', async (_event, payload = {}) => {
  return engine.runSafeDiagnostics(payload);
});

ipcMain.handle('diagnostics:listActive', async (_event, payload = {}) => {
  return engine.listActiveTests(payload);
});

ipcMain.handle('diagnostics:runActive', async (_event, payload = {}) => {
  return engine.runActiveTest(payload);
});

ipcMain.handle('report:save', async (_event, payload = {}) => {
  const { content, format = 'txt' } = payload;
  const extension = format === 'json' ? 'json' : 'txt';
  const defaultPath = `shelly-diagnostic-report.${extension}`;

  const result = await dialog.showSaveDialog({
    title: 'Save Shelly diagnostic report',
    defaultPath,
    filters: [
      extension === 'json'
        ? { name: 'JSON report', extensions: ['json'] }
        : { name: 'Text report', extensions: ['txt'] },
      { name: 'All files', extensions: ['*'] }
    ]
  });

  if (result.canceled || !result.filePath) return { saved: false };
  await fs.writeFile(result.filePath, content || '', 'utf8');
  return { saved: true, filePath: result.filePath };
});
