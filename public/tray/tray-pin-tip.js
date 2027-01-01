'use strict';



const CHEVRON_SVG = '<span class="overflow-badge"><svg viewBox="0 0 24 24"><polyline points="18 15 12 9 6 15"/></svg></span>';

function getApi() {
  return window.trayPinTip || (window.electronAPI && window.electronAPI.trayPinTip) || null;
}

const rootEl = document.getElementById('root');
const stageEl = document.querySelector('.tray-pin-anim-stage');

/** Hold the choreography until the app icon is decoded, then let it start
    from the top so the first run never shows an empty source cell. */
function warmAnimationIcon() {
  if (!stageEl) return;
  let settled = false;
  const markReady = () => {
    if (settled) return;
    settled = true;
    stageEl.classList.add('is-ready');
  };
  if (typeof Image === 'undefined') {
    markReady();
    return;
  }
  const probe = new Image();
  probe.onload = markReady;
  probe.onerror = markReady;
  probe.src = '../icon.png';
  if (typeof probe.decode === 'function') {
    probe.decode().then(markReady).catch(markReady);
  }
  setTimeout(markReady, 1500);
}

warmAnimationIcon();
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
const gotItBtnLabel = document.getElementById('gotItBtnLabel');
const closeBtn = document.getElementById('closeBtn');

let latestData;

function parseColorChannels(color) {
  if (typeof color !== 'string') return null;
  const trimmed = color.trim();
  const hexMatch = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(trimmed);
  if (hexMatch) {
    const hex = hexMatch[1].length === 3
      ? hexMatch[1].split('').map((c) => c + c).join('')
      : hexMatch[1];
    return [0, 2, 4].map((index) => parseInt(hex.slice(index, index + 2), 16));
  }
  const rgbMatch = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*[\d.]+)?\s*\)$/i.exec(trimmed);
  if (rgbMatch) {
    return [1, 2, 3].map((index) => Math.max(0, Math.min(255, Number(rgbMatch[index]))));
  }
  return null;
}

/** Keep the accent hue, darkening only as far as white foreground ink requires. */
function withReadableWhiteText(color) {
  const channels = parseColorChannels(color);
  if (!channels) return '#0e7490';
  for (let step = 100; step >= 0; step--) {
    const rgb = channels.map((channel) => Math.round(channel * step / 100));
    const linear = rgb.map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    const luminance = linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
    if (1.05 / (luminance + 0.05) >= 4.5) {
      return '#' + rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('');
    }
  }
  return '#000000';
}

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
    rootStyle.setProperty('--pin-primary-fill', withReadableWhiteText(data.accentPalette.accent));
    rootStyle.setProperty(
      '--pin-primary-fill-hover',
      withReadableWhiteText(data.accentPalette.accentStrong || data.accentPalette.accent),
    );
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
  gotItBtnLabel.textContent = t.gotIt;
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
