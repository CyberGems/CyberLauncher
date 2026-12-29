[Spanish](i18n-linguistic-review.es.md)

# Linguistic review preparation

This is an editorial triage and reviewer handoff, not native-speaker approval. No catalog or runtime code is changed. All four target catalogs remain unreviewed by native speakers, including entries not selected below. The six-language visual review remains open.

Prepared: 2026-12-04. Counts, hashes and excerpts in this document are a snapshot at the moment of this audit; they are not the current catalog state. The catalogs have changed since the baseline commit, so re-read `shared/i18n/locales/*.json` before acting on an entry.

## Scope and snapshot

Git baseline: `d2814399df1df25ac2546f57e11ae4364928d829`.

The queue contains 24 targeted concerns (six per locale) and six shared checks. It is a risk/context-based selection, not an exhaustive read of the 4,792 target entries. Excerpts are taken from the baseline catalogs; later edits require rechecking them.

| Language / code | Locale | Keys | Catalog SHA-256 |
| --- | --- | --- | --- |
| German / `de` | `de-DE` | 1198 | `9573966b29d7b1312f136816518782017a83a14a6568fae31712667adeeb489b` |
| French / `fr` | `fr-FR` | 1198 | `33aefeb2249f03e81ba4040c1f9fa068a21ec5e918e0ed345486e88669b55124` |
| Italian / `it` | `it-IT` | 1198 | `c2ed7f129662d3e97303f65ef329d495ecdbf9c167a4562870ac47ed08d7307e` |
| Portuguese (Brazil) / `pt` | `pt-BR` | 1198 | `acdfe5c1c6bdf67bfcf1cb2ad1a4f4b3a873cc3c6ed9e4804c0d463e957301e3` |

The source is `shared/i18n/locales/en.json`; targets are the JSON files in the same directory. `shared/i18n/languages.json` remains the only registry. The code `pt` maps to `pt-BR`, not European Portuguese.

## Priorities and ownership

- **P1:** possible action confusion, loss of meaning or count-dependent grammar. The maintainer confirms intent; a native speaker proposes and validates wording.
- **P2:** naturalness, address, gender, terminology or regional conventions. A native speaker validates; the maintainer decides shared product conventions.
- **P3:** review-tool copy; address after user-facing flows.
- **Initial status:** every item is “Concern raised”. No reviewers are assigned and no proposals are approved. A concern is not automatically a confirmed defect or permission for bulk replacement.

## Locale review queue

### German

#### DE-01 (P1)

Context: `src/App.tsx, formatRelativeTime`.

- `hud_history_days_ago`, EN: {days}d ago
- `hud_history_days_ago`, `de`: vor {days} Tagen

At 24–47 elapsed hours the caller supplies days=1, producing “vor 1 Tagen”. Ask a native reviewer for a correct singular and plural strategy. This may require plural-aware code or a count-neutral abbreviation; do not patch only the plural text.

#### DE-02 (P1)

Context: `src/components/AppConfirmModals.tsx, backup restore confirmation`.

- `backup_auto_confirm_restore_desc`, EN: Are you sure you want to restore "{file}"? Current shortcuts, categories, and settings will be replaced with those from this backup.
- `backup_auto_confirm_restore_desc`, `de`: „{file}“ wirklich wiederherstellen? Aktuelle Verknüpfungen, Kategorien und Einstellungen werden ersetzt.

Unlike English, the German sentence omits “with those from this backup”. Does the warning clearly explain replacement by the selected backup, rather than deletion or resetting to defaults? Request explicit replacement semantics without weakening the warning.

#### DE-03 (P1)

Context: `src/App.tsx, system health settings`.

- `sys_alerts_disk_enabled`, EN: Low system disk space alert
- `sys_alerts_disk_enabled`, `de`: Warnung bei wenig Systemspeicherplatz
- `sys_alerts_disk_desc`, EN: Automatically alerts when free space drops below 20 GB, 10 GB, 5 GB, and 1 GB on the system drive.
- `sys_alerts_disk_desc`, `de`: Warnt automatisch bei weniger als 20 GB, 10 GB, 5 GB und 1 GB freiem Platz auf dem Systemlaufwerk.

Could “Systemspeicherplatz” be read as system memory rather than free disk space? Agree terminology for the system drive that remains distinct from Arbeitsspeicher/RAM and matches the threshold description.

#### DE-04 (P2)

Context: `src/App.tsx, scheduler HUD history`.

- `hud_clock_history`, EN: RECENT HISTORY
- `hud_clock_history`, `de`: LETZTER VERLAUF
- `hud_clock_history_empty`, EN: No recent scheduled tasks
- `hud_clock_history_empty`, `de`: Keine kürzlich geplanten Aufgaben

Does “LETZTER VERLAUF” naturally describe recent scheduled-task history? Confirm that it means recent entries, not the final/last history. Review the heading together with its empty state.

#### DE-05 (P1)

Context: `public/tray/tray-pin-tip.js, close-button aria-label`.

- `native_pin_dismiss`, EN: Dismiss
- `native_pin_dismiss`, `de`: Verwerfen

“Verwerfen” names a close button that dismisses the pin tip. Could it imply discarding a change or data? Validate a close/dismiss accessible name that describes this action without suggesting data loss.

#### DE-06 (P2)

Context: `src/components/OnboardingModal.tsx and src/components/companion/cyberBotPhrases.ts`.

- `onboarding_name_label`, EN: How would you like CyberBot Assistant to call you?
- `onboarding_name_label`, `de`: Wie soll der CyberBot-Assistent Sie nennen?
- `cyberbot_greeting_morning_2`, EN: The desktop is ready. You set the direction.
- `cyberbot_greeting_morning_2`, `de`: Der Desktop ist bereit. Sie geben die Richtung vor.
- `cyberbot_chat_click_3`, EN: If you need space, you can drag me somewhere else.
- `cyberbot_chat_click_3`, `de`: Wenn Sie Platz brauchen, ziehen Sie mich einfach woanders hin.

The interface and companion address the user with Sie/Ihr. Ask whether this register suits the product and friendly companion, and record one consistent policy before rewriting any family. Formal address is not automatically an error.

### French

#### FR-01 (P1)

Context: `src/App.tsx, formatRelativeTime`.

- `hud_history_days_ago`, EN: {days}d ago
- `hud_history_days_ago`, `fr`: il y a {days} jours

The one-day case renders “il y a 1 jours”. Ask for singular/plural or a count-neutral form, and coordinate a code change if separate keys are needed. Check 1 and 2 explicitly.

#### FR-02 (P2)

Context: `src/components/companion/cyberBotPhrases.ts, afternoon greeting family`.

- `cyberbot_greeting_afternoon`, EN: Good afternoon. Ready for the next task?
- `cyberbot_greeting_afternoon`, `fr`: Bon après-midi. Prêt pour la prochaine tâche ?
- `cyberbot_greeting_afternoon_named`, EN: Good afternoon, {userName}. Ready for the next task?
- `cyberbot_greeting_afternoon_named`, `fr`: Bon après-midi, {userName}. Prêt pour la prochaine tâche ?

“Prêt” addresses the user with masculine agreement, while names are unrestricted and no gender is collected. Ask for a natural neutral question and align named and unnamed variants. Do not infer gender from a name.

#### FR-03 (P2)

Context: `src/components/companion/cyberBotPhrases.ts, afternoon greetings`.

- `cyberbot_greeting_afternoon`, EN: Good afternoon. Ready for the next task?
- `cyberbot_greeting_afternoon`, `fr`: Bon après-midi. Prêt pour la prochaine tâche ?
- `cyberbot_greeting_afternoon_3`, EN: Good afternoon. There's still room for a good idea.
- `cyberbot_greeting_afternoon_3`, `fr`: Bon après-midi. Il reste de la place pour une bonne idée.

Is “Bon après-midi” natural as an opening greeting here, rather than a wish or leave-taking? Ask a France-French speaker to choose the greeting while preserving the friendly tone and time-of-day distinction.

#### FR-04 (P2)

Context: `src/App.tsx, disk-space threshold help`.

- `sys_alerts_disk_desc`, EN: Automatically alerts when free space drops below 20 GB, 10 GB, 5 GB, and 1 GB on the system drive.
- `sys_alerts_disk_desc`, `fr`: Alerte automatiquement sous 20 GB, 10 GB, 5 GB et 1 GB libres sur le lecteur système.

Decide whether French UI should use GB or Go and how numbers and units should be spaced. Coordinate with actual formatted values; a language editor must not change byte thresholds or convert units independently.

#### FR-05 (P2)

Context: `src/components/companion/cyberBotPhrases.ts, companion reaction`.

- `cyberbot_reaction_cape`, EN: No tricks: shortcuts and notices when they matter.
- `cyberbot_reaction_cape`, `fr`: Pas de tours : des raccourcis et des alertes quand il le faut.

Does “Pas de tours” carry the English “No tricks” reassurance naturally, or sound literal/ambiguous? Request an idiomatic equivalent that retains the restrained tone without adding capability promises.

#### FR-06 (P1)

Context: `src/App.tsx and src/components/companion/CyberBotPrompt.tsx, quiet-hours controls`.

- `cyberbot_quiet_hours_title`, EN: Quiet hours
- `cyberbot_quiet_hours_title`, `fr`: Heures calmes
- `cyberbot_quiet_hours_desc`, EN: Critical alerts and scheduled-task countdowns remain active. Status notices, greetings, and tips stay silent.
- `cyberbot_quiet_hours_desc`, `fr`: Les alertes critiques et comptes à rebours restent actifs. Les avis d’état, salutations et conseils restent silencieux.
- `cyberbot_prompt_action_quiet_disable_short`, EN: Enable Sound
- `cyberbot_prompt_action_quiet_disable_short`, `fr`: Activer le son

Validate “Heures calmes” as a setting name and compare it with “mode silencieux”. “Activer le son” is attached to disabling quiet-hour filtering, not a sound-volume setting. A maintainer must clarify the action first, then a native reviewer should choose accurate wording.

### Italian

#### IT-01 (P1)

Context: `src/App.tsx, formatRelativeTime`.

- `hud_history_days_ago`, EN: {days}d ago
- `hud_history_days_ago`, `it`: {days} giorni fa

The one-day case produces “1 giorni fa”. Obtain singular/plural or a neutral abbreviation, then coordinate any required key-selection change. An isolated translation edit cannot distinguish counts in the current caller.

#### IT-02 (P1)

Context: `src/App.tsx, floating CyberBot settings`.

- `general_cyberbot_shortcut`, EN: FLOATING CYBERBOT SHORTCUT
- `general_cyberbot_shortcut`, `it`: SCORCIATOIA CYBERBOT MOBILE
- `general_cyberbot_shortcut_desc`, EN: Choose the keys that open or hide floating search from any window. The default is Alt+Shift+B.
- `general_cyberbot_shortcut_desc`, `it`: Scegli i tasti per aprire o nascondere la ricerca mobile da qualsiasi finestra. Predefinito: Alt+Shift+B.

“CyberBot mobile” and “ricerca mobile” translate a floating desktop window. Could “mobile” suggest a phone/mobile feature or merely movement? Ask for one term that clearly means a floating desktop window and review the whole floating-feature family.

#### IT-03 (P2)

Context: `src/App.tsx, edit drawer and context menu`.

- `app_pin_taskbar_title`, EN: Pin to taskbar
- `app_pin_taskbar_title`, `it`: Fissa alla barra delle attività
- `ctx_pin_bar_short`, EN: Pin to Taskbar
- `ctx_pin_bar_short`, `it`: Fissa nella barra delle applicazioni

The same taskbar concept alternates between “barra delle attività” and “barra delle applicazioni”. Agree a glossary term and make the CyberLauncher bottom bar distinct from the Windows taskbar. These excerpts do not prove either spelling is wrong.

#### IT-04 (P2)

Context: `src/components/companion/cyberBotPhrases.ts, afternoon greeting family`.

- `cyberbot_greeting_afternoon`, EN: Good afternoon. Ready for the next task?
- `cyberbot_greeting_afternoon`, `it`: Buon pomeriggio. Pronto per la prossima attività?
- `cyberbot_greeting_afternoon_named`, EN: Good afternoon, {userName}. Ready for the next task?
- `cyberbot_greeting_afternoon_named`, `it`: Buon pomeriggio, {userName}. Pronto per la prossima attività?

“Pronto” assumes masculine agreement for the user. Request a natural gender-neutral wording for arbitrary names, and review both named and unnamed variants without inferring gender.

#### IT-05 (P2)

Context: `src/App.tsx, execution-history HUD`.

The execution-history empty state and remove-item keys reviewed here were unused legacy entries and have been removed from every shipped catalog. This wording item is closed.

#### IT-06 (P1)

Context: `src/components/companion/CyberBotPrompt.tsx and src/App.tsx, always-on-top pin`.

- `cyberbot_prompt_action_pin_on`, EN: Pin Window (Always on Top)
- `cyberbot_prompt_action_pin_on`, `it`: Blocca finestra (sempre in primo piano)
- `cyberbot_pin_blur`, EN: PIN is still on: CyberLauncher will stay in front. Use the PIN button to unpin it.
- `cyberbot_pin_blur`, `it`: Il blocco è attivo: CyberLauncher resta in primo piano. Usa il pulsante per sbloccarlo.
- `tooltip_pin_on`, EN: Pin window (Keep on top)
- `tooltip_pin_on`, `it`: Fissa la finestra (Sempre in primo piano)

“Blocca/Sblocca” and “Fissa” refer to the same always-on-top control. Could “blocca” imply locking the window or PC instead? Agree pin/unpin wording that keeps always-on-top explicit and distinct from the power action “Blocca”.

### Portuguese (Brazil)

#### PT-01 (P1)

Context: `src/App.tsx, formatRelativeTime`.

- `hud_history_days_ago`, EN: {days}d ago
- `hud_history_days_ago`, `pt`: há {days} dias

The one-day case renders “há 1 dias”. Ask a Brazilian Portuguese reviewer for singular/plural or a count-neutral form, and coordinate key-selection changes rather than changing only the plural text.

#### PT-02 (P1)

Context: `src/App.tsx and src/components/companion/cyberBotBehavior.ts, app launches and history`.

- `ctx_schedule_launch`, EN: Schedule launch
- `ctx_schedule_launch`, `pt`: Agendar inicialização
- `cyberbot_marquee_launches_today`, EN: LAUNCHES TODAY // {count}
- `cyberbot_marquee_launches_today`, `pt`: INICIALIZAÇÕES HOJE // {count}
- `hud_history_empty_title`, EN: No recent launches
- `hud_history_empty_title`, `pt`: Nenhuma inicialização recente

“Inicialização” is used for launching shortcuts as well as startup-related language elsewhere. Would “abertura” or “execução” make this distinction clearer in Brazilian desktop software? Agree terms for app launch, Windows startup and command execution; do not apply one blanket replacement.

#### PT-03 (P2)

Context: `src/App.tsx and src/components/companion/cyberBotPhrases.ts, quiet-hours settings and tip`.

- `cyberbot_quiet_hours_title`, EN: Quiet hours
- `cyberbot_quiet_hours_title`, `pt`: Horário de silêncio
- `cyberbot_prompt_action_quiet_desc`, EN: CyberBot quiet hours
- `cyberbot_prompt_action_quiet_desc`, `pt`: Horário silencioso do CyberBot
- `cyberbot_tip_quiet_hours`, EN: You can give me quiet hours in my settings.
- `cyberbot_tip_quiet_hours`, `pt`: Você pode definir meu horário silencioso nas configurações.

“Horário de silêncio” and “horário silencioso” name the same feature. Ask for a natural Brazilian label and distinguish the scheduled interval from a general silent mode. Preserve the exception for critical alerts and countdowns.

#### PT-04 (P2)

Context: `src/components/OnboardingModal.tsx, preferred-name prompt`.

- `onboarding_name_label`, EN: How would you like CyberBot Assistant to call you?
- `onboarding_name_label`, `pt`: Como você gostaria que o assistente CyberBot chamasse você?

The sentence repeats “você” around “gostaria que ... chamasse”. Ask whether a shorter Brazilian phrasing is more natural while clearly asking for a name/nickname, not renaming CyberBot. Keep the same friendly address policy as the companion.

#### PT-05 (P1)

Context: `src/App.tsx, CyberLauncher taskbar actions`.

- `app_pin_taskbar_title`, EN: Pin to taskbar
- `app_pin_taskbar_title`, `pt`: Fixar na barra de tarefas
- `app_pin_taskbar_desc`, EN: Show this shortcut on CyberLauncher's bottom taskbar.
- `app_pin_taskbar_desc`, `pt`: Mostrar este atalho na barra inferior do CyberLauncher.
- `ctx_pin_bar_short`, EN: Pin to Taskbar
- `ctx_pin_bar_short`, `pt`: Fixar na barra de tarefas

Does “Fixar na barra de tarefas” sound like pinning to the Windows taskbar when this action changes CyberLauncher’s own bottom bar? Validate explicit product context, especially the short context-menu label where the description is absent.

#### PT-06 (P3)

Context: `src/cyberbot-review.tsx, developer-only companion review entry`.

- `review_marquee`, EN: Marquee
- `review_marquee`, `pt`: Texto em rolagem

Does “Texto em rolagem” clearly describe a horizontally scrolling marquee in Brazilian Portuguese? This is review-only chrome, lower priority than shipped user flows; record it separately so it is not mistaken for a main-window defect.

## Shared review checks

### S-01 (P1)

The English source also says “Enable Sound”, while the callback toggles quietHours.enabled. Resolve the product meaning with the maintainer before requesting four independent translations. This is a source/action concern, not evidence that a native translation is wrong.

Keys: `cyberbot_prompt_action_quiet_disable_short`, `cyberbot_quiet_hours_desc`.

### S-02 (P1)

Read the complete pin-tip sentence with its arrow glyph and preserved spaces, not the fragments in isolation. public/tray/tray-pin-tip.js concatenates these values. Native reviewers must check word order and case around the inserted noun; visual QA must separately check wrapping.

Keys: `native_pin_bodyPrefix`, `native_pin_bodyGlueWord`, `native_pin_bodyPunct`, `native_pin_bodySuffix`.

### S-03 (P1)

Review destructive and safety-related copy first: replacement versus deletion, retained .json backups, forced closure and critical-alert exceptions. Preserve scope, negation and consequences exactly. The maintainer verifies behavior; a native speaker verifies comprehension. Do not execute these actions as part of text review.

Keys: `factory_reset_include_apps_desc`, `factory_reset_preserve_note`, `backup_auto_confirm_delete_desc`, `power_confirm_force`.

### S-04 (P1)

Read rendered examples for counts 0, 1, 2, 21 and 1,000,000, plus applicable locale categories and hour/day boundaries. Distinguish the reachable one-day history issue from the already plural-aware CyberBot family. Passing plural-selection tests does not certify idiomatic grammar.

Keys: `hud_history_days_ago`, `cyberbot_chat_click_2_zero`, `cyberbot_chat_click_2_one`, `cyberbot_chat_click_2`, `cyberbot_chat_click_2_many`.

### S-05 (P2)

Review exact English-identical exceptions in shared/i18n/identical-values.json, including technical loanwords, cognates and brands. A guard exception means an exact value is permitted, not that a native speaker approved it. Do not translate product names, shortcuts or technical tokens merely to make values differ.

### S-06 (P2)

Validate arbitrary names (Ana, Alex, a long nickname and non-Latin text), quoted category names, menu terminology and accessible labels. Preserve placeholder names, paths and shortcuts. Native text approval and Windows visual/accessibility approval must remain separate outcomes.

Keys: `cyberbot_greeting_morning_named`, `confirm_delete_category_desc`, `text_menu_undo`, `text_menu_redo`.

## Reviewer workflow

1. Assign one native reviewer per language, specifying de-DE, fr-FR, it-IT or pt-BR. Agree address, feature names and the distinction between the app bar and Windows taskbar with the maintainer.
2. Supply the catalogs, this queue and code context. Resolve P1 and source/action questions first. Then review the rest of each catalog; closing this shortlist does not approve all 1,198 entries.
3. Record per item: ID, keys, original, proposal, reason, interpolated examples, maintainer decision, reviewer, date and exact reviewed hash. Use “Concern raised”, “Proposed”, “Needs product decision”, “Approved” or “Rejected”; absence of comments is not approval.
4. In a later authorized task, apply only accepted decisions. If English changes, update all six catalogs in the same task; if a translation changes, preserve keys and placeholders. Update identical-value exceptions only when the justified value changes, without disabling checks.
5. After applying translations, run `npm run i18n:check`, `npm run installer:check`, `npm run test:i18n` and `npm run lint`. If plural selection or other behavior changes, add the relevant regression and run normal checks and smoke too.
6. Record approval per locale and scope, with reviewer identity and date. Keep Windows visual checks for sizing, wrapping, accessibility and live switches separate. Text approval does not establish approval of the installer or every screen.

## Approval record

| Locale | Reviewer / date | Approved scope | Status |
| --- | --- | --- | --- |
| `de` | Unassigned / undated | None | Native review pending |
| `fr` | Unassigned / undated | None | Native review pending |
| `it` | Unassigned / undated | None | Native review pending |
| `pt` | Unassigned / undated | None | Native review pending |

## Open review queue (2026-12-08)

The queue is open and unassigned. Nobody has approved any scope. The snapshot above stays as the historical baseline, while the table below records the current catalogs so a reviewer starts from the present hash. Recompute the hash before applying any accepted change.

| Locale | Catalog | Keys | SHA-256 (current) | Open P1 items | Other items | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `de-DE` | `shared/i18n/locales/de.json` | 1213 | `6d18e8d4e604b6ef0a4fd106c82a179a67043d1cf8f27c9ba47e7607381f9e08` | DE-02, DE-03, DE-05 | DE-04, DE-06 (P2) | Open, unassigned |
| `fr-FR` | `shared/i18n/locales/fr.json` | 1213 | `e2fac86a26564f6572bc1b49e6c584a893b57cf71f9f182847901d9d9ae0ec7b` | FR-06 | FR-02 to FR-05 (P2) | Open, unassigned |
| `it-IT` | `shared/i18n/locales/it.json` | 1213 | `3b45526f14cdcea6093072994187262deb9edb13d62ad613ef1a0a2685dc31d7` | IT-06 | IT-02 provisional, IT-03 to IT-05 (P2) | Open, unassigned |
| `pt-BR` | `shared/i18n/locales/pt.json` | 1213 | `5bd15f523de39ca377ea79628b80761bcddc70a30e272cd8a61eb36ae0f091da` | PT-02, PT-05 | PT-03, PT-04 (P2), PT-06 (P3) | Open, unassigned |

DE-01, FR-01, IT-01 and PT-01 are technically addressed, and IT-02 has a provisional editorial choice. Those changes do not constitute native approval, so every locale below still needs a reviewer.

### Handoff packet

1. Give the reviewer the catalog file, this queue and the code context named in each item. Start with the open P1 items and record ID, keys, original, proposal, reason, interpolated examples, maintainer decision, reviewer, date and reviewed hash.
2. Use the workflow vocabulary exactly. A missing comment is not approval, and closing this shortlist does not approve the whole catalog.
3. Apply only accepted decisions in a later authorized task, rerun the localization guards, and then record approval per locale in the table above.

## Verification and limits

Keys and excerpts were checked against current JSON, the one-day case against formatRelativeTime, the quiet-hours action against its callback, and native fragments against actual composition. The two document versions were checked for alignment and catalogs for absence of changes. This verifies the preparation, not linguistic quality.

NSIS-owned copy comes from electron-builder/NSIS and is outside the 1,198 app messages. Review it separately in the compiled installer, especially the Brazilian variant. This task did not launch the app, install anything or contact reviewers.

No complete six-language visual review is claimed. The linguistic-review notice was removed from both READMEs at Carlos’s request; this review packet retains the validation limits explicitly.

## Implementation follow-up: history and quiet-hours action

The original excerpts and hashes above describe the review baseline. A subsequent authorized correction
adds `hud_history_days_ago_one` in all six catalogs and selects it for elapsed times from 24 hours up to,
but not including, 48 hours. Longer periods retain the plural message. English and Spanish now use full
day words consistently. DE-01, FR-01, IT-01 and PT-01 are technically addressed; native approval remains pending.

The action now explicitly enables or disables the configured quiet-hours schedule in all six languages.
Its full label, short label and description no longer promise to enable sound. Critical alerts and
scheduled-task countdowns remain active, and toggling retains the configured interval. This resolves the
source/action ambiguity in S-01 and that part of FR-06. The French feature name and all revised wording
still need native review; no audio-control behavior was introduced.

`tests/history-quiet-i18n.test.ts` covers the minute/hour/day boundaries, the complete one-day interval,
plural days and both action states with daytime and overnight schedules across the registry. These
regressions also run in the normal localization suite and smoke checks. The original shortlist is not
an approval ledger for the new catalog snapshot; it now has 1,199 keys per locale.

Corrective validation passed localization/installer guards, TypeScript, production build, the full suite
(289 passed, one existing opt-in Store activation skipped, zero failed) and smoke (56 passed).
The exact `npm run dev` command opened the normal `%APPDATA%/CyberLauncher` profile. Accessibility confirmed
startup; window capture timed out and indexed clicks reported unavailable geometry, so this does not
establish visual approval of the revised labels or all six languages. The review instance remains open.

## IT-02 terminology follow-up

The Italian floating-feature family now consistently uses “CyberBot flottante” and “ricerca flottante”
instead of “mobile”. Fourteen catalog entries cover settings, shortcuts, preload, remembered position,
tips, hide actions and native tray commands. The shortcut and feature behavior are unchanged.
The localization regression derives the family from the English source and checks the actual tray payload.

IT-02 is technically addressed. This is a provisional editorial choice, not native-speaker approval;
an Italian reviewer still needs to validate the terminology and its naturalness in each context.
