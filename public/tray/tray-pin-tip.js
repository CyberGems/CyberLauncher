'use strict';



const CHEVRON_SVG = '<span class="overflow-badge"><svg viewBox="0 0 24 24"><polyline points="18 15 12 9 6 15"/></svg></span>';

function getApi() {
  return window.trayPinTip || (window.electronAPI && window.electronAPI.trayPinTip) || null;
}

const rootEl = document.getElementById('root');
const cardWrapEl = document.getElementById('cardWrap');
const tailSvgEl = document.getElementById('tailSvg');
const titleEl = document.getElementById('title');
const bodyEl = document.getElementById('body');
const dontShowCheckbox = document.getElementById('dontShowCheckbox');
const dontShowLabel = document.getElementById('dontShowLabel');
const dontShowWrap = dontShowCheckbox && typeof dontShowCheckbox.closest === 'function'
  ? dontShowCheckbox.closest('.dont-show-wrap')
  : null;
const gotItBtn = document.getElementById('gotItBtn');
const settingsBtn = document.getElementById('settingsBtn');
const settingsBtnLabel = document.getElementById('settingsBtnLabel');
const closeBtn = document.getElementById('closeBtn');

let latestData;

function updateUI(data) {
  latestData = data;
  const { labels: t, edge, tailOffset: tailOffsetPx, htmlLang, windowTitle } = data;
  document.documentElement.lang = htmlLang;
  document.title = windowTitle;
  document.documentElement.dataset.surface = ['default', 'gray', 'light'].includes(data.surfaceTheme) ? data.surfaceTheme : 'default';
  if (data.accentTint) document.documentElement.dataset.tint = data.accentTint;
  if (data.accentPalette) {
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--accent', data.accentPalette.accent);
    rootStyle.setProperty('--accent-strong', data.accentPalette.accentStrong);
    rootStyle.setProperty('--accent-rgb', data.accentPalette.rgbComma);
    rootStyle.setProperty('--accent-on', data.accentPalette.onAccent);
  }
  if (data.brandPalette) {
    const bp = data.brandPalette;
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--brand-base', bp.base);
    rootStyle.setProperty('--brand-mid', bp.mid);
    rootStyle.setProperty('--brand-bright', bp.bright);
    rootStyle.setProperty('--brand-tab', bp.tab);
    rootStyle.setProperty('--brand-line', bp.line);
  }

  titleEl.textContent = t.title;
  const inline = document.createElement('span');
  inline.className = 'overflow-inline';
  inline.textContent = t.bodyGlueWord + ' ';
  const glyph = document.createElement('span');
  glyph.innerHTML = CHEVRON_SVG;
  inline.append(glyph, document.createTextNode(t.bodyPunct));
  bodyEl.replaceChildren(document.createTextNode(t.bodyPrefix), inline, document.createTextNode(t.bodySuffix));
  dontShowLabel.textContent = t.dontShow;
  // Only the automatic first-run pass offers to remember the dismissal.
  const automatic = data.automatic === true;
  dontShowCheckbox.checked = automatic;
  if (dontShowWrap) dontShowWrap.style.display = automatic ? '' : 'none';
  gotItBtn.textContent = t.gotIt;
  settingsBtnLabel.textContent = t.openSettings;
  // "Close" wording, standardized suite-wide for the X button.
  closeBtn.setAttribute('aria-label', t.close);

  if (edge === 'top') {
    cardWrapEl.className = 'card-wrap edge-top';
  } else {
    cardWrapEl.className = 'card-wrap edge-bottom';
  }

  if (typeof tailOffsetPx === 'number' && tailOffsetPx > 0) {
    tailSvgEl.style.left = `${Math.round(tailOffsetPx)}px`;
  } else {
    tailSvgEl.style.left = 'calc(50% - 8px)';
  }

  reportSize();
}

function reportSize() {
  if (!rootEl) return;
  requestAnimationFrame(() => {
    const rect = rootEl.getBoundingClientRect();
    const w = Math.ceil(rect.width);
    const h = Math.ceil(rect.height);
    const api = getApi();
    if (api && api.ready && w > 0 && h > 0) {
      api.ready({ width: w, height: h });
    }
  });
}

function shouldRememberDismissal() {
  return Boolean(latestData && latestData.automatic === true && dontShowCheckbox.checked);
}

function dismiss() {
  const api = getApi();
  if (api && api.dismiss) {
    api.dismiss(shouldRememberDismissal());
  }
}

function openSettings() {
  const api = getApi();
  if (api && api.openSettings) {
    api.openSettings(shouldRememberDismissal());
  }
}

gotItBtn.addEventListener('click', (e) => {
  e.preventDefault();
  dismiss();
});

closeBtn.addEventListener('click', (e) => {
  e.preventDefault();
  dismiss();
});

settingsBtn.addEventListener('click', (e) => {
  e.preventDefault();
  openSettings();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    e.preventDefault();
    dismiss();
  }
});

// Context menu disabled
document.addEventListener('contextmenu', (e) => e.preventDefault());

// Initialize with default language
// The native host supplies the first localized snapshot before reveal.

// Subscribe to IPC data
function initIpc() {
  const api = getApi();
  if (!api || !api.onData) return false;
  api.onData((data) => {
    if (data) {
      updateUI(data.refresh && latestData ? { ...latestData, ...data } : data);
    }
  });
  return true;
}

if (!initIpc()) {
  window.addEventListener('DOMContentLoaded', () => {
    if (!initIpc()) {
      setTimeout(initIpc, 60);
    }
  });
}
