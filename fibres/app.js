(function () {
  'use strict';

  /* ==================== FRITSCH–CARLSON MONOTONE CUBIC TRACKS ==================== */
  function makeTrack(keys) {
    const n = keys.length;
    const xs = keys.map(k => k[0]);
    const ys = keys.map(k => k[1]);
    if (n === 1) return () => ys[0];

    const d = new Array(n - 1);
    const h = new Array(n - 1);
    for (let i = 0; i < n - 1; i++) {
      h[i] = xs[i + 1] - xs[i];
      d[i] = h[i] !== 0 ? (ys[i + 1] - ys[i]) / h[i] : 0;
    }

    // Flat tangents at both ends
    const m = new Array(n).fill(0);
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] > 0) {
        m[i] = 0.5 * (d[i - 1] + d[i]);
      } else {
        m[i] = 0;
      }
    }

    // Enforce monotonicity (zero overshoot)
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) {
        m[i] = 0;
        m[i + 1] = 0;
      } else {
        const a = m[i] / d[i];
        const b = m[i + 1] / d[i];
        const sq = a * a + b * b;
        if (sq > 9) {
          const t = 3 / Math.sqrt(sq);
          m[i] = t * a * d[i];
          m[i + 1] = t * b * d[i];
        }
      }
    }

    return function evalTrack(x) {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      let lo = 0;
      let hi = n - 2;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (x < xs[mid]) hi = mid - 1;
        else if (x > xs[mid + 1]) lo = mid + 1;
        else { lo = mid; break; }
      }
      const i = Math.max(0, Math.min(n - 2, lo));
      const hiLen = h[i];
      const t = (x - xs[i]) / hiLen;
      const t2 = t * t;
      const t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1;
      const h10 = t3 - 2 * t2 + t;
      const h01 = -2 * t3 + 3 * t2;
      const h11 = t3 - t2;
      return h00 * ys[i] + h10 * hiLen * m[i] + h01 * ys[i + 1] + h11 * hiLen * m[i + 1];
    };
  }

  /* ==================== PIECEWISE-LINEAR SCROLL s -> STORY TIME tau ==================== */
  const S_PTS   = [0,   2.5, 3.0, 10.5, 11.1, 18.0];
  const TAU_PTS = [3.2, 5.7, 7.0, 14.5, 15.7, 22.6];

  function sToTau(s) {
    if (s <= S_PTS[0]) return TAU_PTS[0];
    if (s >= S_PTS[S_PTS.length - 1]) return TAU_PTS[TAU_PTS.length - 1];
    for (let i = 0; i < S_PTS.length - 1; i++) {
      if (s >= S_PTS[i] && s <= S_PTS[i + 1]) {
        const t = (s - S_PTS[i]) / (S_PTS[i + 1] - S_PTS[i]);
        return TAU_PTS[i] + t * (TAU_PTS[i + 1] - TAU_PTS[i]);
      }
    }
    return TAU_PTS[TAU_PTS.length - 1];
  }

  function tauToS(tau) {
    if (tau <= TAU_PTS[0]) return S_PTS[0];
    if (tau >= TAU_PTS[TAU_PTS.length - 1]) return S_PTS[S_PTS.length - 1];
    for (let i = 0; i < TAU_PTS.length - 1; i++) {
      if (tau >= TAU_PTS[i] && tau <= TAU_PTS[i + 1]) {
        const t = (tau - TAU_PTS[i]) / (TAU_PTS[i + 1] - TAU_PTS[i]);
        return S_PTS[i] + t * (S_PTS[i + 1] - S_PTS[i]);
      }
    }
    return S_PTS[S_PTS.length - 1];
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /* ==================== ALL STORY TRACKS (SECTION 4) ==================== */
  const T = {
    // Intro time-based tracks (seconds)
    introLen:     makeTrack([[0.0, 0], [0.2, 0], [0.4, 0.26], [0.6, 0.43], [1.0, 0.72], [1.5, 0.9], [2.1, 1.0]]),
    introDensity: makeTrack([[0.3, 0.3], [2.0, 1.0]]),
    introWallDim: makeTrack([[1.9, 1.0], [3.0, 0.30]]),
    introWall1:   makeTrack([[1.9, 0.0], [2.8, 0.68]]),
    introBokeh:   makeTrack([[0.9, 0.0], [1.8, 1.0]]),

    // Bokeh scroll fade
    bokehScroll:  makeTrack([[3.3, 1.0], [4.6, 0.0]]),

    // Beat 1: Push in toward discipline wall + Beat 5 hero exit
    dolly:        makeTrack([[3.2, 0.0], [3.6, 0.5], [4.0, 2.4], [4.4, 3.2], [5.4, 3.5], [8.8, 3.5], [11.6, 2.0]]),
    yaw:          makeTrack([[3.2, 0.0], [4.6, 0.18], [9.5, 0.18], [11.6, 0.0]]),
    heroDropY:    makeTrack([[3.2, 0.0], [4.6, 0.25], [11.6, 0.28]]),
    heroWave:     makeTrack([[3.2, 0.012], [4.6, 0.23], [9.0, 0.20]]),
    heroCurl:     makeTrack([[3.2, 0.0], [4.6, 0.35], [9.0, 0.35]]),
    heroWallX:    makeTrack([[3.2, 0.47], [3.6, 0.48], [4.6, 0.53], [7.0, 0.55], [9.2, 0.58], [11.6, 1.15]]),
    wall1Boost:   makeTrack([[3.2, 0.68], [3.4, 1.25], [7.2, 1.25], [8.2, 0.0]]),
    heroSpreadM:  makeTrack([[7.0, 1.0], [8.4, 0.38]]),
    heroDensM:    makeTrack([[7.0, 1.0], [8.4, 0.30]]),
    heroAlpha:    makeTrack([[3.2, 1.0], [7.0, 1.0], [8.4, 0.75], [9.6, 0.42], [11.6, 0.0]]),
    heroShiftX:   makeTrack([[9.2, 0.0], [11.6, 0.55]]),

    // Hero DOM exit
    heroDomOut:   makeTrack([[3.6, 0.0], [3.95, 1.0]]),

    // Beat 2: Single signal + Ignition node
    sigReveal:    makeTrack([[4.15, 0.0], [4.6, 1.0]]),
    sigAlpha:     makeTrack([[4.12, 0.0], [4.22, 1.0], [6.4, 0.9], [7.6, 0.0]]),
    nodeAlpha:    makeTrack([[4.45, 0.0], [4.62, 1.0], [7.2, 0.85], [8.4, 0.0]]),
    nodeX:        makeTrack([[4.5, 0.605], [7.0, 0.605], [9.4, 1.08]]),
    nodeY:        makeTrack([[4.5, 0.50], [7.0, 0.50], [9.4, 0.18]]),

    // Beat 3 & 5: Circle Brush (460 strands) + Wall 2
    brushReveal:  makeTrack([[4.6, 0.0], [4.7, 0.2], [4.85, 0.38], [5.0, 0.52], [5.2, 0.68], [5.5, 0.86], [5.9, 1.0]]),
    brushAlpha:   makeTrack([[4.58, 0.0], [4.7, 1.0], [10.8, 0.95], [12.1, 0.0]]),
    brushWidth:   makeTrack([[4.6, 2.8], [7.0, 2.8], [8.2, 1.9]]),
    brushFocus:   makeTrack([[4.6, 8.8], [7.0, 8.8], [8.0, 6.0]]),
    brushDroop:   makeTrack([[4.6, 2.2], [7.0, 2.0], [7.6, 0.9], [8.2, 0.2], [9.2, 0.1]]),
    brushSpread:  makeTrack([[4.6, 1.0], [7.0, 1.1], [8.2, 1.8], [9.2, 2.2]]),
    brushW2Dim:   makeTrack([[8.45, 1.0], [8.95, 0.08]]),
    brushW2Soft:  makeTrack([[8.5, 0.14], [9.05, 0.032]]),
    brushW2X:     makeTrack([[8.5, 0.38], [9.1, 0.49], [9.25, 0.52], [9.8, 0.58], [10.5, 0.62], [11.5, 0.70]]),
    wall2Alpha:   makeTrack([[8.52, 0.0], [8.55, 0.25], [9.0, 1.15], [10.4, 1.0], [11.2, 0.0]]),

    // Section B DOM
    secBOut:      makeTrack([[7.0, 0.0], [7.9, 1.0]]),

    // Beat 6, 7, 9, 10: Beam -> Horn -> Woven Hourglass -> Collapse -> 16-pt Satin Tube
    beamReveal:   makeTrack([[9.0, 0.0], [9.3, 0.2], [9.6, 0.45], [10.0, 0.8], [10.4, 1.0]]),
    beamAlpha:    makeTrack([[8.98, 0.0], [9.2, 0.95], [15.5, 1.0], [18.2, 1.0], [18.6, 0.0]]),
    beamAnchorX:  makeTrack([[9.0, 0.52], [9.6, 0.58], [10.2, 0.62], [10.9, 0.66], [12.0, 0.50]]),
    hornRad:      makeTrack([[9.0, 0.04], [10.6, 0.40], [12.0, 0.09], [13.4, 0.62], [14.0, 0.12]]),
    beamRoll:     makeTrack([
      [9.0, 0.0], [12.0, -0.35], [12.4, -0.52], [12.8, -0.70], [13.1, -1.15],
      [13.4, -1.80], [13.7, -2.62], [14.0, -3.10], [14.5, -Math.PI]
    ]),
    hgMix:        makeTrack([[12.2, 0.0], [13.6, 1.0]]),
    hgFocus:      makeTrack([[12.0, 6.0], [13.2, 15.0], [13.5, 15.0], [14.0, 6.0]]),
    hgTwist:      makeTrack([[12.4, 0.6], [14.2, 2.75], [15.7, 2.75], [16.4, 3.2]]),
    hgRingRad:    makeTrack([[12.4, 0.62], [13.4, 1.0], [14.3, 1.35], [15.7, 1.35], [16.4, 0.03]]),
    hgSnap:       makeTrack([[13.1, 0.0], [14.0, 1.0], [15.8, 1.0], [16.5, 0.0]]),
    hgWidth:      makeTrack([[9.0, 2.0], [13.8, 2.88], [15.7, 2.88], [16.5, 2.2]]),

    // Section C DOM
    secCOut:      makeTrack([[15.75, 0.0], [16.45, 1.0]]),

    // Beat 10: Satin Tube fly-by
    tubeMix:      makeTrack([[16.0, 0.0], [16.65, 1.0]]),
    tubeRad:      makeTrack([[16.0, 0.045], [18.4, 0.05]]),
    tubeScale:    makeTrack([[16.0, 0.70], [16.4, 0.82], [16.8, 0.98], [17.2, 1.08], [17.6, 1.22], [18.0, 1.50], [18.4, 1.90]]),
    tubeZ:        makeTrack([[16.0, 0.0], [16.4, 0.6], [16.8, 0.9], [17.2, 1.4], [17.8, 3.0], [18.4, 4.4]]),
    tubeX:        makeTrack([[16.0, 0.0], [18.4, 0.7]]),
    tubeTilt:     makeTrack([[16.0, 0.0], [18.4, 0.9]]),

    // Beat 11: Radial Cobalt Iris (720 fibres)
    irisAlpha:    makeTrack([[18.52, 0.0], [18.68, 1.0], [22.6, 0.92]]),
    irisIn:       makeTrack([[18.6, 0.03], [18.8, 0.04], [19.2, 0.09], [19.6, 0.16], [20.2, 0.32]]),
    irisOut:      makeTrack([[18.6, 0.05], [18.8, 0.09], [19.2, 0.19], [19.6, 0.45], [20.2, 0.95]]),
    irisTilt:     makeTrack([[18.6, 0.8], [20.2, 0.5]]),
    irisY:        makeTrack([[18.6, 0.50], [20.2, 0.40]]),
    irisBright:   makeTrack([[18.6, 1.1], [20.2, 0.7]]),

    // Beat 12: Interactive GRID Console rise & straighten
    consoleRise:  makeTrack([[19.3, 0.0], [20.2, 0.45], [21.4, 0.85], [22.6, 1.0]])
  };

  /* ==================== GLYPH SCRAMBLE CONTROLLER ==================== */
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

  class ScrambleText {
    constructor(el, text, delaySec = 0) {
      this.el = el;
      this.target = text;
      this.delaySec = delaySec;
      this.startedAt = null;
      this.done = false;
      this.lastStep = -1;
    }

    reset() {
      this.startedAt = null;
      this.done = false;
      this.lastStep = -1;
      this.el.textContent = '';
    }

    completeImmediate() {
      this.done = true;
      this.el.textContent = this.target;
    }

    trigger(nowSec, reduced) {
      if (reduced) {
        this.completeImmediate();
        return;
      }
      if (this.startedAt === null) {
        this.startedAt = nowSec + this.delaySec;
        this.done = false;
      }
    }

    update(nowSec) {
      if (this.done || this.startedAt === null) return;
      const elapsed = nowSec - this.startedAt;
      if (elapsed < 0) {
        this.el.textContent = '';
        return;
      }

      const perGlyph = 0.028;
      const resolvedCount = Math.floor(elapsed / perGlyph);
      const total = this.target.length;

      if (resolvedCount >= total) {
        this.done = true;
        this.el.textContent = this.target;
        return;
      }

      // Throttle random glyph flicker to ~24Hz for readability
      const flickerStep = Math.floor(elapsed * 26);
      if (flickerStep === this.lastStep) return;
      this.lastStep = flickerStep;

      const revealedLen = Math.min(total, resolvedCount + 6);
      const resolvedStr = this.target.slice(0, resolvedCount);
      let unresolvedStr = '';
      for (let i = resolvedCount; i < revealedLen; i++) {
        const ch = this.target[i];
        if (ch === ' ' || ch === '.' || ch === '·') {
          unresolvedStr += ch;
        } else {
          const idx = (i * 17 + flickerStep * 13) % GLYPHS.length;
          unresolvedStr += GLYPHS[idx];
        }
      }

      this.el.innerHTML =
        escapeHtml(resolvedStr) +
        (unresolvedStr ? `<span class="scramble-unresolved">${escapeHtml(unresolvedStr)}</span>` : '');
    }
  }

  function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ==================== WEB AUDIO CHIME ==================== */
  let soundOn = true;
  let audioCtx = null;

  function playChime(kind) {
    if (!soundOn) return;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      if (!audioCtx) audioCtx = new Ctor();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const notes = kind === 'perfect' ? [523.25, 659.25, 783.99, 1046.5] : [640, 880];
      notes.forEach((f, idx) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.055);
        g.gain.setValueAtTime(0.0001, now + idx * 0.055);
        g.gain.exponentialRampToValueAtTime(kind === 'perfect' ? 0.05 : 0.028, now + idx * 0.055 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + (kind === 'perfect' ? 0.36 : 0.14));
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.4);
      });
    } catch (_) {}
  }

  /* ==================== CONFETTI ENGINE (SINGLE rAF LOOP) ==================== */
  const fxCanvas = document.getElementById('fx-canvas');
  const fxCtx = fxCanvas.getContext('2d');
  const confettiParticles = [];
  const CONFETTI_COLORS = ['#2563EB', '#60A5FA', '#FFFFFF', '#E3E7EF'];

  function resizeFx() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    fxCanvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    fxCanvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnConfetti(x, y, reduced) {
    if (reduced) return;
    for (let i = 0; i < 38; i++) {
      const ang = (Math.PI * 2 * i) / 38 + (Math.random() - 0.5) * 0.45;
      const spd = 160 + Math.random() * 290;
      confettiParticles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 140,
        w: 5 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 11,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        life: 0,
        maxLife: 0.85 + Math.random() * 0.45
      });
    }
  }

  function stepConfetti(dt) {
    if (confettiParticles.length === 0) return;
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = confettiParticles.length - 1; i >= 0; i--) {
      const p = confettiParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        confettiParticles.splice(i, 1);
        continue;
      }
      p.vy += 540 * dt;
      p.vx *= Math.pow(0.985, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      fxCtx.save();
      fxCtx.globalAlpha = alpha;
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);
      fxCtx.fillStyle = p.color;
      fxCtx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
      fxCtx.restore();
    }
    if (confettiParticles.length === 0) {
      fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  /* ==================== INIT & DOM REFERENCES ==================== */
  const stageEl = document.getElementById('stage');
  const glCanvas = document.getElementById('gl-canvas');
  const engine = new window.GridFibreEngine(glCanvas);
  if (!engine.ready) {
    stageEl.classList.add('no-webgl');
  }

  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = mqReduced.matches;
  const syncReduced = () => {
    reducedMotion = mqReduced.matches;
    document.documentElement.classList.toggle('reduced-motion', reducedMotion);
  };
  syncReduced();
  if (mqReduced.addEventListener) mqReduced.addEventListener('change', syncReduced);

  // Nav & intro elements
  const navFades = Array.from(document.querySelectorAll('.nav-fade'));
  const navGWire = document.getElementById('nav-g-wire');
  const navGFill = document.getElementById('nav-g-fill');
  let navWireLen = 900;
  try { navWireLen = navGWire.getTotalLength(); } catch (_) {}
  navGWire.style.strokeDasharray = String(navWireLen);
  navGWire.style.strokeDashoffset = String(navWireLen);

  // Moments
  const momentHero = document.getElementById('moment-hero');
  const heroP = document.getElementById('hero-p');
  const inviteBarWipe = document.getElementById('hero-invite-form');
  const reqInviteBtn = document.getElementById('btn-req-invite');
  const manifestoStrip = document.getElementById('manifesto-strip');
  const scrollCue = document.getElementById('scroll-cue');

  const momentB = document.getElementById('moment-b');
  const secBP = document.getElementById('sec-b-p');

  const momentC = document.getElementById('moment-c');
  const guardrailRow = document.getElementById('guardrail-row');

  const gridConsole = document.getElementById('grid-console');

  // Scramble instances
  const heroScrambles = [
    new ScrambleText(document.getElementById('hero-eyebrow-text'), 'INVITE-ONLY \u00B7 HUMAN-ONLY \u00B7 PERFORMANCE CLUB', 0),
    new ScrambleText(document.getElementById('hero-h1-l1'), 'Show Up Daily With', 0.05),
    new ScrambleText(document.getElementById('hero-h1-l2'), 'The People Who Matter', 0.32)
  ];

  const secBScrambles = [
    new ScrambleText(document.getElementById('sec-b-eyebrow'), 'PRIVATE LOGS \u00B7 VISIBLE DISCIPLINE', 0),
    new ScrambleText(document.getElementById('sec-b-l1'), 'Close Friends Only.', 0.04),
    new ScrambleText(document.getElementById('sec-b-l2'), 'Real-Time Accountability.', 0.31)
  ];

  const secCScrambles = [
    new ScrambleText(document.getElementById('sec-c-eyebrow'), 'HONEST DISCIPLINE ENGINE', 0),
    new ScrambleText(document.getElementById('sec-c-l1'), 'Rules Lock at Midnight.', 0.04),
    new ScrambleText(document.getElementById('sec-c-l2'), 'Real Consistency Starts Here.', 0.31)
  ];

  let secBTriggered = false;
  let secCTriggered = false;

  /* ==================== NAV ACTIONS & INVITE BAR ==================== */
  function scrollToTau(targetTau) {
    const s = tauToS(targetTau);
    const K = 0.22 * window.innerHeight;
    window.scrollTo({
      top: s * K,
      behavior: reducedMotion ? 'auto' : 'smooth'
    });
  }

  document.querySelectorAll('[data-scroll-tau]').forEach(btn => {
    btn.addEventListener('click', () => {
      scrollToTau(parseFloat(btn.dataset.scrollTau));
    });
  });

  document.querySelectorAll('[data-open-modal]').forEach(btn => {
    btn.addEventListener('click', () => openModal(btn.dataset.openModal));
  });

  // Hero invite code submit
  const heroInviteForm = document.getElementById('hero-invite-form');
  const heroInviteInput = document.getElementById('hero-invite-input');
  const heroInviteHint = document.getElementById('hero-invite-hint');
  let hintTimer = null;

  heroInviteInput.addEventListener('input', () => {
    heroInviteInput.value = heroInviteInput.value.toUpperCase();
    heroInviteHint.classList.remove('show');
  });

  heroInviteHint.addEventListener('click', () => {
    heroInviteHint.classList.remove('show');
    openModal('waitlist');
  });

  heroInviteForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = heroInviteInput.value.trim().toUpperCase();
    if (code) {
      window.location.href = `https://grid-umber-five.vercel.app/invite/${encodeURIComponent(code)}`;
    } else {
      heroInviteInput.focus();
      heroInviteInput.classList.remove('shake');
      void heroInviteInput.offsetWidth;
      heroInviteInput.classList.add('shake');
      heroInviteHint.classList.add('show');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => heroInviteHint.classList.remove('show'), 4200);
    }
  });

  /* ==================== INTERACTIVE GRID CONSOLE ==================== */
  // Sidebar & mobile dock tab switching
  const consoleTabs = Array.from(document.querySelectorAll('[data-ctab]'));
  const consoleViews = Array.from(document.querySelectorAll('[data-cview]'));

  function setConsoleTab(tabId) {
    consoleTabs.forEach(b => b.classList.toggle('active', b.dataset.ctab === tabId));
    consoleViews.forEach(v => v.classList.toggle('active', v.dataset.cview === tabId));
    playChime('pop');
  }

  consoleTabs.forEach(btn => {
    btn.addEventListener('click', () => setConsoleTab(btn.dataset.ctab));
  });

  // Dark / Light mode toggle inside console
  const themeButtons = Array.from(document.querySelectorAll('[data-toggle-console-theme]'));
  let consoleLight = false;
  function toggleConsoleTheme() {
    consoleLight = !consoleLight;
    gridConsole.classList.toggle('light-mode', consoleLight);
    gridConsole.classList.toggle('bg-dot-grid-light', consoleLight);
    gridConsole.classList.toggle('bg-dot-grid-dark', !consoleLight);
    themeButtons.forEach(btn => {
      const lbl = btn.querySelector('[data-theme-label]');
      if (lbl) lbl.textContent = consoleLight ? 'Light Preview' : 'Dark Club';
    });
    playChime('pop');
  }
  themeButtons.forEach(btn => btn.addEventListener('click', toggleConsoleTheme));

  // Sound toggle in Lock Bar
  const soundToggleBtn = document.getElementById('btn-console-sound');
  soundToggleBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundToggleBtn.textContent = soundOn ? 'Sound: ON' : 'Sound: OFF';
    if (soundOn) playChime('pop');
  });

  // Build 28-Day "Grid Fill" contribution matrix
  const MATRIX_STATES = [
    'done', 'done', 'done', 'rest', 'done', 'done', 'done',
    'done', 'shield', 'done', 'done', 'partial', 'done', 'rest',
    'done', 'done', 'done', 'done', 'done', 'shield', 'done',
    'done', 'done', 'partial', 'rest', 'done', 'done', 'today-pending'
  ];
  const MATRIX_LABELS = {
    'done': 'Done \u00B7 100% Core',
    'shield': 'Recovered within 24h \u00B7 Shield',
    'partial': 'Partial \u00B7 3/4 Core',
    'rest': 'Auto Rest Day',
    'today-pending': 'Today \u00B7 Complete Meditation to light',
    'today-lit': 'Today \u00B7 100% Core Locked (+25 XP)'
  };
  const SHIELD_ICON = `<svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 1.5L13.5 3.8V7.8C13.5 11.1 11.1 13.7 8 14.8C4.9 13.7 2.5 11.1 2.5 7.8V3.8L8 1.5Z" fill="#FFFFFF" fill-opacity="0.25" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
  const CHECK_ICON = `<svg width="11" height="11" viewBox="0 0 14 14" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 7.5L5.5 10.5L11.5 3.5"/></svg>`;

  const matrixEl = document.getElementById('matrix-28');
  const matrixMetaEl = document.getElementById('matrix-meta');
  let todayCellEl = null;

  MATRIX_STATES.forEach((st, idx) => {
    const cell = document.createElement('div');
    cell.className = 'm-cell ' + st;
    if (st === 'shield') cell.innerHTML = SHIELD_ICON;
    cell.title = `Day ${idx + 1}: ${MATRIX_LABELS[st]}`;
    cell.addEventListener('click', () => {
      const currentState = cell === todayCellEl && meditationDone ? 'today-lit' : st;
      matrixMetaEl.textContent = `DAY ${idx + 1} \u00B7 ${MATRIX_LABELS[currentState].toUpperCase()}`;
      playChime('pop');
    });
    if (idx === 27) todayCellEl = cell;
    matrixEl.appendChild(cell);
  });

  // Interactive Emoji Reactions & Opt-in Nudge
  document.querySelectorAll('.r-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const numEl = btn.querySelector('.r-count');
      numEl.textContent = String(parseInt(numEl.textContent, 10) + 1);
      btn.classList.add('active');
      playChime('pop');
      btn.style.transform = 'scale(1.22)';
      setTimeout(() => { btn.style.transform = ''; }, 160);
    });
  });

  document.querySelectorAll('.nudge-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.textContent = 'Nudged \u2713';
      btn.style.borderColor = '#3B82F6';
      btn.style.color = '#FFFFFF';
      btn.style.background = '#2563EB';
      playChime('pop');
    });
  });

  // Interactive Club Pass preview cycling
  const passSamples = ['GRID-8K4-M2', 'CLUB-26X-9P', 'CORE-14D-7A', 'DEMO26'];
  let passCur = 0;
  const passCycleBtn = document.getElementById('btn-cycle-pass');
  if (passCycleBtn) {
    passCycleBtn.addEventListener('click', () => {
      passCur = (passCur + 1) % passSamples.length;
      document.getElementById('console-pass-code').textContent = passSamples[passCur];
      playChime('pop');
    });
  }

  // Interactive Core Habit Tiles (Meditation triggers 100% Core celebration!)
  const consoleHabits = {
    strength: true,
    steps: true,
    sunlight: true,
    meditation: false
  };
  let meditationDone = false;
  let odometerRolled = false;
  let currentStreak = 14;
  let currentXP = 1480;

  const coreBarFill = document.getElementById('core-bar-fill');
  const coreBarText = document.getElementById('core-bar-text');
  const kpiXpVal = document.getElementById('kpi-xp-val');
  const odoBadgeMain = document.getElementById('odo-badge-main');
  const odoNumEl = document.getElementById('odo-num');
  const w4BarEl = document.getElementById('wb-w4-bar');
  const w4PctEl = document.getElementById('wb-w4-pct');

  function rollOdometer(targetVal) {
    currentStreak = targetVal;
    if (reducedMotion) {
      odoNumEl.textContent = String(targetVal);
      return;
    }
    const win = odoNumEl.parentElement;
    const nextSpan = document.createElement('span');
    nextSpan.className = 'odo-num';
    nextSpan.textContent = String(targetVal);
    nextSpan.style.cssText = 'position:absolute;left:0;right:0;text-align:center;transform:translateY(100%);transition:transform 0.36s cubic-bezier(0.2,0.9,0.2,1);';
    win.appendChild(nextSpan);

    odoNumEl.style.transition = 'transform 0.34s ease, opacity 0.34s ease';
    requestAnimationFrame(() => {
      odoNumEl.style.transform = 'translateY(-100%)';
      odoNumEl.style.opacity = '0';
      nextSpan.style.transform = 'translateY(0%)';
    });

    odoBadgeMain.classList.add('pop');
    setTimeout(() => odoBadgeMain.classList.remove('pop'), 320);

    setTimeout(() => {
      odoNumEl.style.transition = 'none';
      odoNumEl.textContent = String(targetVal);
      odoNumEl.style.transform = '';
      odoNumEl.style.opacity = '1';
      nextSpan.remove();
    }, 400);
  }

  function updateHabitDisplay() {
    const keys = Object.keys(consoleHabits);
    const doneCount = keys.filter(k => consoleHabits[k]).length;
    const pct = Math.round((doneCount / keys.length) * 100);
    const allDone = doneCount === keys.length;
    meditationDone = allDone;

    coreBarFill.style.width = `${pct}%`;
    coreBarText.textContent = allDone ? '4 / 4 CORE \u00B7 100% PERFECT DAY (+25 XP)' : `${doneCount} / 4 CORE \u00B7 ${pct}%`;

    document.querySelectorAll('.habit-tile').forEach(tile => {
      const id = tile.dataset.hid;
      const isDone = !!consoleHabits[id];
      tile.classList.toggle('checked', isDone);
      tile.classList.toggle('highlight-demo', id === 'meditation' && !isDone);
      tile.setAttribute('aria-pressed', isDone ? 'true' : 'false');
      tile.querySelector('.ht-check').innerHTML = isDone ? CHECK_ICON : '';
    });

    if (todayCellEl) {
      todayCellEl.classList.toggle('today-pending', !allDone);
      todayCellEl.classList.toggle('today-lit', allDone);
      todayCellEl.innerHTML = allDone ? CHECK_ICON : '';
    }

    if (w4BarEl && w4PctEl) {
      w4BarEl.style.height = allDone ? '100%' : '96%';
      w4PctEl.textContent = allDone ? '100%' : '96%';
    }
  }

  document.querySelectorAll('.habit-tile').forEach(tile => {
    tile.addEventListener('click', () => {
      const id = tile.dataset.hid;
      const wasAllDone = Object.values(consoleHabits).every(Boolean);
      consoleHabits[id] = !consoleHabits[id];
      updateHabitDisplay();
      const isAllDone = Object.values(consoleHabits).every(Boolean);

      if (isAllDone && !wasAllDone) {
        const rect = tile.getBoundingClientRect();
        spawnConfetti(rect.left + rect.width * 0.5, rect.top + rect.height * 0.4, reducedMotion);
        playChime('perfect');
        matrixMetaEl.textContent = 'TODAY \u00B7 100% CORE LOCKED (+25 XP PERFECT DAY)';
        if (!odometerRolled) {
          odometerRolled = true;
          currentXP += 25;
          kpiXpVal.textContent = currentXP.toLocaleString();
          rollOdometer(currentStreak + 1);
        }
      } else {
        playChime('pop');
      }
    });
  });

  updateHabitDisplay();

  /* ==================== MODALS (FOCUS TRAP & ESCAPE) ==================== */
  let activeModal = null;
  let prevFocus = null;

  function openModal(id) {
    const el = document.getElementById(`modal-${id}`);
    if (!el) return;
    prevFocus = document.activeElement;
    activeModal = el;
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    const focusables = el.querySelectorAll('button, input, a, [tabindex="0"]');
    if (focusables.length) setTimeout(() => focusables[0].focus(), 30);
  }

  function closeModal() {
    if (!activeModal) return;
    activeModal.classList.remove('open');
    activeModal.setAttribute('aria-hidden', 'true');
    activeModal = null;
    if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
  }

  document.querySelectorAll('.modal-backdrop').forEach(bd => {
    bd.addEventListener('click', (e) => { if (e.target === bd) closeModal(); });
    bd.querySelectorAll('[data-close-modal]').forEach(b => b.addEventListener('click', closeModal));
  });

  window.addEventListener('keydown', (e) => {
    if (activeModal && e.key === 'Escape') {
      e.preventDefault();
      closeModal();
    }
  });

  // Waitlist Turnstile check
  const tsWidget = document.getElementById('modal-ts');
  const tsBox = document.getElementById('modal-ts-box');
  const tsLabel = document.getElementById('modal-ts-label');
  let tsVerified = false;

  function verifyTs() {
    if (tsVerified) return;
    tsLabel.textContent = 'Verifying human...';
    setTimeout(() => {
      tsVerified = true;
      tsWidget.classList.add('ok');
      tsWidget.setAttribute('aria-checked', 'true');
      tsBox.innerHTML = CHECK_ICON;
      tsLabel.textContent = 'Human verified';
      playChime('pop');
    }, 260);
  }

  tsWidget.addEventListener('click', verifyTs);
  tsWidget.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); verifyTs(); }
  });

  document.getElementById('waitlist-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!tsVerified) { verifyTs(); return; }
    playChime('perfect');
    document.getElementById('wl-form-view').style.display = 'none';
    document.getElementById('wl-done-view').style.display = 'block';
  });

  /* ==================== POINTER PARALLAX ==================== */
  let targetPx = 0, targetPy = 0, px = 0, py = 0;
  window.addEventListener('pointermove', (e) => {
    targetPx = (e.clientX / Math.max(1, window.innerWidth)) - 0.5;
    targetPy = (e.clientY / Math.max(1, window.innerHeight)) - 0.5;
  }, { passive: true });

  /* ==================== MAIN SINGLE rAF LOOP ==================== */
  let sSm = 0;
  let lastTs = performance.now();
  const bootTs = lastTs;
  let introNavDone = false;
  let introHeroScrambled = false;
  let introPDone = false;
  let introReqDone = false;

  function applyReducedIntroImmediate() {
    navFades.forEach(el => el.classList.add('in'));
    navGWire.style.strokeDashoffset = '0';
    navGFill.classList.add('lit');
    heroScrambles.forEach(s => s.completeImmediate());
    inviteBarWipe.style.clipPath = 'inset(0 0% 0 0 round 999px)';
    heroP.classList.add('in');
    manifestoStrip.classList.add('in');
    reqInviteBtn.classList.add('in');
    introNavDone = introHeroScrambled = introPDone = introReqDone = true;
  }

  if (reducedMotion) applyReducedIntroImmediate();

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) * 0.001));
    lastTs = now;
    const tSec = (now - bootTs) * 0.001;
    const tIntro = reducedMotion ? 10.0 : tSec;

    // 1. Scroll smoothing (exponential follow, 150ms time constant)
    const K = Math.max(1, 0.22 * window.innerHeight);
    const sTarget = clamp(window.scrollY / K, 0, 18);
    if (reducedMotion) {
      sSm = sTarget;
    } else {
      sSm = sTarget + (sSm - sTarget) * Math.exp(-dt / 0.150);
    }
    const tau = sToTau(sSm);

    // Pointer ease
    px += (targetPx - px) * 0.06;
    py += (targetPy - py) * 0.06;

    // 2. Time-based Load Intro Choreography
    if (!reducedMotion) {
      // 0.067-0.13s: Nav fades in & Hexagonal G wireframe strokes in
      if (!introNavDone && tIntro >= 0.067) {
        introNavDone = true;
        navFades.forEach(el => el.classList.add('in'));
      }
      if (tIntro >= 0.067 && tIntro <= 1.2) {
        const wp = clamp((tIntro - 0.067) / 0.58, 0, 1);
        const eased = 1 - Math.pow(1 - wp, 3);
        navGWire.style.strokeDashoffset = String(navWireLen * (1 - eased));
        if (wp >= 0.85) navGFill.classList.add('lit');
      }

      // 0.13s: Hero eyebrow & H1 start glyph scramble
      if (!introHeroScrambled && tIntro >= 0.13) {
        introHeroScrambled = true;
        heroScrambles.forEach(sc => sc.trigger(tSec, false));
      }

      // 0.83-1.13s: Invite bar clip-path inset wipe left -> right (ease-out cubic)
      if (tIntro >= 0.83 && inviteBarWipe) {
        const wProg = clamp((tIntro - 0.83) / 0.30, 0, 1);
        const wEase = 1 - Math.pow(1 - wProg, 3);
        const rightPct = (1 - wEase) * 100;
        inviteBarWipe.style.clipPath = rightPct <= 0.1 ? 'none' : `inset(0 ${rightPct.toFixed(2)}% 0 0 round 999px)`;
      }

      // 0.97-1.30s: Hero paragraph + Manifesto fade in
      if (!introPDone && tIntro >= 0.97) {
        introPDone = true;
        heroP.classList.add('in');
        manifestoStrip.classList.add('in');
      }

      // 1.17-1.30s: Request an invite pill fades in
      if (!introReqDone && tIntro >= 1.17) {
        introReqDone = true;
        reqInviteBtn.classList.add('in');
      }
    }

    heroScrambles.forEach(sc => sc.update(tSec));

    // 3. DOM Story Moments
    const isPortrait = window.innerWidth <= 820 || (window.innerWidth / Math.max(1, window.innerHeight)) < 1.0;

    // Hero block slides up 75% of viewport and fades out (tau 3.6 - 3.95)
    const heroOut = T.heroDomOut(tau);
    momentHero.style.opacity = String(1 - heroOut);
    momentHero.style.transform = `translate3d(0, ${(-heroOut * 0.75 * window.innerHeight).toFixed(1)}px, 0)`;
    momentHero.classList.toggle('interactive', heroOut < 0.35);

    if (scrollCue) {
      scrollCue.style.opacity = String(clamp(1 - (tau - 3.2) / 0.45, 0, 1));
    }

    // Section B (appears at tau 4.8, slides up & fades out tau 7.0 - 7.9)
    const secBOut = T.secBOut(tau);
    const secBVisible = tau >= 4.72 && tau <= 8.1;
    if (tau >= 4.8 && !secBTriggered) {
      secBTriggered = true;
      secBScrambles.forEach(sc => sc.trigger(tSec, reducedMotion));
      secBP.classList.add('in');
    } else if (tau < 4.55 && secBTriggered) {
      secBTriggered = false;
      secBScrambles.forEach(sc => sc.reset());
      secBP.classList.remove('in');
    }
    secBScrambles.forEach(sc => sc.update(tSec));

    const secBAlpha = secBVisible ? clamp((tau - 4.72) / 0.18, 0, 1) * (1 - secBOut) : 0;
    momentB.style.opacity = secBAlpha.toFixed(3);
    const secBBaseY = isPortrait ? 0 : -50;
    momentB.style.transform = `translate3d(0, calc(${secBBaseY}% - ${(secBOut * 0.45 * window.innerHeight).toFixed(1)}px), 0)`;

    // Section C (appears at tau 14.0 under woven hourglass, exits tau 15.75 - 16.45)
    const secCOut = T.secCOut(tau);
    const secCVisible = tau >= 13.9 && tau <= 16.6;
    if (tau >= 14.0 && !secCTriggered) {
      secCTriggered = true;
      secCScrambles.forEach(sc => sc.trigger(tSec, reducedMotion));
      guardrailRow.classList.add('in');
    } else if (tau < 13.65 && secCTriggered) {
      secCTriggered = false;
      secCScrambles.forEach(sc => sc.reset());
      guardrailRow.classList.remove('in');
    }
    secCScrambles.forEach(sc => sc.update(tSec));

    const secCAlpha = secCVisible ? clamp((tau - 13.9) / 0.18, 0, 1) * (1 - secCOut) : 0;
    momentC.style.opacity = secCAlpha.toFixed(3);
    const secCX = isPortrait ? '0px' : '-50%';
    momentC.style.transform = `translate3d(${secCX}, ${(-secCOut * 0.42 * window.innerHeight).toFixed(1)}px, 0)`;

    // Nav active state highlighting
    const navFeat = document.getElementById('nav-link-features');
    const navDisc = document.getElementById('nav-link-discipline');
    if (navFeat && navDisc) {
      navFeat.classList.toggle('active', tau >= 4.7 && tau < 12.0);
      navDisc.classList.toggle('active', tau >= 12.0 && tau < 19.0);
    }

    // Beat 12: Interactive GRID Console rise & straighten (tau 19.3 - 22.6)
    const cRise = T.consoleRise(tau);
    if (cRise <= 0.002) {
      gridConsole.style.opacity = '0';
      gridConsole.classList.remove('interactive');
    } else {
      const yOffsetPx = (1 - cRise) * (0.62 * window.innerHeight);
      const rotX = (1 - cRise) * 48;
      gridConsole.style.opacity = clamp(cRise * 1.45, 0, 1).toFixed(3);
      gridConsole.style.transform = `translate3d(0, ${yOffsetPx.toFixed(1)}px, 0) rotateX(${rotX.toFixed(2)}deg)`;
      gridConsole.classList.toggle('interactive', tau >= 21.5);
    }

    // 4. WebGL2 Cobalt Fibre Engine State Evaluation
    if (engine.ready) {
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      const HW = 1.607695 * aspect;
      const fanScaleLen = isPortrait ? 1.5 : 1.0;
      const fanScaleSpread = isPortrait ? 0.85 : 1.0;
      const beamIrisScale = isPortrait ? 0.68 : 1.0;
      const narrowScale = clamp(window.innerWidth / 1100, 0.55, 1.0);

      const dolly = T.dolly(tau);
      const yaw = T.yaw(tau);
      const heroOriginY = (isPortrait ? 0.36 : 0.55) + T.heroDropY(tau);

      const state = {
        time: tSec,
        px,
        py,
        narrowScale,
        bokehAlpha: T.introBokeh(tIntro) * T.bokehScroll(tau),

        hero: {
          mode: 0,
          time: tSec,
          dolly,
          yaw,
          width: 2.05,
          focus: 6.0 - dolly * 0.9,
          dof: 1.5,
          alpha: T.heroAlpha(tau),
          reveal: T.introLen(tIntro),
          density: T.introDensity(tIntro) * T.heroDensM(tau),
          originX: 1.0 + T.heroShiftX(tau),
          originY: heroOriginY,
          fanLen: 2.1 * HW * fanScaleLen,
          spread: 2.05 * T.heroSpreadM(tau) * fanScaleSpread,
          waveAmp: T.heroWave(tau),
          droop: 0.16,
          curl: T.heroCurl(tau),
          trumpet: 0.65,
          wallX: T.heroWallX(tau),
          wallDim: T.introWallDim(tIntro),
          wallSoft: 0.04
        },
        wall1Alpha: T.introWall1(tIntro) * T.wall1Boost(tau),

        signal: {
          mode: 0,
          time: tSec,
          dolly: 0,
          yaw: 0,
          width: 2.4,
          focus: 6.0,
          dof: 0.6,
          alpha: T.sigAlpha(tau),
          reveal: T.sigReveal(tau),
          density: 1.0,
          originX: 1.02,
          originY: isPortrait ? 0.36 : 0.50,
          fanLen: 0.96 * HW,
          spread: 0.05,
          waveAmp: 0.02,
          droop: 0.0,
          curl: 0.0,
          trumpet: 0.5,
          wallX: 0.0,
          wallDim: 1.0,
          wallSoft: 0.04
        },

        node: {
          alpha: T.nodeAlpha(tau),
          x: T.nodeX(tau),
          y: isPortrait ? T.nodeY(tau) * 0.72 : T.nodeY(tau),
          size: 56
        },

        brush: {
          mode: 0,
          time: tSec,
          dolly: 0,
          yaw: 0,
          width: T.brushWidth(tau),
          focus: T.brushFocus(tau),
          dof: 1.8,
          alpha: T.brushAlpha(tau),
          reveal: T.brushReveal(tau),
          density: 1.0,
          originX: T.nodeX(tau),
          originY: isPortrait ? T.nodeY(tau) * 0.72 : T.nodeY(tau),
          fanLen: 1.3 * HW * fanScaleLen,
          spread: T.brushSpread(tau) * fanScaleSpread,
          waveAmp: 0.11,
          droop: T.brushDroop(tau),
          curl: 0.22,
          trumpet: 0.85,
          wallX: T.brushW2X(tau),
          wallDim: T.brushW2Dim(tau),
          wallSoft: T.brushW2Soft(tau)
        },
        wall2Alpha: T.wall2Alpha(tau),

        beam: {
          mode: 1,
          time: tSec,
          dolly: 0,
          yaw: 0,
          width: T.hgWidth(tau),
          focus: T.hgFocus(tau),
          dof: 1.9,
          alpha: T.beamAlpha(tau),
          reveal: T.beamReveal(tau),
          density: 1.0,
          originX: T.beamAnchorX(tau),
          originY: isPortrait ? 0.36 : 0.50,
          beamLen: 3.1 * beamIrisScale,
          hornRad: T.hornRad(tau) * beamIrisScale,
          ringRad: T.hgRingRad(tau) * beamIrisScale,
          twist: T.hgTwist(tau),
          roll: T.beamRoll(tau),
          hourglassMix: T.hgMix(tau),
          snap: T.hgSnap(tau),
          tubeMix: T.tubeMix(tau),
          tubeRad: T.tubeRad(tau),
          tubeScale: T.tubeScale(tau) * beamIrisScale,
          tubeX: T.tubeX(tau),
          tubeZ: T.tubeZ(tau),
          tubeTilt: T.tubeTilt(tau)
        },

        iris: {
          mode: 2,
          time: tSec,
          dolly: 0,
          yaw: 0,
          width: 1.75,
          focus: 6.0,
          dof: 0.6,
          alpha: T.irisAlpha(tau),
          reveal: 1.0,
          density: 1.0,
          irisIn: T.irisIn(tau) * beamIrisScale,
          irisOut: T.irisOut(tau) * beamIrisScale,
          irisTilt: T.irisTilt(tau),
          irisY: isPortrait ? T.irisY(tau) * 0.72 : T.irisY(tau),
          irisBright: T.irisBright(tau)
        }
      };

      engine.render(state);
    }

    // 5. Confetti physics
    stepConfetti(dt);
  }

  /* ==================== RESIZE & BOOT ==================== */
  function onResize() {
    engine.resize();
    resizeFx();
  }

  window.addEventListener('resize', onResize);
  onResize();
  requestAnimationFrame(frame);
})();
