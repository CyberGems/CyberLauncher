<p align="center">
  <a href="./README.md">English</a> · Español
</p>

<p align="center">
  <a href="https://cybergems.org/es/apps/cyberlauncher/">
    <img src="https://cybergems.org/banners/es/cyberlauncher.png" alt="Encuentra y abre todo en tu PC" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/CyberGems/CyberLauncher/releases/latest"><img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FCyberGems%2FCyberLauncher%2Fmain%2Fpackage.json&query=%24.version&prefix=%20Descargar%20v&suffix=%20&style=for-the-badge&label=&labelColor=0891B2&color=0891B2" alt="Descargar la última versión" /><img src="https://img.shields.io/badge/Windows_10%2F11_(64--bit)-2563EB?style=for-the-badge" alt="Windows 10/11 (64 bits)" /></a>
  &nbsp;<a href="https://github.com/CyberGems/CyberLauncher/releases"><img src="https://img.shields.io/badge/Todas_las_versiones-30363D?style=for-the-badge&logo=github&logoColor=white" alt="Todas las versiones" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Licencia-GPL--3.0-1F2428.svg?style=flat-square&color=334155" alt="Licencia" />&nbsp;
  <img src="https://img.shields.io/badge/Plataforma-Windows_10%2F11-1F2428.svg?style=flat-square&color=334155" alt="Plataforma" />&nbsp;
  <img src="https://img.shields.io/badge/Electron-42-1F2428.svg?style=flat-square&logo=electron&logoColor=white&color=334155" alt="Electron" />&nbsp;
  <a href="https://github.com/CyberGems/CyberLauncher/wiki/Home-es"><img src="https://img.shields.io/badge/Wiki-Documentaci%C3%B3n-1F2428?style=flat-square&logo=gitbook&logoColor=white&color=334155" alt="Wiki" /></a>&nbsp;
  <a href="https://github.com/CyberGems/CyberLauncher/releases"><img src="https://img.shields.io/badge/Notas_de_la_versi%C3%B3n-475569?style=flat-square" alt="Notas de la versión" /></a>
</p>

---

<div align="center">

### Accesos, archivos, comandos y una terminal real a un atajo, con las estadísticas del sistema al lado.

</div>

<p align="center">
  <a href="https://cybergems.org/es/apps/cyberlauncher/">
    <img src="https://cybergems.org/featured/cyberlauncher-es.webp" alt="Vista destacada de CyberLauncher en escritorio" width="840" />
  </a>
</p>

---

## 📑 Table of Contents

- [👋 Introducción](#-introducción)
- [🖼️ Capturas](#️-capturas)
- [🚀 ¿Por qué CyberLauncher?](#-por-qué-cyberlauncher)
- [✨ Funciones principales](#-funciones-principales)
- [⬇️ Instalación](#️-instalación)
- [🧭 Cómo usar la app](#-cómo-usar-la-app)
- [🛠️ Stack tecnológico y arquitectura](#️-stack-tecnológico-y-arquitectura)
- [⌨️ Atajos de teclado](#️-atajos-de-teclado)
- [⭐ Dale una estrella a CyberLauncher](#-dale-una-estrella-a-cyberlauncher)
- [❤️ Donar](#️-donar)
- [📄 Licencia](#-licencia)
- [❓ Preguntas frecuentes](#-preguntas-frecuentes)
- [🔗 Ver también](#-ver-también)

<details>
<summary><strong>🔗 Related links (outside this README)</strong></summary>

- 🌐 [CyberLauncher en la web](https://cybergems.org/es/apps/cyberlauncher/) — resumen, descarga y guía de SmartScreen
- 📚 [Documentación y FAQ — Wiki](https://github.com/CyberGems/CyberLauncher/wiki/Home-es) — solución de problemas y guías detalladas
- 💾 [Releases](https://github.com/CyberGems/CyberLauncher/releases) — instaladores, versiones portátiles y changelog
- 🟣 [Suite CyberGems](https://github.com/CyberGems) — todas las apps de código abierto

</details>

---

## 👋 Introducción

El menú Inicio nunca se pensó para encontrar cosas: busca en un subconjunto de tus apps, ignora tus archivos y entierra todo a tres clics. CyberLauncher se abre a pantalla completa con un atajo y busca apps, accesos directos, apps de Microsoft Store y archivos de todas las unidades mientras escribes. Pulsa `Ctrl+J` y el mismo panel se convierte en una sesión real de PowerShell o CMD; programa lanzamientos y comandos con avisos de cuenta atrás; mantén RAM y disco en la barra superior, consulta el espacio libre de cada unidad en el HUD de almacenamiento y deja que CyberBot cuente lo que pasa desde una esquina. El modo portátil, los atajos por app y las copias automáticas de la configuración completan el conjunto. Construido con **Electron + React + TypeScript**.

*Gratuito y de código abierto (GPL-3.0-only): sin anuncios, sin rastreo, sin telemetría y sin SDK de analítica. Solo disfrútalo.*


- **Privacidad:** consulta [PRIVACY.es.md](PRIVACY.es.md). CyberLauncher no envía tus datos por su cuenta. Las únicas conexiones automáticas están listadas ahí y ninguna contiene datos personales.

> 🌐 La interfaz admite varios idiomas. Consulta [Idiomas y localización](https://github.com/CyberGems/CyberLauncher/wiki/Languages-and-Localization-es) para ver la lista actual y cómo cambiarlos.

---

## 🖼️ Capturas

![Espacio de trabajo a pantalla completa de CyberLauncher con categorías, barra de favoritos, cuadrícula de accesos, listas de más usados y recientes, telemetría del sistema y CyberBot](docs/screenshots/main-es.png)

*Espacio a pantalla completa con categorías por color, barra de acceso rápido, ránking de uso, indicadores del sistema y CyberBot.*

![Terminal integrada Cyber Terminal en CyberLauncher ejecutando comandos de PowerShell y pruebas dentro del espacio de trabajo](docs/screenshots/terminal-es.png)

*Cyber Terminal integrada (`Ctrl+J`) con sesiones persistentes de PowerShell o CMD dentro del lanzador.*

![Panel de ajustes de CyberLauncher en español, con pestañas buscables de General, Apariencia, Sistema, Asistente CyberBot, Respaldo y Buscador](docs/screenshots/settings-general-es.png)

*Ajustes buscables (`Ctrl+,`) con secciones por pestaña para idioma, atajos, apariencia, sistema, Asistente CyberBot, respaldo y buscador.*

Consulta la galería completa de capturas en [cybergems.org](https://cybergems.org/es/apps/cyberlauncher#capturas).

---

## 🚀 ¿Por qué CyberLauncher?

CyberLauncher agiliza el lanzamiento de apps desde cero: **escribe para buscar, atajo para invocar, clic para lanzar**. Se acabó hurgar en carpetas anidadas o desplazarte por menús atiborrados.

| Necesidad | Solución |
|---|---|
| Lanzamiento rápido de apps | Lanzador a pantalla completa con teclado y búsqueda difusa instantánea |
| Encuentra cualquier cosa en tu PC | Motor de índice híbrido: búsqueda de archivos al estilo Everything en todas las unidades |
| Mantente organizado | Categorías con código de color, barra de favoritos, reordenar con arrastrar, anclajes a la barra de tareas |
| Lanza desde cualquier lugar | Atajo global, esquinas calientes, atajos personalizados por app |
| Sigue tu flujo de trabajo | Historial de ejecución, lanzamientos programados, ejecutor de comandos de consola |
| Vigila el equipo | RAM y disco en la barra superior, el HUD del sistema para procesador y tiempo de actividad, HUD de almacenamiento para cada unidad y un centro de energía para apagar, reiniciar, suspender o bloquear |
| Hazlo tuyo | Imágenes de fondo, degradados, efectos de cristal, opacidad, escala de tarjetas y superficies Predeterminado/Gris/Claro |

---

## ✨ Funciones principales

### 🔍 Lanzamiento y búsqueda
- **Lanzamiento instantáneo**: abre cualquier app, carpeta, archivo o documento, acceso directo (`.lnk`), script o URL con un solo clic o Intro
- **Búsqueda difusa**: empieza a escribir para filtrar al instante tu biblioteca de accesos (`Todo` o categoría activa, sin necesidad de coincidencia exacta)
- **Paleta de comandos**: presiona `Ctrl+K` para ejecutar comandos del lanzador y navegar al instante
- **Búsqueda de archivos en todo el sistema**: el motor de índice híbrido encuentra archivos, carpetas y programas en todas las unidades
- **Apps de Microsoft Store**: escanea, importa (recordando la última categoría elegida en la sesión) y lanza apps de la Tienda (UWP y MSIX) de forma nativa mediante AUMID
- **Cyber Terminal**: abre una sesión persistente e interactiva de PowerShell o CMD dentro del panel con `Ctrl+J`, el botón de terminal de la barra superior o `Más opciones (⋯) → Cyber Terminal`. Escribe en el prompt real del shell, usa el historial nativo y programas interactivos, y cambia de shell desde la barra.

### 📂 Organización
- **Configuración rápida**: elige inglés, español, alemán, francés, italiano o portugués (Brasil) con 5 categorías base, 5 favoritos iniciales, 5 accesos esenciales en la barra de tareas y activación opcional de CyberBot
- **Categorías personalizadas**: organiza tus accesos en categorías con código de color bajo `Todo`, edición en línea y ocultamiento automático de `Sin Categoría` cuando está vacía
- **Barra lateral colapsable**: contrae la barra de categorías a un riel compacto de 52px con `Alt+B` o el chevron del riel
- **Favoritos y reordenar con arrastrar**: fija tus accesos más usados bajo una cabecera plegable de Favoritos con arrastre fluido en tiempo real
- **Barra de tareas**: barra inferior personalizable con accesos anclados de apertura rápida
- **Paneles redimensionables**: arrastra para redimensionar la barra lateral de categorías y el panel de más usados y recientes

### 🎯 Activación
- **Atajo global**: muestra u oculta con un atajo de teclado personalizable (predeterminado: `Alt+Shift+L`)
- **Esquinas activas (detección por monitor)**: activa el lanzador llevando el cursor a cualquier esquina de la pantalla. Incluye supresión inteligente en pantalla completa: ignora esquinas en monitores con videos o juegos a pantalla completa para evitar interrupciones, mientras tus demás monitores siguen respondiendo con normalidad.
- **Soporte multi-monitor**: elige en qué pantalla aparece CyberLauncher (incluido "Seguir al cursor")
- **Ocultamiento inteligente**: se oculta al lanzar un acceso, con opción en Configuración para ocultar también al perder el foco (desactivada por defecto)

### 🤖 Asistente CyberBot
- **Paleta rápida interactiva de comandos**: Haz clic en el CyberBot integrado de CyberLauncher para abrir su burbuja de comandos.
- **Búsqueda de archivos compartida**: Ambas burbujas de CyberBot buscan accesos guardados y nombres de archivos y carpetas indexados. Abre un resultado directamente o elige **Ver todos los resultados** para continuar en el buscador principal con la misma consulta. La vista previa muestra hasta seis resultados del sistema y respeta la configuración del Buscador.
- **Buscador flotante de accesos**: Abre u oculta CyberBot flotante desde la bandeja o con `Alt+Shift+B` de forma predeterminada. En Configuración puedes activarlo de forma independiente y personalizar su atajo. Al cambiar entre CyberLauncher y el widget, primero se oculta la otra superficie.
- **Avatar refinado y compartido**: El diseño con profundidad visual, reflejos sutiles y reacciones de enfoque y escaneo aparece en el lanzador y los avisos flotantes.
- **Mensajes progresivos**: Las conversaciones, los comentarios al abrir accesos y los consejos se escriben poco a poco, con el ecualizador activo durante la escritura. Los avisos del sistema y las cuentas regresivas muestran el texto completo desde el inicio.
- **Personaliza la experiencia**: Introduce tu nombre desde la configuración rápida o el globo de invitación, elige la esquina inicial, arrástralo, ajusta su interacción y define un horario silencioso. Configuración permite reabrir la invitación cuando el nombre está vacío.
- **Presencia más tranquila y permanente**: Permanece visible en el panel principal durante la inactividad rutinaria con expresiones, pantallas de estado y siestas tranquilas. CyberBot se retira tras hablar en diálogos o la terminal y vuelve con una pequeña demora al cerrarlos.
- **Compañero opcional**: Activa o desactiva el Asistente CyberBot desde la configuración rápida, en Configuración o desde su menú rápido. Si está visible, se despide brevemente y los banners alternativos muestran los avisos en su lugar.

### 📊 Sistema y monitorización
- **Monitor del sistema**: uso de RAM y disco en tiempo real en la barra superior, con detalles de procesador, núcleos y tiempo de actividad en el HUD del sistema
- **Centro de energía del sistema**: acceso rápido a Apagar, Reiniciar, Suspender, Cerrar sesión y Bloquear con un modal de confirmación que aplica la acción de inmediato o tras un retardo elegido
- **HUD de almacenamiento**: espacio libre y estado de todas las unidades del sistema
- **Programador de ejecuciones**: programa lanzamientos de accesos (con buscador inline de accesos) o comandos con alertas flotantes independientes en el escritorio
- **Historial de ejecución**: registra y reabre todo lo que has lanzado, con opción de limpiar el historial
- **Copias de seguridad portables**: copias automáticas programables en JSON que incrustan íconos y fondos locales personalizados, con carpeta de destino configurable y retención flexible (3 copias por defecto; opciones de 1, 3, 5 o 7)

### 🎨 Personalización
- **Temas**: imágenes de fondo predeterminadas o personalizadas, degradados, intensidad del cristal y controles de opacidad. Tres superficies de interfaz (Predeterminado, Gris, Claro) se aplican al instante al lanzador y a los menús de bandeja, con un tinte de acento personalizable independiente de la superficie. CyberBot conserva su diseño propio en todas las superficies.
- **Escala de tarjetas**: ajusta el tamaño de las tarjetas de la cuadrícula para ver más o menos accesos sin desplazarte
- **Interfaz en seis idiomas y menú contextual**: inglés, español, alemán, francés, italiano y portugués (Brasil), con selector de idioma instantáneo y menú contextual estilizado propio en todos los campos de texto editables
- **Alcance de la verificación**: pasan las comprobaciones automáticas de catálogos, idioma, respaldos, datos de ventanas nativas e instalador. Auditorías en seis idiomas cubrieron el diseño y las superficies secundarias, incluidos menús de texto, ventanas nativas, respaldos, terminal y actualizaciones. Sigue pendiente la revisión por hablantes nativos. Consulta la [auditoría integrada](docs/i18n-migration-plan.md#stage-8-native-queue-and-secondary-surfaces).
- **Idioma y respaldos**: el idioma guardado se conserva al reiniciar y restaurar respaldos. Cambiarlo preserva nombres personalizados de apps y categorías, identificadores y referencias; los respaldos antiguos en inglés y español siguen siendo compatibles.

### ⚡ Usuarios avanzados
- **Modo portable**: ejecuta CyberLauncher sin instalación, almacenando la configuración junto al ejecutable
- **Ejecutar como Administrador**: opción por acceso para solicitar privilegios elevados al iniciar
- **Atajos globales por acceso**: asigna atajos personalizados para lanzar cualquier acceso desde cualquier lugar
- **Recuperación de rutas faltantes**: detecta destinos movidos o eliminados y permite buscar una nueva ubicación o quitar el acceso roto fácilmente
- **Arrastrar y soltar desde el Explorador**: arrastra aplicaciones, carpetas o cualquier archivo directamente al lanzador para agregarlos como accesos directos
- **Actualizaciones**: un solo panel muestra las novedades y el progreso de la descarga, y te deja elegir cuándo reiniciar para instalar. Abre una actualización pendiente con `Ctrl+U`.
- **Exportar / Importar**: copia de seguridad y restauración de toda tu configuración en JSON
- **Instancia única**: solo se ejecuta una instancia; un segundo lanzamiento enfoca la ventana existente
- **Iniciar con Windows**: opcionalmente arranca minimizado o visible al arrancar el sistema

---

## ⬇️ Instalación

### Instalación (recomendada)

1. Descarga el instalador más reciente desde [Releases](https://github.com/CyberGems/CyberLauncher/releases/latest)
2. Ejecuta el instalador `.exe` y sigue el asistente de instalación
3. Inicia CyberLauncher. No necesitas ningún otro requisito: **no** necesitas Node.js ni Git

### 🛡️ Windows SmartScreen

Windows puede mostrar un aviso de SmartScreen la primera vez que ejecutas el instalador de CyberLauncher: esta es una app de hobby sin firmar, así que Windows aún no ha construido reputación para el archivo. Esto es esperado; el código fuente es público para que puedas inspeccionar exactamente qué hace.

Para continuar:

<details>
<summary><strong>Cómo ejecutar el instalador (paso a paso)</strong></summary>

Windows muestra este aviso para cualquier instalador sin un certificado de firma de código de pago; no significa que el archivo sea inseguro. No hagas clic en "No ejecutar":

1. Ejecuta el instalador `CyberLauncher-Setup.exe`. Windows puede mostrar el diálogo azul "Windows protegió tu PC".

![Aviso de Windows SmartScreen](https://cybergems.org/branding/smartscreen-warning.svg)

2. Haz clic en el pequeño enlace **Más información**. El diálogo expandido muestra tu instalador: `CyberLauncher-Setup.exe`.

![Diálogo de SmartScreen tras Más información](https://cybergems.org/branding/smartscreen-runanyway.svg)

3. Haz clic en **Ejecutar de todos modos**. El instalador arranca con normalidad.

Puedes verificar el archivo de forma independiente: compara el SHA con el release de GitHub, escanéalo en VirusTotal o compila desde el código fuente. Más detalles: [guía de SmartScreen en el sitio web](https://cybergems.org/es/download#smartscreen).

</details>

---

## 🧭 Cómo usar la app

CyberLauncher se aparta hasta que pulsas `Alt+Shift+L`.

1. Pulsa `Alt+Shift+L` desde cualquier parte y empieza a escribir: `chr` encuentra Chrome incluso si lo escribes mal.
2. Pulsa **Intro** para abrir el resultado resaltado.
3. Abre **Cyber Terminal** con `Ctrl+J` cuando necesites un comando en lugar de un acceso directo.

Los accesos que más usas suben automáticamente en los resultados. Usa la escobilla junto a un campo de atajo para borrar su asignación. El campo muestra **Desactivado** hasta que asignes otro atajo. `Alt+Q` cierra Cyber Terminal.

Consulta [¿Cómo se usa CyberLauncher?](https://github.com/CyberGems/CyberLauncher/wiki/How-Do-You-Use-es) para ver ejemplos cotidianos y las guías completas de la wiki.

---

## 🛠️ Stack tecnológico y arquitectura


### Requisitos del sistema

| Requisito | Mínimo |
|---|---|
| **Sistema operativo** | Windows 10 u 11 de 64 bits |
| **Arquitectura** | x64 |
| **Procesador** | Doble núcleo a 1 GHz o equivalente |
| **Memoria** | 2 GB |
| **Espacio en disco** | ~500 MB |
| **Entorno de ejecución** | Ninguno (Electron incluye todas las dependencias) |
| **Privilegios** | Usuario estándar |

- **Plataforma:** Windows (objetivo principal)
- **Framework:** Electron 42 + React 19 + TypeScript
- **Bundler:** Vite 6
- **Estilos:** Tailwind CSS 4 + Motion (Framer Motion)
- **Empaquetado:** electron-builder (instalador NSIS y ejecutable portátil)
- **Actualizador:** electron-updater (GitHub releases)

```
CyberLauncher/
├── electron/
│   ├── main.ts            Proceso principal de Electron (ventana, bandeja, IPC, hotspots, indexador)
│   ├── preload.ts         Puente de contexto (API IPC expuesta al renderer)
│   ├── display-resolve.ts Lógica de resolución de pantalla multi-monitor
│   ├── hotspot-gesture.ts Activación por esquinas y supresión en pantalla completa
│   ├── uwp-icon.ts        Extracción de iconos de Microsoft Store desde manifiestos appx
│   └── updater.ts         Actualización automática vía electron-updater + GitHub Releases
├── scripts/
│   ├── generate-icons.mjs Pipeline de generación de iconos (sharp)
│   └── smoke.mjs          Comprobaciones rápidas de arranque, ajustes, atajos y bandeja
├── shared/
│   ├── categories.ts      Categorías iniciales, reglas de renombrado y alias por idioma
│   ├── backup.ts          Intervalos y retención de las copias automáticas
│   └── i18n/              Registro de idiomas y los seis catálogos JSON
├── src/
│   ├── App.tsx            Aplicación React principal (toda la lógica de UI)
│   ├── CyberTerminal.tsx  Terminal integrada de PowerShell / CMD
│   ├── UpdateNotice.tsx   Panel de actualización y vista previa de notas
│   ├── main.tsx           Punto de entrada de React
│   ├── index.css          Estilos globales, Tailwind, imports de fuentes
│   ├── locales.ts         fachada i18n compartida para seis idiomas
│   ├── components/        Búsqueda de ajustes, onboarding, importador Store, CyberBot
│   ├── AboutModal.tsx     Diálogo Acerca de
│   └── Tooltip.tsx        Componente de tooltip reutilizable
├── public/                Recursos estáticos e iconos
├── vite.config.ts         Configuración de Vite + plugin de Electron
└── tsconfig.json          Configuración de TypeScript
```

El árbol es representativo, no exhaustivo.

### Compilar desde el código fuente (desarrolladores)

Solo necesario si quieres modificar CyberLauncher o compilarlo tú mismo; los usuarios normales pueden omitir esta sección.

#### Requisitos previos

- [Node.js](https://nodejs.org/) 22.12 o posterior
- [Git](https://git-scm.com/)

#### Desarrollo

```bash
git clone https://github.com/CyberGems/CyberLauncher.git
cd CyberLauncher
npm install
npm run dev
```

Las variables de entorno de desarrollo y el flag `--start-minimized` están documentados en [docs/development-env.md](docs/development-env.md).

#### Compilación para producción

```bash
npm run build:electron
```

El instalador NSIS y el ejecutable portátil quedan en el directorio `release/`.

#### Verificación de tipos

```bash
npm run lint
```

Ejecuta `tsc --noEmit`.

#### Comprobaciones

```bash
npm run i18n:check   # paridad de catálogos y uso de claves
npm run docs:check   # enlaces relativos, claves de catálogo y pestañas de ajustes en la documentación
node scripts/smoke.mjs
```

### 🌍 Ayuda a traducir

¿Encontraste una redacción mejor o un error en una traducción? Abre un pull request contra el catálogo de un idioma en este repositorio. Cambia solo el valor traducido, usa un pull request por idioma y ejecuta la verificación de localización antes de enviarlo. Consulta la [guía de traducciones](https://cybergems.org/es/translations/) o la [ruta del catálogo y el comando](https://github.com/CyberGems/CyberLauncher/wiki/Languages-and-Localization-es).

---

## ⌨️ Atajos de teclado

| Tecla | Acción |
|---|---|
| `Alt+Shift+L` | Mostrar/ocultar CyberLauncher (personalizable) |
| `Alt+Shift+B` | Mostrar/ocultar CyberBot flotante (personalizable) |
| `Ctrl+J` | Abrir/cerrar Cyber Terminal |
| `Intro` | Lanzar el acceso seleccionado / ejecutar el comando en el prompt |
| `Ctrl+C` (en la terminal) | Interrumpir el comando activo |
| `Alt+Q` (en la terminal) | Cerrar Cyber Terminal |
| `Alt+1` / `Alt+2` (en la terminal) | Cambiar a PowerShell / CMD |
| `Alt+I` / `Alt+C` / `Alt+V` (en la terminal) | Interrumpir / copiar / pegar |
| `Alt+O` / `Alt+E` (en la terminal) | Abrir carpeta actual / terminal externa |
| `Alt+L` / `Alt+R` (en la terminal) | Limpiar pantalla / reiniciar una sesión cerrada |
| `Ctrl+Shift+C` / `Ctrl+Shift+V` (en la terminal) | Copiar selección / pegar |
| `Escape` | Cerrar el menú / limpiar la búsqueda; en la terminal, enviar Escape a la shell |
| `↑` `↓` | Navegar por los resultados de búsqueda |
| `←` `→` | Navegar por el menú de la barra lateral |
| `Ctrl+←` / `Ctrl+→` | Cambiar el filtro de búsqueda (Mezclado / Programas / Carpetas / Archivos) |
| `Tab` (en la búsqueda del sistema) | Volver a la búsqueda normal del lanzador |

---

## ⭐ Dale una estrella a CyberLauncher

¿Te sirve **CyberLauncher**? Deja una ⭐ en GitHub para apoyar el desarrollo y ayudar a más personas a encontrarla.

<p align="center">
  <a href="https://github.com/CyberGems/CyberLauncher">
    <img src="https://cybergems.org/media/star/cyberlauncher-star-es.gif" alt="Dale una estrella a CyberLauncher en GitHub" width="680" />
  </a>
</p>

---

## ❤️ Donar

**CyberLauncher** es 100% gratis y de código abierto. Si te resulta útil, por favor considera [donar](https://cybergems.org/es/donate) o [dar una estrella al repo en GitHub](https://github.com/CyberGems/CyberLauncher) para apoyar el desarrollo continuo. [Lee la historia completa](https://cybergems.org/es/about/) del proyecto. ¡Gracias! 🙏

<p align="center">
  <a href="https://github.com/sponsors/CyberGems"><img src="https://img.shields.io/badge/Sponsor-GitHub-EA4AAA?style=for-the-badge&logo=githubsponsors&logoColor=white" alt="Patrocinar CyberGems en GitHub" /></a>
</p>

<p align="center">
  <a href="https://www.paypal.com/donate/?hosted_button_id=M4PY3UPJA5Y6Q"><img src="https://img.shields.io/badge/Donar-PayPal-0070BA?style=for-the-badge&logo=paypal" alt="Donar con PayPal" /></a>
</p>

<p align="center">
  <a href="https://ko-fi.com/cybergems"><img src="https://img.shields.io/badge/Apóyame_en_Ko--fi-FF5E5B?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Apóyame en Ko-fi" /></a>
</p>

<p align="center">
  <a href="https://buymeacoffee.com/cybergems"><img src="https://img.shields.io/badge/Invítame_a_un_café-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black" alt="Invítame a un café" /></a>
</p>

<div align="center">

<details>
<summary><b>Donaciones cripto (BTC, ETH, USDT, LTC, DOGE): haz clic para ver las direcciones</b></summary>

| Activo | Dirección | QR |
|---|---|---|
| **<img src="public/assets/donate/btc.svg" width="18" height="18" alt="" />&nbsp;&nbsp;BTC** | <pre><code>bc1q5mxzz05nmvsheqzx7970euswta3fksxzcfzag4</code></pre> | <img src="public/assets/donate/qr-btc.png" width="90" height="90" alt="QR de BTC" /> |
| **<img src="public/assets/donate/eth.svg" width="18" height="18" alt="" />&nbsp;&nbsp;ETH** | <pre><code>0x79b703Ec0f77493679Fcd280aF3b983E20c580B8</code></pre> | <img src="public/assets/donate/qr-eth.png" width="90" height="90" alt="QR de ETH" /> |
| **<img src="public/assets/donate/usdt.svg" width="18" height="18" alt="" />&nbsp;&nbsp;USDT (ERC20 / BEP20)** | <pre><code>0x79b703Ec0f77493679Fcd280aF3b983E20c580B8</code></pre> | <img src="public/assets/donate/qr-eth.png" width="90" height="90" alt="QR de USDT" /> |
| **<img src="public/assets/donate/usdt.svg" width="18" height="18" alt="" />&nbsp;&nbsp;USDT (TRC20)** | <pre><code>TSVbSk1HSyZ1NprCnAYiw56ECwXgH887mD</code></pre> | <img src="public/assets/donate/qr-usdt-tron.png" width="90" height="90" alt="QR de USDT TRC20" /> |
| **<img src="public/assets/donate/ltc.svg" width="18" height="18" alt="" />&nbsp;&nbsp;LTC** | <pre><code>LWGnEHgcFCE2BRkzLnsdPDD8Y8ZeDK577X</code></pre> | <img src="public/assets/donate/qr-ltc.png" width="90" height="90" alt="QR de LTC" /> |
| **<img src="public/assets/donate/doge.svg" width="18" height="18" alt="" />&nbsp;&nbsp;DOGE** | <pre><code>DRJ8XKP6PiSZ2amMWDeBawkfD2Sy2WTBsy</code></pre> | <img src="public/assets/donate/qr-doge.png" width="90" height="90" alt="QR de DOGE" /> |

> ⚠️ Envía solo el activo seleccionado en la red indicada. Usar la red incorrecta provocará la pérdida permanente de fondos.

</details>

</div>

---

## 📄 Licencia

CyberLauncher se distribuye bajo los términos de la Licencia Pública General GNU v3.0. Consulta [LICENSE](./LICENSE) para el texto completo de la licencia.

Este proyecto usa asistentes de programación con IA. Consulta la [declaración de uso de IA](AI-DISCLOSURE.es.md).

Copyright (C) 2026 CyberGems

---

## ❓ Preguntas frecuentes

Para preguntas frecuentes, guías de solución de problemas e instrucciones detalladas de configuración, visita las [Preguntas frecuentes](https://github.com/CyberGems/CyberLauncher/wiki/FAQ-es) o la [documentación en línea](https://cybergems.org/es/docs/cyberlauncher/FAQ).

---

<div align="center" style="background:#0D0F17; border:1px solid rgba(0,255,255,0.12); border-radius:12px; padding:28px 20px; margin-top:32px;">

### ¡Gracias por usar CyberLauncher! 🎉

Creado por [**CyberGems**](https://cybergems.org/es/)

</div>
<p align="center">
  <a href="https://www.reddit.com/submit?url=https%3A%2F%2Fcybergems.org%2Fes%2Fapps%2Fcyberlauncher%2F&title=CyberLauncher%3A%20herramienta%20de%20escritorio%20gratuita%20y%20de%20c%C3%B3digo%20abierto%20para%20Windows"><img src="https://img.shields.io/badge/Compartir_en_Reddit-FF4500?style=for-the-badge&logo=reddit&logoColor=white" alt="Compartir en Reddit" /></a>
  &nbsp;<a href="https://twitter.com/intent/tweet?text=CyberLauncher%3A%20herramienta%20de%20escritorio%20gratuita%20y%20de%20c%C3%B3digo%20abierto%20para%20Windows&url=https%3A%2F%2Fcybergems.org%2Fes%2Fapps%2Fcyberlauncher%2F"><img src="https://img.shields.io/badge/Compartir_en_X-1DA1F2?style=for-the-badge&logo=x&logoColor=white" alt="Compartir en X" /></a>
  &nbsp;<a href="https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fcybergems.org%2Fes%2Fapps%2Fcyberlauncher%2F"><img src="https://img.shields.io/badge/Compartir_en_Facebook-1877F2?style=for-the-badge&logo=facebook&logoColor=white" alt="Compartir en Facebook" /></a>
  &nbsp;<a href="mailto:?subject=CyberLauncher%3A%20herramienta%20de%20escritorio%20gratuita%20y%20de%20c%C3%B3digo%20abierto%20para%20Windows&body=CyberLauncher%3A%20herramienta%20de%20escritorio%20gratuita%20y%20de%20c%C3%B3digo%20abierto%20para%20Windows%20https%3A%2F%2Fcybergems.org%2Fes%2Fapps%2Fcyberlauncher%2F"><img src="https://img.shields.io/badge/Compartir_por_Email-EA4335?style=for-the-badge&logo=gmail&logoColor=white" alt="Compartir por correo" /></a>
  &nbsp;<a href="https://t.me/share/url?url=https%3A%2F%2Fcybergems.org%2Fes%2Fapps%2Fcyberlauncher%2F&text=CyberLauncher%3A%20herramienta%20de%20escritorio%20gratuita%20y%20de%20c%C3%B3digo%20abierto%20para%20Windows"><img src="https://img.shields.io/badge/Compartir_en_Telegram-26A5E4?style=for-the-badge&logo=telegram&logoColor=white" alt="Compartir en Telegram" /></a>
  &nbsp;<a href="https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fcybergems.org%2Fes%2Fapps%2Fcyberlauncher%2F"><img src="https://img.shields.io/badge/Compartir_en_LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="Compartir en LinkedIn" /></a>
</p>

---

## 🔗 Ver también

Más aplicaciones gratuitas, de código abierto y con la privacidad primero de [**CyberGems**](https://github.com/CyberGems):

| App | Descripción |
|:---:|---|
| 🕐&nbsp;[**CyberClock**](https://github.com/CyberGems/CyberClock#readme) | Reloj de escritorio con analógico y digital, calendario, temporizador, cronómetro y módulo de relajación. |
| 📢&nbsp;[**CyberFeeds**](https://github.com/CyberGems/CyberFeeds#readme) | Lector RSS y Atom de alto rendimiento y local-first, creado para la velocidad, la privacidad y la lectura limpia. |
| 💻&nbsp;[**CyberManager**](https://github.com/CyberGems/CyberManager#readme) | Gestor de tareas ligero y de alto rendimiento, virtualizado y nativo de NT, una potente alternativa al Administrador de Tareas. |
| 📝&nbsp;[**CyberNotes**](https://github.com/CyberGems/CyberNotes#readme) | App de notas centrada en la privacidad con texto enriquecido, carpetas, pestañas y almacenamiento local protegido con bcrypt. |
| ⚡&nbsp;[**CyberPaste**](https://github.com/CyberGems/CyberPaste#readme) | Gestor de portapapeles con la privacidad primero para texto, código, imágenes, HTML y archivos. |
| 📸&nbsp;[**CyberSnap**](https://github.com/CyberGems/CyberSnap#readme) | Suite de captura y anotación de pantalla con herramientas vectoriales, OCR de alta velocidad, grabación de pantalla y selector de color. |
| ⭐&nbsp;[**CyberTray**](https://github.com/CyberGems/CyberTray#readme) | Lanzador de bandeja de alto rendimiento con hotspots, monitoreo de sistema, gestor de procesos y una estantería con búsqueda de apps, archivos y enlaces. |
| 💫&nbsp;[**CyberViewer**](https://github.com/CyberGems/CyberViewer#readme) | Visor y editor de imágenes completo diseñado para usuarios casuales y avanzados. |
| 🛡️&nbsp;[**CyberWall**](https://github.com/CyberGems/CyberWall#readme) | Cortafuegos de Windows fácil de usar con reglas por aplicación en tiempo real gracias al motor kernel WFP. |

➡️ **[Todas las aplicaciones en cybergems.org](https://cybergems.org/es/)**
