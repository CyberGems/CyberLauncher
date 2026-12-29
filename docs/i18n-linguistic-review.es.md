[English](i18n-linguistic-review.md)

# Preparación de la revisión lingüística

Este documento prepara la revisión editorial y la entrega a revisores; no acredita aprobación de hablantes nativos. No cambia catálogos ni código de ejecución. Los cuatro catálogos siguen sin revisión nativa, incluidas las entradas no seleccionadas aquí. La revisión visual de los seis idiomas sigue pendiente.

Fecha de preparación: 2026-12-04. Los recuentos, hashes y citas de este documento son una instantánea en el momento de esta auditoría; no son el estado actual de los catálogos. Desde el commit de partida los catálogos han cambiado, así que vuelve a leer `shared/i18n/locales/*.json` antes de actuar sobre una entrada.

## Alcance y punto de partida

Base Git: `d2814399df1df25ac2546f57e11ae4364928d829`.

La selección contiene 24 dudas específicas (seis por idioma) y seis comprobaciones compartidas. Es una selección por riesgo y contexto, no una lectura exhaustiva de las 4.792 entradas de destino. Las citas se extraen de los catálogos del punto de partida; una modificación posterior exige volver a contrastarlas.

| Idioma / código | Formato regional | Claves | SHA-256 del catálogo |
| --- | --- | --- | --- |
| Alemán / `de` | `de-DE` | 1198 | `9573966b29d7b1312f136816518782017a83a14a6568fae31712667adeeb489b` |
| Francés / `fr` | `fr-FR` | 1198 | `33aefeb2249f03e81ba4040c1f9fa068a21ec5e918e0ed345486e88669b55124` |
| Italiano / `it` | `it-IT` | 1198 | `c2ed7f129662d3e97303f65ef329d495ecdbf9c167a4562870ac47ed08d7307e` |
| Portugués (Brasil) / `pt` | `pt-BR` | 1198 | `acdfe5c1c6bdf67bfcf1cb2ad1a4f4b3a873cc3c6ed9e4804c0d463e957301e3` |

La fuente es `shared/i18n/locales/en.json`; los destinos son los JSON del mismo directorio. `shared/i18n/languages.json` sigue siendo el registro único. El código `pt` corresponde a `pt-BR`, no al portugués europeo.

## Prioridades y responsables

- **P1:** posible confusión de acción, pérdida de significado o gramática dependiente del número. El mantenedor confirma la intención; la persona nativa propone y valida el texto.
- **P2:** naturalidad, tratamiento, género, terminología o convenciones regionales. La persona nativa valida; el mantenedor decide las convenciones compartidas del producto.
- **P3:** texto de herramientas de revisión; atender después de los flujos de usuario.
- **Estado inicial:** todos los casos están en «Duda planteada». No hay revisores asignados ni propuestas aprobadas. Una observación no equivale a un defecto confirmado ni autoriza una sustitución masiva.

## Cola de revisión por idioma

### Alemán

#### DE-01 (P1)

Contexto: `src/App.tsx, formatRelativeTime`.

- `hud_history_days_ago`, EN: {days}d ago
- `hud_history_days_ago`, `de`: vor {days} Tagen

Entre 24 y 47 horas transcurridas, el código pasa days=1 y produce «vor 1 Tagen». Pedir una estrategia correcta de singular y plural. Puede requerir código con plurales o una abreviatura independiente del número; no corregir solo el texto plural.

#### DE-02 (P1)

Contexto: `src/components/AppConfirmModals.tsx, backup restore confirmation`.

- `backup_auto_confirm_restore_desc`, EN: Are you sure you want to restore "{file}"? Current shortcuts, categories, and settings will be replaced with those from this backup.
- `backup_auto_confirm_restore_desc`, `de`: „{file}“ wirklich wiederherstellen? Aktuelle Verknüpfungen, Kategorien und Einstellungen werden ersetzt.

A diferencia del inglés, la frase alemana omite «por los de este respaldo». ¿Explica que se sustituye la configuración por la del respaldo seleccionado, sin sugerir borrado o valores de fábrica? Solicitar claridad sobre el origen del reemplazo sin debilitar la advertencia.

#### DE-03 (P1)

Contexto: `src/App.tsx, system health settings`.

- `sys_alerts_disk_enabled`, EN: Low system disk space alert
- `sys_alerts_disk_enabled`, `de`: Warnung bei wenig Systemspeicherplatz
- `sys_alerts_disk_desc`, EN: Automatically alerts when free space drops below 20 GB, 10 GB, 5 GB, and 1 GB on the system drive.
- `sys_alerts_disk_desc`, `de`: Warnt automatisch bei weniger als 20 GB, 10 GB, 5 GB und 1 GB freiem Platz auf dem Systemlaufwerk.

¿Puede interpretarse «Systemspeicherplatz» como memoria del sistema en lugar de espacio libre en disco? Acordar un término para la unidad del sistema que se distinga de Arbeitsspeicher/RAM y coincida con la descripción de los umbrales.

#### DE-04 (P2)

Contexto: `src/App.tsx, scheduler HUD history`.

- `hud_clock_history`, EN: RECENT HISTORY
- `hud_clock_history`, `de`: LETZTER VERLAUF
- `hud_clock_history_empty`, EN: No recent scheduled tasks
- `hud_clock_history_empty`, `de`: Keine kürzlich geplanten Aufgaben

¿Describe «LETZTER VERLAUF» de forma natural el historial reciente de tareas programadas? Confirmar que comunica entradas recientes y no el último historial. Revisar el encabezado junto a su estado vacío.

#### DE-05 (P1)

Contexto: `public/tray/tray-pin-tip.js, close-button aria-label`.

- `native_pin_dismiss`, EN: Dismiss
- `native_pin_dismiss`, `de`: Verwerfen

«Verwerfen» es el nombre accesible del botón que cierra el aviso de anclaje. ¿Puede sugerir que se descartan cambios o datos? Validar un nombre de cerrar/ocultar que describa la acción sin sugerir pérdida de datos.

#### DE-06 (P2)

Contexto: `src/components/OnboardingModal.tsx and src/components/companion/cyberBotPhrases.ts`.

- `onboarding_name_label`, EN: How would you like CyberBot Assistant to call you?
- `onboarding_name_label`, `de`: Wie soll der CyberBot-Assistent Sie nennen?
- `cyberbot_greeting_morning_2`, EN: The desktop is ready. You set the direction.
- `cyberbot_greeting_morning_2`, `de`: Der Desktop ist bereit. Sie geben die Richtung vor.
- `cyberbot_chat_click_3`, EN: If you need space, you can drag me somewhere else.
- `cyberbot_chat_click_3`, `de`: Wenn Sie Platz brauchen, ziehen Sie mich einfach woanders hin.

La interfaz y el compañero tratan al usuario de Sie/Ihr. Consultar si ese registro encaja con el producto y el compañero cercano, y registrar una política coherente antes de reescribir familias. El tratamiento formal no es por sí mismo un error.

### Francés

#### FR-01 (P1)

Contexto: `src/App.tsx, formatRelativeTime`.

- `hud_history_days_ago`, EN: {days}d ago
- `hud_history_days_ago`, `fr`: il y a {days} jours

El caso de un día muestra «il y a 1 jours». Solicitar singular/plural o una forma independiente del número y coordinar un cambio de código si hacen falta claves distintas. Comprobar expresamente 1 y 2.

#### FR-02 (P2)

Contexto: `src/components/companion/cyberBotPhrases.ts, afternoon greeting family`.

- `cyberbot_greeting_afternoon`, EN: Good afternoon. Ready for the next task?
- `cyberbot_greeting_afternoon`, `fr`: Bon après-midi. Prêt pour la prochaine tâche ?
- `cyberbot_greeting_afternoon_named`, EN: Good afternoon, {userName}. Ready for the next task?
- `cyberbot_greeting_afternoon_named`, `fr`: Bon après-midi, {userName}. Prêt pour la prochaine tâche ?

«Prêt» se dirige al usuario con concordancia masculina, pero el nombre es libre y no se recoge género. Solicitar una pregunta neutra natural y alinear las variantes con y sin nombre. No inferir género a partir del nombre.

#### FR-03 (P2)

Contexto: `src/components/companion/cyberBotPhrases.ts, afternoon greetings`.

- `cyberbot_greeting_afternoon`, EN: Good afternoon. Ready for the next task?
- `cyberbot_greeting_afternoon`, `fr`: Bon après-midi. Prêt pour la prochaine tâche ?
- `cyberbot_greeting_afternoon_3`, EN: Good afternoon. There's still room for a good idea.
- `cyberbot_greeting_afternoon_3`, `fr`: Bon après-midi. Il reste de la place pour une bonne idée.

¿Resulta natural «Bon après-midi» como saludo de apertura en este contexto, y no como deseo o despedida? Pedir a una persona francófona de Francia que elija el saludo conservando el tono cercano y la distinción horaria.

#### FR-04 (P2)

Contexto: `src/App.tsx, disk-space threshold help`.

- `sys_alerts_disk_desc`, EN: Automatically alerts when free space drops below 20 GB, 10 GB, 5 GB, and 1 GB on the system drive.
- `sys_alerts_disk_desc`, `fr`: Alerte automatiquement sous 20 GB, 10 GB, 5 GB et 1 GB libres sur le lecteur système.

Decidir si la interfaz francesa debe usar GB o Go y cómo separar número y unidad. Coordinarlo con los valores formateados reales; la revisión de idioma no debe cambiar umbrales en bytes ni convertir unidades por su cuenta.

#### FR-05 (P2)

Contexto: `src/components/companion/cyberBotPhrases.ts, companion reaction`.

- `cyberbot_reaction_cape`, EN: No tricks: shortcuts and notices when they matter.
- `cyberbot_reaction_cape`, `fr`: Pas de tours : des raccourcis et des alertes quand il le faut.

¿Transmite «Pas de tours» de forma natural la idea tranquilizadora de «No tricks», o suena literal/ambiguo? Solicitar un equivalente idiomático sobrio sin añadir promesas de capacidades.

#### FR-06 (P1)

Contexto: `src/App.tsx and src/components/companion/CyberBotPrompt.tsx, quiet-hours controls`.

- `cyberbot_quiet_hours_title`, EN: Quiet hours
- `cyberbot_quiet_hours_title`, `fr`: Heures calmes
- `cyberbot_quiet_hours_desc`, EN: Critical alerts and scheduled-task countdowns remain active. Status notices, greetings, and tips stay silent.
- `cyberbot_quiet_hours_desc`, `fr`: Les alertes critiques et comptes à rebours restent actifs. Les avis d’état, salutations et conseils restent silencieux.
- `cyberbot_prompt_action_quiet_disable_short`, EN: Enable Sound
- `cyberbot_prompt_action_quiet_disable_short`, `fr`: Activer le son

Validar «Heures calmes» como nombre de ajuste y compararlo con «mode silencieux». «Activer le son» corresponde a desactivar el filtro de horario silencioso, no a un ajuste de volumen. El mantenedor debe aclarar primero la acción y después una persona nativa debe elegir un texto fiel.

### Italiano

#### IT-01 (P1)

Contexto: `src/App.tsx, formatRelativeTime`.

- `hud_history_days_ago`, EN: {days}d ago
- `hud_history_days_ago`, `it`: {days} giorni fa

El caso de un día produce «1 giorni fa». Solicitar singular/plural o una abreviatura neutra y coordinar el cambio de selección de claves que corresponda. Un cambio aislado de traducción no distingue los valores en el código actual.

#### IT-02 (P1)

Contexto: `src/App.tsx, floating CyberBot settings`.

- `general_cyberbot_shortcut`, EN: FLOATING CYBERBOT SHORTCUT
- `general_cyberbot_shortcut`, `it`: SCORCIATOIA CYBERBOT MOBILE
- `general_cyberbot_shortcut_desc`, EN: Choose the keys that open or hide floating search from any window. The default is Alt+Shift+B.
- `general_cyberbot_shortcut_desc`, `it`: Scegli i tasti per aprire o nascondere la ricerca mobile da qualsiasi finestra. Predefinito: Alt+Shift+B.

«CyberBot mobile» y «ricerca mobile» describen una ventana flotante de escritorio. ¿Puede «mobile» sugerir una función para teléfonos o solo movimiento? Solicitar un término que comunique ventana flotante y revisar toda la familia de esta función.

#### IT-03 (P2)

Contexto: `src/App.tsx, edit drawer and context menu`.

- `app_pin_taskbar_title`, EN: Pin to taskbar
- `app_pin_taskbar_title`, `it`: Fissa alla barra delle attività
- `ctx_pin_bar_short`, EN: Pin to Taskbar
- `ctx_pin_bar_short`, `it`: Fissa nella barra delle applicazioni

El concepto de barra de tareas alterna entre «barra delle attività» y «barra delle applicazioni». Acordar un término de glosario y distinguir la barra inferior de CyberLauncher de la barra de Windows. Estos ejemplos no prueban que una de las variantes sea incorrecta.

#### IT-04 (P2)

Contexto: `src/components/companion/cyberBotPhrases.ts, afternoon greeting family`.

- `cyberbot_greeting_afternoon`, EN: Good afternoon. Ready for the next task?
- `cyberbot_greeting_afternoon`, `it`: Buon pomeriggio. Pronto per la prossima attività?
- `cyberbot_greeting_afternoon_named`, EN: Good afternoon, {userName}. Ready for the next task?
- `cyberbot_greeting_afternoon_named`, `it`: Buon pomeriggio, {userName}. Pronto per la prossima attività?

«Pronto» presupone concordancia masculina para el usuario. Solicitar una frase neutra natural para nombres libres y revisar las variantes con y sin nombre sin inferir género.

#### IT-05 (P2)

Contexto: `src/App.tsx, execution-history HUD`.

Las claves del estado vacío y de quitar elemento del historial de ejecución revisadas aquí eran entradas heredadas sin uso y se han eliminado de todos los catálogos. Este punto de redacción queda cerrado.

#### IT-06 (P1)

Contexto: `src/components/companion/CyberBotPrompt.tsx and src/App.tsx, always-on-top pin`.

- `cyberbot_prompt_action_pin_on`, EN: Pin Window (Always on Top)
- `cyberbot_prompt_action_pin_on`, `it`: Blocca finestra (sempre in primo piano)
- `cyberbot_pin_blur`, EN: PIN is still on: CyberLauncher will stay in front. Use the PIN button to unpin it.
- `cyberbot_pin_blur`, `it`: Il blocco è attivo: CyberLauncher resta in primo piano. Usa il pulsante per sbloccarlo.
- `tooltip_pin_on`, EN: Pin window (Keep on top)
- `tooltip_pin_on`, `it`: Fissa la finestra (Sempre in primo piano)

«Blocca/Sblocca» y «Fissa» se refieren al mismo control de mantener delante. ¿Puede «blocca» sugerir bloquear la ventana o el PC? Acordar términos de anclar/desanclar que mantengan explícito el primer plano y se distingan de la acción de energía «Blocca».

### Portugués (Brasil)

#### PT-01 (P1)

Contexto: `src/App.tsx, formatRelativeTime`.

- `hud_history_days_ago`, EN: {days}d ago
- `hud_history_days_ago`, `pt`: há {days} dias

El caso de un día muestra «há 1 dias». Pedir singular/plural o una forma independiente del número a una persona de portugués de Brasil y coordinar la selección de claves en lugar de cambiar solo el texto plural.

#### PT-02 (P1)

Contexto: `src/App.tsx and src/components/companion/cyberBotBehavior.ts, app launches and history`.

- `ctx_schedule_launch`, EN: Schedule launch
- `ctx_schedule_launch`, `pt`: Agendar inicialização
- `cyberbot_marquee_launches_today`, EN: LAUNCHES TODAY // {count}
- `cyberbot_marquee_launches_today`, `pt`: INICIALIZAÇÕES HOJE // {count}
- `hud_history_empty_title`, EN: No recent launches
- `hud_history_empty_title`, `pt`: Nenhuma inicialização recente

«Inicialização» se usa para abrir accesos, además del lenguaje relacionado con el arranque en otras pantallas. ¿Distinguirían mejor «abertura» o «execução» estos casos en software de escritorio brasileño? Acordar términos para abrir una app, iniciar Windows y ejecutar comandos; no sustituir todo de forma indiscriminada.

#### PT-03 (P2)

Contexto: `src/App.tsx and src/components/companion/cyberBotPhrases.ts, quiet-hours settings and tip`.

- `cyberbot_quiet_hours_title`, EN: Quiet hours
- `cyberbot_quiet_hours_title`, `pt`: Horário de silêncio
- `cyberbot_prompt_action_quiet_desc`, EN: CyberBot quiet hours
- `cyberbot_prompt_action_quiet_desc`, `pt`: Horário silencioso do CyberBot
- `cyberbot_tip_quiet_hours`, EN: You can give me quiet hours in my settings.
- `cyberbot_tip_quiet_hours`, `pt`: Você pode definir meu horário silencioso nas configurações.

«Horário de silêncio» y «horário silencioso» nombran la misma función. Solicitar una etiqueta brasileña natural y distinguir el intervalo programado de un modo silencioso general. Conservar la excepción para alertas críticas y cuentas atrás.

#### PT-04 (P2)

Contexto: `src/components/OnboardingModal.tsx, preferred-name prompt`.

- `onboarding_name_label`, EN: How would you like CyberBot Assistant to call you?
- `onboarding_name_label`, `pt`: Como você gostaria que o assistente CyberBot chamasse você?

La frase repite «você» alrededor de «gostaria que ... chamasse». Consultar si una formulación brasileña más breve resulta natural y deja claro que se pide un nombre/apodo, no cambiar el nombre de CyberBot. Mantener el tratamiento cercano del compañero.

#### PT-05 (P1)

Contexto: `src/App.tsx, CyberLauncher taskbar actions`.

- `app_pin_taskbar_title`, EN: Pin to taskbar
- `app_pin_taskbar_title`, `pt`: Fixar na barra de tarefas
- `app_pin_taskbar_desc`, EN: Show this shortcut on CyberLauncher's bottom taskbar.
- `app_pin_taskbar_desc`, `pt`: Mostrar este atalho na barra inferior do CyberLauncher.
- `ctx_pin_bar_short`, EN: Pin to Taskbar
- `ctx_pin_bar_short`, `pt`: Fixar na barra de tarefas

¿Suena «Fixar na barra de tarefas» a anclar en la barra de Windows cuando esta acción modifica la barra inferior de CyberLauncher? Validar el contexto explícito del producto, sobre todo en el menú abreviado donde no aparece la descripción.

#### PT-06 (P3)

Contexto: `src/cyberbot-review.tsx, developer-only companion review entry`.

- `review_marquee`, EN: Marquee
- `review_marquee`, `pt`: Texto em rolagem

¿Describe «Texto em rolagem» con claridad un texto que se desplaza horizontalmente en portugués brasileño? Es una etiqueta de la herramienta de revisión, con menor prioridad que los flujos de usuario; registrarla aparte para no confundirla con un defecto de la ventana principal.

## Comprobaciones compartidas

### S-01 (P1)

La fuente inglesa también dice «Enable Sound», pero el callback alterna quietHours.enabled. Resolver el significado con el mantenedor antes de solicitar cuatro traducciones independientes. Es una duda de fuente/acción, no prueba de que la traducción nativa sea incorrecta.

Claves: `cyberbot_prompt_action_quiet_disable_short`, `cyberbot_quiet_hours_desc`.

### S-02 (P1)

Leer la frase completa del aviso de bandeja con la flecha y los espacios conservados, no los fragmentos aislados. public/tray/tray-pin-tip.js concatena esos valores. La persona nativa debe comprobar orden y concordancia alrededor del sustantivo insertado; QA visual debe revisar por separado el salto de línea.

Claves: `native_pin_bodyPrefix`, `native_pin_bodyGlueWord`, `native_pin_bodyPunct`, `native_pin_bodySuffix`.

### S-03 (P1)

Revisar primero textos destructivos y de seguridad: reemplazar frente a borrar, conservación de respaldos .json, cierre forzado y excepciones de alertas críticas. Conservar exactamente alcance, negación y consecuencias. El mantenedor verifica el comportamiento y la persona nativa la comprensión. No ejecutar estas acciones durante la revisión de texto.

Claves: `factory_reset_include_apps_desc`, `factory_reset_preserve_note`, `backup_auto_confirm_delete_desc`, `power_confirm_force`.

### S-04 (P1)

Leer ejemplos interpolados con 0, 1, 2, 21 y 1.000.000, además de las categorías del idioma y los límites de horas/días. Distinguir el caso alcanzable de un día del historial de la familia de CyberBot que ya selecciona plurales. Las pruebas de selección de plural no certifican gramática idiomática.

Claves: `hud_history_days_ago`, `cyberbot_chat_click_2_zero`, `cyberbot_chat_click_2_one`, `cyberbot_chat_click_2`, `cyberbot_chat_click_2_many`.

### S-05 (P2)

Revisar las excepciones idénticas al inglés de shared/i18n/identical-values.json: préstamos técnicos, cognados y marcas. Una excepción del validador permite un valor exacto, pero no acredita aprobación nativa. No traducir marcas, atajos o tokens técnicos solo para que los valores difieran.

### S-06 (P2)

Validar nombres libres (Ana, Alex, un apodo largo y texto no latino), nombres de categoría entrecomillados, terminología de menús y nombres accesibles. Conservar marcadores, rutas y atajos. La aprobación lingüística y la revisión visual/de accesibilidad en Windows deben seguir siendo resultados separados.

Claves: `cyberbot_greeting_morning_named`, `confirm_delete_category_desc`, `text_menu_undo`, `text_menu_redo`.

## Proceso de revisión

1. Asignar una persona nativa por idioma, especificando de-DE, fr-FR, it-IT o pt-BR. Acordar con el mantenedor el tratamiento, nombres de funciones y distinción entre barra propia y barra de Windows.
2. Entregar los catálogos, esta cola y el contexto de código. Resolver primero P1 y dudas de fuente/acción. Revisar después el resto del catálogo; resolver esta selección no aprueba las 1.198 entradas.
3. Registrar por caso: ID, claves, original, propuesta, motivo, ejemplos interpolados, decisión del mantenedor, revisor, fecha y hash exacto revisado. Usar «Duda planteada», «Propuesta», «Requiere decisión de producto», «Aprobado» o «Rechazado» sin convertir la ausencia de comentarios en aprobación.
4. En una tarea posterior autorizada, aplicar solo las decisiones aceptadas. Si cambia la fuente, actualizar los seis catálogos en la misma tarea; si cambia una traducción, conservar claves y marcadores. Cambiar excepciones de valores idénticos solo cuando cambie el valor justificado, sin desactivar comprobaciones.
5. Tras aplicar traducciones, ejecutar `npm run i18n:check`, `npm run installer:check`, `npm run test:i18n` y `npm run lint`. Si se modifica selección de plurales u otro comportamiento, añadir la regresión pertinente y ejecutar también las comprobaciones normales y smoke.
6. Registrar la aprobación por idioma y alcance, con identidad y fecha del revisor. Mantener aparte la revisión visual en Windows de tamaños, saltos de línea, accesibilidad y cambios en vivo. No declarar aprobados el instalador o todas las pantallas por haber aprobado textos.

## Registro de aprobación

| Idioma | Revisor / fecha | Alcance aprobado | Estado |
| --- | --- | --- | --- |
| `de` | Sin asignar / sin fecha | Ninguno | Pendiente de revisión nativa |
| `fr` | Sin asignar / sin fecha | Ninguno | Pendiente de revisión nativa |
| `it` | Sin asignar / sin fecha | Ninguno | Pendiente de revisión nativa |
| `pt` | Sin asignar / sin fecha | Ninguno | Pendiente de revisión nativa |

## Cola de revisión abierta (2026-12-08)

La cola está abierta y sin asignar. Nadie ha aprobado ningún alcance. La instantánea anterior conserva la base histórica; la tabla siguiente registra los catálogos actuales para que la persona revisora parta del hash vigente. Vuelve a calcular el hash antes de aplicar cualquier cambio aceptado.

| Idioma | Catálogo | Claves | SHA-256 (actual) | Casos P1 abiertos | Otros casos | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| `de-DE` | `shared/i18n/locales/de.json` | 1213 | `6d18e8d4e604b6ef0a4fd106c82a179a67043d1cf8f27c9ba47e7607381f9e08` | DE-02, DE-03, DE-05 | DE-04, DE-06 (P2) | Abierta, sin asignar |
| `fr-FR` | `shared/i18n/locales/fr.json` | 1213 | `e2fac86a26564f6572bc1b49e6c584a893b57cf71f9f182847901d9d9ae0ec7b` | FR-06 | FR-02 a FR-05 (P2) | Abierta, sin asignar |
| `it-IT` | `shared/i18n/locales/it.json` | 1213 | `3b45526f14cdcea6093072994187262deb9edb13d62ad613ef1a0a2685dc31d7` | IT-06 | IT-02 provisional, IT-03 a IT-05 (P2) | Abierta, sin asignar |
| `pt-BR` | `shared/i18n/locales/pt.json` | 1213 | `5bd15f523de39ca377ea79628b80761bcddc70a30e272cd8a61eb36ae0f091da` | PT-02, PT-05 | PT-03, PT-04 (P2), PT-06 (P3) | Abierta, sin asignar |

DE-01, FR-01, IT-01 y PT-01 están resueltos técnicamente, e IT-02 tiene una decisión editorial provisional. Esos cambios no constituyen aprobación nativa, así que todos los idiomas siguen necesitando una persona revisora.

### Paquete de entrega

1. Entrega a la persona revisora el archivo del catálogo, esta cola y el contexto de código indicado en cada caso. Empieza por los casos P1 abiertos y registra ID, claves, original, propuesta, motivo, ejemplos interpolados, decisión del mantenedor, revisor, fecha y hash revisado.
2. Usa exactamente el vocabulario del proceso. La ausencia de comentarios no es aprobación, y resolver esta selección no aprueba el catálogo completo.
3. Aplica solo las decisiones aceptadas en una tarea posterior autorizada, vuelve a ejecutar las comprobaciones de localización y después registra la aprobación por idioma en la tabla anterior.

## Verificación y límites

Se contrastaron las claves y las citas con los JSON actuales, el caso de un día con formatRelativeTime, la acción de horario silencioso con su callback y los fragmentos nativos con su composición real. Se comprobaron la correspondencia de las dos versiones de este documento y la ausencia de cambios en catálogos. Esto valida la preparación, no la calidad lingüística.

El texto propio de NSIS proviene de electron-builder/NSIS y no está en los 1.198 mensajes de la app. Debe revisarse por separado en el instalador compilado, con especial atención a la variante brasileña. En esta tarea no se abrió la app, no se instaló nada y no se contactó con revisores.

No se afirma revisión visual completa de los seis idiomas. El aviso de revisión lingüística se retiró del README en ambos idiomas por petición de Carlos; este expediente conserva explícitos los límites de validación.

## Seguimiento de implementación: historial y acción de horario silencioso

Las citas y los hashes anteriores describen el punto de partida de la revisión. Una corrección posterior
autorizada añade `hud_history_days_ago_one` en los seis catálogos y la selecciona entre las 24 horas y
las 48 horas sin incluir este último límite. Los periodos mayores conservan el plural. El inglés y el
español ahora usan la palabra día completa de forma coherente. DE-01, FR-01, IT-01 y PT-01 quedan
resueltos técnicamente; sigue pendiente la aprobación nativa.

La acción ahora activa o desactiva explícitamente el horario silencioso configurado en los seis idiomas.
La etiqueta completa, la abreviada y la descripción ya no prometen activar sonido. Las alertas críticas y
las cuentas regresivas de tareas programadas siguen activas, y alternar conserva el intervalo configurado.
Esto resuelve la ambigüedad de fuente/acción de S-01 y esa parte de FR-06. El nombre francés de la función
y todos los textos revisados siguen requiriendo revisión nativa; no se introdujo un control de audio.

`tests/history-quiet-i18n.test.ts` cubre los límites de minutos, horas y días, todo el intervalo de un día,
el plural y ambos estados de la acción con horarios diurnos y nocturnos en todos los idiomas del registro.
Estas regresiones también se ejecutan en la batería de localización y smoke. La selección original no
acredita aprobación del nuevo catálogo, que ahora tiene 1.199 claves por idioma.

La validación de la corrección pasó los controles de localización e instalador, TypeScript, compilación,
la batería completa (289 aprobadas, una activación opcional de Store omitida y ningún fallo) y smoke
(56 aprobadas). El comando exacto `npm run dev` abrió el perfil normal `%APPDATA%/CyberLauncher`.
Accesibilidad confirmó el arranque; la captura agotó el tiempo y los clics por índice no tuvieron geometría
disponible. Esto no acredita revisión visual de las nuevas etiquetas ni de los seis idiomas. La instancia
de revisión permanece abierta.

## Seguimiento de terminología de IT-02

La familia italiana de la función flotante ahora usa de forma coherente «CyberBot flottante» y
«ricerca flottante» en lugar de «mobile». Catorce entradas cubren ajustes, atajos, precarga, posición
recordada, consejos, acciones de ocultar y comandos nativos de bandeja. El atajo y el funcionamiento
de la función no cambian. La regresión deriva la familia de la fuente inglesa y comprueba los datos
reales del menú de bandeja.

IT-02 queda resuelto técnicamente. Es una elección editorial provisional, no aprobación de una persona
nativa; un revisor italiano todavía debe validar la terminología y su naturalidad en cada contexto.
