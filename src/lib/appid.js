// Cálculo de los IDs que usa Steam para juegos "no-Steam".
//
// Steam no guarda un ID de grid explícito en shortcuts.vdf: lo recalcula
// en el momento a partir de los campos "Exe" (tal como está guardado,
// entre comillas) y "AppName".
//
// Paso 1: CRC32 de (Exe con comillas + AppName) -> crc
// Paso 2: se le pone el bit más alto en 1 -> ese es el "appid" (32 bits
//         sin signo) que va adentro de shortcuts.vdf
// Paso 3: el arte de la biblioteca MODERNA de Steam (portada, cápsula,
//         banner, logo, icono) se nombra con ese MISMO número de 32 bits,
//         en decimal, tal cual -- NO con ningún desplazado a 64 bits.
//         (El desplazado de 64 bits existe, pero es para el sistema de
//         arte del "Big Picture" clásico, un sistema aparte.)
//         Confirmado contra logs reales de BoilR (herramienta usada por
//         miles de personas): sus nombres de archivo son números de
//         ~10 dígitos, consistentes con un entero de 32 bits.

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(str) {
  const buf = Buffer.from(str, 'utf8');
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Devuelve el "Exe" tal como Steam lo guardaría: con comillas dobles.
 */
function quoteExe(exePath) {
  const trimmed = exePath.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) return trimmed;
  return `"${trimmed}"`;
}

function idsFromKey(key) {
  const shortAppId = (crc32(key) | 0x80000000) >>> 0;
  // El ID para nombrar los archivos de arte de biblioteca es el mismo
  // número de 32 bits sin signo, como string decimal. Nada de desplazar
  // a 64 bits acá.
  const gridAppId = String(shortAppId);
  return { shortAppId, gridAppId };
}

/**
 * appid corto (32 bits, sin signo) que va en el campo "appid" de shortcuts.vdf
 */
function generateShortAppId(exePath, appName) {
  return idsFromKey(quoteExe(exePath) + appName).shortAppId;
}

/**
 * ID (como string decimal) usado para nombrar las imágenes dentro de
 * userdata/<id>/config/grid/
 */
function generateGridAppId(exePath, appName) {
  return idsFromKey(quoteExe(exePath) + appName).gridAppId;
}

/**
 * Convierte el appid corto (unsigned 32-bit) a un int32 con signo,
 * porque así es como Steam lo serializa dentro del VDF binario.
 */
function toSignedInt32(unsignedVal) {
  return unsignedVal | 0;
}

module.exports = {
  crc32,
  quoteExe,
  idsFromKey,
  generateShortAppId,
  generateGridAppId,
  toSignedInt32,
};
