/**
 * Shared UI, Owner Auth Gate, Wake-Lock, QR Modal & Kitchen Renderer
 * for /beta/ (Live Monitor) and /beta/r/ (Share & QR Prototype Viewer).
 *
 * Security:
 *  - Three-layer owner verification (verified email + allowlist + Firestore admin rule check).
 *  - ZERO innerHTML with untrusted/user/hash strings (strictly textContent + DOM API).
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut
} from 'https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js';
import {
  getFirestore,
  collection,
  query,
  limit,
  getDocs
} from 'https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js';

import {
  buildSchedule,
  buildIcsContent,
  detectStyleLabel,
  encodeSharePayload,
  formatDateTimeShort,
  formatTemp,
  formatTimeShort,
  formatWeight,
  prefermentLabel,
  tr,
  yeastLabel
} from '/assets/js/pz-dough-codec.js';
import { renderQrSvg } from '/assets/js/pz-qr.js';

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCQH5_7MfaqsEtbaeS6DSnvJMZ2aIrGryU',
  authDomain: 'pizzatastico-40234.firebaseapp.com',
  projectId: 'pizzatastico-40234',
  storageBucket: 'pizzatastico-40234.firebasestorage.app',
  messagingSenderId: '157290366261',
  appId: '1:157290366261:web:cb20f126174122ccf6f87c'
};

const OWNER_EMAILS = [
  'paul.c0re89@gmail.com',
  'paul.c0re89@googlemail.com',
  'pizzatastico@gmail.com',
  'pizzatastico@googlemail.com'
];

export function initFirebaseServices() {
  const app = initializeApp(FIREBASE_CONFIG);
  const auth = getAuth(app);
  const db = getFirestore(app);
  return { app, auth, db };
}

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = String(text);
  return node;
}

export function clearNode(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

export function showToast(message) {
  const existing = document.getElementById('pz-k-toast');
  if (existing) existing.remove();
  const toast = el('div', 'pz-k-toast', message);
  toast.id = 'pz-k-toast';
  document.body.appendChild(toast);
  setTimeout(() => {
    if (toast.parentNode) toast.remove();
  }, 2600);
}

/**
 * Three-Layer Owner Auth Gate (identical security model to /analytics).
 */
export function setupOwnerAuthGate({ auth, db, onAuthorized, onSignedOut }) {
  const authGate = document.getElementById('auth-gate');
  const appMain = document.getElementById('app-main');
  const authError = document.getElementById('auth-error');
  const userPill = document.getElementById('owner-user-pill');
  const btnLogin = document.getElementById('btn-google-login');
  const btnLogout = document.getElementById('btn-logout');

  const showError = (msg) => {
    authError.textContent = msg;
    authError.classList.remove('pz-k-hidden');
  };

  btnLogin.addEventListener('click', async () => {
    authError.classList.add('pz-k-hidden');
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err) {
      const code = err && err.code ? String(err.code) : '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        showError('Popup wurde vom In-App-Browser blockiert. Bitte direkt in Safari oder Chrome öffnen.');
      } else {
        showError(`Anmeldung fehlgeschlagen (${code || 'Fehler'}): ${err && err.message ? err.message : err}`);
      }
    }
  });

  if (btnLogout) {
    btnLogout.addEventListener('click', () => signOut(auth));
  }

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      authGate.classList.remove('pz-k-hidden');
      appMain.classList.add('pz-k-hidden');
      if (userPill) userPill.classList.add('pz-k-hidden');
      if (btnLogout) btnLogout.classList.add('pz-k-hidden');
      if (onSignedOut) onSignedOut();
      return;
    }

    const email = (user.email || '').toLowerCase();
    if (user.emailVerified !== true || !OWNER_EMAILS.includes(email)) {
      await signOut(auth);
      authGate.classList.remove('pz-k-hidden');
      appMain.classList.add('pz-k-hidden');
      showError('Zugriff verweigert: Dieser Prototyp ist ausschließlich für verifizierte Inhaber-Konten freigeschaltet.');
      return;
    }

    try {
      // Layer 3: Server-side Firestore rules check (isWebStatsAdmin)
      await getDocs(query(collection(db, 'web_telemetry_events'), limit(1)));
    } catch (err) {
      await signOut(auth);
      authGate.classList.remove('pz-k-hidden');
      appMain.classList.add('pz-k-hidden');
      showError(`Serverseitige Berechtigungsprüfung fehlgeschlagen: ${err && err.message ? err.message : err}`);
      return;
    }

    authError.classList.add('pz-k-hidden');
    authGate.classList.add('pz-k-hidden');
    appMain.classList.remove('pz-k-hidden');
    if (userPill) {
      userPill.textContent = user.email || user.uid;
      userPill.classList.remove('pz-k-hidden');
    }
    if (btnLogout) btnLogout.classList.remove('pz-k-hidden');
    onAuthorized(user);
  });
}

export function createWakeLockController(onStateChange) {
  let sentinel = null;
  let desired = false;

  const acquire = async () => {
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return false;
    try {
      sentinel = await navigator.wakeLock.request('screen');
      sentinel.addEventListener('release', () => {
        sentinel = null;
        if (onStateChange) onStateChange(false, desired);
      });
      if (onStateChange) onStateChange(true, desired);
      return true;
    } catch (_) {
      sentinel = null;
      if (onStateChange) onStateChange(false, desired);
      return false;
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (desired && document.visibilityState === 'visible' && !sentinel) {
      acquire();
    }
  });

  return {
    isSupported: () => 'wakeLock' in navigator,
    isActive: () => sentinel != null,
    isDesired: () => desired,
    async toggle() {
      if (desired) {
        desired = false;
        if (sentinel) {
          try { await sentinel.release(); } catch (_) {}
          sentinel = null;
        }
        if (onStateChange) onStateChange(false, false);
        return false;
      }
      desired = true;
      const ok = await acquire();
      if (!ok) {
        desired = false;
        if (onStateChange) onStateChange(false, false);
      }
      return ok;
    }
  };
}

export function formatCountdown(msRemaining, lang = 'de') {
  if (msRemaining <= 0) {
    return lang === 'en' ? '00:00:00' : '00:00:00';
  }
  const totalSec = Math.floor(msRemaining / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (days > 0) {
    return `${days}d ${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export function openQrModal({ url, title, lang = 'de' }) {
  const existing = document.getElementById('pz-k-qr-modal');
  if (existing) existing.remove();

  const backdrop = el('div', 'pz-k-modal-backdrop');
  backdrop.id = 'pz-k-qr-modal';

  const modal = el('div', 'pz-k-modal');
  const h = el('h2', 'pz-k-display', lang === 'en' ? 'Open on Tablet or Phone' : 'Auf Tablet oder Handy öffnen');
  h.style.margin = '0 0 0.25rem';
  h.style.fontSize = '1.1rem';

  const sub = el('p', null, title || '');
  sub.style.margin = '0';
  sub.style.fontSize = '0.82rem';
  sub.style.color = 'var(--k-text-muted)';

  const qrBox = el('div', 'pz-k-qr-box');
  try {
    const svg = renderQrSvg(url, { quietZone: 4 });
    qrBox.appendChild(svg);
  } catch (err) {
    qrBox.appendChild(el('div', null, `QR-Fehler: ${err.message}`));
  }

  const urlBox = el('div', 'pz-k-url-preview', url);

  const actions = el('div', 'pz-k-action-bar');
  actions.style.justifyContent = 'center';

  const btnCopy = el('button', 'pz-k-btn pz-k-btn-primary', lang === 'en' ? 'Copy Share Link' : 'Share-Link kopieren');
  btnCopy.type = 'button';
  btnCopy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(url);
      showToast(lang === 'en' ? 'Link copied!' : 'Link kopiert!');
    } catch (_) {
      showToast(lang === 'en' ? 'Copy failed — select URL above' : 'Kopieren nicht möglich — URL oben markieren');
    }
  });

  const btnClose = el('button', 'pz-k-btn', lang === 'en' ? 'Close' : 'Schließen');
  btnClose.type = 'button';
  btnClose.addEventListener('click', () => backdrop.remove());

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.remove();
  });

  actions.append(btnCopy, btnClose);
  modal.append(h, sub, qrBox, urlBox, actions);
  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);
}

export function triggerIcsDownload(model, schedule) {
  const content = buildIcsContent(model, schedule);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (model.recipeName || 'pizzatastico')
    .toLowerCase()
    .replace(/[^a-z0-9äöüß_-]+/gi, '-')
    .replace(/^-+|-+$/g, '') || 'pizzatastico';
  a.href = url;
  a.download = `${safeName}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function buildShareUrlForModel(model) {
  const hash = await encodeSharePayload(model);
  return `${window.location.origin}/beta/r/#${hash}`;
}

function addIngRow(container, label, value, sub = null) {
  const row = el('div', 'pz-k-ingr-row');
  const left = el('span', null, label);
  const right = el('span', 'pz-k-ingr-val', value);
  if (sub) {
    right.appendChild(el('span', 'pz-k-ingr-sub', sub));
  }
  row.append(left, right);
  container.appendChild(row);
}

/**
 * Renders the full kitchen view (Hero Countdown + Action Bar + Phase Timeline + Ingredients + Notes)
 * into `container`. Returns a `tick()` function to update the live countdown every second.
 */
export function renderKitchenWorkspace({
  container,
  model,
  lang = 'de',
  weightUnit = 'metric',
  tempUnit = 'C',
  localDoneMap = {},
  onToggleLocalStep,
  wakeLockCtrl,
  isFocusMode = false,
  onToggleFocusMode,
  showShareActions = true,
  extraControlsBuilder = null
}) {
  clearNode(container);
  const schedule = buildSchedule(model, { lang, weightUnit, tempUnit });
  const ing = schedule.ingredients;

  // 1. Hero Countdown Card
  const hero = el('section', 'pz-k-hero');
  const heroTop = el('div', 'pz-k-hero-top');
  const heroLeft = el('div');

  const badges = el('div', 'pz-k-meta-row');
  badges.appendChild(el('span', 'pz-k-badge', detectStyleLabel(model, lang)));
  badges.appendChild(el('span', 'pz-k-badge pz-k-badge-muted', prefermentLabel(model.prefermentType, lang)));
  badges.appendChild(el('span', 'pz-k-badge pz-k-badge-muted', yeastLabel(model.yeastType, lang)));
  if (model.hasColdProof) {
    badges.appendChild(
      el(
        'span',
        'pz-k-badge pz-k-badge-info',
        model.isBallCold
          ? (lang === 'en' ? 'Cold Ball Proof' : 'Ballen-Kaltgare')
          : (lang === 'en' ? 'Cold Block Proof' : 'Block-Kaltgare')
      )
    );
  }
  heroLeft.appendChild(badges);

  heroLeft.appendChild(el('h1', 'pz-k-recipe-name', model.recipeName));

  const metaPills = el('div', 'pz-k-meta-row');
  metaPills.appendChild(el('span', 'pz-k-pill', `${model.doughBalls} × ${formatWeight(model.ballWeight, weightUnit, lang, 0)}`));
  metaPills.appendChild(el('span', 'pz-k-pill', `${model.hydrationPercent.toFixed(0)}% ${lang === 'en' ? 'Hydration' : 'Hydration'}`));
  metaPills.appendChild(el('span', 'pz-k-pill', `${lang === 'en' ? 'Oven' : 'Ofen'}: ${formatTemp(model.ovenTemp, tempUnit, 0)}`));
  metaPills.appendChild(el('span', 'pz-k-pill', `${lang === 'en' ? 'Total' : 'Gesamt'}: ${(schedule.durationsMins.totalMins / 60).toFixed(1)} ${tr(lang, 'unit_hrs')}`));
  if (model.timingScore != null) {
    metaPills.appendChild(el('span', 'pz-k-badge pz-k-badge-ok', `Timing-Score: ${model.timingScore}%`));
  }
  heroLeft.appendChild(metaPills);

  if (extraControlsBuilder) {
    const extraEl = extraControlsBuilder();
    if (extraEl) heroLeft.appendChild(extraEl);
  }

  const countdownBox = el('div', 'pz-k-countdown-box');
  const cdLabel = el('div', 'pz-k-countdown-label', '...');
  const cdValue = el('div', 'pz-k-countdown-value', '--:--:--');
  const cdSub = el('div', 'pz-k-countdown-sub', '...');
  countdownBox.append(cdLabel, cdValue, cdSub);

  heroTop.append(heroLeft, countdownBox);
  hero.appendChild(heroTop);

  const progressTrack = el('div', 'pz-k-progress-track');
  const progressFill = el('div', 'pz-k-progress-fill');
  progressFill.style.width = '0%';
  progressTrack.appendChild(progressFill);
  hero.appendChild(progressTrack);

  // Action bar
  const actionBar = el('div', 'pz-k-action-bar');

  if (wakeLockCtrl && wakeLockCtrl.isSupported()) {
    const btnWake = el(
      'button',
      `pz-k-btn pz-k-btn-sm ${wakeLockCtrl.isActive() ? 'pz-k-btn-ok-active' : ''}`,
      wakeLockCtrl.isActive()
        ? (lang === 'en' ? '🔆 Screen Awake: ON' : '🔆 Display wach: AN')
        : (lang === 'en' ? '🔆 Keep Screen Awake' : '🔆 Display wach halten')
    );
    btnWake.type = 'button';
    btnWake.addEventListener('click', async () => {
      await wakeLockCtrl.toggle();
      btnWake.className = `pz-k-btn pz-k-btn-sm ${wakeLockCtrl.isActive() ? 'pz-k-btn-ok-active' : ''}`;
      btnWake.textContent = wakeLockCtrl.isActive()
        ? (lang === 'en' ? '🔆 Screen Awake: ON' : '🔆 Display wach: AN')
        : (lang === 'en' ? '🔆 Keep Screen Awake' : '🔆 Display wach halten');
    });
    actionBar.appendChild(btnWake);
  }

  if (onToggleFocusMode) {
    const btnFocus = el(
      'button',
      `pz-k-btn pz-k-btn-sm ${isFocusMode ? 'pz-k-btn-active' : ''}`,
      isFocusMode
        ? (lang === 'en' ? '✕ Exit Kitchen Fullscreen' : '✕ Küchen-Vollbild beenden')
        : (lang === 'en' ? '📺 Kitchen Fullscreen' : '📺 Küchen-Vollbild')
    );
    btnFocus.type = 'button';
    btnFocus.addEventListener('click', onToggleFocusMode);
    actionBar.appendChild(btnFocus);
  }

  if (showShareActions) {
    const btnCopyShare = el('button', 'pz-k-btn pz-k-btn-sm pz-k-btn-primary', lang === 'en' ? '🔗 Copy Share Link' : '🔗 Share-Link kopieren');
    btnCopyShare.type = 'button';
    btnCopyShare.addEventListener('click', async () => {
      const shareUrl = await buildShareUrlForModel(model);
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast(lang === 'en' ? 'Share link copied (/beta/r/#...)' : 'Share-Link kopiert (/beta/r/#...)');
      } catch (_) {
        openQrModal({ url: shareUrl, title: model.recipeName, lang });
      }
    });

    const btnQr = el('button', 'pz-k-btn pz-k-btn-sm', lang === 'en' ? '📱 QR Code' : '📱 QR-Code');
    btnQr.type = 'button';
    btnQr.addEventListener('click', async () => {
      const shareUrl = await buildShareUrlForModel(model);
      openQrModal({ url: shareUrl, title: model.recipeName, lang });
    });

    const btnOpenViewer = el('button', 'pz-k-btn pz-k-btn-sm', lang === 'en' ? '↗ Open Share Viewer' : '↗ Share-Viewer öffnen');
    btnOpenViewer.type = 'button';
    btnOpenViewer.addEventListener('click', async () => {
      const shareUrl = await buildShareUrlForModel(model);
      window.open(shareUrl, '_blank', 'noopener');
    });

    actionBar.append(btnCopyShare, btnQr, btnOpenViewer);
  }

  const btnPrint = el('button', 'pz-k-btn pz-k-btn-sm', lang === 'en' ? '🖨️ Print A4' : '🖨️ A4 drucken');
  btnPrint.type = 'button';
  btnPrint.addEventListener('click', () => window.print());

  const btnIcs = el('button', 'pz-k-btn pz-k-btn-sm', lang === 'en' ? '📅 Calendar (.ics)' : '📅 .ics Kalender');
  btnIcs.type = 'button';
  btnIcs.addEventListener('click', () => triggerIcsDownload(model, schedule));

  actionBar.append(btnPrint, btnIcs);
  hero.appendChild(actionBar);
  container.appendChild(hero);

  // Warning if legacy recipe without precomputed yeast
  if (model.legacyMissingCalc) {
    const warn = el(
      'div',
      'pz-k-warn-banner',
      lang === 'en'
        ? 'Legacy recipe without saved PDE yeast calculation — please open & save once in the Pizzatastico app to populate exact yeast grams.'
        : 'Älteres Rezept ohne gespeicherte PDE-Hefemenge — bitte einmal in der Pizzatastico-App öffnen & sichern, um exakte Grammwerte zu übertragen.'
    );
    container.appendChild(warn);
  }

  // 2. Two-Column Grid: Timeline (left) + Ingredients & Logs (right)
  const grid = el('div', 'pz-k-grid');

  // Left: Phase Timeline
  const timelineCard = el('section', 'pz-k-card');
  const tlHead = el('div', 'pz-k-card-title');
  tlHead.appendChild(el('span', null, lang === 'en' ? 'Fermentation & Baking Timeline' : 'Gär- & Back-Zeitplan'));
  tlHead.appendChild(el('span', 'pz-k-badge pz-k-badge-muted', `${formatTimeShort(schedule.firstStartMs, lang)} → ${formatTimeShort(schedule.bakeTargetMs, lang)}`));
  timelineCard.appendChild(tlHead);

  const timelineList = el('div', 'pz-k-timeline');
  const phaseNodes = [];

  for (const ph of schedule.phases) {
    const isDone = ph.appDone || localDoneMap[String(ph.id)] === true;
    const row = el('div', `pz-k-phase ${isDone ? 'is-done' : ''}`);
    row.dataset.phaseId = String(ph.id);

    const checkBtn = el('button', 'pz-k-phase-check', isDone ? '✓' : '');
    checkBtn.type = 'button';
    checkBtn.title = ph.appDone
      ? (lang === 'en' ? 'Completed in app' : 'In App erledigt')
      : (lang === 'en' ? 'Mark locally' : 'Lokal abhaken');
    checkBtn.addEventListener('click', () => {
      if (onToggleLocalStep) onToggleLocalStep(ph.id);
    });

    const body = el('div');
    const head = el('div', 'pz-k-phase-head');
    const titleWrap = el('div');
    titleWrap.style.display = 'flex';
    titleWrap.style.flexWrap = 'wrap';
    titleWrap.style.alignItems = 'center';
    titleWrap.style.gap = '0.4rem';
    titleWrap.appendChild(el('span', 'pz-k-phase-title', ph.title));
    if (ph.appDone) {
      titleWrap.appendChild(el('span', 'pz-k-badge pz-k-badge-ok', lang === 'en' ? 'App ✓' : 'In App ✓'));
    }

    const timeText = ph.isProcess && ph.endMs > ph.startMs
      ? `${formatDateTimeShort(ph.startMs, lang)} → ${formatTimeShort(ph.endMs, lang)}`
      : formatDateTimeShort(ph.startMs, lang);
    const timeEl = el('span', 'pz-k-phase-time', timeText);
    head.append(titleWrap, timeEl);

    const descEl = el('p', 'pz-k-phase-desc', ph.description);
    body.append(head, descEl);

    if (ph.params && ph.params.length > 0) {
      const chips = el('div', 'pz-k-phase-params');
      for (const [pk, pv] of ph.params) {
        chips.appendChild(el('span', 'pz-k-param-chip', `${pk}: ${pv}`));
      }
      body.appendChild(chips);
    }

    row.append(checkBtn, body);
    timelineList.appendChild(row);
    phaseNodes.push({ phase: ph, row });
  }

  timelineCard.appendChild(timelineList);
  grid.appendChild(timelineCard);

  // Right: Ingredients + Flour Blend + Notes + Temp Logs
  const rightCol = el('div');
  rightCol.style.display = 'flex';
  rightCol.style.flexDirection = 'column';
  rightCol.style.gap = '1.15rem';

  const ingCard = el('section', 'pz-k-card');
  const ingTitle = el('div', 'pz-k-card-title');
  ingTitle.appendChild(el('span', null, lang === 'en' ? 'Ingredients' : 'Zutatenliste'));
  ingTitle.appendChild(el('span', 'pz-k-badge pz-k-badge-muted', formatWeight(ing.totalDoughG, weightUnit, lang, 0)));
  ingCard.appendChild(ingTitle);

  if (model.hasSourdough && ing.sourdough) {
    if (ing.sourdough.refresh) {
      const g0 = el('div', 'pz-k-ingr-group');
      g0.appendChild(el('div', 'pz-k-ingr-heading', tr(lang, 'stage_refresh')));
      const list0 = el('div', 'pz-k-ingr-list');
      addIngRow(list0, tr(lang, 'ing_refresh_seed'), formatWeight(ing.sourdough.refresh.seedG, weightUnit, lang, 1));
      addIngRow(list0, tr(lang, 'ing_refresh_flour'), formatWeight(ing.sourdough.refresh.feedFlourG, weightUnit, lang, 0));
      addIngRow(list0, tr(lang, 'ing_refresh_water'), formatWeight(ing.sourdough.refresh.feedWaterG, weightUnit, lang, 0));
      g0.appendChild(list0);
      ingCard.appendChild(g0);
    }
    const gMain = el('div', 'pz-k-ingr-group');
    gMain.appendChild(el('div', 'pz-k-ingr-heading', tr(lang, 'stage_sourdough_main')));
    const listM = el('div', 'pz-k-ingr-list');
    addIngRow(listM, tr(lang, 'ing_starter'), formatWeight(ing.sourdough.activeStarterG, weightUnit, lang, 1), `(${ing.sourdough.starterPercentOnFlour.toFixed(1)}%)`);
    addIngRow(listM, tr(lang, 'ing_fresh_flour'), formatWeight(ing.sourdough.mainFreshFlourG, weightUnit, lang, 0));
    addIngRow(listM, tr(lang, 'ing_fresh_water'), formatWeight(ing.sourdough.mainFreshWaterG, weightUnit, lang, 0));
    addIngRow(listM, tr(lang, 'ing_salt'), formatWeight(ing.saltG, weightUnit, lang, 1), `(${model.saltPercent.toFixed(1)}%)`);
    if (ing.oilG > 0.05) addIngRow(listM, tr(lang, 'ing_oil'), formatWeight(ing.oilG, weightUnit, lang, 1));
    if (ing.sugarG > 0.05) addIngRow(listM, tr(lang, 'ing_sugar'), formatWeight(ing.sugarG, weightUnit, lang, 1));
    if (ing.maltG > 0.05) addIngRow(listM, tr(lang, 'ing_malt'), formatWeight(ing.maltG, weightUnit, lang, 1));
    gMain.appendChild(listM);
    ingCard.appendChild(gMain);
  } else if (model.hasPreferment && ing.preferment) {
    const pName = ing.preferment.isPoolish ? 'Poolish' : 'Biga';
    const g1 = el('div', 'pz-k-ingr-group');
    g1.appendChild(el('div', 'pz-k-ingr-heading', tr(lang, 'stage_pref', { type: pName })));
    const list1 = el('div', 'pz-k-ingr-list');
    addIngRow(list1, tr(lang, 'ing_pref_flour'), formatWeight(ing.preferment.prefFlourG, weightUnit, lang, 0), `(${ing.preferment.effShare.toFixed(0)}%)`);
    addIngRow(list1, tr(lang, 'ing_pref_water'), formatWeight(ing.preferment.prefWaterG, weightUnit, lang, 0));
    addIngRow(list1, tr(lang, 'ing_pref_yeast'), formatWeight(ing.preferment.prefYeastG, weightUnit, lang, 2));
    g1.appendChild(list1);
    ingCard.appendChild(g1);

    const g2 = el('div', 'pz-k-ingr-group');
    g2.appendChild(el('div', 'pz-k-ingr-heading', tr(lang, 'stage_main')));
    const list2 = el('div', 'pz-k-ingr-list');
    addIngRow(list2, tr(lang, 'ing_ripe_pref'), formatWeight(ing.preferment.ripePrefermentG, weightUnit, lang, 0));
    if (ing.preferment.mainFlourG > 0.5) addIngRow(list2, tr(lang, 'ing_main_flour'), formatWeight(ing.preferment.mainFlourG, weightUnit, lang, 0));
    addIngRow(list2, tr(lang, 'ing_main_water'), formatWeight(ing.preferment.mainWaterG, weightUnit, lang, 0));
    addIngRow(list2, tr(lang, 'ing_salt'), formatWeight(ing.saltG, weightUnit, lang, 1), `(${model.saltPercent.toFixed(1)}%)`);
    addIngRow(
      list2,
      tr(lang, 'ing_main_yeast'),
      ing.preferment.mainYeastG > 0.001 ? formatWeight(ing.preferment.mainYeastG, weightUnit, lang, 2) : tr(lang, 'ing_via_pref')
    );
    if (ing.oilG > 0.05) addIngRow(list2, tr(lang, 'ing_oil'), formatWeight(ing.oilG, weightUnit, lang, 1));
    if (ing.sugarG > 0.05) addIngRow(list2, tr(lang, 'ing_sugar'), formatWeight(ing.sugarG, weightUnit, lang, 1));
    if (ing.maltG > 0.05) addIngRow(list2, tr(lang, 'ing_malt'), formatWeight(ing.maltG, weightUnit, lang, 1));
    g2.appendChild(list2);
    ingCard.appendChild(g2);
  } else {
    const gD = el('div', 'pz-k-ingr-group');
    gD.appendChild(el('div', 'pz-k-ingr-heading', tr(lang, 'stage_direct')));
    const listD = el('div', 'pz-k-ingr-list');
    addIngRow(listD, tr(lang, 'ing_flour'), formatWeight(ing.flourG, weightUnit, lang, 0), '(100%)');
    addIngRow(listD, tr(lang, 'ing_water'), formatWeight(ing.waterG, weightUnit, lang, 0), `(${model.hydrationPercent.toFixed(0)}%)`);
    addIngRow(listD, tr(lang, 'ing_salt'), formatWeight(ing.saltG, weightUnit, lang, 1), `(${model.saltPercent.toFixed(1)}%)`);
    addIngRow(listD, tr(lang, 'ing_yeast'), formatWeight(ing.yeastG, weightUnit, lang, 2));
    if (ing.oilG > 0.05) addIngRow(listD, tr(lang, 'ing_oil'), formatWeight(ing.oilG, weightUnit, lang, 1), `(${model.oilPercent.toFixed(1)}%)`);
    if (ing.sugarG > 0.05) addIngRow(listD, tr(lang, 'ing_sugar'), formatWeight(ing.sugarG, weightUnit, lang, 1), `(${model.sugarPercent.toFixed(1)}%)`);
    if (ing.maltG > 0.05) addIngRow(listD, tr(lang, 'ing_malt'), formatWeight(ing.maltG, weightUnit, lang, 1), `(${model.diastaticMaltPercent.toFixed(1)}%)`);
    gD.appendChild(listD);
    ingCard.appendChild(gD);
  }

  if (ing.flourBlend.length > 0) {
    const gF = el('div', 'pz-k-ingr-group');
    gF.appendChild(el('div', 'pz-k-ingr-heading', tr(lang, 'stage_blend')));
    const listF = el('div', 'pz-k-ingr-list');
    for (const fl of ing.flourBlend) {
      addIngRow(listF, `${tr(lang, fl.key)} (${fl.pct.toFixed(0)}%)`, formatWeight(fl.grams, weightUnit, lang, 0));
    }
    gF.appendChild(listF);
    ingCard.appendChild(gF);
  }

  rightCol.appendChild(ingCard);

  if (model.notes) {
    const notesCard = el('section', 'pz-k-card');
    notesCard.appendChild(el('div', 'pz-k-card-title', lang === 'en' ? 'Baker Notes' : 'Notizen'));
    notesCard.appendChild(el('div', 'pz-k-note-box', model.notes));
    rightCol.appendChild(notesCard);
  }

  if (model.temperatureLogs && model.temperatureLogs.length > 0) {
    const tempCard = el('section', 'pz-k-card pz-k-no-print');
    tempCard.appendChild(el('div', 'pz-k-card-title', lang === 'en' ? 'App Temperature Logs' : 'Temperatur-Logs aus der App'));
    const chips = el('div', 'pz-k-phase-params');
    for (const tLog of model.temperatureLogs.slice(-8)) {
      const val = tLog && tLog.temp != null ? formatTemp(Number(tLog.temp), tempUnit) : '';
      const ts = tLog && tLog.timestamp ? formatTimeShort(Date.parse(tLog.timestamp), lang) : '';
      if (val) chips.appendChild(el('span', 'pz-k-param-chip', ts ? `${ts}: ${val}` : val));
    }
    tempCard.appendChild(chips);
    rightCol.appendChild(tempCard);
  }

  grid.appendChild(rightCol);
  container.appendChild(grid);

  // Live tick function (called immediately + every 1000 ms)
  const tick = () => {
    const now = Date.now();
    const phases = schedule.phases;
    let nextAction = null;
    let activeProcess = null;

    for (const ph of phases) {
      if (ph.isProcess && now >= ph.startMs && now < ph.endMs) {
        activeProcess = ph;
      }
      if (!ph.isProcess && !ph.appDone && localDoneMap[String(ph.id)] !== true && ph.startMs > now - 120000) {
        if (!nextAction) nextAction = ph;
      }
    }

    if (!nextAction && phases.length > 0) {
      const last = phases[phases.length - 1];
      if (last.startMs > now) nextAction = last;
    }

    for (const item of phaseNodes) {
      const ph = item.phase;
      const isCurr =
        (activeProcess && activeProcess.id === ph.id) ||
        (nextAction && nextAction.id === ph.id);
      item.row.classList.toggle('is-current', Boolean(isCurr));
    }

    const startMs = schedule.firstStartMs;
    const endMs = schedule.bakeTargetMs;
    const totalSpan = Math.max(1, endMs - startMs);
    const pct = Math.min(100, Math.max(0, ((now - startMs) / totalSpan) * 100));
    progressFill.style.width = `${pct.toFixed(1)}%`;

    if (now >= endMs) {
      cdLabel.textContent = lang === 'en' ? 'Ready to Bake!' : 'Bereit zum Backen!';
      cdValue.textContent = '🍕 00:00:00';
      cdSub.textContent = `${lang === 'en' ? 'Target' : 'Ziel'}: ${formatDateTimeShort(endMs, lang)}`;
    } else if (nextAction) {
      const diff = nextAction.startMs - now;
      cdLabel.textContent = (lang === 'en' ? 'Next Step: ' : 'Nächster Schritt: ') + nextAction.title;
      cdValue.textContent = diff <= 0
        ? (lang === 'en' ? 'NOW!' : 'JETZT!')
        : formatCountdown(diff, lang);
      cdSub.textContent = activeProcess
        ? `${activeProcess.title} · ${formatDateTimeShort(nextAction.startMs, lang)}`
        : `${formatDateTimeShort(nextAction.startMs, lang)}`;
    } else {
      cdLabel.textContent = lang === 'en' ? 'Baking Time' : 'Backzeit';
      cdValue.textContent = formatCountdown(endMs - now, lang);
      cdSub.textContent = formatDateTimeShort(endMs, lang);
    }
  };

  tick();
  return { tick, schedule };
}
