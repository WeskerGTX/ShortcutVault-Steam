const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  minimize: () => ipcRenderer.send('win:minimize'),
  maximize: () => ipcRenderer.send('win:maximize'),
  close: () => ipcRenderer.send('win:close'),

  loadConfig: () => ipcRenderer.invoke('config:load'),
  saveConfig: (data) => ipcRenderer.invoke('config:save', data),

  autodetectSteam: () => ipcRenderer.invoke('steam:autodetect'),
  pickSteamFolder: () => ipcRenderer.invoke('steam:pick-folder'),
  listSteamUsers: (steamPath) => ipcRenderer.invoke('steam:list-users', steamPath),
  listShortcuts: (steamPath, userId) =>
    ipcRenderer.invoke('steam:list-shortcuts', { steamPath, userId }),
  clearLibraryCache: (steamPath) => ipcRenderer.invoke('steam:clear-library-cache', steamPath),
  removeGame: (steamPath, userId, index) => ipcRenderer.invoke('game:remove', { steamPath, userId, index }),

  pickExe: () => ipcRenderer.invoke('game:pick-exe'),
  addGame: (payload) => ipcRenderer.invoke('game:add', payload),

  searchGames: (apiKey, term) => ipcRenderer.invoke('sgdb:search', { apiKey, term }),
  getArtworkTab: (apiKey, gameId, tab, styles, animated, page) =>
    ipcRenderer.invoke('sgdb:artwork-tab', { apiKey, gameId, tab, styles, animated, page }),

  openPath: (p) => ipcRenderer.invoke('shell:open-path', p),
  diagnose: (steamPath, userId) => ipcRenderer.invoke('debug:diagnose', { steamPath, userId }),
});
