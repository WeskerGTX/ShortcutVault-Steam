// Detecta el formato real de una imagen mirando sus primeros bytes,
// en vez de confiar en la extensión de la URL. Esto es clave porque
// SteamGridDB sirve PNG, JPG y WEBP indistintamente, y si guardamos un
// JPG con extensión .png, Steam no lo puede decodificar.
function detectImageExtension(buf) {
  if (buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return '.png';
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return '.jpg';
  }
  if (
    buf.length >= 12 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return '.webp';
  }
  if (buf.length >= 6 && buf.toString('ascii', 0, 3) === 'GIF') {
    return '.gif';
  }
  if (buf.length >= 4 && buf[0] === 0x00 && buf[1] === 0x00 && buf[2] === 0x01 && buf[3] === 0x00) {
    return '.ico';
  }
  return '.png';
}

module.exports = { detectImageExtension };
