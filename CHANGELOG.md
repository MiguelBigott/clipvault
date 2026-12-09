# Historial de versiones

Todas las versiones siguen [Versionado Semántico](https://semver.org/lang/es/). Cada una tiene su
etiqueta `vX.Y.Z` y su página en [Releases](../../releases).

## [1.4.1] - 2026-12-08

### Corregido
- «Actualizar motor» fallaba con «el servidor respondió 403» cuando la red agotaba el límite de la API de GitHub (60 consultas por hora sin cuenta, compartidas con cualquier otro programa de la misma conexión). El motor y FFmpeg se descargan ahora de las rutas públicas de github.com, sin ese límite, y se siguen verificando con el SHA-256 que publica cada release.
- Si el motor ya está en la última versión, no se vuelve a descargar.

## [1.4.0] - 2026-12-04

### Cambiado
- Skin «Vitrina», al estilo Apple y hermano del de Codex: modo oscuro (predeterminado) y claro con revelado circular desde el botón de sol o luna, dos losas grises sobre blanco, títulos grandes, control segmentado, lista agrupada para la calidad y la carpeta, menú de calidad como los de macOS, barras de desplazamiento finas, semáforo a la derecha y botones en píldora. El azul es el color de acción; verde, naranja y rojo marcan lista, procesando y error.
- Textos con mayúscula inicial y MP3/MP4 en mayúsculas, en los 8 idiomas.
- Con «Solo audio MP3», la calidad se apaga en su lugar en vez de desaparecer.

### Quitado
- La tipografía Space Mono.

## [1.3.2] - 2026-10-22

### Seguridad
- Endurece la API local, elimina la escritura de componentes en Program Files y verifica descargas con el SHA-256 publicado por GitHub.

## [1.3.1] - 2026-10-19

### Corregido
- Al instalarla desde Codex no se creaba el acceso directo del escritorio (Codex instala en silencio y la casilla no aparecía). Ahora se crea en la primera instalación; las actualizaciones no lo vuelven a crear si lo borraste.

## [1.3.0] - 2026-10-19

### Añadido
- ClipVault se muestra en el idioma elegido en Codex: español, inglés, francés, alemán, ruso, portugués, chino o japonés. Si Codex está en automático o no está instalado, usa el idioma del PC (si no es ninguno de esos, inglés). Si cambias el idioma en Codex con ClipVault abierta, cambia sola.

## [1.2.1] - 2026-10-19

### Cambiado
- Licencia MIT a nombre de Miguel Bigott: el código es de uso libre manteniendo el aviso de autor. El instalador deja la licencia y las de terceros (`LICENCIAS-TERCEROS.txt`) junto a la app, y el instalador y el .exe dicen «© 2026 Miguel Bigott».
- La carpeta `componentes` trae también las licencias de Deno y del motor de descarga, y dónde conseguir el código de FFmpeg.

### Corregido
- Las tildes del instalador se veían rotas (por ejemplo «tambiÃ©n»).

## [1.2.0] - 2026-10-19

### Cambiado
- La app se llama **ClipVault** (con V mayúscula): ventana, instalador, ejecutable y textos.
- La carpeta de descargas se llama igual que la app: `Videos\ClipVault`. Si ya existía como `Videos\Clipvault`, se corrigen sus mayúsculas sin mover nada, y la ruta guardada se actualiza sola.

## [1.1.0] - 2026-10-18

### Cambiado
- Logo nuevo, «Cofre», en el estilo del logo de Codex: un cofre de pergamino con correas y cerradura de oro, un ▶ en la cerradura y el marcapáginas rojo. Trae una versión reforzada para que se lea bien a 16 px.
- Skin «Cofre», hermano de Codex: el mismo gris neutro, líneas visibles y etiquetas en minúsculas, con `~/clipvault_` en el encabezado y el rojo de Clipvault como acento.
- Cada descarga de la bóveda muestra su estado en una etiqueta (lista, 64 %, en cola, error), y arriba se ve cuántas hay.
- El detalle de cada descarga puede ocupar dos líneas, para que se lea completo el tramo del clip.

## [1.0.1] - 2026-10-18

### Corregido
- El botón «Pegar»: si Windows no dejaba leer el portapapeles, volvía a activar por segunda vez los controles de la ventana (minimizar, maximizar, cerrar y arrastrar). Ahora solo avisa que se pegue con Ctrl+V.

## [1.0.0] - 2026-10-18

Primera versión como **Clipvault**. Antes la app se llamaba Omnissiah (hasta la 1.2.0); esta versión
parte de ese código.

### Cambiado
- Nuevo nombre y nuevo logo: la plumilla del copista sobre la línea roja de la rúbrica.
- Skin «Copista»: la app es un libro abierto, con la nueva descarga a la izquierda y la bóveda (la cola) a la derecha.
- Ventana nativa de Windows (WebView2) en lugar de una ventana de Edge: el icono de la barra de tareas se ve nítido en cualquier escala.
- Se instala en `C:\Program Files\Clipvault` y guarda las descargas en `Videos\Clipvault`.

### Añadido
- **Clip** (opcional, apagado por defecto): una línea de tiempo que se adapta a la duración del video pegado para descargar solo un tramo. Se eligen Desde y Hasta arrastrando los marcadores, con el teclado o escribiendo el tiempo (90, 1:30 o 1:02:15). El archivo se corta exacto y se llama «Título (clip 0m05s-0m12s)».
- Campo de enlace único: al pulsar Descargar el enlace pasa a la bóveda y el campo queda vacío para el siguiente.
- Forma parte de la suite [Codex](https://github.com/MiguelBigott/codex), que puede instalarla, actualizarla y abrirla.

[1.2.0]: https://github.com/MiguelBigott/clipvault/releases/tag/v1.2.0
[1.1.0]: https://github.com/MiguelBigott/clipvault/releases/tag/v1.1.0
[1.0.1]: https://github.com/MiguelBigott/clipvault/releases/tag/v1.0.1
[1.0.0]: https://github.com/MiguelBigott/clipvault/releases/tag/v1.0.0
