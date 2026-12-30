const state = {
  apiKey: null,
  steamPath: null,
  users: [],
  currentUser: null,
  selectedGame: null,
  chosen: { gridVert: null, gridHoriz: null, hero: null, logo: null, icon: null },
  exePath: null,
  activeTab: 'gridVert',
  artCache: {},
};

const STYLE_OPTIONS = {
  gridVert: [
    { id: 'alternate', label: 'Alternativo' },
    { id: 'blurred', label: 'Difuminado' },
    { id: 'white_logo', label: 'Logo blanco' },
    { id: 'material', label: 'Material' },
    { id: 'no_logo', label: 'Sin logo' },
  ],
  gridHoriz: [
    { id: 'alternate', label: 'Alternativo' },
    { id: 'blurred', label: 'Difuminado' },
    { id: 'white_logo', label: 'Logo blanco' },
    { id: 'material', label: 'Material' },
    { id: 'no_logo', label: 'Sin logo' },
  ],
  hero: [
    { id: 'alternate', label: 'Alternativo' },
    { id: 'blurred', label: 'Difuminado' },
    { id: 'material', label: 'Material' },
  ],
  logo: [
    { id: 'official', label: 'Oficial' },
    { id: 'white', label: 'Blanco' },
    { id: 'black', label: 'Negro' },
    { id: 'custom', label: 'Custom' },
  ],
  icon: [
    { id: 'official', label: 'Oficial' },
    { id: 'custom', label: 'Custom' },
  ],
};

function freshTabState() {
  return { items: [], page: 0, styles: new Set(), animated: true, exhausted: false, loading: false };
}

const $ = (sel) => document.querySelector(sel);

$('#btn-min').onclick = () => window.api.minimize();
$('#btn-max').onclick = () => window.api.maximize();
$('#btn-close').onclick = () => window.api.close();

function toast(msg, kind = '') {
  const el = $('#toast');
  el.textContent = msg;
  el.className = 'toast' + (kind ? ' ' + kind : '');
  el.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add('hidden'), 3600);
}

function setBusy(busy) {
  $('#gauge').classList.toggle('busy', busy);
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $('#btn-theme').textContent = theme === 'light' ? '☀️' : '🌙';
  $('#btn-theme').title = theme === 'light' ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro';
}

$('#btn-theme').onclick = async () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  applyTheme(next);
  await window.api.saveConfig({ theme: next });
};

async function initConfig() {
  const cfg = await window.api.loadConfig();
  applyTheme(cfg.theme === 'light' ? 'light' : 'dark');
  state.apiKey = cfg.apiKey || null;
  state.steamPath = cfg.steamPath || null;

  if (!state.steamPath) {
    const detected = await window.api.autodetectSteam();
    if (detected.steamPath) state.steamPath = detected.steamPath;
  }

  if (!state.apiKey || !state.steamPath) {
    openSettings();
  } else {
    await loadUsers();
  }
}

function openSettings() {
  $('#api-key-input').value = state.apiKey || '';
  $('#steam-path-input').value = state.steamPath || '';
  $('#settings-modal').classList.remove('hidden');
}
$('#btn-settings').onclick = openSettings;
$('#btn-close-settings').onclick = () => $('#settings-modal').classList.add('hidden');

$('#btn-pick-steam-folder').onclick = async () => {
  const folder = await window.api.pickSteamFolder();
  if (folder) $('#steam-path-input').value = folder;
};

$('#btn-save-settings').onclick = async () => {
  const apiKey = $('#api-key-input').value.trim();
  const steamPath = $('#steam-path-input').value.trim();
  if (!apiKey || !steamPath) {
    toast('Completá la API key y la carpeta de Steam.', 'err');
    return;
  }
  await window.api.saveConfig({ apiKey, steamPath });
  state.apiKey = apiKey;
  state.steamPath = steamPath;
  $('#settings-modal').classList.add('hidden');
  toast('Configuración guardada.', 'ok');
  await loadUsers();
};

async function loadUsers() {
  state.users = await window.api.listSteamUsers(state.steamPath);
  const select = $('#steam-user-select');
  select.innerHTML = '';
  if (state.users.length === 0) {
    select.innerHTML = '<option>No se encontraron cuentas</option>';
    return;
  }
  for (const u of state.users) {
    const opt = document.createElement('option');
    opt.value = u;
    opt.textContent = `Usuario ${u}`;
    select.appendChild(opt);
  }
  state.currentUser = state.users[0];
  await refreshShortcutList();
}

$('#steam-user-select').onchange = async (e) => {
  state.currentUser = e.target.value;
  await refreshShortcutList();
};

async function refreshShortcutList() {
  const list = await window.api.listShortcuts(state.steamPath, state.currentUser);
  $('#shortcut-count').textContent = list.length;
  const container = $('#shortcut-list');
  if (list.length === 0) {
    container.innerHTML = '<div class="empty-hint">Todavía no agregaste ningún juego en esta cuenta.</div>';
    return;
  }
  container.innerHTML = list
    .map(
      (s) => `
        <div class="game-card" title="${escapeHtml(s.appName)}">
          <button class="game-card-delete" data-index="${s.index}" data-name="${escapeHtml(s.appName)}" title="Quitar">🗑</button>
          ${
            s.coverUrl
              ? `<img src="${s.coverUrl}" alt="" loading="lazy" />`
              : `<div class="game-card-placeholder">${escapeHtml((s.appName || '?').trim().charAt(0).toUpperCase())}</div>`
          }
          <div class="game-card-name">${escapeHtml(s.appName)}</div>
        </div>`
    )
    .join('');
  container.querySelectorAll('.game-card-delete').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      removeShortcut(btn.dataset.index, btn.dataset.name);
    };
  });
}

async function removeShortcut(index, name) {
  const sure = confirm(
    `¿Quitar "${name}" de la lista?\n\nSe borra la entrada de shortcuts.vdf y las imágenes que le correspondían. Cerrá Steam antes de confirmar, y volvé a abrirlo después para ver el cambio.\n\n¿Seguir?`
  );
  if (!sure) return;
  try {
    const res = await window.api.removeGame(state.steamPath, state.currentUser, index);
    toast(`Se quitó "${res.appName}" (${res.deletedImages} imágenes borradas). Reiniciá Steam.`, 'ok');
    await refreshShortcutList();
  } catch (err) {
    toast('No se pudo quitar: ' + err.message, 'err');
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

let searchTimer = null;
$('#search-input').addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  const term = e.target.value.trim();
  if (term.length < 2) {
    $('#search-results').classList.add('hidden');
    return;
  }
  searchTimer = setTimeout(() => doSearch(term), 350);
});

async function doSearch(term) {
  if (!state.apiKey) {
    toast('Falta configurar tu API key de SteamGridDB.', 'err');
    openSettings();
    return;
  }
  setBusy(true);
  try {
    const results = await window.api.searchGames(state.apiKey, term);
    const box = $('#search-results');
    if (!results || results.length === 0) {
      box.innerHTML = '<div class="search-result-item">Sin resultados</div>';
    } else {
      box.innerHTML = results
        .slice(0, 12)
        .map(
          (g) =>
            `<div class="search-result-item" data-id="${g.id}" data-name="${escapeHtml(g.name)}">
              <span>${escapeHtml(g.name)}</span>
              ${g.verified ? '<span class="pill">verificado</span>' : ''}
            </div>`
        )
        .join('');
      box.querySelectorAll('.search-result-item[data-id]').forEach((el) => {
        el.onclick = () => selectGame(el.dataset.id, el.dataset.name);
      });
    }
    box.classList.remove('hidden');
  } catch (err) {
    toast(err.message, 'err');
  } finally {
    setBusy(false);
  }
}

async function selectGame(id, name) {
  state.selectedGame = { id, name };
  $('#search-results').classList.add('hidden');
  $('#search-input').value = name;
  $('#app-name-input').value = name;
  $('#editor').classList.remove('hidden');
  state.chosen = { gridVert: null, gridHoriz: null, hero: null, logo: null, icon: null };
  state.artCache = {
    gridVert: freshTabState(),
    gridHoriz: freshTabState(),
    hero: freshTabState(),
    logo: freshTabState(),
    icon: freshTabState(),
  };
  state.activeTab = 'gridVert';
  document.querySelectorAll('.art-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'gridVert'));
  updatePreview();
  updateAddButtonState();
  renderFilters('gridVert');
  $('#art-gallery').innerHTML = '<div class="empty-hint">Cargando…</div>';

  setBusy(true);
  await Promise.all(
    Object.keys(state.artCache).map((tab) => loadTabPage(tab, { reset: true, silent: tab !== 'gridVert' }))
  );
  setBusy(false);
  renderGallery(state.activeTab);
  updatePreview();
  updateAddButtonState();
}

const TAB_CLASS = { gridVert: '', gridHoriz: 'horizontal', hero: 'hero', logo: 'square', icon: 'square' };

document.querySelectorAll('.art-tab').forEach((btn) => {
  btn.onclick = async () => {
    document.querySelectorAll('.art-tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.activeTab = btn.dataset.tab;
    renderFilters(state.activeTab);
    if (state.artCache[state.activeTab] && state.artCache[state.activeTab].items.length === 0) {
      await loadTabPage(state.activeTab, { reset: true });
    } else {
      renderGallery(state.activeTab);
    }
  };
});

function renderFilters(tabKey) {
  const container = $('#art-filters');
  const tabState = state.artCache[tabKey];
  const styleOpts = STYLE_OPTIONS[tabKey] || [];
  const pills = styleOpts
    .map((s) => `<button class="filter-pill ${tabState.styles.has(s.id) ? 'active' : ''}" data-style="${s.id}">${s.label}</button>`)
    .join('');
  container.innerHTML = `
    ${pills}
    ${styleOpts.length ? '<span class="filter-sep"></span>' : ''}
    <label class="filter-check">
      <input type="checkbox" id="filter-animated" ${tabState.animated ? 'checked' : ''}/>
      Incluir animadas
    </label>
  `;
  container.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.onclick = async () => {
      const styleId = btn.dataset.style;
      if (tabState.styles.has(styleId)) tabState.styles.delete(styleId);
      else tabState.styles.add(styleId);
      btn.classList.toggle('active');
      await loadTabPage(tabKey, { reset: true });
    };
  });
  const animatedCheck = $('#filter-animated');
  if (animatedCheck) {
    animatedCheck.onchange = async (e) => {
      tabState.animated = e.target.checked;
      await loadTabPage(tabKey, { reset: true });
    };
  }
}

async function loadTabPage(tabKey, { reset = false, silent = false } = {}) {
  const tabState = state.artCache[tabKey];
  if (!state.selectedGame || tabState.loading) return;
  if (!reset && tabState.exhausted) return;

  tabState.loading = true;
  if (reset) {
    tabState.items = [];
    tabState.page = 0;
    tabState.exhausted = false;
    if (!silent && tabKey === state.activeTab) {
      $('#art-gallery').innerHTML = '<div class="empty-hint">Cargando…</div>';
    }
  }
  if (!silent) setBusy(true);
  try {
    const results = await window.api.getArtworkTab(
      state.apiKey,
      state.selectedGame.id,
      tabKey,
      Array.from(tabState.styles),
      tabState.animated,
      tabState.page
    );
    if (!results || results.length === 0) {
      tabState.exhausted = true;
    } else {
      tabState.items.push(...results);
      tabState.page += 1;
      if (results.length < 10) tabState.exhausted = true;
    }
    if (!state.chosen[tabKey] && tabState.items[0]) {
      state.chosen[tabKey] = tabState.items[0].url;
    }
  } catch (err) {
    if (!silent) toast(err.message, 'err');
  } finally {
    tabState.loading = false;
    if (!silent) setBusy(false);
    if (tabKey === state.activeTab) renderGallery(tabKey);
  }
}

function renderGallery(tabKey) {
  const gallery = $('#art-gallery');
  const loadMoreBtn = $('#btn-load-more');
  gallery.className = 'art-gallery ' + (TAB_CLASS[tabKey] || '');
  const tabState = state.artCache[tabKey];
  const items = tabState.items;

  if (items.length === 0) {
    gallery.innerHTML = `<div class="empty-hint">${
      tabState.loading ? 'Cargando…' : 'No hay imágenes con estos filtros. Probá sacar algún filtro de estilo.'
    }</div>`;
    loadMoreBtn.classList.add('hidden');
    return;
  }

  gallery.innerHTML = items
    .map(
      (img) =>
        `<div class="art-option ${state.chosen[tabKey] === img.url ? 'selected' : ''}" data-url="${img.url}">
          <img src="${img.thumb || img.url}" loading="lazy" />
          <button class="art-zoom" data-zoom-url="${img.url}" title="Ver grande">🔍</button>
        </div>`
    )
    .join('');
  gallery.querySelectorAll('.art-option').forEach((el) => {
    el.onclick = (e) => {
      if (e.target.closest('.art-zoom')) return; // la lupa no selecciona, solo agranda
      state.chosen[tabKey] = el.dataset.url;
      renderGallery(tabKey);
      updateCurrentPick(tabKey);
      updatePreview();
      updateAddButtonState();
    };
  });
  gallery.querySelectorAll('.art-zoom').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      openLightbox(btn.dataset.zoomUrl);
    };
  });

  loadMoreBtn.classList.toggle('hidden', tabState.exhausted);
  loadMoreBtn.disabled = tabState.loading;
  loadMoreBtn.textContent = tabState.loading ? 'Cargando…' : 'Cargar más opciones';
  updateCurrentPick(tabKey);
}

const SHAPE_CLASS = {
  gridVert: 'shape-portrait',
  gridHoriz: 'shape-wide',
  hero: 'shape-hero',
  logo: 'shape-square',
  icon: 'shape-square',
};

function updateCurrentPick(tabKey) {
  const box = $('#current-pick');
  const url = state.chosen[tabKey];
  if (!url) {
    box.classList.add('hidden');
    return;
  }
  box.className = 'current-pick ' + (SHAPE_CLASS[tabKey] || '');
  $('#current-pick-img').src = url;
  $('#current-pick-img').onclick = () => openLightbox(url);
}

function openLightbox(url) {
  $('#lightbox-img').src = url;
  $('#lightbox-modal').classList.remove('hidden');
}
$('#btn-close-lightbox').onclick = () => $('#lightbox-modal').classList.add('hidden');
$('#lightbox-modal').onclick = (e) => {
  if (e.target.id === 'lightbox-modal') $('#lightbox-modal').classList.add('hidden');
};

$('#btn-load-more').onclick = () => loadTabPage(state.activeTab, { reset: false });

function updatePreview() {
  const capsuleImg = $('#preview-capsule-img');
  const logoImg = $('#preview-logo-img');
  capsuleImg.src = state.chosen.gridHoriz || state.chosen.hero || '';
  logoImg.src = state.chosen.logo || '';
  logoImg.style.display = state.chosen.logo ? 'block' : 'none';
}

$('#btn-pick-exe').onclick = async () => {
  try {
    const exe = await window.api.pickExe();
    if (exe) {
      state.exePath = exe;
      $('#exe-path-input').value = exe;
      $('#exe-path-input').classList.remove('field-empty');
      updateAddButtonState();
    }
  } catch (err) {
    toast('No se pudo abrir el selector de archivos: ' + err.message, 'err');
  }
};

function updateAddButtonState() {
  const ready = !!(state.selectedGame && state.exePath && $('#app-name-input').value.trim());
  $('#btn-add-game').classList.toggle('is-incomplete', !ready);
}
$('#app-name-input').addEventListener('input', updateAddButtonState);

$('#btn-add-game').onclick = async () => {
  if (!state.selectedGame) {
    toast('Primero elegí un juego de la lista de búsqueda.', 'err');
    return;
  }
  if (!$('#app-name-input').value.trim()) {
    toast('Escribí un nombre para tu biblioteca.', 'err');
    $('#app-name-input').focus();
    return;
  }
  if (!state.exePath) {
    toast('Elegí el ejecutable (.exe) del juego con el botón "Elegir…".', 'err');
    $('#exe-path-input').classList.add('field-empty');
    return;
  }
  if (!state.currentUser) {
    toast('No hay una cuenta de Steam seleccionada.', 'err');
    return;
  }
  setBusy(true);
  $('#status-line').textContent = 'Descargando imágenes y actualizando shortcuts.vdf…';
  $('#status-line').className = 'status-line';
  try {
    const exeDir = state.exePath.substring(0, state.exePath.lastIndexOf('\\'));
    const result = await window.api.addGame({
      steamPath: state.steamPath,
      userId: state.currentUser,
      appName: $('#app-name-input').value.trim(),
      exePath: state.exePath,
      startDir: exeDir,
      images: state.chosen,
    });
    if (result.ok) {
      const failedList = result.failedImages || [];
      const missingList = result.missingImages || [];
      const LABELS = { gridVert: 'portada', gridHoriz: 'cápsula', hero: 'banner', logo: 'logo', icon: 'icono' };
      let msg;
      if (failedList.length > 0) {
        msg = `Se agregó, pero falló la descarga de: ${failedList.map((k) => LABELS[k]).join(', ')}.`;
        $('#status-line').classList.add('err');
      } else if (missingList.length > 0) {
        msg = `Listo. No había en SteamGridDB: ${missingList.map((k) => LABELS[k]).join(', ')}.`;
        $('#status-line').classList.add('ok');
      } else {
        msg = 'Listo, se guardaron las 5 imágenes.';
        $('#status-line').classList.add('ok');
      }
      msg += ` ID calculado: ${result.gridAppId}. Cerrá Steam por completo (bandeja del sistema → Salir) y volvé a abrirlo.`;
      $('#status-line').textContent = msg;
      toast('Juego agregado. Revisá la carpeta de imágenes si algo no aparece.', 'ok');

      const anySaved = Object.values(result.savedImages || {}).find((p) => p);
      if (anySaved) {
        $('#btn-open-folder').classList.remove('hidden');
        $('#btn-open-folder').onclick = () => window.api.openPath(anySaved);
      }
      await refreshShortcutList();
    }
  } catch (err) {
    $('#status-line').textContent = 'Ocurrió un error: ' + err.message;
    $('#status-line').classList.add('err');
    toast('No se pudo agregar el juego.', 'err');
  } finally {
    setBusy(false);
  }
};

document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-box')) {
    $('#search-results').classList.add('hidden');
  }
});

// ---------- Diagnóstico ----------
$('#btn-diagnose').onclick = async () => {
  if (!state.currentUser) {
    toast('No hay una cuenta de Steam seleccionada.', 'err');
    return;
  }
  const content = $('#diagnose-content');
  content.innerHTML = '<div class="empty-hint">Analizando…</div>';
  $('#diagnose-modal').classList.remove('hidden');
  try {
    const rows = await window.api.diagnose(state.steamPath, state.currentUser);
    if (rows.length === 0) {
      content.innerHTML = '<div class="empty-hint">No hay shortcuts en shortcuts.vdf para esta cuenta.</div>';
      return;
    }
    content.innerHTML = rows
      .map((r) => {
        const ok = r.matches.length > 0;
        return `
          <div class="diag-row">
            <div class="diag-status ${ok ? 'ok' : 'bad'}">${ok ? '✓' : '✗'}</div>
            <div class="diag-info">
              <div class="diag-name">${escapeHtml(r.appName)}</div>
              <div class="diag-exe">${escapeHtml(r.exeStored)}</div>
              <div class="diag-id">gridAppId: ${r.gridAppId}</div>
              <div class="diag-files">${
                ok ? 'Archivos encontrados: ' + r.matches.join(', ') : 'No se encontró ningún archivo que empiece con ese ID en la carpeta grid/.'
              }</div>
            </div>
          </div>`;
      })
      .join('');
  } catch (err) {
    content.innerHTML = `<div class="empty-hint">Error: ${escapeHtml(err.message)}</div>`;
  }
};
$('#btn-close-diagnose').onclick = () => $('#diagnose-modal').classList.add('hidden');

$('#btn-clear-cache').onclick = async () => {
  const sure = confirm(
    'Esto borra appcache\\librarycache dentro de la carpeta de Steam (Steam la regenera sola, no borra juegos ni configuración).\n\n' +
      'Cerrá Steam completamente antes de continuar. ¿Seguir?'
  );
  if (!sure) return;
  try {
    const res = await window.api.clearLibraryCache(state.steamPath);
    toast(`Listo, se borraron ${res.deleted} archivos de caché. Abrí Steam de nuevo.`, 'ok');
  } catch (err) {
    toast('No se pudo limpiar la caché: ' + err.message, 'err');
  }
};

initConfig();
