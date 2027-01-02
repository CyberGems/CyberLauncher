'use strict';

const ICONS = {
  star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>',
  bot: '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="12" rx="3"/><path d="M12 8V4M10 4h4M8 13v2m8-2v2"/></svg>',
  window: '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><line x1="10" y1="4" x2="10" y2="8"/><line x1="2" y1="8" x2="22" y2="8"/><line x1="6" y1="4" x2="6" y2="8"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  store: '<svg viewBox="0 0 24 24"><path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/></svg>',
  settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  folder: '<svg viewBox="0 0 24 24"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>',
  recent: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>',
  help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  bug: '<svg viewBox="0 0 24 24"><path d="M8 2l1.5 2M16 2l-1.5 2M9 7h6a3 3 0 0 1 3 3v4a6 6 0 0 1-12 0v-4a3 3 0 0 1 3-3z"/><path d="M3 13h3M18 13h3M4 6l2 2M20 6l-2 2M5 20l2-2M19 20l-2-2"/></svg>',
  clipboard: '<svg viewBox="0 0 24 24"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2"/><path d="M8 12h8M8 16h5"/></svg>',
  keyboard: '<svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/></svg>',
  diamond: '<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/><path d="M9 3l3 6 3-6"/></svg>',
  quit: '<svg viewBox="0 0 24 24"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M8 3h8l-1 5 3 3v2H6v-2l3-3z"/><path d="M12 13v8"/></svg>',
  faq: '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  tag: '<svg viewBox="0 0 24 24"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>',
  tag: '<svg viewBox="0 0 24 24"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
  about: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  update: '<svg viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>',
  chevron: '<svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"/></svg>',
  chevronLeft: '<svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"/></svg>',
  arrowRight: '<svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
  appDefault: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
};

function getApi() {
  return window.trayMenu || (window.electronAPI && window.electronAPI.trayMenu) || null;
}
const stageEl = document.getElementById('stage');
const cardEl = document.getElementById('card');
const headEl = document.getElementById('head');
const headDividerEl = document.getElementById('headDivider');
const groupEl = document.getElementById('group');
const exitDividerEl = document.getElementById('exitDivider');
const exitGroupEl = document.getElementById('exitGroup');
const flyoutRecentsEl = document.getElementById('flyoutRecents');
const flyoutHelpEl = document.getElementById('flyoutHelp');
const flyoutNewEl = document.getElementById('flyoutNew');
const flyoutSuiteEl = document.getElementById('flyoutSuite');

const MAIN_RECENTS_LIMIT = 3;

let currentState = { recents: [], suiteApps: [], labels: {} };
let activeFlyout = null;
let flyoutOpenTimer = null;
let flyoutCloseTimer = null;

function cancelFlyoutTimers() {
  if (flyoutOpenTimer) {
    clearTimeout(flyoutOpenTimer);
    flyoutOpenTimer = null;
  }
  if (flyoutCloseTimer) {
    clearTimeout(flyoutCloseTimer);
    flyoutCloseTimer = null;
  }
}

function getFlyoutElement(target) {
  if (target === 'recents') return flyoutRecentsEl;
  if (target === 'help') return flyoutHelpEl;
  if (target === 'new') return flyoutNewEl;
  if (target === 'suite') return flyoutSuiteEl;
  return null;
}

// Aligns the flyout with the row that opened it, clamped inside its slot so
// a long flyout on a low row never spills past the stage's bottom edge.
function positionFlyoutAtTrigger(el, trigger) {
  if (!el || !trigger || !el.parentElement) return;
  const triggerRect = trigger.getBoundingClientRect();
  const slotRect = el.parentElement.getBoundingClientRect();
  const maxTop = Math.max(0, slotRect.height - el.offsetHeight);
  const top = Math.min(Math.max(triggerRect.top - slotRect.top, 0), maxTop);
  el.style.top = `${top}px`;
  el.style.bottom = 'auto';
}

function setActiveFlyout(target) {
  activeFlyout = target;
  const flyouts = [
    ['recents', flyoutRecentsEl],
    ['help', flyoutHelpEl],
    ['new', flyoutNewEl],
    ['suite', flyoutSuiteEl],
  ];
  const triggers = cardEl ? cardEl.querySelectorAll('[data-flyout-trigger]') : [];
  for (const [id, el] of flyouts) {
    if (!el) continue;
    const isOpen = id === activeFlyout;
    if (isOpen) {
      const trigger = [...triggers].find((btn) => btn.dataset.flyoutTrigger === id);
      positionFlyoutAtTrigger(el, trigger);
    }
    el.classList.toggle('is-open', isOpen);
    el.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
  }
  for (const btn of triggers) {
    const isOpen = btn.dataset.flyoutTrigger === activeFlyout;
    btn.classList.toggle('is-flyout-open', isOpen);
    btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  }
}

function scheduleFlyoutOpen(target) {
  cancelFlyoutTimers();
  if (activeFlyout === target) return;
  const delay = activeFlyout !== null ? 60 : 120;
  flyoutOpenTimer = setTimeout(() => {
    flyoutOpenTimer = null;
    setActiveFlyout(target);
  }, delay);
}

function scheduleFlyoutClose() {
  cancelFlyoutTimers();
  if (activeFlyout === null) return;
  flyoutCloseTimer = setTimeout(() => {
    flyoutCloseTimer = null;
    setActiveFlyout(null);
  }, 220);
}

function openFlyoutAndFocusFirst(target) {
  cancelFlyoutTimers();
  setActiveFlyout(target);
  requestAnimationFrame(() => {
    const el = getFlyoutElement(target);
    if (!el) return;
    const firstBtn = el.querySelector('button.item:not(.item-empty)');
    if (firstBtn) firstBtn.focus();
  });
}

function closeFlyoutAndReturnFocus() {
  const prev = activeFlyout;
  cancelFlyoutTimers();
  setActiveFlyout(null);
  if (prev && cardEl) {
    const trigger = cardEl.querySelector(`[data-flyout-trigger="${prev}"]`);
    if (trigger) trigger.focus();
  }
}



function t(key, vars = {}) {
  let text = currentState.labels[key] || '';
  for (const [k, v] of Object.entries(vars)) {
    text = text.replace(`{${k}}`, String(v));
  }
  return text;
}

function makeSeparator() {
  const sep = document.createElement('div');
  sep.className = 'submenu-divider';
  sep.setAttribute('role', 'separator');
  return sep;
}

function makeItem(def) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute('role', 'menuitem');
  btn.className = 'item' + (def.danger ? ' item-danger' : '') + (def.donate ? ' item-donate' : '') + (def.stacked ? ' item-stacked' : '');
  // App-style bubble via [data-tooltip]; a native title would use the OS style.
  if (def.title) btn.dataset.tooltip = def.title;

  if (def.img) {
    const img = document.createElement('img');
    img.className = def.stacked ? 'item-suite-img' : 'item-img';
    img.src = def.img;
    img.alt = '';
    img.draggable = false;
    img.addEventListener('error', () => {
      img.style.display = 'none';
      if (!def.stacked) {
        const fallbackIco = document.createElement('span');
        fallbackIco.className = 'item-ico';
        fallbackIco.innerHTML = ICONS.appDefault;
        btn.prepend(fallbackIco);
      }
    }, { once: true });
    btn.appendChild(img);
  } else if (def.icon) {
    const ico = document.createElement('span');
    ico.className = 'item-ico';
    ico.innerHTML = ICONS[def.icon] || ICONS.appDefault;
    btn.appendChild(ico);
  }

  if (def.stacked) {
    const copy = document.createElement('div');
    copy.className = 'item-copy';
    const name = document.createElement('div');
    name.className = 'item-name';
    name.textContent = def.label;
    copy.appendChild(name);
    if (def.desc) {
      const desc = document.createElement('div');
      desc.className = 'item-desc';
      desc.textContent = def.desc;
      copy.appendChild(desc);
    }
    btn.appendChild(copy);
  } else {
    const lbl = document.createElement('span');
    lbl.className = 'item-label';
    lbl.textContent = def.label;
    btn.appendChild(lbl);
  }

  if (def.shortcut) {
    const sc = document.createElement('span');
    sc.className = 'item-shortcut';
    sc.textContent = def.shortcut;
    btn.appendChild(sc);
  }

  if (def.toggle !== undefined) {
    btn.setAttribute('role', 'menuitemcheckbox');
    btn.setAttribute('aria-checked', def.toggle ? 'true' : 'false');
    const sw = document.createElement('span');
    sw.className = 'item-toggle' + (def.toggle ? ' on' : '');
    sw.setAttribute('aria-hidden', 'true');
    const knob = document.createElement('span');
    knob.className = 'item-toggle-knob';
    sw.appendChild(knob);
    btn.appendChild(sw);
  }

  if (def.trailingIcon) {
    const ch = document.createElement('span');
    ch.className = 'item-chevron';
    ch.innerHTML = ICONS[def.trailingIcon] || ICONS.chevron;
    btn.appendChild(ch);
  }

  if (def.localAction) {
    btn.dataset.flyoutTrigger = def.localAction;
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', activeFlyout === def.localAction ? 'true' : 'false');
    if (activeFlyout === def.localAction) {
      btn.classList.add('is-flyout-open');
    }
    btn.addEventListener('mouseenter', () => {
      scheduleFlyoutOpen(def.localAction);
    });
  } else if (def.inMainCard) {
    btn.addEventListener('mouseenter', () => {
      scheduleFlyoutClose();
    });
  }

  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (def.localAction) {
      cancelFlyoutTimers();
      setActiveFlyout(activeFlyout === def.localAction ? null : def.localAction);
    } else if (def.action) {
      cancelFlyoutTimers();
      setActiveFlyout(null);
      const api = getApi();
      console.log('[TRAY-CLICK] action:', def.action, 'api present:', Boolean(api));
      if (api && api.action) {
        api.action(def.action, def.payload);
      } else {
        console.warn('[TRAY-CLICK-WARN] action ignored, api is:', api);
      }
    }
  });

  return btn;
}

function makeRecentAdminButton(recent) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute('role', 'menuitem');
  btn.className = 'item item-admin-action';
  btn.setAttribute('aria-label', t('app_admin_title'));
  btn.dataset.tooltip = t('app_admin_title');
  const ico = document.createElement('span');
  ico.className = 'item-admin-ico';
  ico.innerHTML = ICONS.shield;
  btn.appendChild(ico);
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    cancelFlyoutTimers();
    setActiveFlyout(null);
    const api = getApi();
    if (api && api.action) api.action('launch-recent-admin', recent);
  });
  return btn;
}

function makeRecentRow(recent, def) {
  const row = document.createElement('div');
  row.className = 'item-row';
  row.appendChild(makeItem(def));
  if (recent && recent.isAdmin && recent.adminSupported) row.appendChild(makeRecentAdminButton(recent));
  return row;
}

function renderHead() {
  headEl.replaceChildren();
  headDividerEl.style.display = 'block';
  const version = currentState.version;
  headEl.className = 'head';
  headEl.setAttribute('role', 'button');
  headEl.setAttribute('tabindex', '0');

  const logo = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  logo.setAttribute('viewBox', '0 0 1164 1164');
  logo.setAttribute('fill-rule', 'evenodd');
  logo.setAttribute('clip-rule', 'evenodd');
  logo.setAttribute('aria-hidden', 'true');
  logo.setAttribute('focusable', 'false');
  logo.setAttribute('class', 'head-logo');
  logo.innerHTML = `<defs><clipPath id="cyberlauncher-tray-clip"><path d="M255 22l655 0c127,0 232,105 232,233l0 655c0,127 -105,232 -232,232l-655 0c-128,0 -233,-105 -233,-232l0 -655c0,-128 105,-233 233,-233z"/></clipPath></defs><path fill="var(--brand-base, #11161f)" d="M255 22l655 0c127,0 232,105 232,233l0 655c0,127 -105,232 -232,232l-655 0c-128,0 -233,-105 -233,-232l0 -655c0,-128 105,-233 233,-233z"/><g clip-path="url(#cyberlauncher-tray-clip)"><path fill="var(--brand-bright, #5fd4e8)" d="M-214 951l489 454c-12,-32 -15,-103 -12,-133 3,-43 6,-87 20,-134 24,-82 63,-191 115,-271l-81 -75c-73,57 -236,132 -332,151 -22,4 -48,9 -68,11l-131 -3z"/><ellipse fill="var(--brand-bright, #5fd4e8)" transform="matrix(0.773896 -0.633312 0.633312 0.773896 307.453 1155.54)" rx="98" ry="116"/><ellipse fill="var(--brand-bright, #5fd4e8)" transform="matrix(0.744281 -0.667867 0.667867 0.744281 20.8148 908.502)" rx="98" ry="116"/></g><path fill="var(--brand-tab, #7bc6d4)" fill-rule="nonzero" d="M910 45l-655 0 0 -45 655 0 0 0 0 45zm254 210l-45 0 0 0 0 -11 -1 -11 -1 -10 -2 -11 -2 -10 -3 -10 -3 -9 -4 -10 -4 -9 -5 -9 -5 -9 -6 -9 -5 -8 -7 -8 -6 -7 -7 -8 -8 -7 -7 -6 -8 -6 -8 -6 -9 -6 -9 -5 -9 -5 -9 -4 -10 -4 -9 -3 -10 -3 -10 -2 -11 -2 -10 -1 -11 -1 -10 0 0 -45 13 0 13 1 12 2 13 2 12 3 12 4 12 4 12 4 11 5 11 6 10 6 11 7 10 7 9 7 10 8 9 9 8 9 8 9 8 10 7 9 6 11 6 10 6 11 5 12 5 11 4 12 3 12 3 12 2 13 2 13 1 13 0 13 0 0zm-45 655l0 -655 45 0 0 655 0 0 -45 0zm-209 254l0 -45 0 0 10 0 11 -1 10 -1 11 -2 10 -2 10 -3 9 -3 10 -4 9 -4 9 -5 9 -5 9 -6 8 -5 8 -7 7 -6 8 -7 7 -8 6 -7 7 -8 5 -8 6 -9 5 -9 5 -9 4 -9 4 -10 3 -9 3 -10 2 -10 2 -11 1 -10 1 -11 0 -10 45 0 0 13 -1 12 -2 13 -2 13 -3 12 -3 12 -4 12 -5 11 -5 12 -6 11 -6 10 -6 11 -7 10 -8 9 -8 9 -8 9 -9 9 -10 8 -9 7 -10 7 -11 7 -10 6 -11 6 -11 5 -12 5 -12 4 -12 3 -12 3 -13 2 -12 2 -13 1 -13 0 0 0zm-655 -45l655 0 0 45 -655 0 0 0 0 -45zm-255 -209l45 0 0 0 0 10 1 11 1 10 2 11 2 10 3 10 4 9 3 10 5 9 4 9 5 9 6 9 6 8 6 8 7 7 7 8 7 7 7 6 8 7 9 5 8 6 9 5 9 5 9 4 10 4 10 3 9 3 11 2 10 2 10 1 11 1 11 0 0 45 -13 0 -13 -1 -13 -2 -12 -2 -13 -3 -12 -3 -12 -4 -11 -5 -12 -5 -11 -6 -10 -6 -11 -7 -10 -7 -9 -7 -9 -8 -9 -9 -9 -9 -8 -9 -7 -9 -7 -10 -7 -11 -6 -10 -6 -11 -5 -12 -4 -11 -4 -12 -4 -12 -3 -12 -2 -13 -2 -13 -1 -12 0 -13 0 0zm45 -655l0 655 -45 0 0 -655 0 0 45 0zm210 -255l0 45 0 0 -11 0 -11 1 -10 1 -10 2 -11 2 -9 3 -10 3 -10 4 -9 4 -9 5 -9 5 -8 6 -9 6 -8 6 -7 6 -7 7 -7 8 -7 7 -6 8 -6 8 -6 9 -5 9 -4 9 -5 9 -3 10 -4 9 -3 10 -2 10 -2 11 -1 10 -1 11 0 11 -45 0 0 -13 1 -13 2 -13 2 -13 3 -12 4 -12 4 -12 4 -11 5 -12 6 -11 6 -10 7 -11 7 -9 7 -10 8 -9 9 -9 9 -9 9 -8 9 -7 10 -7 11 -7 10 -6 11 -6 12 -5 11 -4 12 -4 12 -4 13 -3 12 -2 13 -2 13 -1 13 0 0 0z"/><path fill="var(--brand-mid, #249bb3)" d="M470 401c-42,-1 -81,0 -129,14 -42,12 -90,34 -130,65 -23,19 -45,45 -9,59l66 18c26,8 110,37 130,57 -3,10 -5,24 -8,35 -3,13 -6,24 -8,36 -4,17 -6,20 9,35 13,11 25,23 37,35 12,11 23,23 35,34 16,16 18,14 36,9 12,-3 23,-6 35,-9 9,-3 28,-7 35,-10 35,37 64,139 80,186 18,56 53,10 74,-23 18,-30 34,-64 43,-94 7,-24 15,-62 15,-87l-1 -53c-2,-11 6,-14 16,-24 7,-7 15,-15 23,-24 85,-92 125,-190 139,-306 4,-26 6,-57 7,-82l-1 -35c1,-19 -8,-32 -29,-35 -15,-3 -73,3 -93,5 -56,7 -125,20 -186,50 -33,15 -61,32 -93,56 -50,39 -55,53 -93,88z"/><path fill="var(--brand-line, #e6e8ec)" stroke="var(--brand-tab, #7bc6d4)" stroke-width="25" stroke-miterlimit="22.9256" d="M783 374c-34,-28 -92,-25 -124,16 -7,10 -12,20 -15,31 -2,8 -4,23 -2,31 4,24 11,44 34,61 34,26 91,24 122,-16 28,-36 26,-90 -15,-123z"/>`;

  const titleWrap = document.createElement('span');
  titleWrap.className = 'head-title';
  titleWrap.innerHTML = `<span class="brand-wordmark"><span class="brand-wordmark__prefix">Cyber</span><span class="brand-wordmark__suffix">Launcher</span></span> <span class="head-ver">v${version}</span>`;
  if (currentState && currentState.dev) {
    const devChip = document.createElement('span');
    devChip.className = 'head-dev';
    devChip.textContent = 'Dev';
    titleWrap.appendChild(devChip);
  }

  headEl.appendChild(logo);
  headEl.appendChild(titleWrap);
  headEl.dataset.tooltip = t('native_menu_about');
  headEl.onmouseenter = () => {
    scheduleFlyoutClose();
  };
  headEl.onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const api = getApi();
    if (api && api.action) api.action('about-modal');
  };
  headEl.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      const api = getApi();
      if (api && api.action) api.action('about-modal');
    }
  };
}

function makeSuiteBrandHead(brandNode) {
  const head = document.createElement('div');
  head.className = 'flyout-head';
  head.appendChild(brandNode);
  return head;
}

function makeFlyoutDivider() {
  const div = document.createElement('div');
  div.className = 'divider';
  return div;
}

function renderMainView() {
  const isVis = Boolean(currentState && currentState.isVisible);
  const shortcut = currentState?.shortcut;
  const showRecents = currentState ? currentState.showTrayRecents !== false : true;
  const showSuite = currentState ? currentState.showSuiteRecommendations !== false : true;
  const recents = (currentState && Array.isArray(currentState.recents)) ? currentState.recents : [];

  const items = [];

  // Live status row
  const statusRow = document.createElement('div');
  statusRow.className = 'status-row';
  statusRow.innerHTML = `
    <span class="status-dot ${isVis ? 'active' : 'idle'}" aria-hidden="true"></span>
    <span class="status-text">${isVis ? t('native_menu_statusVisible') : t('native_menu_statusHidden')}</span>
  `;
  statusRow.addEventListener('mouseenter', () => scheduleFlyoutClose());
  items.push(statusRow);

  // Show / Hide action
  items.push(
    makeItem({
      action: isVis ? 'hide' : 'show',
      icon: 'window',
      label: isVis ? t('native_menu_hide') : t('native_menu_show'),
      shortcut: shortcut || undefined,
      inMainCard: true,
    })
  );

  // New submenu
  items.push(
    makeItem({
      localAction: 'new',
      icon: 'plus',
      label: t('native_menu_new'),
      trailingIcon: 'chevron',
    })
  );

  // Settings
  items.push(
    makeItem({
      action: 'settings',
      icon: 'settings',
      label: t('native_menu_settings'),
      inMainCard: true,
    })
  );

  items.push(makeItem({
    action: 'set-floating-cyberbot-enabled',
    payload: !currentState?.floatingCyberBotEnabled,
    icon: 'bot',
    label: t('native_menu_floatingCyberBot'),
    shortcut: currentState?.floatingCyberBotShortcut,
    toggle: Boolean(currentState?.floatingCyberBotEnabled),
    inMainCard: true,
  }));

  // Recent apps (Integrated top 3 apps for 1-click launch + side-by-side flyout for full list)
  if (showRecents) {
    items.push(makeSeparator());

    const labelRow = document.createElement('div');
    labelRow.className = 'section-label';
    labelRow.textContent = t('native_menu_recentsTitle');
    items.push(labelRow);

    if (recents.length > 0) {
      const topRecents = recents.slice(0, MAIN_RECENTS_LIMIT);
      for (const r of topRecents) {
        let iconSrc = r.iconPath;
        if (iconSrc && !iconSrc.startsWith('data:') && !iconSrc.startsWith('http') && !iconSrc.startsWith('local-resource:')) {
          iconSrc = `local-resource:///${iconSrc.replace(/\\/g, '/')}`;
        }
        items.push(
          makeRecentRow(r, {
            action: 'launch-recent',
            payload: r,
            img: iconSrc || undefined,
            icon: iconSrc ? undefined : (r.type === 'folder' ? 'folder' : 'clock'),
            label: r.name,
            title: r.path,
            inMainCard: true,
          })
        );
      }

      if (recents.length > MAIN_RECENTS_LIMIT) {
        items.push(
          makeItem({
            localAction: 'recents',
            icon: 'recent',
            label: t('native_menu_viewAllRecents', { count: Math.min(recents.length, 10) }),
            trailingIcon: 'chevron',
          })
        );
      }
    } else {
      const emptyRow = document.createElement('div');
      emptyRow.className = 'item item-empty';
      emptyRow.innerHTML = `<span class="item-ico">${ICONS.clock}</span><span class="item-label item-empty-label">${t('native_menu_noRecents')}</span>`;
      items.push(emptyRow);
    }
  }

  // Side-by-side flyout submenus
  items.push(makeSeparator());
  items.push(
    makeItem({
      localAction: 'help',
      icon: 'help',
      label: t('native_menu_help'),
      trailingIcon: 'chevron',
    })
  );

  if (showSuite) {
    items.push(
      makeItem({
        localAction: 'suite',
        icon: 'diamond',
        label: t('native_menu_suite'),
        trailingIcon: 'chevron',
      })
    );
  }

  groupEl.replaceChildren(...items);

  // Exit button
  exitDividerEl.style.display = 'block';
  exitGroupEl.style.display = 'flex';
  exitGroupEl.replaceChildren(
    makeItem({
      action: 'quit',
      icon: 'quit',
      label: t('native_menu_quit'),
      danger: true,
      inMainCard: true,
    })
  );
}

function renderNewFlyout() {
  if (!flyoutNewEl) return;
  const group = document.createElement('div');
  group.className = 'group group-bottom';
  group.replaceChildren(
    makeItem({ action: 'new-app', icon: 'plus', label: t('native_menu_newAccess') }),
    makeItem({ action: 'import-store', icon: 'store', label: t('native_menu_importStore') })
  );
  flyoutNewEl.replaceChildren(group);
}

function renderHelpFlyout() {
  if (!flyoutHelpEl) return;
  const group = document.createElement('div');
  group.className = 'group group-bottom';
  group.replaceChildren(
    makeItem({ action: 'open-shortcuts', icon: 'keyboard', label: t('native_menu_keyboardShortcuts') }),
    makeItem({ action: 'help-docs', icon: 'book', label: t('native_menu_docs') }),
    makeItem({ action: 'help-faq', icon: 'faq', label: t('native_menu_faq') }),
    makeItem({ action: 'help-changelog', icon: 'tag', label: t('native_menu_changelog') }),
    makeItem({ action: 'help-report-issue', icon: 'bug', label: t('native_menu_reportIssue') }),
    makeItem({ action: 'help-copy-diagnostics', icon: 'clipboard', label: t('native_menu_copyDiagnostics') }),
    makeSeparator(),
    makeItem({ action: 'help-star', icon: 'star', label: t('native_menu_star') }),
    makeItem({ action: 'help-website', icon: 'diamond', label: t('native_menu_website') }),
    makeItem({ action: 'help-donate', icon: 'heart', label: t('native_menu_donate'), donate: true }),
    makeSeparator(),
    makeItem({ action: 'help-pin', icon: 'pin', label: t('native_menu_pin') }),
    makeSeparator(),
    makeItem({ action: 'check-updates', icon: 'update', label: t('native_menu_updates') }),
    makeItem({ action: 'about-modal', icon: 'about', label: t('native_menu_about') })
  );
  flyoutHelpEl.replaceChildren(group);
}

function renderSuiteFlyout() {
  if (!flyoutSuiteEl) return;
  const apps = (currentState && Array.isArray(currentState.suiteApps)) ? currentState.suiteApps : [];
  const sisterApps = apps.filter((a) => a && a.slug !== 'cyberlauncher');

  const brandBtn = document.createElement('button');
  brandBtn.type = 'button';
  brandBtn.className = 'suite-brand-mark';
  brandBtn.innerHTML = `<img class="suite-brand-logo" src="../assets/cybergems-logo.svg" alt="" onerror="this.src='../assets/cybergems-logo.png'"><span class="suite-brand-name">CyberGems</span>`;
  brandBtn.onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const api = getApi();
    if (api && api.action) api.action('suite-home');
  };

  const items = sisterApps.map((app) => {
    return makeItem({
      action: 'suite-app',
      payload: { site: app.site, slug: app.slug },
      img: `../assets/suite/${app.slug}.png`,
      icon: 'diamond',
      label: app.name,
      desc: app.desc,
      stacked: true,
    });
  });

  items.push(makeSeparator());
  items.push(
    makeItem({
      action: 'suite-view-all',
      icon: 'arrowRight',
      label: t('native_menu_viewAllSuite'),
    })
  );

  const group = document.createElement('div');
  group.className = 'group group-bottom';
  group.replaceChildren(...items);

  flyoutSuiteEl.replaceChildren(
    makeSuiteBrandHead(brandBtn),
    makeFlyoutDivider(),
    group
  );
}

function renderRecentsFlyout() {
  if (!flyoutRecentsEl) return;
  const recents = ((currentState && Array.isArray(currentState.recents)) ? currentState.recents : []).slice(0, 10);
  const group = document.createElement('div');
  group.className = 'group group-bottom';

  if (recents.length === 0) {
    const emptyRow = document.createElement('div');
    emptyRow.className = 'item item-empty';
    emptyRow.innerHTML = `<span class="item-ico">${ICONS.clock}</span><span class="item-label item-empty-label">${t('native_menu_noRecents')}</span>`;
    group.replaceChildren(emptyRow);
  } else {
    const items = recents.map((r, i) => {
      let iconSrc = r.iconPath;
      if (iconSrc && !iconSrc.startsWith('data:') && !iconSrc.startsWith('http') && !iconSrc.startsWith('local-resource:')) {
        iconSrc = `local-resource:///${iconSrc.replace(/\\/g, '/')}`;
      }
      const num = i + 1;
      const shortcutKey = num === 10 ? '0' : String(num);
      return makeRecentRow(r, {
        action: 'launch-recent',
        payload: r,
        img: iconSrc || undefined,
        icon: iconSrc ? undefined : (r.type === 'folder' ? 'folder' : 'clock'),
        label: `${num}. ${r.name}`,
        shortcut: `Alt+${shortcutKey}`,
        title: r.path,
      });
    });
    group.replaceChildren(...items);
  }

  flyoutRecentsEl.replaceChildren(group);
}

function renderView(prepared = false) {
  if (stageEl) {
    stageEl.dataset.flyoutSide = currentState?.flyoutSide === 'right' ? 'right' : 'left';
    stageEl.dataset.verticalAlign = currentState?.verticalAlign === 'top' ? 'top' : 'bottom';
  }

  renderHead();
  groupEl.className = 'group';
  renderMainView();
  renderRecentsFlyout();
  renderNewFlyout();
  renderHelpFlyout();
  renderSuiteFlyout();

  const showRecents = currentState ? currentState.showTrayRecents !== false : true;
  const showSuite = currentState ? currentState.showSuiteRecommendations !== false : true;
  const recents = (currentState && Array.isArray(currentState.recents)) ? currentState.recents : [];
  if (activeFlyout === 'recents' && (!showRecents || recents.length <= MAIN_RECENTS_LIMIT)) {
    activeFlyout = null;
  } else if (activeFlyout === 'suite' && !showSuite) {
    activeFlyout = null;
  }
  setActiveFlyout(activeFlyout);

  reportSize(prepared);
}

function measureCardHeight(el) {
  if (!el) return 0;
  return Math.max(el.scrollHeight, Math.ceil(el.getBoundingClientRect().height));
}

let revealRaf = null;

function cancelPendingReveal() {
  if (revealRaf !== null) { cancelAnimationFrame(revealRaf); revealRaf = null; }
}

function sendMeasuredSize(prepared) {
  if (!cardEl) return;
  if (stageEl) void stageEl.offsetWidth;
  const pad = 24;
  const showRecents = currentState ? currentState.showTrayRecents !== false : true;
  const showSuite = currentState ? currentState.showSuiteRecommendations !== false : true;
  const recents = (currentState && Array.isArray(currentState.recents)) ? currentState.recents : [];

  const mainH = measureCardHeight(cardEl);
  const helpH = measureCardHeight(flyoutHelpEl);
  const newH = measureCardHeight(flyoutNewEl);
  const suiteH = showSuite ? measureCardHeight(flyoutSuiteEl) : 0;
  const recentsH = (showRecents && recents.length > MAIN_RECENTS_LIMIT) ? measureCardHeight(flyoutRecentsEl) : 0;

  const cardH = Math.max(mainH, helpH, newH, suiteH, recentsH);
  const h = Math.ceil(cardH + 2 * pad);
  const w = Math.ceil(cardEl.offsetWidth + 2 * pad);
  const api = getApi();
  if (api && api.ready && w > 0 && h > 0) {
    api.ready({ width: w, height: h, view: 'main', prepared: Boolean(prepared) });
  }
}

function reportSize(prepared) {
  sendMeasuredSize(prepared);
}

function hideMenu() {
  cancelFlyoutTimers();
  setActiveFlyout(null);
  const api = getApi();
  if (api && api.hide) {
    api.hide();
  }
}

if (cardEl) {
  cardEl.addEventListener('mouseleave', () => {
    scheduleFlyoutClose();
  });
}

for (const flyoutEl of [flyoutRecentsEl, flyoutHelpEl, flyoutNewEl, flyoutSuiteEl]) {
  if (!flyoutEl) continue;
  flyoutEl.addEventListener('mouseenter', () => {
    cancelFlyoutTimers();
  });
  flyoutEl.addEventListener('mouseleave', () => {
    scheduleFlyoutClose();
  });
}

// Click on transparent canvas outside main card and open flyout dismisses the menu
document.addEventListener('mousedown', (e) => {
  const target = e.target;
  if (!(target instanceof Node)) return;
  if (cardEl && cardEl.contains(target)) return;
  const openFlyout = getFlyoutElement(activeFlyout);
  if (openFlyout && openFlyout.contains(target)) return;
  hideMenu();
});

// Global key handlers
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    e.preventDefault();
    if (activeFlyout !== null) {
      closeFlyoutAndReturnFocus();
    } else {
      hideMenu();
    }
    return;
  }

  const flyoutSide = currentState?.flyoutSide === 'right' ? 'right' : 'left';
  const openKey = flyoutSide === 'left' ? 'ArrowLeft' : 'ArrowRight';
  const closeKey = flyoutSide === 'left' ? 'ArrowRight' : 'ArrowLeft';
  const openFlyoutEl = getFlyoutElement(activeFlyout);
  const activeEl = document.activeElement;
  const inFlyout = Boolean(openFlyoutEl && activeEl && openFlyoutEl.contains(activeEl));

  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const scope = (inFlyout && openFlyoutEl) ? openFlyoutEl : cardEl;
    if (!scope) return;
    const buttons = Array.from(scope.querySelectorAll('button.item:not(.item-empty)'));
    if (buttons.length === 0) return;
    e.preventDefault();
    const idx = buttons.indexOf(activeEl);
    const delta = e.key === 'ArrowDown' ? 1 : -1;
    const nextIdx = idx === -1
      ? (delta > 0 ? 0 : buttons.length - 1)
      : (idx + delta + buttons.length) % buttons.length;
    buttons[nextIdx]?.focus();
    return;
  }

  if (e.key === openKey || (!inFlyout && e.key === closeKey)) {
    const triggerTarget = activeEl && activeEl.dataset ? activeEl.dataset.flyoutTrigger : null;
    if (!inFlyout && triggerTarget) {
      e.preventDefault();
      openFlyoutAndFocusFirst(triggerTarget);
      return;
    }
  }

  if (e.key === closeKey && activeFlyout !== null) {
    e.preventDefault();
    closeFlyoutAndReturnFocus();
    return;
  }

  if (activeFlyout === 'recents') {
    const recents = ((currentState && Array.isArray(currentState.recents)) ? currentState.recents : []).slice(0, 10);
    let idx = -1;
    if (e.key >= '1' && e.key <= '9') {
      idx = parseInt(e.key, 10) - 1;
    } else if (e.key === '0') {
      idx = 9;
    }
    if (idx >= 0 && idx < recents.length) {
      e.preventDefault();
      const api = getApi();
      if (api && api.action) {
        api.action('launch-recent', recents[idx]);
      }
    }
  }
});

// Disable right-click menu inside tray menu
document.addEventListener('contextmenu', (e) => e.preventDefault());

// Blur dismiss
window.addEventListener('blur', () => {
  cancelFlyoutTimers();
  setActiveFlyout(null);
  setTimeout(() => {
    const api = getApi();
    if (api && api.hide) api.hide();
  }, 100);
});

function resetHiddenState() {
  cancelPendingReveal();
  cancelFlyoutTimers();
  setActiveFlyout(null);
}

// Subscribe to IPC
let ipcInitialized = false;
function initIpc() {
  if (ipcInitialized) return true;
  const api = getApi();
  console.log('[TRAY-INIT-IPC] api present:', Boolean(api), 'window.trayMenu:', Boolean(window.trayMenu));
  if (!api) return false;

  if (api.onState) {
    api.onState((state) => {
      console.log('[TRAY-ON-STATE] received state. recents:', state?.recents?.length);
      if (state) {
        document.documentElement.lang = state.htmlLang;
        document.title = state.windowTitle;
        document.documentElement.dataset.surface = ['default', 'gray', 'light'].includes(state.surfaceTheme) ? state.surfaceTheme : 'default';
        if (state.accentTint) document.documentElement.dataset.tint = state.accentTint;
        if (state.accentPalette) {
          const rootStyle = document.documentElement.style;
          rootStyle.setProperty('--accent', state.accentPalette.accent);
          rootStyle.setProperty('--accent-strong', state.accentPalette.accentStrong);
          rootStyle.setProperty('--accent-rgb', state.accentPalette.rgbComma);
          rootStyle.setProperty('--accent-on', state.accentPalette.onAccent);
        }
        if (state.brandPalette) {
          const bp = state.brandPalette;
          const rootStyle = document.documentElement.style;
          rootStyle.setProperty('--brand-base', bp.base);
          rootStyle.setProperty('--brand-mid', bp.mid);
          rootStyle.setProperty('--brand-bright', bp.bright);
          rootStyle.setProperty('--brand-tab', bp.tab);
          rootStyle.setProperty('--brand-line', bp.line);
          rootStyle.setProperty('--brand-wordmark-suffix', `color-mix(in srgb, ${bp.bright} 55%, var(--text-main))`);
        }
        currentState = { ...currentState, ...state };
        if (state.resetView) {
          cancelFlyoutTimers();
          activeFlyout = null;
        }
      }
      renderView(Boolean(state && state.prepareReveal));
    });
  }

  if (api.onShow) {
    api.onShow(() => {
      cancelPendingReveal();
      revealRaf = requestAnimationFrame(() => {
        revealRaf = null;
        if (stageEl) stageEl.classList.remove('is-offscreen');
      });
    });
  }

  if (api.onReset) {
    api.onReset(() => resetHiddenState());
  }

  ipcInitialized = true;
  return true;
}

if (!initIpc()) {
  window.addEventListener('DOMContentLoaded', () => {
    if (!initIpc()) {
      setTimeout(initIpc, 50);
      setTimeout(initIpc, 200);
    }
  });
}

