// Lectura/escritura del formato binario "shortcuts.vdf" que usa Steam
// para guardar los juegos que no son de Steam.
//
// Es un formato tipo KeyValue binario con 3 tipos de nodo:
//   0x00  objeto anidado   -> clave \0, luego el objeto hijo, termina en 0x08
//   0x01  string           -> clave \0, valor \0
//   0x02  int32 (LE)       -> clave \0, 4 bytes
//   0x08  fin de objeto
//
// Cada nodo se representa acá como { t: 0|1|2, v: valor }
// t=0 -> v es un objeto plano { clave: nodo, ... } (orden de inserción)
// t=1 -> v es un string
// t=2 -> v es un number (entero)

const TYPE_OBJECT = 0x00;
const TYPE_STRING = 0x01;
const TYPE_INT32 = 0x02;
const TYPE_END = 0x08;

function readCString(buf, offset) {
  let end = offset;
  while (end < buf.length && buf[end] !== 0) end++;
  return [buf.toString('utf8', offset, end), end + 1];
}

function parseObject(buf, offset) {
  const obj = {};
  while (true) {
    if (offset >= buf.length) {
      return [obj, offset];
    }
    const type = buf[offset];
    offset += 1;
    if (type === TYPE_END) {
      return [obj, offset];
    }
    const [key, afterKey] = readCString(buf, offset);
    offset = afterKey;
    if (type === TYPE_OBJECT) {
      const [child, afterChild] = parseObject(buf, offset);
      offset = afterChild;
      obj[key] = { t: 0, v: child };
    } else if (type === TYPE_STRING) {
      const [str, afterStr] = readCString(buf, offset);
      offset = afterStr;
      obj[key] = { t: 1, v: str };
    } else if (type === TYPE_INT32) {
      const val = buf.readInt32LE(offset);
      offset += 4;
      obj[key] = { t: 2, v: val };
    } else {
      throw new Error(
        `Tipo de campo VDF desconocido (0x${type.toString(16)}) en el byte ${offset - 1}. El archivo shortcuts.vdf podría estar dañado.`
      );
    }
  }
}

function parseShortcutsVdf(buf) {
  if (!buf || buf.length === 0) {
    return { shortcuts: { t: 0, v: {} } };
  }
  const [root] = parseObject(buf, 0);
  if (!root.shortcuts) root.shortcuts = { t: 0, v: {} };
  return root;
}

function writeCString(str) {
  return Buffer.concat([Buffer.from(String(str), 'utf8'), Buffer.from([0])]);
}

function serializeObject(obj) {
  const chunks = [];
  for (const key of Object.keys(obj)) {
    const node = obj[key];
    if (node.t === 0) {
      chunks.push(Buffer.from([TYPE_OBJECT]), writeCString(key), serializeObject(node.v));
    } else if (node.t === 1) {
      chunks.push(Buffer.from([TYPE_STRING]), writeCString(key), writeCString(node.v));
    } else if (node.t === 2) {
      const b = Buffer.alloc(4);
      b.writeInt32LE(node.v | 0, 0);
      chunks.push(Buffer.from([TYPE_INT32]), writeCString(key), b);
    }
  }
  chunks.push(Buffer.from([TYPE_END]));
  return Buffer.concat(chunks);
}

function serializeShortcutsVdf(root) {
  return serializeObject(root);
}

function addShortcutEntry(root, entry) {
  if (!root.shortcuts) root.shortcuts = { t: 0, v: {} };
  const list = root.shortcuts.v;
  const nextIndex = String(Object.keys(list).length);
  list[nextIndex] = {
    t: 0,
    v: {
      appid: { t: 2, v: entry.appid },
      AppName: { t: 1, v: entry.appName },
      Exe: { t: 1, v: entry.exe },
      StartDir: { t: 1, v: entry.startDir },
      icon: { t: 1, v: entry.icon || '' },
      ShortcutPath: { t: 1, v: '' },
      LaunchOptions: { t: 1, v: '' },
      IsHidden: { t: 2, v: 0 },
      AllowDesktopConfig: { t: 2, v: 1 },
      AllowOverlay: { t: 2, v: 1 },
      OpenVR: { t: 2, v: 0 },
      Devkit: { t: 2, v: 0 },
      DevkitGameID: { t: 1, v: '' },
      DevkitOverrideAppID: { t: 2, v: 0 },
      LastPlayTime: { t: 2, v: 0 },
      FlatpakAppID: { t: 1, v: '' },
      tags: { t: 0, v: {} },
    },
  };
  return nextIndex;
}

function listShortcuts(root) {
  if (!root.shortcuts) return [];
  const list = root.shortcuts.v;
  return Object.keys(list).map((idx) => {
    const fields = list[idx].v;
    return {
      index: idx,
      appName: fields.AppName ? fields.AppName.v : '(sin nombre)',
      exe: fields.Exe ? fields.Exe.v : '',
      appid: fields.appid ? fields.appid.v : null,
    };
  });
}

module.exports = {
  parseShortcutsVdf,
  serializeShortcutsVdf,
  addShortcutEntry,
  listShortcuts,
};
