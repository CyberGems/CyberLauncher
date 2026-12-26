<p align="center">
  <img src="https://raw.githubusercontent.com/CyberGems/CyberLauncher/main/public/icon.png" width="120" alt="CyberLauncher">
</p>

## 📋 CyberLauncher {{VERSION}}: Release Notes

### 🚀 What's new in this release

<!-- IMPORTANT FOR AGENTS & MAINTAINERS: Always rewrite this entire section and highlights with the ACTUAL release notes for this specific new version before tagging. NEVER leave or copy previous version notes! Use 25-45 words for the summary, lead with user-facing changes, and do not repeat the app name or version. Keep the Spanish mirror inside the details block in sync: translate the summary and rewrite the highlights. -->
<!-- COVERAGE: list every commit since the previous tag before drafting. Give every user-facing change at least one highlight and group related commits into one. Skip internal refactors, CI, tests and dependency bumps with no visible effect; keep small visible fixes such as copy, tooltips, shortcuts, themes, icons, spacing, stability and perceptible performance. Review the draft if 15+ user-facing commits produce fewer than 6 highlights, or 40+ total commits fewer than 8. Patch releases may have 1-3 highlights or a plain maintenance-only note. -->
<!-- changelog-summary:start -->
Three surface themes and customizable accent tints reshape the interface, while CyberBot follows the active theme and remembers its visibility. Narrow windows, keyboard focus, settings search, tray flyouts and launch history behave more predictably, with wider test coverage and refreshed bilingual docs.
<!-- changelog-summary:end -->

> **New to CyberLauncher?** A full-screen, keyboard-driven Windows launcher for organizing, searching, and opening apps, files, shortcuts, and console commands from a unified panel.

---

### ✨ Key Features & Highlights

**New features**

- 🎨 **Three surface themes.** Choose Default, Gray or Light in Appearance, and the selection follows the main window, the tray menu and the pin tip windows. Light adds pale versions of the preset backgrounds, legacy solid backgrounds migrate to gradients, and tinted text, toggle knobs and CyberBot artwork stay readable on the light surface.
- 🪙 **Customizable accent tints.** Recolor the interface with accent tints that work in every surface theme, with preview cards in Appearance. The wordmark keeps its cyan identity, and the near-duplicate teal option became a distinct coral.

**Improvements**

- 🤖 **CyberBot follows the theme and remembers its state.** The floating assistant keeps its visibility across restarts, the tray item is now a persisted enable toggle that leaves the menu open, and its bubble folds after a launch instead of closing. Its shell matches the active surface, with a sky-blue chest equalizer and corrected gradients under Light.
- 🪟 **Usable narrow windows.** Settings navigation becomes a tab bar, indexer cards and pickers stack in one column, padding tightens, the side rails collapse, the main grid can no longer overflow, the footer date yields space, and the onboarding dialog scrolls inside short windows.
- ♿ **Keyboard and accessibility pass.** Launcher controls gain visible focus and explicit accessible names, icon-only buttons are labeled, palette and CyberBot prompt inputs describe their active options, a shared focus trap keeps Tab inside open dialogs and restores focus around search autofocus, text reaches an 11px floor with stronger secondary contrast, and reduced motion is honored in CSS, library animation and the terminal.
- 🔎 **Faster settings search.** Search moved to the sidebar with more room to read results, and Enter jumps to the first matching tab.
- 🔔 **Clearer tray and update details.** Tray flyouts open aligned with the row that opened them, the update notice shows every release highlight, the titlebar tooltip names the pending version, and Store import is described as installed apps.

**Fixes**

- 🐛 **Correct behavior after changes.** Launch history names are re-localized when the language changes, the terminal stays open when the launcher is restored, and stale hook closures in timers and shortcut listeners were fixed.

**Security**

- 🛡️ **Safer dependencies and builds.** semver 7.x is overridden to clear GHSA-rfgr-cjwv-66j6, the npm minor and patch group was updated, the licence check runs on pushes and pull requests, the main process was hardened, and the hook guard runs before a release build. End-to-end coverage now exercises Spanish and packaged builds, the terminal, settings persistence, surface tokens and legacy config migration.

**Documentation**

- 📚 **Refreshed documentation and captures.** The README documents the three surfaces and the SPDX license name, the obsolete CyberTray vault claim was removed, the release notes footer links donations, new WebP captures cover settings, onboarding, the floating companion, the tray menu and the preset picker, and the six-language layout audit was recorded with four locales queued for native review.

<details>
<summary><b>🇪🇸 Ver notas de la versión en Español</b></summary>

### 🚀 Novedades de esta versión

Tres superficies y tintes de acento personalizables renuevan la interfaz, mientras CyberBot sigue el tema activo y recuerda su visibilidad. Las ventanas estrechas, el foco de teclado, la búsqueda de ajustes, los menús de la bandeja y el historial se comportan mejor, con más cobertura de pruebas y documentación bilingüe renovada.

> **¿Nuevo en CyberLauncher?** Un lanzador para Windows a pantalla completa y guiado por teclado para organizar, buscar y abrir apps, archivos, accesos directos y comandos desde un panel unificado.

---

### ✨ Novedades destacadas

**Funciones nuevas**

- 🎨 **Tres superficies.** Elige Default, Gray o Light en Apariencia, y la selección acompaña a la ventana principal, el menú de la bandeja y las ventanas del tip de fijado. Light añade versiones claras de los fondos predefinidos, los fondos sólidos antiguos migran a degradados, y el texto tintado, los interruptores y el arte de CyberBot siguen legibles sobre la superficie clara.
- 🪙 **Tintes de acento personalizables.** Cambia el color de la interfaz con tintes que funcionan en todas las superficies, con tarjetas de vista previa en Apariencia. El logotipo conserva su identidad cian, y la opción teal casi idéntica pasó a ser un coral distinto.

**Mejoras**

- 🤖 **CyberBot sigue el tema y recuerda su estado.** El asistente flotante conserva su visibilidad entre reinicios, el elemento de la bandeja ahora es un interruptor persistente que no cierra el menú, y su burbuja se pliega tras un lanzamiento en lugar de cerrarse. Su carcasa coincide con la superficie activa, con el ecualizador del pecho en azul cielo y degradados corregidos en Light.
- 🪟 **Ventanas estrechas utilizables.** La navegación de Ajustes pasa a pestañas, las tarjetas del indexador y los selectores se apilan en una columna, el espaciado se ajusta, las barras laterales se pliegan, la cuadrícula principal ya no desborda, la fecha del pie cede espacio y el diálogo inicial se desplaza en ventanas cortas.
- ♿ **Repaso de teclado y accesibilidad.** Los controles del lanzador ganan foco visible y nombres accesibles explícitos, los botones de solo ícono se etiquetan, los campos de la paleta y del prompt de CyberBot describen sus opciones activas, un foco compartido mantiene Tab dentro de los diálogos abiertos y restaura el foco tras el autofoco del buscador, el texto llega a un mínimo de 11px con más contraste secundario, y se respeta el movimiento reducido en CSS, animaciones de librería y la terminal.
- 🔎 **Búsqueda de ajustes más rápida.** El buscador pasó a la barra lateral con más espacio para leer resultados, y Enter salta a la primera pestaña coincidente.
- 🔔 **Bandeja y actualizaciones más claras.** Los menús desplegables se abren alineados con la fila que los abrió, el aviso de actualización muestra todos los destacados, el tooltip de la barra de título nombra la versión pendiente, y la importación de la Store se describe como apps instaladas.

**Correcciones**

- 🐛 **Comportamiento correcto tras los cambios.** Los nombres del historial se vuelven a traducir al cambiar de idioma, la terminal sigue abierta al restaurar el lanzador, y se corrigieron cierres obsoletos de hooks en temporizadores y atajos.

**Seguridad**

- 🛡️ **Dependencias y compilaciones más seguras.** Se fuerza semver 7.x para resolver GHSA-rfgr-cjwv-66j6, se actualiza el grupo de versiones menores y parches de npm, la comprobación de licencias corre en pushes y pull requests, se endureció el proceso principal y el guard de hooks corre antes de una compilación de release. Las pruebas de extremo a extremo cubren ahora compilaciones en español y empaquetadas, la terminal, la persistencia de ajustes, los tokens de superficie y la migración de configuración antigua.

**Documentación**

- 📚 **Documentación y capturas renovadas.** El README documenta las tres superficies y el nombre SPDX de la licencia, se eliminó la mención obsoleta de la bóveda de CyberTray, el pie de las notas enlaza donaciones, hay capturas WebP nuevas de Ajustes, el asistente flotante, el menú de la bandeja y el selector de fondos, y se registró la auditoría de diseño en seis idiomas con cuatro locales en cola para revisión nativa.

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
