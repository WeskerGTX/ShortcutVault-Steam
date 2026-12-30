const BASE = 'https://www.steamgriddb.com/api/v2';

async function call(apiKey, endpoint, params) {
  const url = new URL(`${BASE}${endpoint}`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === '') continue;
      url.searchParams.set(key, value);
    }
  }
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (res.status === 401) {
    throw new Error('API key inválida o vencida. Revisá la configuración.');
  }
  if (!res.ok) {
    throw new Error(`SteamGridDB respondió con error ${res.status}`);
  }
  const json = await res.json();
  if (!json.success) {
    throw new Error(json.errors ? json.errors.join(', ') : 'Error desconocido de SteamGridDB');
  }
  return json.data;
}

function searchGames(apiKey, term) {
  return call(apiKey, `/search/autocomplete/${encodeURIComponent(term)}`);
}

function buildCommonParams(options = {}) {
  const params = { page: options.page || 0 };
  if (options.dimensions) params.dimensions = options.dimensions;
  if (options.styles && options.styles.length) params.styles = options.styles.join(',');
  if (options.animated === false) params.types = 'static';
  else if (options.animated === 'only') params.types = 'animated';
  return params;
}

function getGrids(apiKey, gameId, options) {
  return call(apiKey, `/grids/game/${gameId}`, buildCommonParams(options));
}

function getHeroes(apiKey, gameId, options) {
  return call(apiKey, `/heroes/game/${gameId}`, buildCommonParams(options));
}

function getLogos(apiKey, gameId, options) {
  return call(apiKey, `/logos/game/${gameId}`, buildCommonParams(options));
}

function getIcons(apiKey, gameId, options) {
  return call(apiKey, `/icons/game/${gameId}`, buildCommonParams(options));
}

async function downloadToBuffer(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`No se pudo descargar la imagen (${res.status})`);
  const arrBuf = await res.arrayBuffer();
  return Buffer.from(arrBuf);
}

module.exports = {
  searchGames,
  getGrids,
  getHeroes,
  getLogos,
  getIcons,
  downloadToBuffer,
};
