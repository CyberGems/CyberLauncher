import { DEFAULT_LANGUAGE, languageInfo, type LanguageCode } from '../../../shared/i18n/languages';
import type { TranslationKey } from '../../locales';
import type { CyberBotEmotion } from './companionTypes';

export interface CyberBotPhrase {
  key: Extract<TranslationKey, `cyberbot_${string}`>;
  emotion: CyberBotEmotion;
}

// Each context has its own deck. Alerts keep their exact, factual text outside this catalog.
export const cyberBotPhrases = {
  interaction: [
    { key: 'cyberbot_reaction_beep', emotion: 'terminal' },
    { key: 'cyberbot_reaction_pixels', emotion: 'launcher' },
    { key: 'cyberbot_reaction_circuits', emotion: 'terminal' },
    { key: 'cyberbot_reaction_ambitions', emotion: 'curious' },
    { key: 'cyberbot_reaction_shortcuts', emotion: 'terminal' },
    { key: 'cyberbot_reaction_mug', emotion: 'launcher' },
    { key: 'cyberbot_reaction_cursor', emotion: 'terminal' },
    { key: 'cyberbot_reaction_satellite', emotion: 'curious' },
    { key: 'cyberbot_reaction_blue', emotion: 'launcher' },
    { key: 'cyberbot_reaction_cape', emotion: 'terminal' },
    { key: 'cyberbot_reaction_corner', emotion: 'launcher' },
    { key: 'cyberbot_reaction_achievement', emotion: 'sparkle' },
    { key: 'cyberbot_tip_tab', emotion: 'terminal' },
    { key: 'cyberbot_tip_command_palette', emotion: 'terminal' },
    { key: 'cyberbot_tip_resources', emotion: 'launcher' },
    { key: 'cyberbot_tip_quiet_hours', emotion: 'launcher' },
    { key: 'cyberbot_tip_position', emotion: 'curious' },
    { key: 'cyberbot_tip_cyberbot_shortcut', emotion: 'curious' },
    { key: 'cyberbot_chat_click_3', emotion: 'terminal' },
    { key: 'cyberbot_chat_click_2', emotion: 'launcher' },
    { key: 'cyberbot_reaction_touch_1', emotion: 'curious' },
    { key: 'cyberbot_reaction_touch_2', emotion: 'launcher' },
  ],
  greeting_morning: [
    { key: 'cyberbot_greeting_morning', emotion: 'curious' },
    { key: 'cyberbot_greeting_morning_2', emotion: 'launcher' },
    { key: 'cyberbot_greeting_morning_3', emotion: 'terminal' },
    { key: 'cyberbot_greeting_morning_4', emotion: 'curious' },
    { key: 'cyberbot_greeting_morning_5', emotion: 'launcher' },
  ],
  greeting_afternoon: [
    { key: 'cyberbot_greeting_afternoon', emotion: 'curious' },
    { key: 'cyberbot_greeting_afternoon_2', emotion: 'terminal' },
    { key: 'cyberbot_greeting_afternoon_3', emotion: 'launcher' },
    { key: 'cyberbot_greeting_afternoon_4', emotion: 'curious' },
    { key: 'cyberbot_greeting_afternoon_5', emotion: 'launcher' },
  ],
  greeting_evening: [
    { key: 'cyberbot_greeting_evening', emotion: 'terminal' },
    { key: 'cyberbot_greeting_evening_2', emotion: 'curious' },
    { key: 'cyberbot_greeting_evening_3', emotion: 'launcher' },
    { key: 'cyberbot_greeting_evening_4', emotion: 'curious' },
    { key: 'cyberbot_greeting_evening_5', emotion: 'launcher' },
  ],
  settings_general: [
    { key: 'cyberbot_context_settings', emotion: 'terminal' },
    { key: 'cyberbot_context_settings_2', emotion: 'launcher' },
    { key: 'cyberbot_context_settings_3', emotion: 'curious' },
    { key: 'cyberbot_context_settings_4', emotion: 'curious' },
    { key: 'cyberbot_context_settings_5', emotion: 'launcher' },
  ],
  settings_cyberbot: [
    { key: 'cyberbot_context_settings_cyberbot', emotion: 'terminal' },
    { key: 'cyberbot_context_settings_cyberbot_2', emotion: 'launcher' },
    { key: 'cyberbot_context_settings_cyberbot_3', emotion: 'curious' },
    { key: 'cyberbot_context_settings_cyberbot_4', emotion: 'curious' },
    { key: 'cyberbot_context_settings_cyberbot_5', emotion: 'launcher' },
  ],
  settings_backup: [
    { key: 'cyberbot_context_settings_backup', emotion: 'terminal' },
    { key: 'cyberbot_context_settings_backup_2', emotion: 'launcher' },
    { key: 'cyberbot_context_settings_backup_3', emotion: 'curious' },
    { key: 'cyberbot_context_settings_backup_4', emotion: 'curious' },
    { key: 'cyberbot_context_settings_backup_5', emotion: 'launcher' },
  ],
  hud_system: [
    { key: 'cyberbot_context_hud_system', emotion: 'terminal' },
    { key: 'cyberbot_context_hud_system_2', emotion: 'launcher' },
    { key: 'cyberbot_context_hud_system_3', emotion: 'curious' },
    { key: 'cyberbot_context_hud_system_4', emotion: 'curious' },
    { key: 'cyberbot_context_hud_system_5', emotion: 'launcher' },
  ],
  hud_storage: [
    { key: 'cyberbot_context_hud_storage', emotion: 'terminal' },
    { key: 'cyberbot_context_hud_storage_2', emotion: 'launcher' },
    { key: 'cyberbot_context_hud_storage_3', emotion: 'curious' },
    { key: 'cyberbot_context_hud_storage_4', emotion: 'curious' },
    { key: 'cyberbot_context_hud_storage_5', emotion: 'launcher' },
  ],
  command_palette: [
    { key: 'cyberbot_context_cmd_palette', emotion: 'terminal' },
    { key: 'cyberbot_context_cmd_palette_2', emotion: 'launcher' },
    { key: 'cyberbot_context_cmd_palette_3', emotion: 'curious' },
    { key: 'cyberbot_context_cmd_palette_4', emotion: 'curious' },
    { key: 'cyberbot_context_cmd_palette_5', emotion: 'launcher' },
  ],
  terminal: [
    { key: 'cyberbot_context_terminal', emotion: 'terminal' },
    { key: 'cyberbot_context_terminal_2', emotion: 'terminal' },
    { key: 'cyberbot_context_terminal_3', emotion: 'terminal' },
    { key: 'cyberbot_context_terminal_4', emotion: 'terminal' },
    { key: 'cyberbot_context_terminal_5', emotion: 'terminal' },
    { key: 'cyberbot_context_terminal_6', emotion: 'terminal' },
    { key: 'cyberbot_context_terminal_7', emotion: 'terminal' },
    { key: 'cyberbot_context_terminal_8', emotion: 'terminal' },
    { key: 'cyberbot_context_terminal_9', emotion: 'terminal' },
    { key: 'cyberbot_context_terminal_10', emotion: 'terminal' },
  ],
  add_app: [
    { key: 'cyberbot_context_add_app', emotion: 'terminal' },
    { key: 'cyberbot_context_add_app_2', emotion: 'launcher' },
    { key: 'cyberbot_context_add_app_3', emotion: 'curious' },
    { key: 'cyberbot_context_add_app_4', emotion: 'curious' },
    { key: 'cyberbot_context_add_app_5', emotion: 'launcher' },
  ],
  add_app_drop: [
    { key: 'cyberbot_context_add_app_drop', emotion: 'terminal' },
    { key: 'cyberbot_context_add_app_drop_2', emotion: 'launcher' },
    { key: 'cyberbot_context_add_app_drop_3', emotion: 'curious' },
    { key: 'cyberbot_context_add_app_drop_4', emotion: 'launcher' },
  ],
  add_category: [
    { key: 'cyberbot_context_add_category', emotion: 'terminal' },
    { key: 'cyberbot_context_add_category_2', emotion: 'launcher' },
    { key: 'cyberbot_context_add_category_3', emotion: 'curious' },
    { key: 'cyberbot_context_add_category_4', emotion: 'launcher' },
  ],
  about: [
    { key: 'cyberbot_context_about', emotion: 'launcher' },
    { key: 'cyberbot_context_about_2', emotion: 'delighted' },
    { key: 'cyberbot_context_about_3', emotion: 'sparkle' },
    { key: 'cyberbot_context_about_4', emotion: 'curious' },
    { key: 'cyberbot_context_about_5', emotion: 'launcher' },
  ],
  launch: [
    { key: 'cyberbot_launching_app', emotion: 'terminal' },
    { key: 'cyberbot_launching_app_2', emotion: 'launcher' },
    { key: 'cyberbot_launching_app_3', emotion: 'curious' },
    { key: 'cyberbot_launching_app_4', emotion: 'curious' },
    { key: 'cyberbot_launching_app_5', emotion: 'launcher' },
  ],
  launch_admin: [
    { key: 'cyberbot_launching_admin', emotion: 'terminal' },
    { key: 'cyberbot_launching_admin_2', emotion: 'launcher' },
    { key: 'cyberbot_launching_admin_3', emotion: 'curious' },
  ],
  launch_pinned: [
    { key: 'cyberbot_launching_pinned', emotion: 'terminal' },
    { key: 'cyberbot_launching_pinned_2', emotion: 'launcher' },
    { key: 'cyberbot_launching_pinned_3', emotion: 'curious' },
  ],
  launch_admin_pinned: [
    { key: 'cyberbot_launching_admin_pinned', emotion: 'terminal' },
    { key: 'cyberbot_launching_admin_pinned_2', emotion: 'launcher' },
  ],
  pin_blur: [
    { key: 'cyberbot_pin_blur', emotion: 'terminal' },
    { key: 'cyberbot_pin_blur_2', emotion: 'launcher' },
    { key: 'cyberbot_pin_blur_3', emotion: 'curious' },
  ],
  return: [
    { key: 'cyberbot_return', emotion: 'launcher' },
    { key: 'cyberbot_return_2', emotion: 'curious' },
    { key: 'cyberbot_return_3', emotion: 'terminal' },
    { key: 'cyberbot_return_4', emotion: 'launcher' },
    { key: 'cyberbot_return_5', emotion: 'curious' },
    { key: 'cyberbot_return_6', emotion: 'launcher' },
  ],
  backup_success: [
    { key: 'cyberbot_backup_success', emotion: 'success' },
    { key: 'cyberbot_backup_success_2', emotion: 'success' },
    { key: 'cyberbot_backup_success_3', emotion: 'success' },
    { key: 'cyberbot_backup_success_4', emotion: 'success' },
    { key: 'cyberbot_backup_success_5', emotion: 'success' },
  ],
  drag_release: [
    { key: 'cyberbot_drag_release_1', emotion: 'curious' },
    { key: 'cyberbot_drag_release_2', emotion: 'launcher' },
    { key: 'cyberbot_drag_release_3', emotion: 'terminal' },
    { key: 'cyberbot_drag_release_4', emotion: 'curious' },
    { key: 'cyberbot_drag_release_5', emotion: 'launcher' },
    { key: 'cyberbot_drag_release_6', emotion: 'terminal' },
    { key: 'cyberbot_drag_release_7', emotion: 'curious' },
    { key: 'cyberbot_drag_release_8', emotion: 'launcher' },
  ],
  teleport: [
    { key: 'cyberbot_teleport_1', emotion: 'curious' },
    { key: 'cyberbot_teleport_2', emotion: 'launcher' },
    { key: 'cyberbot_teleport_3', emotion: 'terminal' },
    { key: 'cyberbot_teleport_4', emotion: 'curious' },
    { key: 'cyberbot_teleport_5', emotion: 'launcher' },
    { key: 'cyberbot_teleport_6', emotion: 'terminal' },
    { key: 'cyberbot_teleport_7', emotion: 'curious' },
    { key: 'cyberbot_teleport_8', emotion: 'launcher' },
  ],
  idle: [
    { key: 'cyberbot_idle_1', emotion: 'curious' },
    { key: 'cyberbot_idle_2', emotion: 'launcher' },
    { key: 'cyberbot_idle_3', emotion: 'terminal' },
    { key: 'cyberbot_idle_4', emotion: 'curious' },
    { key: 'cyberbot_idle_5', emotion: 'launcher' },
    { key: 'cyberbot_idle_6', emotion: 'terminal' },
    { key: 'cyberbot_idle_7', emotion: 'curious' },
    { key: 'cyberbot_idle_8', emotion: 'launcher' },
  ],
} as const satisfies Record<string, readonly [CyberBotPhrase, ...CyberBotPhrase[]]>;

export type CyberBotTopic = keyof typeof cyberBotPhrases;
export type CyberBotReaction = Extract<CyberBotTopic, 'drag_release' | 'teleport' | 'idle'>;

const reactionChance = { drag_release: 0.35, teleport: 0.3, idle: 0.2 };

export function createCyberBotReactionGate(random = Math.random) {
  let nextAllowed = 0;
  return (topic: CyberBotReaction, show: () => boolean, now = Date.now()) => {
    if (now < nextAllowed || random() >= reactionChance[topic] || !show()) return false;
    nextAllowed = now + 90_000;
    return true;
  };
}

export function cyberBotPhraseKeyForCount(key: CyberBotPhrase['key'], count?: string, language: LanguageCode = DEFAULT_LANGUAGE): CyberBotPhrase['key'] {
  if (key !== 'cyberbot_chat_click_2') return key;
  if (count === '0') return 'cyberbot_chat_click_2_zero';
  const numericCount = Number(count);
  if (!Number.isFinite(numericCount)) return key;
  const category = new Intl.PluralRules(languageInfo(language).intlLocale).select(numericCount);
  // The singular sentence describes exactly one launch, not fractional counts.
  if (category === 'one' && numericCount === 1) return 'cyberbot_chat_click_2_one';
  if (category === 'many') return 'cyberbot_chat_click_2_many';
  return key;
}

export function getCyberBotGreetingTopic(now = new Date()): CyberBotTopic {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) return 'greeting_morning';
  if (hour >= 20 || hour < 5) return 'greeting_evening';
  return 'greeting_afternoon';
}

export function createCyberBotPhraseDeck(random = Math.random) {
  const decks = new Map<CyberBotTopic, { remaining: CyberBotPhrase[]; lastKey?: CyberBotPhrase['key'] }>();

  return {
    tryNext(topic: CyberBotTopic, show: (phrase: CyberBotPhrase) => boolean): boolean {
      let deck = decks.get(topic);
      if (!deck) {
        deck = { remaining: [] };
        decks.set(topic, deck);
      }

      if (deck.remaining.length === 0) {
        deck.remaining = [...cyberBotPhrases[topic]];
        for (let i = deck.remaining.length - 1; i > 0; i--) {
          const j = Math.floor(random() * (i + 1));
          [deck.remaining[i], deck.remaining[j]] = [deck.remaining[j], deck.remaining[i]];
        }

        // The last phrase of one round must not be the first phrase of the next.
        const next = deck.remaining.length - 1;
        if (next > 0 && deck.remaining[next].key === deck.lastKey) {
          [deck.remaining[0], deck.remaining[next]] = [deck.remaining[next], deck.remaining[0]];
        }
      }

      const phrase = deck.remaining[deck.remaining.length - 1];
      // Quiet hours, critical alerts, and other speech policies must not consume an unseen phrase.
      if (!show(phrase)) return false;
      deck.remaining.pop();
      deck.lastKey = phrase.key;
      return true;
    },
  };
}
