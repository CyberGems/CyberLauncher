<p align="center">
  <img src="https://raw.githubusercontent.com/CyberGems/CyberLauncher/main/public/icon.png" width="120" alt="CyberLauncher">
</p>

## 📋 CyberLauncher {{VERSION}}: Release Notes

### 🚀 What's new in this release

<!-- IMPORTANT FOR AGENTS & MAINTAINERS: Always rewrite this entire section and highlights with the ACTUAL release notes for this specific new version before tagging. NEVER leave or copy previous version notes! Use 25-45 words for the summary, lead with user-facing changes, and do not repeat the app name or version. Keep the Spanish mirror inside the details block in sync: translate the summary and rewrite the highlights. -->
<!-- COVERAGE: list every commit since the previous tag before drafting. Give every user-facing change at least one highlight and group related commits into one. Skip internal refactors, CI, tests and dependency bumps with no visible effect; keep small visible fixes such as copy, tooltips, shortcuts, themes, icons, spacing, stability and perceptible performance. Review the draft if 15+ user-facing commits produce fewer than 6 highlights, or 40+ total commits fewer than 8. Patch releases may have 1-3 highlights or a plain maintenance-only note. -->
<!-- LENGTH: GitHub cuts release bodies around 10,000 characters on the releases list page and can split a link or table there, so keep this rendered body under 9,700 characters. `node .github/scripts/validate-release-summary.mjs` enforces it. -->
<!-- changelog-summary:start -->
Three surface themes and customizable accent tints reshape the interface, while CyberBot follows the active theme and remembers its visibility. Narrow windows, keyboard focus, settings search, tray flyouts and launch history behave more predictably, with wider test coverage and refreshed bilingual docs.
<!-- changelog-summary:end -->

---

### ✨ Key Features & Highlights

**New features**

- 🎨 **Three surface themes.** Choose Default, Gray or Light in Appearance; the choice follows the main window, the tray menu and the pin tip windows. Light adds pale preset backgrounds, gradients for legacy solid backgrounds, and readable tinted text and CyberBot artwork.
- 🪙 **Customizable accent tints.** Recolor the interface with accent tints that work in every surface theme, with preview cards in Appearance. The wordmark stays cyan; teal becomes coral.

**Improvements**

- 🤖 **CyberBot follows the theme and remembers its state.** The floating assistant keeps its visibility across restarts, the tray item is a persisted toggle that leaves the menu open, and its bubble folds after a launch. Its shell matches the active surface, with a sky-blue chest equalizer and fixed Light gradients.
- 🪟 **Usable narrow windows.** Settings navigation becomes a tab bar, indexer cards and pickers stack in one column, side rails collapse, the main grid no longer overflows, the footer date yields and the onboarding dialog scrolls.
- ♿ **Keyboard and accessibility pass.** Launcher controls gain visible focus and accessible names, icon-only buttons are labeled, palette and CyberBot inputs describe their active options, a shared focus trap keeps Tab inside dialogs, text reaches an 11px floor with stronger contrast, and reduced motion is honored in CSS, library animation and the terminal.
- 🔎 **Faster settings search.** Search moved to the sidebar for more room; Enter jumps to the first matching tab.
- 🔔 **Clearer tray and update details.** Tray flyouts open aligned with their row, the update notice shows every highlight, the titlebar tooltip names the pending version, and Store import reads as installed apps.

**Fixes**

- 🐛 **Correct behavior after changes.** Launch history names follow language changes, the terminal stays open when the launcher is restored, and stale hook closures in timers and shortcut listeners were fixed.

**Security**

- 🛡️ **Safer dependencies and builds.** semver 7.x clears GHSA-rfgr-cjwv-66j6, the npm minor and patch group was updated, the licence check runs on pushes and pull requests, the main process was hardened and the hook guard runs before release builds; end-to-end coverage adds Spanish and packaged builds and settings persistence.

**Documentation**

- 📚 **Refreshed documentation and captures.** The README documents the three surfaces and the SPDX license name, the obsolete CyberTray vault claim was removed, the release notes footer links donations, new WebP captures cover the main views, and the layout audit queues four locales for review.

<details>
<summary><b>🇪🇸 Ver notas de la versión en Español</b></summary>

### 🚀 Novedades de esta versión

Tres superficies y tintes de acento personalizables renuevan la interfaz, mientras CyberBot sigue el tema activo y recuerda su visibilidad. Las ventanas estrechas, el foco de teclado, la búsqueda de ajustes, los menús de la bandeja y el historial se comportan mejor, con más cobertura de pruebas y documentación bilingüe renovada.

---

### ✨ Novedades destacadas

**Funciones nuevas**

- 🎨 **Tres superficies.** Elige Default, Gray o Light en Apariencia; la elección acompaña a la ventana principal, el menú de la bandeja y las ventanas del tip de fijado. Light añade fondos predefinidos claros, los fondos sólidos pasan a degradados y el texto tintado y el arte de CyberBot siguen legibles.
- 🪙 **Tintes de acento personalizables.** Cambia el color de la interfaz con tintes que funcionan en todas las superficies, con tarjetas de vista previa en Apariencia. El logotipo sigue en cian; el teal pasa a coral.

**Mejoras**

- 🤖 **CyberBot sigue el tema y recuerda su estado.** El asistente flotante conserva su visibilidad entre reinicios, el elemento de la bandeja es un interruptor persistente que no cierra el menú y su burbuja se pliega tras un lanzamiento. Su carcasa sigue la superficie activa, con el ecualizador del pecho en azul cielo y degradados corregidos en Light.
- 🪟 **Ventanas estrechas utilizables.** La navegación de Ajustes pasa a pestañas, las tarjetas del indexador y los selectores se apilan en una columna, las barras laterales se pliegan, la cuadrícula principal no desborda, la fecha del pie cede espacio y el diálogo inicial se desplaza.
- ♿ **Repaso de teclado y accesibilidad.** Los controles del lanzador ganan foco visible y nombres accesibles, los botones de icono se etiquetan, los campos de la paleta y del prompt de CyberBot describen sus opciones, un foco compartido mantiene Tab dentro de los diálogos, el texto llega a 11px con más contraste y se respeta el movimiento reducido en CSS, animaciones de librería y la terminal.
- 🔎 **Búsqueda de ajustes más rápida.** El buscador pasó a la barra lateral con más espacio; Enter salta a la primera pestaña coincidente.
- 🔔 **Bandeja y actualizaciones más claras.** Los menús desplegables se abren alineados con su fila, el aviso de actualización muestra todos los destacados, el tooltip de la barra de título nombra la versión pendiente y la importación de la Store se describe como apps instaladas.

**Correcciones**

- 🐛 **Comportamiento correcto tras los cambios.** Los nombres del historial siguen los cambios de idioma, la terminal sigue abierta al restaurar el lanzador y se corrigieron cierres obsoletos de hooks en temporizadores y atajos.

**Seguridad**

- 🛡️ **Dependencias y compilaciones más seguras.** Se fuerza semver 7.x para resolver GHSA-rfgr-cjwv-66j6, se actualiza el grupo de versiones menores y parches de npm, la comprobación de licencias corre en pushes y pull requests, se endureció el proceso principal y el guard de hooks corre antes de una compilación de release; las pruebas de extremo a extremo añaden compilaciones en español y empaquetadas y persistencia de ajustes.

**Documentación**

- 📚 **Documentación y capturas renovadas.** El README documenta las tres superficies y el nombre SPDX de la licencia, se eliminó la mención obsoleta de la bóveda de CyberTray, el pie de las notas enlaza donaciones, hay capturas WebP nuevas de las vistas principales y la auditoría de diseño registra cuatro locales en cola para revisión.

### ℹ️ Antes de instalar

- **Windows:** esta versión no está firmada. Si SmartScreen avisa, elige **Más información › Ejecutar de todas formas**. Con Smart App Control activado, Windows bloquea programas sin firmar; consulta la [política de firma de código](https://github.com/CyberGems/.github/blob/main/CODE_SIGNING.md). Verifica el SHA256 de abajo.

</details>

---

### ℹ️ Before you install

- **Windows:** this release is not code-signed yet. If SmartScreen warns, choose **More info › Run anyway**. With Smart App Control on, Windows blocks unsigned programs; see the [code signing policy](https://github.com/CyberGems/.github/blob/main/CODE_SIGNING.md). Verify the SHA256.

---

### 📦 Downloads & Packages

> ⬇️ **Direct download:** click a file name to download it now.

| File | Description | Platform |
| :--- | :--- | :--- |
| **[`CyberLauncher-Setup-{{VERSION_NUM}}.exe`](https://github.com/CyberGems/CyberLauncher/releases/download/{{VERSION}}/CyberLauncher-Setup-{{VERSION_NUM}}.exe)** | 🚀 **Recommended Installer** (NSIS Setup) | Windows 10 / 11 (x64) |
| **[`CyberLauncher-Portable-{{VERSION_NUM}}.exe`](https://github.com/CyberGems/CyberLauncher/releases/download/{{VERSION}}/CyberLauncher-Portable-{{VERSION_NUM}}.exe)** | 💼 **Portable package** (run from any folder; settings stay beside it) | Windows 10 / 11 (x64) |

---

### 🔐 VirusTotal and SHA256

> 🇺🇸 🛡️ The report opens on VirusTotal and does not download anything. One or two antivirus providers may flag a safe file while the rest clear it; that is usually a false alarm. The software is threat-free and the [source code is public](https://github.com/CyberGems/CyberLauncher). Compare the SHA-256 below with your download.
> 🇪🇸 🛡️ El informe se abre en VirusTotal y no descarga nada. A veces uno o dos proveedores de antivirus marcan un archivo seguro mientras los demás lo dan por limpio; suele ser una falsa alarma. El software está libre de amenazas y el [código es público](https://github.com/CyberGems/CyberLauncher). Compara el SHA-256 de abajo con tu descarga.

**Installer**: [View VirusTotal report](https://www.virustotal.com/gui/file/{{INSTALLER_HASH}})

```text
{{INSTALLER_HASH}}
```

**Portable**: [View VirusTotal report](https://www.virustotal.com/gui/file/{{PORTABLE_HASH}})

```text
{{PORTABLE_HASH}}
```

Checksums are also in [SHA256SUMS.txt](https://github.com/CyberGems/CyberLauncher/releases/download/{{VERSION}}/SHA256SUMS.txt).

---

📜 **Changelog:** [CHANGELOG.md](https://github.com/CyberGems/CyberLauncher/blob/main/CHANGELOG.md).

*Crafted with precision by [CyberGems](https://cybergems.org) · 🇺🇸 Support the project: [Donate](https://cybergems.org/donate) · 🇪🇸 Apoya el proyecto: [Donar](https://cybergems.org/donate)*
