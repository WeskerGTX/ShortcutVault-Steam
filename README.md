<p align="center">
  <img src="assets/icon.png" alt="ShortcutVault icon" width="128" />
</p>

<h1 align="center">ShortcutVault v1.0</h1>

<p align="center">
  <strong>by WeskerGTX</strong> · Agregá juegos que no son de Steam a tu biblioteca con portadas, cápsulas, banners, logos e íconos automáticos desde SteamGridDB.
</p>

<p align="center">
  <em>Add non-Steam games to your Steam library with automatic grids, heroes, logos, and icons from SteamGridDB.</em>
</p>

---

## Qué hace ShortcutVault

- **Alta directa en `shortcuts.vdf`**: agregá cualquier `.exe` a tu cuenta de Steam sin tener que cargar cada imagen a mano.
- **5 tipos de arte desde SteamGridDB**:
  - Portada vertical (`600×900`)
  - Cápsula horizontal (`920×430`)
  - Banner Hero (`1920×620`)
  - Logo PNG transparente
  - Ícono (`_icon`, con soporte `.ico`, `.png`, `.jpg`, `.webp`, `.gif`)
- **Filtros por estilo y animación** + vista previa de biblioteca en vivo.
- **Herramientas integradas**:
  - Diagnóstico de IDs (verifica coincidencia entre `shortcuts.vdf` y la carpeta `grid/`).
  - Limpieza rápida de `appcache/librarycache`.
  - Backup automático `shortcuts.vdf.bak` antes de cada modificación.
  - Eliminación segura de accesos directos junto con sus imágenes asociadas.
- **100% local y privado**: cada usuario ingresa su propia API key de SteamGridDB, que se guarda únicamente en su PC (`userData/config.json`).

> **Proyecto hermano:** si querés gestionar portadas de **toda tu biblioteca de Steam** (juegos instalados y de tu cuenta) con interfaz Glass Dusk y 12 temas en vivo, mirá [CoverVault-Steam](https://github.com/WeskerGTX/CoverVault-Steam).

## Requisitos

- **Windows 10/11**
- **Node.js 18+** (solo si querés correrlo desde el código fuente): https://nodejs.org
- **API key gratuita de SteamGridDB**: https://www.steamgriddb.com/profile/preferences/api
- **Steam cerrado por completo** al momento de agregar o quitar juegos.

## Uso rápido

### Opción A: desde código fuente
```bash
npm install
npm start
```
También podés usar **`run.bat`** o crear un acceso directo en el escritorio con **`crear-acceso-directo.bat`**.

### Opción B: compilar el instalador `.exe`
Ejecutá **`compilar-exe.bat`** (o `npm run dist`). El instalador queda en la carpeta `dist/`.

## Cómo usar la app

1. Elegí tu cuenta de Steam en el panel izquierdo.
2. Buscá el juego por nombre y seleccionalo de la lista de SteamGridDB.
3. Elegí el archivo ejecutable (`.exe`) con el botón **Elegir…**.
4. Ajustá el arte en cada pestaña (**Portada**, **Cápsula**, **Banner**, **Logo**, **Ícono**).
5. Tocá **Agregar a Steam**.
6. Cerrá Steam por completo (bandeja del sistema → Salir) y volvelo a abrir.

## Estructura del proyecto

```text
main.js                  -> proceso principal de Electron
preload.js               -> puente seguro (contextIsolation)
src/index.html/.css/.js  -> interfaz de usuario
src/lib/appid.js         -> cálculo CRC32 de AppIDs de Steam
src/lib/vdf.js           -> parser/escritor binario de shortcuts.vdf
src/lib/steamPaths.js    -> autodetección de rutas de Steam
src/lib/steamgriddb.js   -> cliente de la API v2 de SteamGridDB
src/lib/imageUtils.js    -> detección real de formato por magic bytes
src/lib/config.js        -> configuración local (API key y ruta de Steam)
assets/                  -> icon.png e icon.ico
```

## Aviso legal

ShortcutVault es una herramienta independiente y **no oficial**. No está afiliada, patrocinada ni avalada por Valve Corporation, Steam ni SteamGridDB. Todas las marcas comerciales y carátulas pertenecen a sus respectivos propietarios.

## Licencia

[MIT](LICENSE) — © 2026 **WeskerGTX** (`weskergtx@gmail.com`)
