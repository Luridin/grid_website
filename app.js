(() => {
  'use strict';

  /* ==================== APP URL (single source of truth) ==================== */
  // Change this one value when GRID moves to a custom domain. All links marked
  // with data-app-link / data-app-host are rewritten from it on load.
  // (Also update the two links inside <noscript> near the top of <body>.)
  const APP_URL = 'https://app.gridapp.win';
  document.querySelectorAll('[data-app-link]').forEach(a => {
    a.href = APP_URL + (a.dataset.appLink === '/' ? '' : a.dataset.appLink);
  });
  document.querySelectorAll('[data-app-host]').forEach(el => {
    el.textContent = new URL(APP_URL).host;
  });

  /* ==================== CONSTANTS & SPEC DATA ==================== */
  const MOUTH = { x: 800, y: 500 };

  const TILE_RECTS = [
    { x: 778.7, y: 434,   w: 84.3, h: 89.3 },
    { x: 581,   y: 578,   w: 88,   h: 70   },
    { x: 697,   y: 458.7, w: 87.7, h: 120  },
    { x: 521.7, y: 492,   w: 84,   h: 90.7 },
    { x: 601.3, y: 356.7, w: 87,   h: 87   },
    { x: 476.3, y: 370,   w: 86.3, h: 74.3 },
    { x: 519,   y: 252.7, w: 83.7, h: 69.7 },
    { x: 337.3, y: 394.3, w: 85.3, h: 69   },
    { x: 353,   y: 317.7, w: 68,   h: 70.3 },
    { x: 180,   y: 251,   w: 84,   h: 65   }
  ];

  const NODE_RECTS = [
    { x: 598,   y: 184.7, w: 30.7, h: 28.3 },
    { x: 845.3, y: 307.3, w: 41.3, h: 24.3 },
    { x: 267,   y: 432,   w: 18,   h: 15.7 },
    { x: 289,   y: 438.7, w: 29,   h: 31   },
    { x: 432,   y: 505.7, w: 34.3, h: 30.3 }
  ];

  const PILLARS = [
    {
      id: 0,
      name: 'Close Circle',
      lines: ['CLOSE', 'CIRCLE'],
      c2Dark: '#090B0F',
      bgDark: 'radial-gradient(120% 120% at 8% 0%, rgba(37,99,235,.22) 0%, rgba(9,11,15,0) 78%), radial-gradient(120% 120% at 8% 0%, #12151C 0%, #090B0F 78%)',
      c2Light: '#F5F7FA',
      bgLight: 'radial-gradient(120% 120% at 8% 0%, rgba(37,99,235,.12) 0%, rgba(245,247,250,0) 76%), radial-gradient(120% 120% at 8% 0%, #FFFFFF 0%, #F5F7FA 78%)',
      seal: ['HUMAN', 'ONLY'],
      desc: 'Show up daily with the people who matter. Swipeable friend deck, live streaks in under 2 seconds, zero algorithms or ads.',
      showNodes: true,
      activeTab: 'home',
      navActive: 'features'
    },
    {
      id: 1,
      name: 'Daily Lock',
      lines: ['DAILY', 'LOCK'],
      c2Dark: '#090B0F',
      bgDark: 'radial-gradient(120% 120% at 8% 0%, rgba(59,130,246,.26) 0%, rgba(9,11,15,0) 78%), radial-gradient(120% 120% at 8% 0%, #0B0D11 0%, #090B0F 78%)',
      c2Light: '#F5F7FA',
      bgLight: 'radial-gradient(120% 120% at 8% 0%, rgba(59,130,246,.15) 0%, rgba(245,247,250,0) 76%), radial-gradient(120% 120% at 8% 0%, #FFFFFF 0%, #F5F7FA 78%)',
      seal: ['CORE', '+25XP'],
      desc: "Five science-backed templates plus custom habits. Hit 100% Core to light today's Cobalt tile and roll your live streak.",
      showNodes: true,
      activeTab: 'activity',
      navActive: 'features'
    },
    {
      id: 2,
      name: 'Honest Streaks',
      lines: ['HONEST', 'STREAKS'],
      c2Dark: '#090B0F',
      bgDark: 'radial-gradient(120% 120% at 8% 0%, rgba(37,99,235,.18) 0%, rgba(9,11,15,0) 78%), radial-gradient(120% 120% at 8% 0%, #12151C 0%, #090B0F 78%)',
      c2Light: '#F5F7FA',
      bgLight: 'radial-gradient(120% 120% at 8% 0%, #FFFFFF 0%, #F5F7FA 78%)',
      seal: ['T+1', 'LOCK'],
      desc: 'Daily rules lock at midnight local time. Log until 2 AM with grace, or recover within 24 hours with a permanent shield badge.',
      showNodes: false,
      activeTab: 'activity',
      navActive: 'discipline'
    },
    {
      id: 3,
      name: 'Grid Fill',
      lines: ['GRID', 'FILL'],
      c2Dark: '#0B0D11',
      bgDark: 'radial-gradient(120% 120% at 8% 0%, rgba(96,165,250,.20) 0%, rgba(11,13,17,0) 78%), radial-gradient(120% 120% at 8% 0%, #12151C 0%, #0B0D11 78%)',
      c2Light: '#F5F7FA',
      bgLight: 'radial-gradient(120% 120% at 8% 0%, rgba(96,165,250,.18) 0%, rgba(245,247,250,0) 76%), radial-gradient(120% 120% at 8% 0%, #FFFFFF 0%, #F5F7FA 78%)',
      seal: ['28-DAY', 'GRID'],
      desc: 'Private logs, visible discipline. Track 30-day consistency, Total XP, 4-week output bars, and your 28-day matrix.',
      showNodes: false,
      activeTab: 'profile',
      navActive: 'features'
    },
    {
      id: 4,
      name: 'Club Access',
      lines: ['CLUB', 'ACCESS'],
      c2Dark: '#090B0F',
      bgDark: 'radial-gradient(120% 120% at 8% 0%, #222834 0%, #090B0F 78%)',
      c2Light: '#F5F7FA',
      bgLight: 'radial-gradient(120% 120% at 8% 0%, rgba(11,13,17,.06) 0%, rgba(245,247,250,0) 76%), radial-gradient(120% 120% at 8% 0%, #FFFFFF 0%, #F5F7FA 78%)',
      seal: ['50', 'PASSES'],
      desc: 'Invite-only. Share 50 single-use Club Passes, make mutual Friend Introductions, and install as PWA or APK.',
      showNodes: false,
      activeTab: 'profile',
      navActive: 'features'
    }
  ];

  function getPillarPalette(pillar, mode) {
    return mode === 'light'
      ? { bg: pillar.bgLight, c2: pillar.c2Light }
      : { bg: pillar.bgDark, c2: pillar.c2Dark };
  }

  /* ==================== STATE ==================== */
  let activeIndex = 0;
  let isTransitioning = false;
  let soundEnabled = true;
  let streakCount = 14;
  let celebrationFired = false;
  let audioCtx = null;
  let themeMode = 'dark';
  try {
    const savedTheme = localStorage.getItem('grid-hex-theme');
    if (savedTheme === 'light' || savedTheme === 'dark') themeMode = savedTheme;
  } catch (_) {}

  // Layout metrics
  const layout = {
    W: window.innerWidth,
    H: window.innerHeight,
    isMobile: false,
    scale: 1,
    Ws: 1344,
    Hs: 752,
    stageX: 0,
    stageY: 0,
    artS: 1,
    artX: 0,
    artY: 0,
    sb: 0
  };

  // Reduced motion state
  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = mqReduced.matches;
  const syncReducedClass = () => {
    reducedMotion = mqReduced.matches;
    document.documentElement.classList.toggle('reduced-motion', reducedMotion);
  };
  syncReducedClass();
  if (mqReduced.addEventListener) mqReduced.addEventListener('change', syncReducedClass);

  // Pillar 02 interactive habits state (synced between phone & telemetry)
  const habitsState = [
    { id: 'strength', name: 'Strength Training', sub: 'AUTO REST', core: true, done: true },
    { id: 'steps',    name: 'Daily Steps',       sub: '10,000',    core: true, done: true },
    { id: 'sunlight', name: 'Sunlight Exposure', sub: '15m',       core: true, done: true },
    { id: 'water',    name: 'Water Intake',      sub: '2.5L',      core: true, done: true },
    { id: 'meditate', name: 'Meditation',        sub: '12m',       core: true, done: false },
    { id: 'read',     name: 'Read 20 pages',     sub: '+5 XP',     core: false, done: false }
  ];

  /* ==================== DOM REFS ==================== */
  const htmlEl = document.documentElement;
  const stageEl = document.getElementById('stage');
  const artEl = document.getElementById('art');
  const bgBase = document.getElementById('bg-base');
  const bgFlood = document.getElementById('bg-flood');
  const fxLayer = document.getElementById('fx-layer');
  const sbProbe = document.getElementById('sb-probe');

  const posHeadline = document.getElementById('pos-headline');
  const headlineEl = document.getElementById('headline');
  const animTelemetry = document.getElementById('anim-telemetry');
  const animWave = document.getElementById('anim-wave');
  const animPlate = document.getElementById('anim-plate');
  const animSeal = document.getElementById('anim-seal');
  const sealTextEl = document.getElementById('seal-text');
  const phoneScreenEl = document.getElementById('phone-screen');
  const phoneBodyEl = document.getElementById('phone-body');
  const phoneDockTabs = Array.from(document.querySelectorAll('#phone-dock .dock-tab'));
  const hexGWire = document.getElementById('hex-g-wire');
  const hexGFill = document.getElementById('hex-g-fill');
  const plateSheenFlip = document.getElementById('plate-sheen-flip');

  const descEl = document.getElementById('pillar-desc');
  const counterEl = document.getElementById('pillar-counter');
  const selectorEl = document.getElementById('pillar-selector');
  const streakChipEl = document.getElementById('streak-chip');
  const odoValEl = document.getElementById('odo-val');
  const appPillEl = document.getElementById('app-pill');
  const soundTooltipEl = document.getElementById('sound-tooltip');
  const themeToggleBtn = document.getElementById('theme-toggle');
  const inviteForm = document.getElementById('invite-form');
  const inviteInput = document.getElementById('invite-input');
  const inviteErrorHint = document.getElementById('invite-error-hint');

  /* ==================== SVG HELPERS ==================== */
  function buildSealNotchPath() {
    // 12-notch chamfered technical badge in viewBox -52 -52 104 104
    const notches = 12;
    const rOuter = 49.5;
    const rInner = 43.2;
    const pts = [];
    for (let i = 0; i < notches; i++) {
      const base = (i / notches) * Math.PI * 2;
      const step = (Math.PI * 2) / notches;
      const a1 = base - step * 0.24;
      const a2 = base + step * 0.24;
      const a3 = base + step * 0.36;
      const a4 = base + step * 0.64;
      pts.push([Math.cos(a1) * rOuter, Math.sin(a1) * rOuter]);
      pts.push([Math.cos(a2) * rOuter, Math.sin(a2) * rOuter]);
      pts.push([Math.cos(a3) * rInner, Math.sin(a3) * rInner]);
      pts.push([Math.cos(a4) * rInner, Math.sin(a4) * rInner]);
    }
    return 'M' + pts.map(p => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' L') + ' Z';
  }
  document.getElementById('seal-path').setAttribute('d', buildSealNotchPath());

  const SHIELD_SVG = (size = 11, color = '#FFFFFF') =>
    `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 1.5L13.5 3.8V7.8C13.5 11.1 11.1 13.7 8 14.8C4.9 13.7 2.5 11.1 2.5 7.8V3.8L8 1.5Z" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;

  const CHECK_SVG = `<svg width="11" height="11" viewBox="0 0 14 14" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 7.5L5.5 10.5L11.5 3.5"/></svg>`;

  /* ==================== WEB AUDIO SYNTH CHIME ==================== */
  function playChime(type = 'complete') {
    if (!soundEnabled) return;
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      if (!audioCtx) audioCtx = new AudioCtor();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;

      const notes = type === 'complete'
        ? [523.25, 659.25, 783.99, 1046.5]
        : type === 'pop'
          ? [620, 880]
          : [440, 554.37];

      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(type === 'complete' ? 0.055 : 0.032, now + idx * 0.055 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + (type === 'complete' ? 0.36 : 0.16));
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.4);
      });
    } catch (_) {}
  }

  /* ==================== BUILD STATIC CONTAINERS FOR NODES & TILES ==================== */
  const nodesContainer = document.getElementById('nodes-container');
  const nodeAnimEls = [];
  const floatItems = [];

  const NODE_SVGS = [
    `<svg viewBox="0 0 32 30" width="100%" height="100%" fill="none"><path d="M16 2V28M3 15H29" stroke="#3B82F6" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="15" r="4" fill="currentColor"/></svg>`,
    `<svg viewBox="0 0 42 25" width="100%" height="100%" fill="none"><path d="M21 2L39 12.5L21 23L3 12.5Z" stroke="#60A5FA" stroke-width="1.8"/><circle cx="21" cy="12.5" r="3" fill="#3B82F6"/></svg>`,
    `<svg viewBox="0 0 18 16" width="100%" height="100%" fill="none"><path d="M9 1L16 8L9 15L2 8Z" fill="currentColor"/></svg>`,
    `<svg viewBox="0 0 30 32" width="100%" height="100%" fill="none"><circle cx="15" cy="16" r="10" stroke="#60A5FA" stroke-width="1.6" stroke-dasharray="3 3"/><path d="M15 9V23M8 16H22" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    `<svg viewBox="0 0 35 31" width="100%" height="100%" fill="none"><path d="M17.5 2L32 15.5L17.5 29L3 15.5Z" stroke="#3B82F6" stroke-width="1.8" fill="#2563EB" fill-opacity="0.22"/><circle cx="17.5" cy="15.5" r="2.6" fill="currentColor"/></svg>`
  ];

  NODE_RECTS.forEach((r, i) => {
    const pos = document.createElement('div');
    pos.className = 'layer-pos pos-node';
    pos.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;`;

    const px = document.createElement('div');
    px.className = 'layer-px';
    px.dataset.depth = '12';

    const fl = document.createElement('div');
    fl.className = 'layer-float';

    const anim = document.createElement('div');
    anim.className = 'layer-anim';
    anim.innerHTML = NODE_SVGS[i];

    fl.appendChild(anim);
    px.appendChild(fl);
    pos.appendChild(px);
    nodesContainer.appendChild(pos);

    nodeAnimEls.push(anim);
    floatItems.push({ el: fl, amp: 7, rot: 12, phase: i * 2.3, speed: 1.1 });
  });

  const tilesContainer = document.getElementById('tiles-container');
  const tileAnimEls = [];

  TILE_RECTS.forEach((r, i) => {
    const pos = document.createElement('div');
    pos.className = 'layer-pos pos-tile';
    pos.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;`;

    const px = document.createElement('div');
    px.className = 'layer-px';
    px.dataset.depth = String(10 + i * 2.6);

    const fl = document.createElement('div');
    fl.className = 'layer-float';

    const anim = document.createElement('div');
    anim.className = 'layer-anim';

    fl.appendChild(anim);
    px.appendChild(fl);
    pos.appendChild(px);
    tilesContainer.appendChild(pos);

    tileAnimEls.push(anim);
    floatItems.push({
      el: fl,
      amp: 5 + (i % 3) * 2.5,
      rot: 4,
      phase: i * 1.7,
      speed: 0.7 + (i % 4) * 0.13
    });
  });

  // Add Telemetry, Seal, Wave to floatItems
  floatItems.push(
    { el: document.getElementById('float-telemetry'), amp: 7,   rot: 2.5, phase: 1.2, speed: 0.55 },
    { el: document.getElementById('float-seal'),      amp: 3,   rot: 4.5, phase: 0.4, speed: 0.8  },
    { el: document.getElementById('float-wave'),      amp: 2.5, rot: 0.4, phase: 2.0, speed: 0.45 }
  );

  const parallaxEls = Array.from(document.querySelectorAll('.layer-px')).map(el => ({
    el,
    depth: parseFloat(el.dataset.depth || '0')
  }));

  /* ==================== BUILD SELECTOR BADGES ==================== */
  const SELECTOR_ICONS = [
    // 01 Deck
    `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="14" height="14" rx="3"/><path d="M8 20H18C19.1 20 20 19.1 20 18V8"/></svg>`,
    // 02 Check-Grid
    `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><path d="M14 17L16.2 19.2L20.5 14.5"/></svg>`,
    // 03 Shield-Lock
    `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3L19 6V11.8C19 16.2 16 19.8 12 21C8 19.8 5 16.2 5 11.8V6L12 3Z"/><path d="M9.5 12L11.2 13.7L14.8 10"/></svg>`,
    // 04 28-Matrix
    `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3.5" y="4.5" width="4.5" height="4.5" rx="1" fill="currentColor"/><rect x="9.75" y="4.5" width="4.5" height="4.5" rx="1" fill="currentColor"/><rect x="16" y="4.5" width="4.5" height="4.5" rx="1"/><rect x="3.5" y="10.75" width="4.5" height="4.5" rx="1" fill="currentColor"/><rect x="9.75" y="10.75" width="4.5" height="4.5" rx="1"/><rect x="16" y="10.75" width="4.5" height="4.5" rx="1" fill="currentColor"/><rect x="3.5" y="17" width="4.5" height="4.5" rx="1"/><rect x="9.75" y="17" width="4.5" height="4.5" rx="1" fill="currentColor"/><rect x="16" y="17" width="4.5" height="4.5" rx="1" fill="currentColor"/></svg>`,
    // 05 Club-Key
    `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="8.5" cy="12" r="4"/><path d="M12.5 12H20.5M17.5 12V15.5M20.5 12V14.5"/></svg>`
  ];

  const selectorBtns = PILLARS.map((p, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sel-btn' + (i === 0 ? ' active' : '');
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    btn.setAttribute('aria-label', p.name);
    btn.innerHTML = `<span class="sel-dot" aria-hidden="true"></span><span class="sel-badge">${SELECTOR_ICONS[i]}</span>`;
    btn.addEventListener('click', () => goToPillar(i));
    selectorEl.appendChild(btn);
    return btn;
  });

  /* ==================== PRE-BUILD CACHED PER-PILLAR DOM FRAGMENTS ==================== */

  // Helper to build micro-tile DOM node
  function makeTileNode(spec) {
    const el = document.createElement('div');
    el.className = 'micro-tile' + (spec.cls ? ' ' + spec.cls : '');
    el.innerHTML = spec.html;
    return el;
  }

  const CACHED_TILES = [
    // Pillar 01: 4 Live Streak Badge states + reactions + sync/no feed
    [
      { cls: 'cobalt', html: `<span class="mt-val mono">14</span><span class="mt-label mono">COMPLETED</span>` },
      { cls: 'outlined', html: `<span class="mt-val mono" style="color:var(--cobalt-bright)">14</span><span class="mt-label mono">PENDING</span>` },
      { cls: 'dashed', html: `<div style="display:flex;align-items:center;gap:4px;"><span class="mt-val mono" style="color:var(--cobalt-soft)">14</span>${SHIELD_SVG(13, '#60A5FA')}</div><span class="mt-label mono">RECOVERY</span>` },
      { cls: 'muted', html: `<span class="mt-val mono">0</span><span class="mt-label mono">IDLE</span>` },
      { html: `<span class="mt-val emoji mono">🔥 4</span><span class="mt-label mono">REACT</span>` },
      { html: `<span class="mt-val emoji mono">💪 3</span><span class="mt-label mono">LIFT</span>` },
      { html: `<span class="mt-val emoji mono">👏 2</span><span class="mt-label mono">PROPS</span>` },
      { html: `<span class="mt-val emoji mono">⚡ 5</span><span class="mt-label mono">SYNC</span>` },
      { cls: 'outlined', html: `<span class="mt-val sm mono">&lt; 2s</span><span class="mt-label mono">SYNC</span>` },
      { html: `<span class="mt-val sm mono">NO FEED</span><span class="mt-label mono">0 ALGO</span>` }
    ],
    // Pillar 02
    [
      { cls: 'cobalt', html: `<span class="mt-val sm mono">STRENGTH</span><span class="mt-label mono">CORE</span>` },
      { html: `<span class="mt-val sm mono">10,000</span><span class="mt-label mono">STEPS</span>` },
      { html: `<span class="mt-val sm mono">SUNLIGHT</span><span class="mt-label mono">15M</span>` },
      { html: `<span class="mt-val sm mono">WATER</span><span class="mt-label mono">2.5L</span>` },
      { cls: 'outlined', html: `<span class="mt-val sm mono">MEDITATE</span><span class="mt-label mono">15M</span>` },
      { cls: 'cobalt', html: `<span class="mt-val sm mono">+10 XP</span><span class="mt-label mono">CORE</span>` },
      { html: `<span class="mt-val sm mono">+5 XP</span><span class="mt-label mono">BONUS</span>` },
      { cls: 'cobalt', html: `<span class="mt-val sm mono">+25 XP</span><span class="mt-label mono">PERFECT</span>` },
      { html: `<span class="mt-val sm mono">3 MAX</span><span class="mt-label mono">CUSTOM</span>` },
      { cls: 'dashed', html: `<span class="mt-val sm mono">REST</span><span class="mt-label mono">DAY</span>` }
    ],
    // Pillar 03 (Light Mode)
    [
      { cls: 'cobalt', html: `<span class="mt-val sm mono">T+1</span><span class="mt-label mono">LOCK</span>` },
      { html: `<span class="mt-val sm mono">00:00</span><span class="mt-label mono">LOCAL</span>` },
      { cls: 'outlined', html: `<span class="mt-val sm mono">2H</span><span class="mt-label mono">GRACE</span>` },
      { html: `<span class="mt-val sm mono">02:00</span><span class="mt-label mono">AM CUTOFF</span>` },
      { cls: 'cobalt', html: `<div style="display:flex;align-items:center;gap:3px;">${SHIELD_SVG(13, '#FFFFFF')}<span class="mt-val sm mono">24H</span></div><span class="mt-label mono">SHIELD</span>` },
      { html: `<span class="mt-val sm mono">NO</span><span class="mt-label mono">GAMING</span>` },
      { html: `<span class="mt-val sm mono">OPT-IN</span><span class="mt-label mono">NUDGE</span>` },
      { html: `<span class="mt-val sm mono">QUIET</span><span class="mt-label mono">HOURS</span>` },
      { html: `<span class="mt-val sm mono">1×</span><span class="mt-label mono">RESCHED</span>` },
      { cls: 'outlined', html: `<span class="mt-val sm mono">HONEST</span><span class="mt-label mono">LOG</span>` }
    ],
    // Pillar 04
    [
      { html: `<div class="mt-swatch done"></div><span class="mt-label mono">DONE</span>` },
      { html: `<div class="mt-swatch done">${SHIELD_SVG(13, '#FFFFFF')}</div><span class="mt-label mono">SHIELD</span>` },
      { html: `<div class="mt-swatch partial"></div><span class="mt-label mono">PARTIAL</span>` },
      { html: `<div class="mt-swatch rest"></div><span class="mt-label mono">REST</span>` },
      { cls: 'outlined', html: `<div class="mt-swatch today"></div><span class="mt-label mono">TODAY</span>` },
      { cls: 'cobalt', html: `<span class="mt-val sm mono">24D</span><span class="mt-label mono">PEAK</span>` },
      { html: `<span class="mt-val sm mono">93%</span><span class="mt-label mono">30D</span>` },
      { cls: 'cobalt', html: `<span class="mt-val sm mono">1,480</span><span class="mt-label mono">XP</span>` },
      { html: `<span class="mt-val sm mono">BEST</span><span class="mt-label mono">24D</span>` },
      { html: `<div style="display:flex;align-items:flex-end;gap:3px;height:18px;"><span style="width:6px;height:10px;background:#3B82F6;border-radius:2px;"></span><span style="width:6px;height:14px;background:#2563EB;border-radius:2px;"></span><span style="width:6px;height:12px;background:#60A5FA;border-radius:2px;"></span><span style="width:6px;height:18px;background:#2563EB;border-radius:2px;"></span></div><span class="mt-label mono">4W BARS</span>` }
    ],
    // Pillar 05
    [
      { cls: 'cobalt', html: `<span class="mt-val sm mono">50</span><span class="mt-label mono">PASSES</span>` },
      { html: `<span class="mt-val sm mono">MUTUAL</span><span class="mt-label mono">INTRO</span>` },
      { cls: 'outlined', html: `<span class="mt-val sm mono">HUMAN</span><span class="mt-label mono">ONLY</span>` },
      { html: `<span class="mt-val sm mono">NO BOTS</span><span class="mt-label mono">INVITE-ONLY</span>` },
      { html: `<span class="mt-val sm mono">NO ADS</span><span class="mt-label mono">FREE</span>` },
      { html: `<span class="mt-val sm mono">NO REELS</span><span class="mt-label mono">CALM</span>` },
      { html: `<span class="mt-val sm mono">PRIVATE</span><span class="mt-label mono">LOGS</span>` },
      { cls: 'outlined', html: `<span class="mt-val sm mono">/u/</span><span class="mt-label mono">HANDLE</span>` },
      { html: `<span class="mt-val sm mono">JSON</span><span class="mt-label mono">EXPORT</span>` },
      { cls: 'cobalt', html: `<span class="mt-val sm mono">PWA+APK</span><span class="mt-label mono">INSTALL</span>` }
    ]
  ].map(arr => arr.map(makeTileNode));

  /* ==================== PRE-BUILD PHONE SCREENS & TELEMETRY MODULES ==================== */
  let syncHabitUI = () => {};

  function buildPhoneScreens() {
    // --- 1. HOME (Close-Friend Deck) ---
    const s0 = document.createElement('div');
    s0.style.cssText = 'display:flex;flex-direction:column;gap:8px;height:100%;position:relative;';
    s0.innerHTML = `
      <div class="ph-top">
        <div class="ph-title">
          <span style="width:7px;height:7px;border-radius:50%;background:#3B82F6;display:inline-block;"></span>
          CLOSE CIRCLE
        </div>
        <span class="ph-tag mono">LIVE DECK</span>
      </div>
      <div class="deck-card">
        <div class="deck-user">
          <div class="deck-user-info">
            <div class="deck-avatar">R</div>
            <div>
              <div class="deck-handle">@rohan</div>
              <div class="deck-time mono">08:42 · TODAY</div>
            </div>
          </div>
          <div class="deck-streak mono" id="rohan-streak">18</div>
        </div>
        <p class="deck-copy">"10k steps + 45m pull session before 9am."</p>
        <div class="deck-dots" aria-hidden="true">
          <span class="deck-dot"></span><span class="deck-dot"></span><span class="deck-dot"></span><span class="deck-dot"></span><span class="deck-dot"></span>
        </div>
        <div class="deck-reactions">
          <button type="button" class="react-pill" data-emoji="🔥" data-count="4"><span>🔥</span><span class="rc">4</span></button>
          <button type="button" class="react-pill" data-emoji="💪" data-count="3"><span>💪</span><span class="rc">3</span></button>
          <button type="button" class="react-pill" data-emoji="👏" data-count="2"><span>👏</span><span class="rc">2</span></button>
          <button type="button" class="react-pill" data-emoji="⚡" data-count="5"><span>⚡</span><span class="rc">5</span></button>
        </div>
        <div class="deck-meta mono">
          <span>3 comments · chronological</span>
          <span style="color:var(--accent-ink);">1 / 18</span>
        </div>
        <div class="deck-shadow"></div>
      </div>
      <button type="button" class="fab-post" id="phone-fab-post">+ Post</button>
    `;

    s0.querySelectorAll('.react-pill').forEach(pill => {
      pill.addEventListener('click', (e) => {
        e.stopPropagation();
        const cEl = pill.querySelector('.rc');
        const next = parseInt(cEl.textContent, 10) + 1;
        cEl.textContent = String(next);
        pill.classList.add('reacted');
        playChime('pop');
        if (!reducedMotion) {
          gsap.fromTo(pill, { scale: 1.35 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' });
        }
      });
    });

    s0.querySelector('#phone-fab-post').addEventListener('click', (e) => {
      e.stopPropagation();
      openModal('waitlist');
    });

    // --- 2. ACTIVITY (Commitment Engine) ---
    const s1 = document.createElement('div');
    s1.style.cssText = 'display:flex;flex-direction:column;gap:6px;height:100%;';
    s1.innerHTML = `
      <div class="ph-top">
        <div class="ph-title">DAILY LOCK</div>
        <span class="ph-tag mono" id="ph-xp-badge">+25 XP PERFECT</span>
      </div>
      <div class="ph-progress-wrap">
        <div class="ph-progress-meta mono">
          <span id="ph-core-count">4 / 5 CORE</span>
          <span id="ph-core-pct" style="color:var(--accent-ink);">80%</span>
        </div>
        <div class="tm-bar-track"><div class="tm-bar-fill" id="ph-core-bar" style="width:80%;"></div></div>
      </div>
      <div class="ph-habit-list" id="ph-habit-list"></div>
    `;

    const phHabitList = s1.querySelector('#ph-habit-list');
    habitsState.forEach((h) => {
      const row = document.createElement('div');
      row.className = 'ph-habit-row' + (h.done ? ' checked' : '') + (!h.core ? ' bonus' : '');
      row.dataset.habitId = h.id;
      row.setAttribute('role', 'checkbox');
      row.setAttribute('aria-checked', h.done ? 'true' : 'false');
      row.setAttribute('tabindex', '0');
      row.innerHTML = `
        <div class="ph-habit-left">
          <div class="ph-checkbox">${h.done ? CHECK_SVG : ''}</div>
          <span class="ph-habit-name">${h.name}</span>
        </div>
        <span class="ph-habit-sub mono ${!h.core ? 'xp' : ''}">${h.sub}</span>
      `;
      const toggle = (e) => {
        e.stopPropagation();
        handleHabitToggle(h.id, row);
      };
      row.addEventListener('click', toggle);
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(e); }
      });
      phHabitList.appendChild(row);
    });

    // --- 3. DISCIPLINE RULES (Light Mode) ---
    const s2 = document.createElement('div');
    s2.style.cssText = 'display:flex;flex-direction:column;gap:7px;height:100%;';
    s2.innerHTML = `
      <div class="ph-top">
        <div class="ph-title">DISCIPLINE RULES</div>
        <span class="ph-tag mono">LOCKED</span>
      </div>
      <div class="rule-list">
        <div class="rule-card">
          <div>
            <div class="rule-title">T+1 Lock</div>
            <div class="rule-sub mono">Changes apply 00:00 local</div>
          </div>
          <div class="rule-icon">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="7" width="10" height="7" rx="2"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>
          </div>
        </div>
        <div class="rule-card">
          <div>
            <div class="rule-title">2-Hour Grace</div>
            <div class="rule-sub mono">Log until 02:00 AM</div>
          </div>
          <div class="rule-icon">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="8" cy="8" r="5.5"/><path d="M8 5v3.2l2 1.2" stroke-linecap="round"/></svg>
          </div>
        </div>
        <div class="rule-card">
          <div>
            <div class="rule-title">24h Recovery</div>
            <div class="rule-sub mono">Blue + Shield tile</div>
          </div>
          <div class="rule-icon solid">${SHIELD_SVG(14, '#FFFFFF')}</div>
        </div>
        <div class="rule-card">
          <div>
            <div class="rule-title">Quiet-Hours Nudges</div>
            <div class="rule-sub mono">22:00–07:00 · Opt-in</div>
          </div>
          <div class="rule-icon">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12.5 9.8A5 5 0 0 1 6.2 3.5a5.2 5.2 0 1 0 6.3 6.3Z"/></svg>
          </div>
        </div>
      </div>
    `;

    // --- 4. 28-DAY GRID FILL (Analytics) ---
    const s3 = document.createElement('div');
    s3.style.cssText = 'display:flex;flex-direction:column;gap:7px;height:100%;';
    const states28 = [
      'done','done','done','rest','done','done','done',
      'done','shield','done','done','partial','done','rest',
      'done','done','done','done','done','shield','done',
      'done','done','partial','rest','done','done','done'
    ];
    const labels28 = { done: 'DONE · +35 XP', shield: 'RECOVERED · SHIELD', partial: 'PARTIAL · 3/5 CORE', rest: 'AUTO REST DAY' };
    s3.innerHTML = `
      <div class="ph-top">
        <div class="ph-title">28-DAY GRID</div>
        <span class="ph-tag mono" id="matrix-readout">DAY 28 · DONE</span>
      </div>
      <div class="matrix-grid" id="matrix-grid"></div>
      <div class="bars-row" aria-label="4-week output bars">
        <div class="bar-col"><div class="bar-fill" style="height:76%;"></div><span class="bar-lbl mono">W1</span></div>
        <div class="bar-col"><div class="bar-fill" style="height:88%;"></div><span class="bar-lbl mono">W2</span></div>
        <div class="bar-col"><div class="bar-fill" style="height:94%;"></div><span class="bar-lbl mono">W3</span></div>
        <div class="bar-col"><div class="bar-fill" style="height:100%;"></div><span class="bar-lbl mono">W4</span></div>
      </div>
      <div class="stats-strip mono">
        <div class="stat-box"><strong>93%</strong><span>30D</span></div>
        <div class="stat-box"><strong>1,480</strong><span>XP</span></div>
        <div class="stat-box"><strong>24d</strong><span>Best</span></div>
      </div>
    `;
    const mg = s3.querySelector('#matrix-grid');
    const mRead = s3.querySelector('#matrix-readout');
    states28.forEach((st, idx) => {
      const cell = document.createElement('div');
      cell.className = 'matrix-cell ' + st + (idx === 27 ? ' selected' : '');
      if (st === 'shield') cell.innerHTML = SHIELD_SVG(11, '#FFFFFF');
      cell.title = `Day ${idx + 1}: ${labels28[st]}`;
      cell.addEventListener('click', (e) => {
        e.stopPropagation();
        mg.querySelectorAll('.selected').forEach(c => c.classList.remove('selected'));
        cell.classList.add('selected');
        mRead.textContent = `D${idx + 1} · ${st.toUpperCase()}`;
        playChime('pop');
      });
      mg.appendChild(cell);
    });

    // --- 5. PROFILE & CLUB PASSES ---
    const s4 = document.createElement('div');
    s4.style.cssText = 'display:flex;flex-direction:column;gap:7px;height:100%;';
    s4.innerHTML = `
      <div class="prof-head">
        <div class="prof-avatar">A</div>
        <div class="prof-counts mono">
          <div><strong>42</strong><span>Posts</span></div>
          <div><strong>18</strong><span>Circle</span></div>
          <div><strong style="color:var(--accent-ink);">14</strong><span>Streak</span></div>
        </div>
      </div>
      <div>
        <div style="font-size:12px;font-weight:800;margin-bottom:2px;color:var(--ph-ink);">@abhijit</div>
        <p class="prof-bio">Daily lifts, 10k steps, 2.5L water. Showing up with close friends—no feeds, no noise.</p>
      </div>
      <div class="prof-tabs">
        <div class="prof-tab active" data-ptab="timeline">Timeline</div>
        <div class="prof-tab" data-ptab="analytics">Analytics</div>
      </div>
      <div class="pass-card">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:10.5px;font-weight:800;color:var(--ph-ink);">
          <span>Club Passes</span>
          <span class="mono" style="color:var(--accent-ink);">47 / 50</span>
        </div>
        <div class="tm-bar-track"><div class="tm-bar-fill" style="width:94%;"></div></div>
      </div>
      <div class="verified-badge mono">
        <span>VERIFIED HUMAN</span>
        <span>INVITE-ONLY ✓</span>
      </div>
    `;
    s4.querySelectorAll('.prof-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        e.stopPropagation();
        s4.querySelectorAll('.prof-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        playChime('pop');
      });
    });

    return [s0, s1, s2, s3, s4];
  }

  function buildTelemetryModules() {
    // --- 1. Pillar 01: Circle Pulse ---
    const t0 = document.createElement('div');
    t0.className = 'telemetry-card';
    t0.innerHTML = `
      <div class="tm-head">
        <span class="tm-eyebrow mono"><span class="tm-dot"></span>CIRCLE LIVE</span>
        <span class="tm-badge mono">&lt; 2s SYNC</span>
      </div>
      <div class="tm-circle-list">
        <div class="tm-member" data-cheer>
          <div class="tm-member-left"><div class="tm-avatar active">R</div><span class="tm-handle">@rohan</span></div>
          <span class="tm-streak-mini mono">18d</span>
        </div>
        <div class="tm-member" data-cheer>
          <div class="tm-member-left"><div class="tm-avatar active">M</div><span class="tm-handle">@maya</span></div>
          <span class="tm-streak-mini mono">22d</span>
        </div>
        <div class="tm-member" data-cheer>
          <div class="tm-member-left"><div class="tm-avatar">D</div><span class="tm-handle">@dev</span></div>
          <span class="tm-streak-mini pending mono">14d</span>
        </div>
      </div>
      <div class="tm-foot mono">
        <span>18 HUMAN</span>
        <span style="color:var(--cobalt-bright);" id="tm-cheer-status">TAP TO CHEER</span>
      </div>
    `;
    t0.querySelectorAll('[data-cheer]').forEach(row => {
      row.addEventListener('click', (e) => {
        e.stopPropagation();
        const badge = row.querySelector('.tm-streak-mini');
        badge.classList.remove('pending');
        const handle = row.querySelector('.tm-handle').textContent;
        t0.querySelector('#tm-cheer-status').textContent = `CHEERED ${handle.toUpperCase()}`;
        playChime('pop');
        if (!reducedMotion) gsap.fromTo(badge, { scale: 1.35 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' });
      });
    });

    // --- 2. Pillar 02: Interactive Core Habit Toggle ---
    const t1 = document.createElement('div');
    t1.className = 'telemetry-card';
    t1.innerHTML = `
      <div class="tm-head">
        <span class="tm-eyebrow mono"><span class="tm-dot"></span>CORE LOCK</span>
        <span class="tm-badge mono" id="tm-p2-pct">80%</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <button type="button" class="tm-habit-btn" id="tm-meditate-btn" aria-pressed="false">
          <div style="display:flex;align-items:center;gap:9px;">
            <span class="tm-check" id="tm-meditate-check"></span>
            <div>
              <div style="font-size:12.5px;font-weight:800;line-height:1.15;">Meditation</div>
              <div class="mono" style="font-size:10px;color:var(--accent-ink);">12m · TAP TO LOCK</div>
            </div>
          </div>
          <span class="mono" style="font-size:10.5px;font-weight:800;color:var(--accent-ink);">+10XP</span>
        </button>
        <div class="tm-tile-preview">
          <div>
            <div style="font-size:11px;font-weight:800;">Today's Grid Tile</div>
            <div class="mono" style="font-size:9.5px;color:var(--slate);" id="tm-tile-status">4/5 CORE DONE</div>
          </div>
          <div class="tm-today-square" id="tm-today-square">
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.45;"><path d="M2.5 7.5L5.5 10.5L11.5 3.5"/></svg>
          </div>
        </div>
        <div class="tm-bar-track"><div class="tm-bar-fill" id="tm-p2-bar" style="width:80%;"></div></div>
      </div>
      <div class="tm-foot mono">
        <span>PERFECT DAY</span>
        <span style="color:var(--cobalt-bright);">+25 XP BONUS</span>
      </div>
    `;
    t1.querySelector('#tm-meditate-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      handleHabitToggle('meditate', t1.querySelector('#tm-meditate-btn'));
    });

    // --- 3. Pillar 03: Honest Lock Telemetry (Light Mode) ---
    const t2 = document.createElement('div');
    t2.className = 'telemetry-card';
    t2.innerHTML = `
      <div class="tm-head">
        <span class="tm-eyebrow mono"><span class="tm-dot"></span>GUARDRAILS</span>
        <span class="tm-badge solid mono">T+1 LOCK</span>
      </div>
      <div>
        <div class="tm-lock-clock mono">00:00</div>
        <div style="font-size:11px;color:var(--slate);font-weight:600;margin-top:2px;">Next rule lock · Local time</div>
      </div>
      <div class="tm-timeline mono">
        <div class="tm-tl-step active" data-tstep>LOCK<br/>00:00</div>
        <div class="tm-tl-step" data-tstep>GRACE<br/>02:00</div>
        <div class="tm-tl-step" data-tstep>SHIELD<br/>24H</div>
      </div>
      <div class="tm-foot mono">
        <span>RECOVERY</span>
        <span style="color:var(--cobalt);">1 SHIELD READY</span>
      </div>
    `;
    t2.querySelectorAll('[data-tstep]').forEach(step => {
      step.addEventListener('click', (e) => {
        e.stopPropagation();
        t2.querySelectorAll('[data-tstep]').forEach(s => s.classList.remove('active'));
        step.classList.add('active');
        playChime('pop');
      });
    });

    // --- 4. Pillar 04: 28-Day Analytics Telemetry ---
    const t3 = document.createElement('div');
    t3.className = 'telemetry-card';
    t3.innerHTML = `
      <div class="tm-head">
        <span class="tm-eyebrow mono"><span class="tm-dot"></span>30D CONSISTENCY</span>
        <span class="tm-badge mono">BEST 24D</span>
      </div>
      <div style="display:flex;align-items:baseline;justify-content:space-between;">
        <div class="tm-big-stat mono">93%</div>
        <div class="mono" style="font-size:12px;font-weight:800;color:var(--accent-ink);">1,480 XP</div>
      </div>
      <div class="tm-mini-strip" id="tm-mini-strip">
        <div class="tm-strip-cell done" title="Mon: Done"></div>
        <div class="tm-strip-cell done" title="Tue: Done"></div>
        <div class="tm-strip-cell shield" title="Wed: Shield">${SHIELD_SVG(10, '#FFFFFF')}</div>
        <div class="tm-strip-cell partial" title="Thu: Partial"></div>
        <div class="tm-strip-cell rest" title="Fri: Rest"></div>
        <div class="tm-strip-cell done" title="Sat: Done"></div>
        <div class="tm-strip-cell done" title="Sun: Done"></div>
      </div>
      <div class="tm-foot mono">
        <span id="tm-strip-lbl">7D ACTIVE STRIP</span>
        <span style="color:var(--cobalt-bright);">PRIVATE LOG</span>
      </div>
    `;
    t3.querySelectorAll('.tm-strip-cell').forEach(cell => {
      cell.addEventListener('click', (e) => {
        e.stopPropagation();
        t3.querySelector('#tm-strip-lbl').textContent = cell.title.toUpperCase();
        playChime('pop');
      });
    });

    // --- 5. Pillar 05: Club Pass Telemetry ---
    const passCodes = ['GRID-8K4-M2', 'CLUB-26X-9P', 'CORE-14D-7A', 'DEMO26'];
    let passIdx = 0;
    const t4 = document.createElement('div');
    t4.className = 'telemetry-card';
    t4.innerHTML = `
      <div class="tm-head">
        <span class="tm-eyebrow mono"><span class="tm-dot"></span>CLUB ACCESS</span>
        <span class="tm-badge solid mono">47 / 50</span>
      </div>
      <div class="tm-pass-ticket" id="tm-pass-ticket" title="Click to preview next single-use pass">
        <span class="mono" style="font-size:9px;color:var(--accent-ink);letter-spacing:0.12em;">SINGLE-USE PASS · TAP</span>
        <span class="mono" id="tm-pass-code" style="font-size:17px;font-weight:800;color:var(--ink);letter-spacing:0.08em;">GRID-8K4-M2</span>
      </div>
      <div class="tm-foot mono">
        <span>HUMAN-ONLY</span>
        <span style="color:var(--cobalt-bright);">FREE FOREVER</span>
      </div>
    `;
    t4.querySelector('#tm-pass-ticket').addEventListener('click', (e) => {
      e.stopPropagation();
      passIdx = (passIdx + 1) % passCodes.length;
      const codeEl = t4.querySelector('#tm-pass-code');
      codeEl.textContent = passCodes[passIdx];
      playChime('pop');
      if (!reducedMotion) gsap.fromTo(codeEl, { opacity: 0.2, y: 4 }, { opacity: 1, y: 0, duration: 0.25 });
    });

    return [t0, t1, t2, t3, t4];
  }

  const CACHED_PHONES = buildPhoneScreens();
  const CACHED_TELEMETRY = buildTelemetryModules();

  /* ==================== HABIT COMPLETION CELEBRATION (8.5) ==================== */
  function fireConfetti(originX, originY) {
    if (reducedMotion) return;
    const colors = ['#2563EB', '#60A5FA', '#FFFFFF', '#E3E7EF'];
    const count = 26;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      const size = 5 + Math.random() * 6;
      p.style.cssText = `
        position:fixed;
        left:${originX}px;
        top:${originY}px;
        width:${size}px;
        height:${size * (Math.random() > 0.4 ? 1 : 0.6)}px;
        border-radius:${Math.random() > 0.5 ? '2px' : '99px'};
        background:${colors[i % colors.length]};
        pointer-events:none;
        will-change:transform,opacity;
      `;
      fxLayer.appendChild(p);
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const dist = 55 + Math.random() * 115;
      gsap.to(p, {
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist - 28 + Math.random() * 45,
        rotation: (Math.random() - 0.5) * 520,
        opacity: 0,
        scale: 0.4,
        duration: 0.68 + Math.random() * 0.35,
        ease: 'power3.out',
        onComplete: () => p.remove()
      });
    }
  }

  function flyMiniTilesToPill(originX, originY, onLand) {
    const pillRect = appPillEl.getBoundingClientRect();
    const targetX = pillRect.left + pillRect.width * 0.72;
    const targetY = pillRect.top + pillRect.height * 0.5;

    if (reducedMotion) {
      onLand();
      return;
    }

    let landed = false;
    for (let i = 0; i < 3; i++) {
      const tile = document.createElement('div');
      tile.style.cssText = `
        position:fixed;
        left:${originX - 11}px;
        top:${originY - 11}px;
        width:22px;
        height:22px;
        border-radius:6px;
        background:#2563EB;
        border:1.5px solid #60A5FA;
        box-shadow:0 0 14px rgba(37,99,235,0.75);
        pointer-events:none;
        will-change:transform,opacity;
      `;
      fxLayer.appendChild(tile);

      const dx = targetX - originX;
      const dy = targetY - originY;
      const delay = i * 0.07;

      gsap.to(tile, {
        x: dx,
        duration: 0.8,
        delay,
        ease: 'power1.inOut'
      });
      gsap.to(tile, {
        y: dy,
        duration: 0.8,
        delay,
        ease: 'back.in(1.1)'
      });
      gsap.to(tile, {
        rotation: 360,
        scale: 0.35,
        duration: 0.8,
        delay,
        ease: 'power2.inOut',
        onComplete: () => {
          tile.remove();
          if (!landed) {
            landed = true;
            onLand();
          }
        }
      });
    }
  }

  function rollOdometerTo(nextNum) {
    const prevStr = String(streakCount);
    streakCount = nextNum;
    streakChipEl.setAttribute('aria-label', `Toggle UI sound effects. Example streak: ${streakCount} days (demo).`);

    if (reducedMotion) {
      odoValEl.textContent = String(nextNum);
      return;
    }

    const vp = odoValEl.parentElement;
    const incoming = document.createElement('span');
    incoming.className = 'odo-val';
    incoming.textContent = String(nextNum);
    incoming.style.cssText = 'position:absolute;left:0;right:0;text-align:center;top:18px;';
    vp.style.width = Math.max(vp.offsetWidth, 18) + 'px';
    vp.appendChild(incoming);

    gsap.to(odoValEl, { y: -18, opacity: 0, duration: 0.35, ease: 'power2.inOut' });
    gsap.to(incoming, {
      y: -18,
      duration: 0.38,
      ease: 'back.out(1.6)',
      onComplete: () => {
        odoValEl.textContent = String(nextNum);
        gsap.set(odoValEl, { y: 0, opacity: 1 });
        incoming.remove();
      }
    });

    gsap.fromTo(appPillEl, { scale: 1.14 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.4)' });
  }

  syncHabitUI = function() {
    const coreHabits = habitsState.filter(h => h.core);
    const doneCore = coreHabits.filter(h => h.done).length;
    const pct = Math.round((doneCore / coreHabits.length) * 100);
    const allCoreDone = doneCore === coreHabits.length;

    // Phone Activity screen
    const s1 = CACHED_PHONES[1];
    const phCount = s1.querySelector('#ph-core-count');
    const phPct = s1.querySelector('#ph-core-pct');
    const phBar = s1.querySelector('#ph-core-bar');
    if (phCount) phCount.textContent = `${doneCore} / ${coreHabits.length} CORE`;
    if (phPct) phPct.textContent = `${pct}%`;
    if (phBar) phBar.style.width = `${pct}%`;

    habitsState.forEach(h => {
      const row = s1.querySelector(`[data-habit-id="${h.id}"]`);
      if (row) {
        row.classList.toggle('checked', h.done);
        row.setAttribute('aria-checked', h.done ? 'true' : 'false');
        row.querySelector('.ph-checkbox').innerHTML = h.done ? CHECK_SVG : '';
      }
    });

    // Telemetry Module Pillar 02
    const t1 = CACHED_TELEMETRY[1];
    const med = habitsState.find(h => h.id === 'meditate');
    const tmBtn = t1.querySelector('#tm-meditate-btn');
    const tmCheck = t1.querySelector('#tm-meditate-check');
    const tmPct = t1.querySelector('#tm-p2-pct');
    const tmBar = t1.querySelector('#tm-p2-bar');
    const tmSquare = t1.querySelector('#tm-today-square');
    const tmStatus = t1.querySelector('#tm-tile-status');

    if (tmBtn) {
      tmBtn.classList.toggle('done', med.done);
      tmBtn.setAttribute('aria-pressed', med.done ? 'true' : 'false');
    }
    if (tmCheck) tmCheck.innerHTML = med.done ? CHECK_SVG : '';
    if (tmPct) {
      tmPct.textContent = `${pct}%`;
      tmPct.classList.toggle('solid', allCoreDone);
    }
    if (tmBar) tmBar.style.width = `${pct}%`;
    if (tmSquare) {
      tmSquare.classList.toggle('lit', allCoreDone);
      const svg = tmSquare.querySelector('svg');
      if (svg) svg.style.opacity = allCoreDone ? '1' : '0.35';
    }
    if (tmStatus) tmStatus.textContent = allCoreDone ? 'COBALT TILE LIT!' : `${doneCore}/${coreHabits.length} CORE DONE`;
  };

  function handleHabitToggle(habitId, sourceEl) {
    const habit = habitsState.find(h => h.id === habitId);
    if (!habit) return;
    const wasAllCore = habitsState.filter(h => h.core).every(h => h.done);
    habit.done = !habit.done;
    syncHabitUI();

    const nowAllCore = habitsState.filter(h => h.core).every(h => h.done);
    if (habit.core && nowAllCore && !wasAllCore) {
      const rect = sourceEl.getBoundingClientRect();
      const ox = rect.left + rect.width * 0.5;
      const oy = rect.top + rect.height * 0.5;
      playChime('complete');
      fireConfetti(ox, oy);
      flyMiniTilesToPill(ox, oy, () => {
        if (!celebrationFired) {
          celebrationFired = true;
          rollOdometerTo(streakCount + 1);
        } else {
          // Subtle celebratory bounce on re-lock
          if (!reducedMotion) gsap.fromTo(appPillEl, { scale: 1.12 }, { scale: 1, duration: 0.65, ease: 'elastic.out(1, 0.4)' });
        }
      });
    } else {
      playChime('pop');
    }
  }

  /* ==================== HEADLINE BUILDER & LETTER SQUASH ==================== */
  function buildHeadline(lines) {
    headlineEl.innerHTML = '';
    const chars = [];
    lines.forEach((lineText) => {
      const lineDiv = document.createElement('span');
      lineDiv.className = 'line';
      for (const ch of lineText) {
        const span = document.createElement('span');
        span.className = 'char';
        span.textContent = ch === ' ' ? '\u00A0' : ch;
        span.addEventListener('pointerenter', () => {
          if (reducedMotion || isTransitioning) return;
          gsap.fromTo(span,
            { scaleY: 0.78, scaleX: 1.12 },
            { scaleY: 1, scaleX: 1, duration: 0.9, ease: 'elastic.out(1, 0.35)', overwrite: 'auto' }
          );
        });
        lineDiv.appendChild(span);
        chars.push(span);
      }
      headlineEl.appendChild(lineDiv);
    });
    positionHeadline();
    return chars;
  }

  /* ==================== RESPONSIVE STAGE & ART LAYOUT (SECTION 4) ==================== */
  function positionHeadline() {
    if (!layout.isMobile) {
      posHeadline.style.left = ((60 - layout.artX) / layout.artS) + 'px';
      posHeadline.style.top = ((158 - layout.artY) / layout.artS) + 'px';
      headlineEl.style.fontSize = (154 / layout.artS) + 'px';
    } else {
      posHeadline.style.left = ((26 - layout.artX) / layout.artS) + 'px';
      posHeadline.style.top = ((166 - layout.artY) / layout.artS) + 'px';
      // Fit font size per pillar at 100px
      headlineEl.style.fontSize = '100px';
      const lineEls = headlineEl.querySelectorAll('.line');
      let maxW = 1;
      lineEls.forEach((ln, idx) => {
        const w = ln.offsetWidth + (idx === 1 ? 24 : 0);
        if (w > maxW) maxW = w;
      });
      const stageFont = Math.min(116, (100 * (layout.Ws - 60)) / maxW);
      headlineEl.style.fontSize = (stageFont / layout.artS) + 'px';
    }
  }

  function updateLayout() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    layout.W = W;
    layout.H = H;

    const isMobile = (W / H) < 0.8 || W < 560;
    layout.isMobile = isMobile;
    htmlEl.classList.toggle('m', isMobile);

    if (!isMobile) {
      const Wd = Math.max(900, (752 * W) / H);
      const scale = Math.min(H / 752, W / Wd);
      const Ws = Math.min(W / scale, 1560);
      const Hs = H / scale;
      const stageX = (W - Ws * scale) / 2;

      layout.scale = scale;
      layout.Ws = Ws;
      layout.Hs = Hs;
      layout.stageX = stageX;
      layout.stageY = 0;
      layout.sb = 0;
      htmlEl.style.setProperty('--sb', '0px');

      stageEl.style.width = Ws + 'px';
      stageEl.style.height = Hs + 'px';
      stageEl.style.transform = `translate(${stageX}px, 0px) scale(${scale})`;
      stageEl.classList.toggle('hide-nav', Ws < 1130);

      const artS = Math.min(1, (Ws - 527) / 592);
      const artX = (Ws - 81) - 1263 * artS;
      const artY = Hs - 752 * artS;
      layout.artS = artS;
      layout.artX = artX;
      layout.artY = artY;
      artEl.style.transform = `translate(${artX}px, ${artY}px) scale(${artS})`;
    } else {
      const Dw = Math.max(430, (760 * W) / H);
      const scale = W / Dw;
      const Hs = H / scale;
      const rawSb = sbProbe.getBoundingClientRect().height || 0;
      const sb = rawSb / scale;

      layout.scale = scale;
      layout.Ws = Dw;
      layout.Hs = Hs;
      layout.stageX = 0;
      layout.stageY = 0;
      layout.sb = sb;
      htmlEl.style.setProperty('--sb', sb + 'px');

      stageEl.style.width = Dw + 'px';
      stageEl.style.height = Hs + 'px';
      stageEl.style.transform = `scale(${scale})`;
      stageEl.classList.remove('hide-nav');

      const bottom = Hs - 212 - sb;
      const artS = Math.max(0.44, Math.min(0.62, (bottom - 395) / 466));
      const artX = Dw + 6 - 1263 * artS;
      const artY = bottom - 847 * artS;
      layout.artS = artS;
      layout.artX = artX;
      layout.artY = artY;
      artEl.style.transform = `translate(${artX}px, ${artY}px) scale(${artS})`;
    }

    positionHeadline();
  }

  /* ==================== DEDICATED GLOBAL LIGHT / DARK MODE ==================== */
  function syncThemeUI() {
    const isLight = themeMode === 'light';
    htmlEl.classList.toggle('light', isLight);
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
      themeToggleBtn.setAttribute('aria-label', isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode');
    }
  }

  function toggleGlobalTheme(originEl) {
    if (isTransitioning) return;
    const nextMode = themeMode === 'dark' ? 'light' : 'dark';
    themeMode = nextMode;
    try { localStorage.setItem('grid-hex-theme', themeMode); } catch (_) {}

    const pal = getPillarPalette(PILLARS[activeIndex], themeMode);
    playChime('pop');

    if (reducedMotion || !originEl) {
      syncThemeUI();
      bgBase.style.background = pal.bg;
      htmlEl.style.background = pal.c2;
      return;
    }

    const rect = originEl.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = Math.max(
      Math.hypot(cx, cy),
      Math.hypot(layout.W - cx, cy),
      Math.hypot(cx, layout.H - cy),
      Math.hypot(layout.W - cx, layout.H - cy)
    ) + 40;

    gsap.killTweensOf(bgFlood);
    bgFlood.style.background = pal.bg;
    gsap.set(bgFlood, { clipPath: `circle(0px at ${cx}px ${cy}px)` });

    // Flip UI tokens cleanly right as the flood expands out of the toggle pill
    gsap.delayedCall(0.14, () => {
      syncThemeUI();
      pulseWireframe();
    });

    gsap.to(bgFlood, {
      clipPath: `circle(${maxR}px at ${cx}px ${cy}px)`,
      duration: 0.72,
      ease: 'power2.inOut',
      onComplete: () => {
        bgBase.style.background = pal.bg;
        htmlEl.style.background = pal.c2;
        gsap.set(bgFlood, { clipPath: `circle(0px at ${cx}px ${cy}px)` });
      }
    });
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => toggleGlobalTheme(themeToggleBtn));
  }

  /* ==================== APPLY PILLAR CONTENT (ZERO THRASH SWAP) ==================== */
  function applyPillarContent(index, updateBgDirectly = false) {
    const p = PILLARS[index];
    const pal = getPillarPalette(p, themeMode);

    // Apply active global theme
    syncThemeUI();

    if (updateBgDirectly) {
      bgBase.style.background = pal.bg;
      htmlEl.style.background = pal.c2;
    }

    // Swap pre-built DOM nodes via replaceChildren
    phoneBodyEl.replaceChildren(CACHED_PHONES[index]);
    animTelemetry.replaceChildren(CACHED_TELEMETRY[index]);
    TILE_RECTS.forEach((_, i) => {
      tileAnimEls[i].replaceChildren(CACHED_TILES[index][i]);
    });

    // Phone dock active tab
    phoneDockTabs.forEach(tab => {
      tab.classList.toggle('active', tab.dataset.tab === p.activeTab);
    });

    // Ambient nodes visibility
    nodesContainer.style.display = p.showNodes ? 'block' : 'none';

    // Seal, description, counter
    sealTextEl.innerHTML = `${p.seal[0]}<br />${p.seal[1]}`;
    descEl.textContent = p.desc;
    counterEl.textContent = `0${index + 1} / 05`;

    // Selector state
    selectorBtns.forEach((btn, i) => {
      const isAct = i === index;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
    });

    // Nav active link
    document.getElementById('nav-features').classList.toggle('active', p.navActive === 'features');
    document.getElementById('nav-discipline').classList.toggle('active', p.navActive === 'discipline');

    // Headline letters
    return buildHeadline(p.lines);
  }

  /* ==================== WIREFRAME STROKE DRAW SETUP ==================== */
  let hexWireLen = 1000;
  function initHexWire() {
    try {
      hexWireLen = hexGWire.getTotalLength();
    } catch (_) {
      hexWireLen = 1000;
    }
    hexGWire.style.strokeDasharray = String(hexWireLen);
    hexGWire.style.strokeDashoffset = String(hexWireLen);
  }

  function pulseWireframe() {
    gsap.killTweensOf(hexGWire);
    gsap.fromTo(hexGWire,
      { strokeDashoffset: hexWireLen, opacity: 1 },
      { strokeDashoffset: 0, duration: 0.65, ease: 'power2.out' }
    );
  }

  function triggerFlipSheen() {
    if (reducedMotion) return;
    gsap.fromTo(plateSheenFlip,
      { attr: { x: -240 }, opacity: 0.72 },
      { attr: { x: 520 }, opacity: 0, duration: 0.62, ease: 'power2.inOut' }
    );
  }

  /* ==================== ANIMATIONS: 8.1 BURST-IN ==================== */
  function playBurstIn(chars, isFirstLoad = false, onDone = null) {
    const p = PILLARS[activeIndex];

    if (reducedMotion) {
      gsap.set([animPlate, animTelemetry, animSeal, descEl, counterEl], { clearProps: 'all', opacity: 1 });
      gsap.set(animWave, { clipPath: 'circle(150% at 97% 88%)', scale: 1 });
      gsap.set(tileAnimEls, { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 });
      gsap.set(nodeAnimEls, { scale: 1, rotation: 0, opacity: 1 });
      gsap.set(chars, { yPercent: 0, rotation: 0 });
      gsap.set(hexGWire, { strokeDashoffset: 0 });
      gsap.set(hexGFill, { opacity: 1 });
      if (onDone) onDone();
      return;
    }

    const tl = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onComplete: () => { if (onDone) onDone(); }
    });

    // Hexagonal G Core Plate
    const plateFrom = isFirstLoad
      ? { x: -118, y: -22, rotation: -30 }
      : { x: -118, y: -22, rotation: 0 };
    tl.fromTo(animPlate, plateFrom, { x: 0, y: 0, rotation: 0, duration: 0.9, ease: 'back.out(1.6)' }, 0);

    if (isFirstLoad) {
      tl.fromTo(hexGWire,
        { strokeDashoffset: hexWireLen },
        { strokeDashoffset: 0, duration: 0.65, ease: 'power2.out' },
        0.05
      );
      tl.to(hexGFill, { opacity: 1, duration: 0.3, ease: 'power2.out' }, 0.62);
    }

    // Kinetic Grid-Wave
    tl.fromTo(animWave,
      { clipPath: 'circle(0% at 97% 88%)', scale: 0.86 },
      { clipPath: 'circle(150% at 97% 88%)', scale: 1, duration: 1.05, ease: 'power2.out' },
      0.08
    );

    // Ten Micro-Tiles erupting from (800, 500)
    TILE_RECTS.forEach((r, i) => {
      const dx = MOUTH.x - (r.x + r.w / 2);
      const dy = MOUTH.y - (r.y + r.h / 2);
      tl.fromTo(tileAnimEls[i],
        { x: dx, y: dy, scale: 0.25, rotation: -140 - i * 24, opacity: 0 },
        { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.95 + i * 0.03, ease: 'back.out(1.25)' },
        0.14 + i * 0.045
      );
    });

    // Telemetry Module
    tl.fromTo(animTelemetry,
      { scale: 0, rotation: -35, x: 120, y: 190, opacity: 0 },
      { scale: 1, rotation: 0, x: 0, y: 0, opacity: 1, duration: 1.0, ease: 'back.out(1.5)' },
      0.22
    );

    // Ambient Nodes (Pillars 01 & 02)
    if (p.showNodes) {
      nodeAnimEls.forEach((nEl, i) => {
        tl.fromTo(nEl,
          { scale: 0, rotation: -180, opacity: 0 },
          { scale: 1, rotation: 0, opacity: 1, duration: 0.8, ease: 'back.out(2)' },
          0.35 + i * 0.06
        );
      });
    }

    // Headline letters
    tl.fromTo(chars,
      { yPercent: 115, rotation: 9 },
      { yPercent: 0, rotation: 0, duration: 0.8, stagger: 0.035, ease: 'power4.out' },
      0.12
    );

    // Precision Seal
    tl.fromTo(animSeal,
      { scale: 0, rotation: -180, opacity: 0 },
      { scale: 1, rotation: 0, opacity: 1, duration: 0.8, ease: 'back.out(2.2)' },
      0.55
    );

    // Description and counter
    tl.fromTo([descEl, counterEl],
      { y: 14, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.5, stagger: 0.06, ease: 'power3.out' },
      0.30
    );
  }

  /* ==================== ANIMATIONS: 8.2 PULL-BACK + 8.3 FLOOD & FLIP ==================== */
  function goToPillar(nextIndex) {
    const target = ((nextIndex % PILLARS.length) + PILLARS.length) % PILLARS.length;
    if (target === activeIndex || isTransitioning) return;

    if (reducedMotion) {
      activeIndex = target;
      const chars = applyPillarContent(activeIndex, true);
      playBurstIn(chars, false);
      return;
    }

    isTransitioning = true;
    const nextPillar = PILLARS[target];
    const currentChars = Array.from(headlineEl.querySelectorAll('.char'));

    // Phase 1: Pull-back (8.2)
    const pullTl = gsap.timeline({
      defaults: { ease: 'power3.in' },
      onComplete: () => runFloodAndFlip(target, nextPillar)
    });

    // Micro-tiles fly back to (800, 500), farthest first
    TILE_RECTS.forEach((r, i) => {
      const dx = MOUTH.x - (r.x + r.w / 2);
      const dy = MOUTH.y - (r.y + r.h / 2);
      pullTl.to(tileAnimEls[i], {
        x: dx,
        y: dy,
        scale: 0.25,
        rotation: 120,
        opacity: 0,
        duration: 0.42,
        ease: 'power2.in'
      }, (9 - i) * 0.022);
    });

    // Ambient nodes
    pullTl.to(nodeAnimEls, { scale: 0, opacity: 0, duration: 0.25 }, 0);

    // Kinetic Grid-Wave retracts
    pullTl.to(animWave, {
      clipPath: 'circle(0% at 97% 88%)',
      scale: 0.9,
      duration: 0.5,
      ease: 'power2.in'
    }, 0.05);

    // Telemetry module
    pullTl.to(animTelemetry, {
      scale: 0,
      rotation: 30,
      x: 120,
      y: 190,
      opacity: 0,
      duration: 0.42
    }, 0.02);

    // Headline letters exit upward
    if (currentChars.length) {
      pullTl.to(currentChars, {
        yPercent: -115,
        rotation: -6,
        duration: 0.4,
        stagger: 0.018
      }, 0);
    }

    // Seal, description, counter
    pullTl.to(animSeal, { scale: 0, rotation: 140, opacity: 0, duration: 0.35 }, 0);
    pullTl.to([descEl, counterEl], { y: -12, opacity: 0, duration: 0.25 }, 0);

    // Hexagonal G Core Plate glides shut over device
    pullTl.to(animPlate, {
      x: -118,
      y: -22,
      duration: 0.42,
      ease: 'power3.inOut'
    }, 0.16);
  }

  function runFloodAndFlip(targetIndex, nextPillar) {
    // Compute shut plate center in screen pixels:
    // Plate box (797, 381, 466x466) -> center (1030, 614), shifted by (-118, -22) -> (912, 592)
    const cx = layout.stageX + (layout.artX + 912 * layout.artS) * layout.scale;
    const cy = layout.stageY + (layout.artY + 592 * layout.artS) * layout.scale;
    const maxR = Math.max(
      Math.hypot(cx, cy),
      Math.hypot(layout.W - cx, cy),
      Math.hypot(cx, layout.H - cy),
      Math.hypot(layout.W - cx, layout.H - cy)
    ) + 40;

    // Prepare flood layer using active global Light/Dark mode
    const nextPal = getPillarPalette(nextPillar, themeMode);
    gsap.killTweensOf(bgFlood);
    bgFlood.style.background = nextPal.bg;
    gsap.set(bgFlood, { clipPath: `circle(0px at ${cx}px ${cy}px)` });

    // Flood expands over .85s
    gsap.to(bgFlood, {
      clipPath: `circle(${maxR}px at ${cx}px ${cy}px)`,
      duration: 0.85,
      ease: 'power2.inOut',
      onComplete: () => {
        bgBase.style.background = nextPal.bg;
        htmlEl.style.background = nextPal.c2;
        gsap.set(bgFlood, { clipPath: `circle(0px at ${cx}px ${cy}px)` });
      }
    });

    // Simultaneously: Hex plate rotates 0 -> 180 (scale .94) in .28s, swaps at midpoint, finishes 180 -> 360 in .34s
    let nextChars = [];
    const flipTl = gsap.timeline({
      onComplete: () => {
        gsap.set(animPlate, { rotation: 0 });
        playBurstIn(nextChars, false, () => {
          isTransitioning = false;
        });
      }
    });

    flipTl.to(animPlate, {
      rotation: 180,
      scale: 0.94,
      duration: 0.28,
      ease: 'power2.in',
      onComplete: () => {
        activeIndex = targetIndex;
        nextChars = applyPillarContent(activeIndex, false);
        // Hide newly built headline letters before burst-in
        gsap.set(nextChars, { yPercent: 115, rotation: 9 });
        gsap.set([descEl, counterEl], { opacity: 0, y: 14 });
        pulseWireframe();
      }
    });

    flipTl.to(animPlate, {
      rotation: 360,
      scale: 1,
      duration: 0.34,
      ease: 'power2.out',
      onStart: triggerFlipSheen
    });
  }

  /* ==================== 8.4 IDLE FLOAT & POINTER PARALLAX (ONE rAF LOOP) ==================== */
  let targetMx = 0, targetMy = 0;
  let mx = 0, my = 0;
  const startTime = performance.now();

  window.addEventListener('pointermove', (e) => {
    targetMx = (e.clientX / Math.max(1, window.innerWidth)) - 0.5;
    targetMy = (e.clientY / Math.max(1, window.innerHeight)) - 0.5;
  }, { passive: true });

  function tick(now) {
    const t = (now - startTime) * 0.001;
    mx += (targetMx - mx) * 0.06;
    my += (targetMy - my) * 0.06;

    const pxMult = reducedMotion ? 0.3 : 1;
    for (let i = 0; i < parallaxEls.length; i++) {
      const item = parallaxEls[i];
      const tx = -mx * item.depth * 2 * pxMult;
      const ty = -my * item.depth * 1.4 * pxMult;
      item.el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
    }

    if (!reducedMotion) {
      for (let i = 0; i < floatItems.length; i++) {
        const f = floatItems[i];
        const a = t * f.speed + f.phase;
        const fx = Math.cos(a * 0.8) * f.amp * 0.5;
        const fy = Math.sin(a) * f.amp;
        const fr = Math.sin(a * 0.7) * f.rot;
        f.el.style.transform = `translate3d(${fx.toFixed(2)}px, ${fy.toFixed(2)}px, 0) rotate(${fr.toFixed(2)}deg)`;
      }
    } else {
      for (let i = 0; i < floatItems.length; i++) {
        floatItems[i].el.style.transform = '';
      }
    }

    requestAnimationFrame(tick);
  }

  /* ==================== 8.5 SMALL INTERACTIONS ==================== */

  // Hexagonal G Core Plate click recoil + wireframe glow + micro-tile hop
  function handlePlateClick() {
    if (isTransitioning) return;
    playChime('plate');
    pulseWireframe();
    if (reducedMotion) return;

    gsap.fromTo(animPlate,
      { rotation: -5 },
      { rotation: 0, duration: 1.0, ease: 'elastic.out(1.2, 0.25)', overwrite: 'auto' }
    );

    tileAnimEls.forEach((el, i) => {
      const hopY = -22 - (i % 3) * 10;
      const hopRot = (i % 2 === 0 ? 1 : -1) * 14;
      gsap.fromTo(el,
        { y: hopY, rotation: hopRot },
        { y: 0, rotation: 0, duration: 1.1, delay: i * 0.02, ease: 'elastic.out(1, 0.4)', overwrite: 'auto' }
      );
    });
  }

  animPlate.addEventListener('click', handlePlateClick);
  animPlate.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handlePlateClick(); }
  });

  // Sound toggle on streak chip
  let tooltipTimer = null;
  streakChipEl.addEventListener('click', (e) => {
    e.stopPropagation();
    soundEnabled = !soundEnabled;
    streakChipEl.classList.toggle('muted-sound', !soundEnabled);
    soundTooltipEl.textContent = soundEnabled ? 'Sound ON' : 'Sound OFF';
    soundTooltipEl.classList.add('show');
    if (soundEnabled) playChime('pop');
    clearTimeout(tooltipTimer);
    tooltipTimer = setTimeout(() => soundTooltipEl.classList.remove('show'), 1600);
  });

  // Arrows
  document.getElementById('btn-prev').addEventListener('click', () => goToPillar(activeIndex - 1));
  document.getElementById('btn-next').addEventListener('click', () => goToPillar(activeIndex + 1));

  // Nav links
  document.querySelectorAll('.ui-nav .nav-link').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.action === 'pillar') {
        goToPillar(parseInt(btn.dataset.index, 10));
      } else if (btn.dataset.action === 'modal') {
        openModal(btn.dataset.modal);
      }
    });
  });

  // Invite code form
  let hintTimer = null;
  inviteInput.addEventListener('input', () => {
    inviteInput.value = inviteInput.value.toUpperCase();
    inviteErrorHint.classList.remove('show');
  });

  inviteErrorHint.addEventListener('click', () => {
    inviteErrorHint.classList.remove('show');
    openModal('waitlist');
  });

  inviteForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = inviteInput.value.trim().toUpperCase();
    if (code) {
      window.location.href = `${APP_URL}/invite/${encodeURIComponent(code)}`;
    } else {
      inviteInput.focus();
      inviteErrorHint.classList.add('show');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => inviteErrorHint.classList.remove('show'), 4000);
      if (!reducedMotion) {
        gsap.fromTo(inviteInput,
          { x: -8 },
          { x: 0, duration: 0.45, ease: 'elastic.out(1.6, 0.25)' }
        );
      }
    }
  });

  document.getElementById('btn-open-waitlist').addEventListener('click', () => openModal('waitlist'));

  /* ==================== MODALS (FOCUS TRAP, ESCAPE, BACKDROP) ==================== */
  let activeModalEl = null;
  let previousFocusEl = null;

  function openModal(name) {
    const el = document.getElementById(`modal-${name}`);
    if (!el) return;
    previousFocusEl = document.activeElement;
    activeModalEl = el;
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');

    // Focus first focusable element
    const focusables = getModalFocusables(el);
    if (focusables.length) setTimeout(() => focusables[0].focus(), 30);
  }

  function closeModal() {
    if (!activeModalEl) return;
    activeModalEl.classList.remove('open');
    activeModalEl.setAttribute('aria-hidden', 'true');
    activeModalEl = null;
    if (previousFocusEl && typeof previousFocusEl.focus === 'function') {
      previousFocusEl.focus();
    }
  }

  function getModalFocusables(modalEl) {
    return Array.from(modalEl.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(el => el.offsetParent !== null);
  }

  document.querySelectorAll('.modal-backdrop').forEach(bd => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) closeModal();
    });
    bd.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', closeModal);
    });
  });

  // Waitlist form (submits to GRID backend /api/waitlist)
  const waitlistForm = document.getElementById('waitlist-form');
  const wlEmail = document.getElementById('wl-email');
  const wlHeard = document.getElementById('wl-heard');
  const wlWebsite = document.getElementById('wl-website');
  const wlError = document.getElementById('wl-error');
  const wlSubmit = document.getElementById('wl-submit');
  const wlConfirmTitle = document.getElementById('wl-confirm-title');
  let wlSubmitting = false;

  waitlistForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (wlSubmitting) return;

    const email = wlEmail.value.trim();
    const heardAbout = wlHeard.value.trim();
    const website = wlWebsite ? wlWebsite.value : '';

    wlError.hidden = true;
    wlError.textContent = '';

    if (!email || !heardAbout) {
      wlError.textContent = 'Please fill in both fields.';
      wlError.hidden = false;
      return;
    }

    wlSubmitting = true;
    wlSubmit.disabled = true;
    wlSubmit.textContent = 'Submitting...';

    try {
      const res = await fetch(`${APP_URL}/api/waitlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, heardAbout, website }),
      });

      let payload = {};
      try { payload = await res.json(); } catch (_) {}

      if (!res.ok) {
        wlError.textContent = payload.error || 'Could not submit right now. Please try again.';
        wlError.hidden = false;
        return;
      }

      if (wlConfirmTitle) {
        wlConfirmTitle.textContent = payload.alreadyListed
          ? "You're already on the list"
          : "You're on the list";
      }
      playChime('complete');
      document.getElementById('waitlist-form-view').style.display = 'none';
      document.getElementById('waitlist-confirm-view').style.display = 'flex';
    } catch (_) {
      wlError.textContent = 'Network error. Please check your connection and try again.';
      wlError.hidden = false;
    } finally {
      wlSubmitting = false;
      wlSubmit.disabled = false;
      wlSubmit.textContent = 'Join Club Waitlist';
    }
  });

  /* ==================== KEYBOARD, WHEEL & TOUCH SWIPE NAVIGATION ==================== */
  window.addEventListener('keydown', (e) => {
    if (activeModalEl) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
        return;
      }
      if (e.key === 'Tab') {
        const focusables = getModalFocusables(activeModalEl);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
      return;
    }

    // Ignore arrows while typing in invite input
    if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
      return;
    }

    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      goToPillar(activeIndex + 1);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      goToPillar(activeIndex - 1);
    } else if ((e.key === 't' || e.key === 'T') && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
      e.preventDefault();
      toggleGlobalTheme(themeToggleBtn);
    }
  });

  // Mouse wheel accumulation (trigger past 60, reset after 300ms silence).
  // After a slide change, the wheel stays locked until it has been quiet for
  // 250ms, so trackpad momentum can't skip several slides at once.
  // Ctrl/Cmd + wheel (and trackpad pinch) is left to the browser for zooming.
  let wheelAcc = 0;
  let wheelResetTimer = null;
  let wheelLocked = false;
  let wheelUnlockTimer = null;
  window.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey) return;
    if (wheelLocked) {
      clearTimeout(wheelUnlockTimer);
      wheelUnlockTimer = setTimeout(() => { wheelLocked = false; }, 250);
      return;
    }
    if (activeModalEl || isTransitioning) return;
    wheelAcc += e.deltaY;
    clearTimeout(wheelResetTimer);
    wheelResetTimer = setTimeout(() => { wheelAcc = 0; }, 300);

    if (Math.abs(wheelAcc) > 60) {
      const dir = wheelAcc > 0 ? 1 : -1;
      wheelAcc = 0;
      wheelLocked = true;
      clearTimeout(wheelUnlockTimer);
      wheelUnlockTimer = setTimeout(() => { wheelLocked = false; }, 250);
      goToPillar(activeIndex + dir);
    }
  }, { passive: true });

  // Touch swipe (> 50px on either axis; left/up = next; ignore buttons, inputs, modals).
  // Multi-finger gestures and swipes while pinch-zoomed are left alone so the
  // visitor can zoom in and pan around without changing slides.
  const isPinchZoomed = () => !!(window.visualViewport && window.visualViewport.scale > 1.01);
  let touchStart = null;
  window.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) { touchStart = null; return; }
    if (activeModalEl || isPinchZoomed()) return;
    if (e.target.closest('button, input, a, .modal-backdrop, [role="checkbox"]')) return;
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });

  window.addEventListener('touchend', (e) => {
    if (!touchStart || activeModalEl || isTransitioning || isPinchZoomed()) {
      touchStart = null;
      return;
    }
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    touchStart = null;

    if (Math.max(Math.abs(dx), Math.abs(dy)) > 50) {
      if (Math.abs(dx) >= Math.abs(dy)) {
        goToPillar(activeIndex + (dx < 0 ? 1 : -1));
      } else {
        goToPillar(activeIndex + (dy < 0 ? 1 : -1));
      }
    }
  }, { passive: true });

  /* ==================== INITIALIZATION ==================== */
  window.addEventListener('resize', updateLayout);
  initHexWire();
  updateLayout();

  const boot = () => {
    const chars = applyPillarContent(0, true);
    updateLayout();
    artEl.classList.add('ready');
    playBurstIn(chars, true);
    requestAnimationFrame(tick);
  };

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(boot);
  } else {
    boot();
  }
})();
