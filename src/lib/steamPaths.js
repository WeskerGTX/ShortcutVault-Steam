const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const COMMON_PATHS = [
  'C:\\Program Files (x86)\\Steam',
  'C:\\Program Files\\Steam',
  'D:\\Steam',
  'D:\\SteamLibrary',
  'E:\\Steam',
];

function findSteamInstall() {
  for (const p of COMMON_PATHS) {
    if (fs.existsSync(path.join(p, 'steam.exe'))) return p;
  }
  try {
    const out = execSync(
      'reg query "HKEY_CURRENT_USER\\SOFTWARE\\Valve\\Steam" /v SteamPath',
      { windowsHide: true }
    ).toString();
    const match = out.match(/SteamPath\s+REG_SZ\s+(.+)/i);
    if (match) {
      const found = match[1].trim().replace(/\//g, '\\');
      if (fs.existsSync(found)) return found;
    }
  } catch (e) {
    // No hay problema si falla, el usuario lo puede elegir a mano.
  }
  return null;
}

function getUserDataFolders(steamPath) {
  const userdataPath = path.join(steamPath, 'userdata');
  if (!fs.existsSync(userdataPath)) return [];
  return fs
    .readdirSync(userdataPath, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^\d+$/.test(d.name) && d.name !== '0')
    .map((d) => d.name);
}

function getConfigDir(steamPath, userId) {
  return path.join(steamPath, 'userdata', userId, 'config');
}

function getShortcutsVdfPath(steamPath, userId) {
  return path.join(getConfigDir(steamPath, userId), 'shortcuts.vdf');
}

function getGridDir(steamPath, userId) {
  return path.join(getConfigDir(steamPath, userId), 'grid');
}

module.exports = {
  findSteamInstall,
  getUserDataFolders,
  getConfigDir,
  getShortcutsVdfPath,
  getGridDir,
};
