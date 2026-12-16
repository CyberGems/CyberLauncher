<p align="center">
  <img src="https://raw.githubusercontent.com/CyberGems/CyberLauncher/main/public/icon.png" width="120" alt="CyberLauncher">
</p>

## 📋 CyberLauncher {{VERSION}}: Release Notes

### 🚀 What's new in this release

<!-- IMPORTANT FOR AGENTS & MAINTAINERS: Always rewrite this entire section and highlights with the ACTUAL release notes for this specific new version before tagging. NEVER leave or copy previous version notes! Use 25-45 words for the summary, lead with user-facing changes, and do not repeat the app name or version. Keep the Spanish mirror inside the details block in sync: translate the summary and rewrite the highlights. -->
<!-- COVERAGE: list every commit since the previous tag before drafting. Give every user-facing change at least one highlight and group related commits into one. Skip internal refactors, CI, tests and dependency bumps with no visible effect; keep small visible fixes such as copy, tooltips, shortcuts, themes, icons, spacing, stability and perceptible performance. Review the draft if 15+ user-facing commits produce fewer than 6 highlights, or 40+ total commits fewer than 8. Patch releases may have 1-3 highlights or a plain maintenance-only note. -->
<!-- changelog-summary:start -->
Six languages now cover the interface, installer and native menus, with settings search in every catalog. Folder drops create shortcuts, a tray pinning guide appears after onboarding, and safer saves, clearer drive status and calmer CyberBot animations improve daily use.
<!-- changelog-summary:end -->

> **New to CyberLauncher?** A full-screen, keyboard-driven Windows launcher for organizing, searching, and opening apps, files, shortcuts, and console commands from a unified panel.

---

### ✨ Key Features & Highlights

- **Six-language interface.** Use the app in English, Spanish, German, French, Italian or Brazilian Portuguese. Renderer, native menus, alerts, auxiliary windows and the installer share one language registry, and system locale selection works across all of them.
- **Search settings in any language.** Find options by name or description from every shipped catalog, with a shorter panel title and translated help text.
- **Drop folders to create shortcuts.** Drag a folder onto the launcher to add it as a shortcut instead of rejecting it, with the same behavior in the tray and drop target.
- **Guided tray pinning.** An animated tip shows how to pin the launcher beside the taskbar after onboarding, with matched sizes, a labeled close button and the real `Alt+P` binding.
- **Cleaner tray and CyberBot.** Remove redundant flyout submenu titles, keep the right CyberGems branding, slow CyberBot expressions and give it longer rests between idle animations.
- **Clock and layout fixes.** Keep the optional header clock from shifting nearby controls, preserve explicit category renames, shorten All labels and make `Alt+B` toggle the left sidebar reliably.
- **Clearer shortcut and drive status.** Keep shortcut data when UWP icon packages are missing, show partial drive coverage in the Storage HUD and share indexer defaults between the app and its settings.
- **Update and About details.** See an up-to-date status in About styled like the rest of the suite and read the installed version in the update notice header.
- **More reliable saves and packaging.** Serialize configuration writes and retry transient replacement failures. Squirrel cleanup uses native canonical paths, and tar, ASAR and proxy dependencies were updated after a security audit.
- **Refreshed bilingual docs.** Add new screenshots and a featured desktop preview, translation contribution guidance, privacy and AI disclosures, and an updated donation section.

<details>
<summary><b>🇪🇸 Ver notas de la versión en Español</b></summary>

### 🚀 Novedades de esta versión

Seis idiomas cubren ahora la interfaz, el instalador y los menús nativos, con búsqueda de ajustes en todos los catálogos. Soltar carpetas crea accesos, aparece una guía de fijado en la bandeja tras la configuración inicial, y los guardados más seguros, el estado de unidades y un CyberBot más calmado mejoran el uso diario.

> **¿Nuevo en CyberLauncher?** Un lanzador para Windows a pantalla completa y guiado por teclado para organizar, buscar y abrir apps, archivos, accesos directos y comandos desde un panel unificado.

---

### ✨ Novedades destacadas

- **Interfaz en seis idiomas.** Usa la app en inglés, español, alemán, francés, italiano o portugués de Brasil. La interfaz, los menús nativos, los avisos, las ventanas auxiliares y el instalador comparten un único registro de idiomas, y la selección del sistema funciona en todos.
- **Busca ajustes en cualquier idioma.** Encuentra opciones por nombre o descripción en todos los catálogos, con un título de panel más corto y textos de ayuda traducidos.
- **Suelta carpetas para crear accesos.** Arrastra una carpeta al lanzador para añadirla como acceso en lugar de rechazarla, con el mismo comportamiento en la bandeja y en el destino de arrastre.
- **Guía de fijado en la bandeja.** Un tip animado muestra cómo fijar el lanzador junto a la barra de tareas tras la configuración inicial, con tamaños uniformes, un botón de cierre etiquetado y el atajo real `Alt+P`.
- **Bandeja y CyberBot más limpios.** Se eliminan títulos redundantes en los submenús desplegables, se conserva la marca correcta de CyberGems, se ralentizan las expresiones de CyberBot y se alarga su descanso entre animaciones.
- **Reloj y ajustes de diseño.** El reloj opcional de la cabecera deja de desplazar los controles vecinos, se conservan los renombres explícitos de categorías, se acortan las etiquetas de Todo y `Alt+B` alterna la barra lateral izquierda de forma fiable.
- **Estado más claro de accesos y unidades.** Se conservan los datos de accesos cuando faltan paquetes de íconos UWP, se muestra la cobertura parcial de unidades en el HUD de Almacenamiento y se comparten los valores de indexación entre la app y sus ajustes.
- **Detalles de actualización y Acerca de.** Acerca de muestra un estado al día con el estilo del resto de la suite, y el aviso de actualización indica la versión instalada.
- **Guardados y empaquetado más fiables.** Se serializan las escrituras de configuración y se reintentan fallos temporales de reemplazo. La limpieza de Squirrel usa rutas canónicas nativas, y las dependencias tar, ASAR y proxy se actualizaron tras una auditoría de seguridad.
- **Documentación bilingüe renovada.** Se añaden capturas nuevas y una vista previa destacada de escritorio, guías para contribuir traducciones, avisos de privacidad e IA y una sección de donaciones actualizada.

### ℹ️ Antes de instalar

- **Windows:** esta versión aún no está firmada digitalmente. SmartScreen puede avisar antes de ejecutarla: **Más información › Ejecutar de todas formas**. Cuando Smart App Control está activado, Windows rechaza programas sin firmar; consulta la [política de firma de código](https://github.com/CyberGems/.github/blob/main/CODE_SIGNING.md). Verifica la descarga con los checksums SHA256 que aparecen más abajo.

</details>

---

### ℹ️ Before you install

- **Windows:** this release is not code-signed yet. SmartScreen may ask before it runs: **More info › Run anyway**. Where Smart App Control is on, Windows refuses unsigned programs; see the [code signing policy](https://github.com/CyberGems/.github/blob/main/CODE_SIGNING.md). Verify the download with the SHA256 checksums below.

---

### 📦 Downloads & Packages

> ⬇️ **Direct download:** click a file name to download it now. Same files as in **Assets** at the bottom of this page.

| File | Description | Platform |
| :--- | :--- | :--- |
| **[`CyberLauncher-Setup-{{VERSION_NUM}}.exe`](https://github.com/CyberGems/CyberLauncher/releases/download/{{VERSION}}/CyberLauncher-Setup-{{VERSION_NUM}}.exe)** | 🚀 **Recommended Installer** (NSIS Setup with Start Menu & Desktop shortcuts) | Windows 10 / 11 (x64) |
| **[`CyberLauncher-Portable-{{VERSION_NUM}}.exe`](https://github.com/CyberGems/CyberLauncher/releases/download/{{VERSION}}/CyberLauncher-Portable-{{VERSION_NUM}}.exe)** | 💼 **Portable package** (run from any folder, with settings stored beside it) | Windows 10 / 11 (x64) |

---

### 🔐 VirusTotal and SHA256

> 🇺🇸 🛡️ The report opens on VirusTotal and does not download anything. Sometimes one or two antivirus providers flag a safe file while the rest clear it; that is usually a false alarm. Our software is threat-free and the [source code is public](https://github.com/CyberGems/CyberLauncher), so anyone can check it. Compare the SHA-256 below with your download and use only the links on this page.
> 🇪🇸 🛡️ El informe se abre en VirusTotal y no descarga nada. A veces uno o dos proveedores de antivirus marcan un archivo seguro como amenaza, mientras los demás lo dan por limpio; suele ser una falsa alarma. Nuestro software está libre de amenazas y el [código es público](https://github.com/CyberGems/CyberLauncher), cualquiera puede comprobarlo. Compara el SHA-256 de abajo con tu descarga y usa solo los enlaces de esta página.

**Installer**: [View VirusTotal report](https://www.virustotal.com/gui/file/{{INSTALLER_HASH}})

```text
{{INSTALLER_HASH}}
```

**Portable**: [View VirusTotal report](https://www.virustotal.com/gui/file/{{PORTABLE_HASH}})

```text
{{PORTABLE_HASH}}
```

The checksums are also available as a downloadable [SHA256SUMS.txt](https://github.com/CyberGems/CyberLauncher/releases/download/{{VERSION}}/SHA256SUMS.txt).

---

📜 **Full changelog:** browse every version in [CHANGELOG.md](https://github.com/CyberGems/CyberLauncher/blob/main/CHANGELOG.md).

*Crafted with precision by [CyberGems](https://cybergems.org) · 🇺🇸 Support the project: [Donate](https://cybergems.org/donate) · 🇪🇸 Apoya el proyecto: [Donar](https://cybergems.org/donate)*
