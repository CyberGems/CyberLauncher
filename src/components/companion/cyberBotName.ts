import type { TranslationKey } from '../../locales';
import type { CyberBotNamePromptState } from './companionTypes';

export const CYBERBOT_NAME_MAX_LENGTH = 32;
export const CYBERBOT_NAME_REMIND_MS = 7 * 24 * 60 * 60 * 1000;

export function normalizeCyberBotName(value: string): string {
  const cleaned = value.replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim();
  return Array.from(cleaned).slice(0, CYBERBOT_NAME_MAX_LENGTH).join('').trim();
}

export function isCyberBotNamePromptDue(
  name: string,
  state: CyberBotNamePromptState,
  remindAt: number,
  now = Date.now(),
): boolean {
  if (name) return false;
  return state === 'unseen' || (state === 'deferred' && remindAt > 0 && now >= remindAt);
}

const namedPhrases: Partial<Record<TranslationKey, TranslationKey>> = {
  cyberbot_name_saved: 'cyberbot_name_confirmed',
  cyberbot_greeting_morning: 'cyberbot_greeting_morning_named',
  cyberbot_greeting_afternoon: 'cyberbot_greeting_afternoon_named',
  cyberbot_greeting_evening: 'cyberbot_greeting_evening_named',
  cyberbot_reaction_beep: 'cyberbot_reaction_beep_named',
  cyberbot_return: 'cyberbot_return_named',
  cyberbot_greeting_morning_2: 'cyberbot_greeting_morning_2_named',
  cyberbot_greeting_morning_3: 'cyberbot_greeting_morning_3_named',
  cyberbot_greeting_morning_4: 'cyberbot_greeting_morning_4_named',
  cyberbot_greeting_morning_5: 'cyberbot_greeting_morning_5_named',
  cyberbot_greeting_afternoon_2: 'cyberbot_greeting_afternoon_2_named',
  cyberbot_greeting_afternoon_3: 'cyberbot_greeting_afternoon_3_named',
  cyberbot_greeting_afternoon_4: 'cyberbot_greeting_afternoon_4_named',
  cyberbot_greeting_afternoon_5: 'cyberbot_greeting_afternoon_5_named',
  cyberbot_greeting_evening_2: 'cyberbot_greeting_evening_2_named',
  cyberbot_greeting_evening_3: 'cyberbot_greeting_evening_3_named',
  cyberbot_greeting_evening_4: 'cyberbot_greeting_evening_4_named',
  cyberbot_greeting_evening_5: 'cyberbot_greeting_evening_5_named',
  cyberbot_return_2: 'cyberbot_return_2_named',
  cyberbot_return_3: 'cyberbot_return_3_named',
  cyberbot_return_4: 'cyberbot_return_4_named',
  cyberbot_return_5: 'cyberbot_return_5_named',
  cyberbot_return_6: 'cyberbot_return_6_named',
  cyberbot_reaction_cursor: 'cyberbot_reaction_cursor_named',
  cyberbot_reaction_corner: 'cyberbot_reaction_corner_named',
  cyberbot_reaction_touch_1: 'cyberbot_reaction_touch_1_named',
  cyberbot_drag_release_1: 'cyberbot_drag_release_1_named',
  cyberbot_drag_release_4: 'cyberbot_drag_release_4_named',
  cyberbot_teleport_3: 'cyberbot_teleport_3_named',
  cyberbot_teleport_7: 'cyberbot_teleport_7_named',
  cyberbot_idle_1: 'cyberbot_idle_1_named',
  cyberbot_idle_8: 'cyberbot_idle_8_named',
};

export function cyberBotPhraseKeyWithName(key: TranslationKey, preferredName: string): TranslationKey {
  return preferredName ? namedPhrases[key] || key : key;
}

export const CYBERBOT_LAST_MENTION = 'cyberbot_last_name_mention';
const NAME_INTERVAL_MS = 10 * 60 * 1000;

// Persist only a timestamp. A rejected message must leave the next mention available.
export function deliverCyberBotLine(
  key: TranslationKey,
  name: string,
  deliver: (selected: TranslationKey) => boolean,
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  now = Date.now(),
) {
  const named = cyberBotPhraseKeyWithName(key, name);
  if (named === key) return deliver(key);
  const last = Number(storage.getItem(CYBERBOT_LAST_MENTION));
  if (last > 0 && last <= now && now - last < NAME_INTERVAL_MS) return deliver(key);
  if (!deliver(named)) return false;
  storage.setItem(CYBERBOT_LAST_MENTION, String(now));
  return true;
}
