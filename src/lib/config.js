const fs = require('fs');
const path = require('path');

function getConfigPath(userDataDir) {
  return path.join(userDataDir, 'config.json');
}

function loadConfig(userDataDir) {
  const p = getConfigPath(userDataDir);
  if (!fs.existsSync(p)) return {};
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch (e) {
    return {};
  }
}

function saveConfig(userDataDir, data) {
  const p = getConfigPath(userDataDir);
  const current = loadConfig(userDataDir);
  const merged = { ...current, ...data };
  fs.writeFileSync(p, JSON.stringify(merged, null, 2), 'utf8');
  return merged;
}

module.exports = { loadConfig, saveConfig };
