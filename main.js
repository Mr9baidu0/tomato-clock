const { app, BrowserWindow, Tray, Menu, Notification, ipcMain, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let tray = null;

const dataPath = path.join(app.getPath('userData'), 'pomodoro-data.json');

function loadData() {
  try {
    if (fs.existsSync(dataPath)) {
      return JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
    }
  } catch (e) { /* ignore */ }
  return {
    settings: { work: 25, shortBreak: 5, longBreak: 15, longBreakInterval: 4, soundEnabled: true, notificationEnabled: true },
    history: []
  };
}

function saveData(data) {
  fs.mkdirSync(path.dirname(dataPath), { recursive: true });
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf-8');
}

function createWindow() {
  const iconPath = path.join(__dirname, 'assets', 'icon.png');
  mainWindow = new BrowserWindow({
    width: 420,
    height: 600,
    resizable: false,
    title: 'Pomodoro Timer',
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  mainWindow.setMenuBarVisibility(false);
}

function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'assets', 'icon.png'));
  tray = new Tray(icon);
  tray.setToolTip('Pomodoro Timer');

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Show Window', click: () => { mainWindow.show(); } },
    { type: 'separator' },
    { label: 'Quit', click: () => { app.quit(); } }
  ]);
  tray.setContextMenu(contextMenu);
  tray.on('click', () => { mainWindow.show(); });
}

app.whenReady().then(() => {
  createWindow();
  createTray();
});

app.on('window-all-closed', () => { /* keep running in tray */ });

app.on('activate', () => {
  if (mainWindow) mainWindow.show();
});

// IPC handlers
ipcMain.handle('load-data', () => loadData());

ipcMain.handle('save-data', (_event, data) => {
  saveData(data);
  return true;
});

ipcMain.handle('save-settings', (_event, settings) => {
  const data = loadData();
  data.settings = settings;
  saveData(data);
  return true;
});

ipcMain.handle('add-history', (_event, record) => {
  const data = loadData();
  data.history.push(record);
  saveData(data);
  return data.history;
});

ipcMain.handle('show-notification', (_event, { title, body }) => {
  const data = loadData();
  if (data.settings.notificationEnabled && Notification.isSupported()) {
    new Notification({ title, body }).show();
  }
});

ipcMain.handle('update-tray', (_event, text) => {
  if (tray) tray.setToolTip(text);
});
