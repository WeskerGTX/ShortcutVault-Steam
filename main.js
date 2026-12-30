const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const steamPaths = require('./src/lib/steamPaths');
const vdf = require('./src/lib/vdf');
const sgdb = require('./src/lib/steamgriddb');
const appidLib = require('./src/lib/appid');
const configLib = require('./src/lib/config');
const { detectImageExtension } = require('./src/lib/imageUtils');

// Coincidencia exacta para evitar tocar archivos de otro AppID con el mismo prefijo.
function isAssetForGridAppId(filename, gridAppId) {
  const esc = String(gridAppId).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${esc}(?:p|_hero|_logo|_icon)?\\.(?:png|jpg|jpeg|webp|gif|ico)$`, 'i').test(filename);
}


let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 760,
    minWidth: 960,
    minHeight: 620,
    frame: false,
    backgroundColor: '#14161a',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ---------- Controles de ventana ----------
ipcMain.on('win:minimize', () => mainWindow.minimize());
ipcMain.on('win:maximize', () => {
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});
ipcMain.on('win:close', () => mainWindow.close());

// ---------- Configuración local ----------
ipcMain.handle('config:load', () => configLib.loadConfig(app.getPath('userData')));
ipcMain.handle('config:save', (_e, data) => configLib.saveConfig(app.getPath('userData'), data));

// ---------- Steam: detección e inventario ----------
ipcMain.handle('steam:autodetect', () => ({ steamPath: steamPaths.findSteamInstall() }));

ipcMain.handle('steam:pick-folder', async () => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: 'Seleccioná la carpeta de instalación de Steam',
    properties: ['openDirectory'],
  });
  if (res.canceled || res.filePaths.length === 0) return null;
  return res.filePaths[0];
});

ipcMain.handle('steam:list-users', (_e, steamPath) => {
  try {
    return steamPaths.getUserDataFolders(steamPath);
  } catch (e) {
    return [];
  }
});

ipcMain.handle('steam:list-shortcuts', (_e, { steamPath, userId }) => {
  try {
    const vdfPath = steamPaths.getShortcutsVdfPath(steamPath, userId);
    if (!fs.existsSync(vdfPath)) return [];
    const buf = fs.readFileSync(vdfPath);
    const root = vdf.parseShortcutsVdf(buf);
    const list = vdf.listShortcuts(root);

    const gridDir = steamPaths.getGridDir(steamPath, userId);
    let gridFiles = [];
    if (fs.existsSync(gridDir)) gridFiles = fs.readdirSync(gridDir);

    return list.map((s) => {
      let coverUrl = null;
      if (s.exe) {
        const { gridAppId } = appidLib.idsFromKey(s.exe + s.appName);
        // la portada vertical se guarda como "<gridAppId>p.<ext>"
        const match = gridFiles.find((f) => isAssetForGridAppId(f, gridAppId) && f.toLowerCase().startsWith(String(gridAppId).toLowerCase() + 'p.'));
        if (match) {
          coverUrl = pathToFileURL(path.join(gridDir, match)).href;
        }
      }
      return { ...s, coverUrl };
    });
  } catch (e) {
    return [];
  }
});

ipcMain.handle('game:pick-exe', async () => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: 'Elegí el ejecutable del juego',
    properties: ['openFile'],
    filters: [{ name: 'Ejecutables', extensions: ['exe'] }],
  });
  if (res.canceled || res.filePaths.length === 0) return null;
  return res.filePaths[0];
});

// ---------- SteamGridDB ----------
ipcMain.handle('sgdb:search', async (_e, { apiKey, term }) => sgdb.searchGames(apiKey, term));

const TAB_TO_FETCHER = {
  gridVert: (apiKey, gameId, opts) => sgdb.getGrids(apiKey, gameId, { ...opts, dimensions: '600x900' }),
  gridHoriz: (apiKey, gameId, opts) => sgdb.getGrids(apiKey, gameId, { ...opts, dimensions: '920x430' }),
  hero: (apiKey, gameId, opts) => sgdb.getHeroes(apiKey, gameId, opts),
  logo: (apiKey, gameId, opts) => sgdb.getLogos(apiKey, gameId, opts),
  icon: (apiKey, gameId, opts) => sgdb.getIcons(apiKey, gameId, opts),
};

ipcMain.handle('sgdb:artwork-tab', async (_e, { apiKey, gameId, tab, styles, animated, page }) => {
  const fetcher = TAB_TO_FETCHER[tab];
  if (!fetcher) throw new Error(`Pestaña de arte desconocida: ${tab}`);
  return fetcher(apiKey, gameId, { styles, animated, page });
});

// ---------- Agregar el shortcut ----------
ipcMain.handle('game:add', async (_e, payload) => {
  const { steamPath, userId, appName, exePath, startDir, images } = payload;

  const gridDir = steamPaths.getGridDir(steamPath, userId);
  fs.mkdirSync(gridDir, { recursive: true });

  const exeQuoted = appidLib.quoteExe(exePath);
  const shortAppId = appidLib.generateShortAppId(exePath, appName);
  const gridAppId = appidLib.generateGridAppId(exePath, appName);

  const baseNames = {
    gridVert: `${gridAppId}p`,
    gridHoriz: `${gridAppId}`,
    hero: `${gridAppId}_hero`,
    logo: `${gridAppId}_logo`,
    icon: `${gridAppId}_icon`,
  };

  console.log('--- ShortcutVault: agregando juego ---');
  console.log('AppName:', appName);
  console.log('Exe (tal como se guarda):', exeQuoted);
  console.log('shortAppId (para shortcuts.vdf):', shortAppId, '/ signed:', appidLib.toSignedInt32(shortAppId));
  console.log('gridAppId (para nombres de archivo):', gridAppId);
  console.log('Carpeta de imágenes:', gridDir);

  const saved = {};
  const failed = [];
  const missing = [];
  for (const key of Object.keys(baseNames)) {
    const url = images[key];
    if (!url) {
      missing.push(key);
      console.log(`[${key}] sin URL elegida, se salta`);
      continue;
    }
    try {
      const buf = await sgdb.downloadToBuffer(url);
      const ext = detectImageExtension(buf);
      const destPath = path.join(gridDir, baseNames[key] + ext);
      for (const oldExt of ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico']) {
        const oldPath = path.join(gridDir, baseNames[key] + oldExt);
        if (oldExt !== ext && fs.existsSync(oldPath)) {
          try { fs.unlinkSync(oldPath); } catch (e) { /* no pasa nada */ }
        }
      }
      fs.writeFileSync(destPath, buf);
      saved[key] = destPath;
      console.log(`[${key}] guardado OK ->`, destPath, `(${buf.length} bytes)`);
    } catch (e) {
      saved[key] = null;
      failed.push(key);
      console.log(`[${key}] FALLÓ:`, e.message);
    }
  }
  console.log('--- fin ---');

  const vdfPath = steamPaths.getShortcutsVdfPath(steamPath, userId);
  let root;
  if (fs.existsSync(vdfPath)) {
    const buf = fs.readFileSync(vdfPath);
    root = vdf.parseShortcutsVdf(buf);
    fs.copyFileSync(vdfPath, vdfPath + '.bak');
  } else {
    root = vdf.parseShortcutsVdf(null);
  }

  vdf.addShortcutEntry(root, {
    appid: appidLib.toSignedInt32(shortAppId),
    appName,
    exe: exeQuoted,
    startDir: `"${startDir}"`,
    icon: saved.icon || '',
  });

  const outBuf = vdf.serializeShortcutsVdf(root);
  fs.writeFileSync(vdfPath, outBuf);

  return {
    ok: true,
    shortAppId,
    gridAppId,
    savedImages: saved,
    failedImages: failed,
    missingImages: missing,
  };
});

ipcMain.handle('shell:open-path', (_e, targetPath) => {
  shell.showItemInFolder(targetPath);
});

// Borra la caché de imágenes ya procesadas de Steam (appcache/librarycache).
ipcMain.handle('steam:clear-library-cache', (_e, steamPath) => {
  const cacheDir = path.join(steamPath, 'appcache', 'librarycache');
  if (!fs.existsSync(cacheDir)) return { ok: true, deleted: 0 };
  let deleted = 0;
  for (const f of fs.readdirSync(cacheDir)) {
    const full = path.join(cacheDir, f);
    try {
      fs.rmSync(full, { recursive: true, force: true });
      deleted++;
    } catch (e) {
      // seguimos con el resto
    }
  }
  return { ok: true, deleted };
});

// ---------- Quitar un juego ----------
// Borra la entrada de shortcuts.vdf y, si encuentra archivos en grid/ cuyo
// nombre coincide con el ID calculado para ese Exe+AppName, también los
// borra. Re-indexa las entradas restantes para que queden "0","1","2"...
ipcMain.handle('game:remove', (_e, { steamPath, userId, index }) => {
  const vdfPath = steamPaths.getShortcutsVdfPath(steamPath, userId);
  const gridDir = steamPaths.getGridDir(steamPath, userId);
  if (!fs.existsSync(vdfPath)) throw new Error('No se encontró shortcuts.vdf para esta cuenta.');

  const buf = fs.readFileSync(vdfPath);
  const root = vdf.parseShortcutsVdf(buf);
  const list = root.shortcuts ? root.shortcuts.v : {};

  const entry = list[index];
  if (!entry) throw new Error('No se encontró esa entrada (puede que ya se haya quitado).');

  const fields = entry.v;
  const appName = fields.AppName ? fields.AppName.v : '';
  const exeStored = fields.Exe ? fields.Exe.v : '';

  let deletedImages = 0;
  if (exeStored && fs.existsSync(gridDir)) {
    const { gridAppId } = appidLib.idsFromKey(exeStored + appName);
    for (const f of fs.readdirSync(gridDir)) {
      if (isAssetForGridAppId(f, gridAppId)) {
        try {
          fs.unlinkSync(path.join(gridDir, f));
          deletedImages++;
        } catch (e) {
          // seguimos igual
        }
      }
    }
  }

  const newList = {};
  let i = 0;
  for (const key of Object.keys(list)) {
    if (key === index) continue;
    newList[String(i)] = list[key];
    i++;
  }
  root.shortcuts.v = newList;

  fs.copyFileSync(vdfPath, vdfPath + '.bak');
  fs.writeFileSync(vdfPath, vdf.serializeShortcutsVdf(root));

  return { ok: true, appName, deletedImages };
});

// ---------- Diagnóstico ----------
ipcMain.handle('debug:diagnose', (_e, { steamPath, userId }) => {
  const vdfPath = steamPaths.getShortcutsVdfPath(steamPath, userId);
  const gridDir = steamPaths.getGridDir(steamPath, userId);

  const result = [];
  if (!fs.existsSync(vdfPath)) return result;

  const buf = fs.readFileSync(vdfPath);
  const root = vdf.parseShortcutsVdf(buf);
  const list = root.shortcuts ? root.shortcuts.v : {};

  let gridFiles = [];
  if (fs.existsSync(gridDir)) {
    gridFiles = fs.readdirSync(gridDir);
  }

  for (const idx of Object.keys(list)) {
    const fields = list[idx].v;
    const appName = fields.AppName ? fields.AppName.v : '';
    const exeStored = fields.Exe ? fields.Exe.v : '';
    const { shortAppId, gridAppId } = appidLib.idsFromKey(exeStored + appName);
    const matches = gridFiles.filter((f) => isAssetForGridAppId(f, gridAppId));
    result.push({ index: idx, appName, exeStored, shortAppId, gridAppId, matches });
  }
  return result;
});
