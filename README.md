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

## Capturas

<img width="1919" height="1047" alt="01" src="https://github.com/user-attachments/assets/839259c6-18fc-48a7-b32b-bd588391427a" />
<img width="1919" height="1046" alt="02" src="https://github.com/user-attachments/assets/3af1ca10-3a0b-4a9b-9f99-f4c7b0bc36ec" />
<img width="1919" height="1044" alt="03" src="https://github.com/user-attachments/assets/e156a702-9f96-43a8-8cf7-95e3e8099007" />
<img width="1919" height="1047" alt="05" src="https://github.com/user-attachments/assets/a70e8270-9210-498c-ac56-c5193c4db9a6" />
<img width="1919" height="1046" alt="06" src="https://github.com/user-attachments/assets/9ad40ebf-24f6-4972-aa5d-180bee96cab8" />
<img width="1919" height="1048" alt="07" src="https://github.com/user-attachments/assets/5d63fba9-3771-45ec-91f4-600640faeab8" />
<img width="1919" height="1047" alt="08" src="https://github.com/user-attachments/assets/4fe0f836-ace6-43f3-bcff-713a09c4a9b3" />
<img width="1919" height="1046" alt="09" src="https://github.com/user-attachments/assets/e5cdf74d-88da-439f-958c-c0d6473a51e8" />
<img width="1919" height="1046" alt="10" src="https://github.com/user-attachments/assets/5a1b9e22-dcae-4849-91ad-3ea207109cf3" />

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
