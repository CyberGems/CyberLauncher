import { DEFAULT_LANGUAGE, LANGUAGES, isLanguageCode, type LanguageCode } from '../shared/i18n/languages';
import { translate } from '../shared/i18n/translate';
import type { TranslationKey } from './locales';
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import './components/companion/approved/cyberbot-review.css';
import { CyberBotReviewContext, type CyberBotReviewState } from './components/companion/approved/CyberBotReviewContext';
import { CustomSelect } from './components/CustomSelect';
import { Checkbox } from './components/Checkbox';



const reviewFaceKeys = {
  "launcher": "review_launcher",
  "marquee": "review_marquee",
  "terminal": "review_terminal",
  "curious": "review_curious",
  "flight": "review_flight",
  "sleeping": "review_sleeping",
  "alert": "review_alert",
  "launcher-top": "review_launcher_top",
  "default": "review_default",
  "focused": "review_focused",
  "delighted": "review_delighted",
  "affectionate": "review_affectionate",
  "sparkle": "review_sparkle",
  "wink": "review_wink",
  "scared": "review_scared",
  "storage": "review_storage",
  "success": "review_success",
  "speaking": "review_speakingFace"
} satisfies Record<string, TranslationKey>;

function Review() {
  const [language, setLanguage] = useState<LanguageCode>(DEFAULT_LANGUAGE);
  const [visible, setVisible] = useState(true);
  const [live, setLive] = useState(false);
  const [state, setState] = useState<CyberBotReviewState>({ face: 'launcher', marqueeMode: 'screen', speaking: false, motion: true });
  const t = (translationKey: TranslationKey) => translate(language, translationKey);
  return <CyberBotReviewContext.Provider value={live ? null : state}>
    <App />
    <aside className="cyberbot-review-controls" data-no-hide data-cyberbot-obstacle={live ? undefined : "bounds"} aria-label={t('review_title')}>
      {visible ? <>
        <div className="cyberbot-review-heading"><strong>{t('review_title')}</strong>
          <CustomSelect
            size="sm"
            align="right"
            className="!w-[116px] shrink-0"
            triggerClassName="bg-[#0f172a]"
            ariaLabel={t('review_controls_language')}
            value={language}
            onChange={(val) => isLanguageCode(val) && setLanguage(val)}
            options={LANGUAGES.map(({ code, nativeName }) => ({ value: code, label: nativeName }))}
          />
        </div>
        <p>{t('review_description')}</p>
        <button type="button" aria-pressed={live} onClick={() => setLive(value => !value)}>{live ? t('review_inspect') : t('review_live')}</button>
        <div className="cyberbot-review-faces">{(['launcher', 'marquee', 'terminal', 'curious', 'flight', 'sleeping', 'alert', 'launcher-top', 'default', 'focused', 'delighted', 'affectionate', 'sparkle', 'wink', 'scared', 'storage', 'success', 'speaking'] as const).map(face =>
          <button type="button" key={face} aria-pressed={!live && state.face === face} onClick={() => { setLive(false); setState(s => ({ ...s, face })); }}>{t(reviewFaceKeys[face])}</button>)}</div>
        <label><Checkbox disabled={live} checked={state.marqueeMode === 'screen'} onChange={(checked) => setState(s => ({ ...s, marqueeMode: checked ? 'screen' : 'paused' }))} /><span>{t('review_screen')}</span></label>
        <label><Checkbox checked={state.speaking} onChange={(checked) => setState(s => ({ ...s, speaking: checked }))} /><span>{t('review_speaking')}</span></label>
        <label><Checkbox checked={state.motion} onChange={(checked) => setState(s => ({ ...s, motion: checked }))} /><span>{t('review_motion')}</span></label>
        <p>{t('review_note')}</p>
        <button type="button" onClick={() => setVisible(false)}>{t('review_close')}</button>
      </> : <button type="button" onClick={() => setVisible(true)}>{t('review_show')}</button>}
    </aside>
  </CyberBotReviewContext.Provider>;
}

createRoot(document.getElementById('root')!).render(<Review />);
