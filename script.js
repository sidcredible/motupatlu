/* ================================================
   OUR STORY v2 — Animation Engine
   GSAP 3 + ScrollTrigger + Particles + Lightbox
   ================================================ */

// ------------------------------------------------
// DATE GATE (unlock ONLY on Feb 14, 2026)
// ------------------------------------------------
function isValentineUnlockedToday(d = new Date()) {
  return (d.getFullYear() === 2026 && d.getMonth() === 1 && d.getDate() === 14);
}

const __VALENTINE_UNLOCKED__ = isValentineUnlockedToday();

if (!__VALENTINE_UNLOCKED__) {
  // Ensure the CSS gate is active even if the inline <head> script was removed.
  document.documentElement.dataset.valentineLocked = '1';

  function pad2(n) { return String(n).padStart(2, '0'); }
  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function initDateGate() {
    const target = new Date(2026, 1, 14, 0, 0, 0, 0); // local time
    const jokes = [
      'Countdown powered by butterflies and stubbornness.',
      'I locked it up. For romance. And for drama.',
      'Please do not negotiate with the timer.',
      'This is me being patient. It’s not my best skill.',
      'Current mission: wait. Secondary mission: miss you.',
      'If you’re reading this early, you owe me one forehead kiss.',
    ];

    let jokeIdx = 0;
    const jokeEl = document.getElementById('gate-joke');

    function tick() {
      const now = new Date();
      const diffMs = target.getTime() - now.getTime();
      const clamped = Math.max(0, diffMs);
      const totalSeconds = Math.floor(clamped / 1000);

      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const mins = Math.floor((totalSeconds % 3600) / 60);
      const secs = totalSeconds % 60;

      setText('cd-days', String(days));
      setText('cd-hours', pad2(hours));
      setText('cd-mins', pad2(mins));
      setText('cd-secs', pad2(secs));

      if (diffMs <= 0) {
        if (jokeEl) jokeEl.textContent = 'This page unlocks only on Feb 14, 2026. Not before. Not after. Yes, I’m serious.';
      } else if (jokeEl && (secs % 7 === 0)) {
        jokeIdx = (jokeIdx + 1) % jokes.length;
        jokeEl.textContent = jokes[jokeIdx];
      }
    }

    tick();
    setInterval(tick, 1000);
  }

  document.addEventListener('DOMContentLoaded', initDateGate);
} else {

gsap.registerPlugin(ScrollTrigger);

// ------------------------------------------------
// GLOBALS
// ------------------------------------------------
const introOverlay = document.getElementById('intro-overlay');
const introLines   = document.querySelectorAll('.intro-line');
let hasInitialized = false;
const isMobile = window.matchMedia('(max-width: 768px)').matches;
const hasFinePointer = window.matchMedia('(pointer: fine)').matches;
let introTl = null;
const desktopOnlyOverlay = document.getElementById('desktop-only');
const isSmallScreen = window.matchMedia('(max-width: 900px)').matches;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
window.addEventListener('pageshow', () => window.scrollTo(0, 0));

// ------------------------------------------------
// AUDIO (YouTube background track + WebAudio SFX)
// ------------------------------------------------
let audioCtx = null;
let masterGain = null;
let musicTimer = null;
let musicOn = false;
let audioUnlocked = false;
const ytIframe = document.getElementById('yt-music-iframe');
const YT_VIDEO_ID = 'KKQl-pIRQMY';
const SOUND_LABEL_OFF = 'Turn sound on for a better experience';
const SOUND_LABEL_ON = 'Sound is on (click to turn off)';

function initYouTubeMusic() {
  if (!ytIframe) return;
  // Hidden embed; we control playback via postMessage (enablejsapi=1)
  const base = new URL(`https://www.youtube.com/embed/${YT_VIDEO_ID}`);
  base.searchParams.set('enablejsapi', '1');
  base.searchParams.set('autoplay', '0');
  base.searchParams.set('controls', '0');
  base.searchParams.set('rel', '0');
  base.searchParams.set('modestbranding', '1');
  base.searchParams.set('playsinline', '1');
  base.searchParams.set('disablekb', '1');
  base.searchParams.set('iv_load_policy', '3');
  base.searchParams.set('fs', '0');
  // Some browsers behave better with origin present (when served over http(s))
  if (location.origin && location.origin.startsWith('http')) {
    base.searchParams.set('origin', location.origin);
  }
  ytIframe.src = base.toString();
}

function ytCmd(func, args = []) {
  if (!ytIframe || !ytIframe.contentWindow) return;
  ytIframe.contentWindow.postMessage(JSON.stringify({
    event: 'command',
    func,
    args
  }), '*');
}

function ensureAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.12;
  masterGain.connect(audioCtx.destination);
}

function unlockAudio() {
  if (audioUnlocked) return;
  ensureAudio();
  audioCtx.resume?.();
  audioUnlocked = true;
  if (musicOn) startMusic();
}

function setMusic(on) {
  musicOn = on;
  const btn = document.getElementById('sound-toggle');
  if (btn) {
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = on ? SOUND_LABEL_ON : SOUND_LABEL_OFF;
  }
  if (!on) stopMusic();
  else if (audioUnlocked) startMusic();
}

function blip(freq = 660, dur = 0.08, type = 'sine', gain = 0.35) {
  if (!musicOn || !audioUnlocked) return;
  ensureAudio();
  const t0 = audioCtx.currentTime;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain * masterGain.gain.value, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(masterGain);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function whoosh(dur = 0.12) {
  if (!musicOn || !audioUnlocked) return;
  ensureAudio();
  const t0 = audioCtx.currentTime;
  const bufferSize = Math.floor(audioCtx.sampleRate * dur);
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1200, t0);
  filter.frequency.exponentialRampToValueAtTime(220, t0 + dur);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.5 * masterGain.gain.value, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(masterGain);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

function startMusic() {
  if (!musicOn || !audioUnlocked) return;

  if (ytIframe) {
    // Kick the player (user gesture already happened on toggle click)
    ytCmd('unMute');
    ytCmd('setVolume', [35]);
    ytCmd('playVideo');
    // Some browsers need a second nudge after the iframe fully boots
    setTimeout(() => ytCmd('playVideo'), 400);
    return;
  }

  ensureAudio();
  if (musicTimer) return;
  const scale = [0, 3, 7, 10];
  const base = 196;
  let step = 0;
  musicTimer = window.setInterval(() => {
    if (!musicOn || !audioCtx) return;
    const n = scale[step % scale.length];
    const f = base * Math.pow(2, n / 12);
    blip(f, 0.09, 'triangle', 0.28);
    blip(f * 2, 0.06, 'sine', 0.12);
    step++;
  }, 420);
}

function stopMusic() {
  if (musicTimer) window.clearInterval(musicTimer);
  musicTimer = null;
  if (ytIframe) {
    ytCmd('pauseVideo');
  }
}

// Toggle button
document.getElementById('sound-toggle')?.addEventListener('click', () => {
  unlockAudio();
  setMusic(!musicOn);
});

// Default-off UX: keep silent until user turns it on
setMusic(false);

initYouTubeMusic();

// Mobile-specific copy
const intro5 = document.getElementById('intro-5');
if (intro5 && isMobile) intro5.textContent = 'Swipe up when you’re ready';

// ------------------------------------------------
// 1. INTRO — auto-playing text sequence
// ------------------------------------------------
function playIntro() {
  if (introTl) introTl.kill();
  const progress = document.querySelector('.intro-progress span');
  if (progress) progress.style.width = '0%';

  gsap.set(introLines, { y: 18, filter: 'blur(8px)' });

  const tl = gsap.timeline({
    onComplete: () => {
      gsap.to(introOverlay, {
        opacity: 0, duration: .8, ease: 'power2.inOut',
        onComplete: () => {
          introOverlay.style.display = 'none';
          document.body.style.overflow = '';
          if (!hasInitialized) { hasInitialized = true; bootPage(); }
        }
      });
    }
  });
  introTl = tl;
  document.body.style.overflow = 'hidden';

  introLines.forEach((line, i) => {
    const hold = i === 0 ? 1.15 : i === introLines.length - 1 ? 1.4 : .85;
    tl.to(line, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .65, ease: 'power3.out' })
      .to(line, { opacity: 0, y: -10, filter: 'blur(10px)', duration: .35, delay: hold, ease: 'power2.in' });
  });

  // Progress bar spans the full intro duration
  if (progress) {
    tl.to(progress, { width: '100%', duration: tl.duration(), ease: 'none' }, 0);
  }
}

window.addEventListener('load', () => {
  if (desktopOnlyOverlay && isSmallScreen) return;
  setTimeout(playIntro, 300);
});

introOverlay.addEventListener('click', () => {
  if (introTl) introTl.kill();
  gsap.killTweensOf('.intro-line');
  const progress = document.querySelector('.intro-progress span');
  if (progress) progress.style.width = '100%';
  gsap.to(introOverlay, {
    opacity: 0, duration: .4, ease: 'power2.inOut',
    onComplete: () => {
      introOverlay.style.display = 'none';
      document.body.style.overflow = '';
      if (!hasInitialized) { hasInitialized = true; bootPage(); }
    }
  });
});

// ------------------------------------------------
// 2. BOOT — runs after intro
// ------------------------------------------------
function bootPage() {
  if (desktopOnlyOverlay && isSmallScreen) return;
  animateHero();
  initScrollAnimations();
  spawnParticles();
  if (hasFinePointer && !isMobile) initCursorSparkle();
  initLightbox();
  // After images/layout settle (especially on mobile snap), refresh triggers
  setTimeout(() => ScrollTrigger.refresh(), 300);
}

// ------------------------------------------------
// 3. HERO
// ------------------------------------------------
function animateHero() {
  const tl = gsap.timeline();
  gsap.fromTo('.hero-bg', { scale: 1.08 }, { scale: 1, duration: 1.6, ease: 'power2.out' });
  tl.to('.hero-eyebrow', { opacity: 1, y: 0, duration: .8, ease: 'power3.out' })
    .to('.hero-title',    { opacity: 1, y: 0, duration: 1,  ease: 'power3.out' }, '-=.4')
    .to('.hero-subtitle', { opacity: 1, y: 0, duration: .8, ease: 'power3.out' }, '-=.5')
    .to('.hero-sound-hint', { opacity: 1, y: 0, duration: .75, ease: 'power3.out' }, '-=.45')
    .to('.scroll-indicator', { opacity: 1, duration: .6, ease: 'power2.out' }, '-=.2');

  gsap.to('.hero-content', {
    y: -120, opacity: 0, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1.5 }
  });
  gsap.to('.scroll-indicator', {
    opacity: 0, y: 20, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: '30% top', scrub: 1 }
  });
}

// ------------------------------------------------
// 4. SCROLL ANIMATIONS
// ------------------------------------------------
function initScrollAnimations() {
  const mobile = isMobile;
  // (setup section removed)

  // --- Interstitials ---
  gsap.utils.toArray('.interstitial.fade-up').forEach((el) => {
    gsap.to(el, {
      opacity: 1, y: 0, duration: .8, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: mobile ? 'top 75%' : 'top 85%', toggleActions: 'play none none none' }
    });
  });

  // --- Stats count-up ---
  gsap.utils.toArray('.stat-num').forEach((num) => {
    const target = parseInt(num.dataset.target, 10);
    ScrollTrigger.create({
      trigger: num, start: mobile ? 'top 75%' : 'top 85%',
      onEnter: () => {
        gsap.to(num, {
          innerText: target, duration: 1.25, snap: { innerText: 1 },
          ease: 'power2.out',
          onUpdate() { num.textContent = Math.round(parseFloat(num.innerText)); }
        });
      }, once: true
    });
  });

  // --- Chapter Headers ---
  gsap.utils.toArray('.chapter-header').forEach((h) => {
    const year  = h.querySelector('.chapter-year');
    const title = h.querySelector('.chapter-title');
    const sub   = h.querySelector('.chapter-sub');
    const tl = gsap.timeline({
      scrollTrigger: { trigger: h, start: mobile ? 'top 70%' : 'top 80%', toggleActions: 'play none none none' }
    });
    tl.to(h, { opacity: 1, duration: .01 })
      .from(year,  { opacity: 0, y: 50, scale: .85, duration: .9, ease: 'power3.out' })
      .from(title, { opacity: 0, y: 30, duration: .7, ease: 'power3.out' }, '-=.5')
      .from(sub,   { opacity: 0, y: 20, duration: .6, ease: 'power3.out' }, '-=.3');
  });

  // --- Timeline Cards (varied animations) ---
  const entranceVariants = mobile
    ? [
        () => ({ opacity: 1, y: 0, rotation: 0, duration: .75, ease: 'power3.out' }),
      ]
    : [
        (card, isLeft) => ({ opacity: 1, y: 0, rotation: isLeft ? -1.2 : 1.2, duration: .9, ease: 'power3.out' }),   // slide up
        (card, isLeft) => ({ opacity: 1, x: 0, rotation: isLeft ? -1.2 : 1.2, duration: .9, ease: 'back.out(1.2)' }), // slide from side
        (card, isLeft) => ({ opacity: 1, scale: 1, rotation: isLeft ? -1.2 : 1.2, duration: .9, ease: 'power3.out' }), // scale up
      ];

  gsap.utils.toArray('.timeline-item').forEach((item, idx) => {
    const card   = item.querySelector('.timeline-card');
    const isLeft = item.classList.contains('left');
    const variant = entranceVariants[idx % entranceVariants.length];

    // Set initial state per variant
    const initStates = mobile
      ? [{ opacity: 0, y: 40, rotation: 0 }]
      : [
          { opacity: 0, y: 70, rotation: isLeft ? -6 : 6 },
          { opacity: 0, x: isLeft ? -80 : 80, rotation: isLeft ? -6 : 6 },
          { opacity: 0, scale: .7, rotation: isLeft ? -6 : 6 },
        ];
    gsap.set(card, initStates[idx % initStates.length]);

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: item, start: mobile ? 'top 92%' : 'top 84%',
        toggleActions: 'play none none none',
        onEnter: () => {
          item.classList.add('is-visible');
          // sticker pop-in after card reveals
          setTimeout(() => card.classList.add('is-revealed'), 500);
        }
      }
    });

    tl.to(card, variant(card, isLeft))
      .from(card.querySelector('.card-caption'), { opacity: 0, y: 15, duration: .5, ease: 'power2.out' }, '-=.3');
  });

  // Center line/heart are now always present (sections can sit above them via z-index).
  const centerHeart = document.getElementById('center-heart');

  // Confetti burst when hearts align
  let lastConfettiAt = 0;
  function burstConfetti() {
    const container = document.getElementById('confetti');
    if (!container) return;
    const now = Date.now();
    if (now - lastConfettiAt < 650) return; // cooldown
    lastConfettiAt = now;

    const colors = ['#E8B4B8', '#B54A4A', '#C9A84C', '#D4836A', '#FFFFFF'];
    const pieces = 42;

    for (let i = 0; i < pieces; i++) {
      const el = document.createElement('span');
      el.className = 'confetti';
      const typeRoll = Math.random();
      if (typeRoll > 0.78) el.classList.add('is-star');
      else if (typeRoll > 0.45) el.classList.add('is-ribbon');

      const c = colors[Math.floor(Math.random() * colors.length)];
      const w = el.classList.contains('is-star') ? 10 : (6 + Math.random() * 12);
      const h = el.classList.contains('is-star') ? 10 : (4 + Math.random() * 8);
      const dx = (-1 + Math.random() * 2) * (180 + Math.random() * 560);
      const dy = (-1 + Math.random() * 2) * (120 + Math.random() * 360);
      const r  = (-1 + Math.random() * 2) * (180 + Math.random() * 540);
      const d  = 750 + Math.random() * 650;

      el.style.setProperty('--c', c);
      el.style.setProperty('--w', `${w.toFixed(0)}px`);
      el.style.setProperty('--h', `${h.toFixed(0)}px`);
      el.style.setProperty('--dx', `${dx.toFixed(0)}px`);
      el.style.setProperty('--dy', `${dy.toFixed(0)}px`);
      el.style.setProperty('--r', `${r.toFixed(0)}deg`);
      el.style.setProperty('--d', `${d.toFixed(0)}ms`);
      el.style.setProperty('--fs', `${(12 + Math.random() * 10).toFixed(0)}px`);

      container.appendChild(el);
      setTimeout(() => el.remove(), d + 50);
    }
    whoosh(0.14);
    blip(880, 0.08, 'sine', 0.32);
  }

  // --- Marker hits: when each item crosses the centered heart ---
  if (centerHeart) {
    gsap.utils.toArray('.timeline-item').forEach((item) => {
      ScrollTrigger.create({
        trigger: item,
        start: 'center center',
        end: '+=1',
        onEnter: () => {
          item.classList.add('is-active');
          centerHeart.classList.add('hit');
          burstConfetti();
          setTimeout(() => centerHeart.classList.remove('hit'), 420);
        },
        onEnterBack: () => {
          item.classList.add('is-active');
          centerHeart.classList.add('hit');
          burstConfetti();
          setTimeout(() => centerHeart.classList.remove('hit'), 420);
        },
        onLeave: () => item.classList.remove('is-active'),
        onLeaveBack: () => item.classList.remove('is-active'),
      });
    });
  }

  gsap.to('.finale-wish', {
    opacity: 1, y: 0, duration: 1.2, ease: 'power3.out',
    scrollTrigger: {
      trigger: '.finale-wish', start: 'top 88%',
      toggleActions: 'play none none none',
      onEnter: spawnFinaleHearts
    }
  });

  // Big celebration when the finale heart hits viewport center
  ScrollTrigger.create({
    trigger: '.wish-heart',
    start: 'center center',
    end: '+=1',
    onEnter: () => {
      // bigger confetti burst
      const container = document.getElementById('confetti');
      if (!container) return;
      const colors = ['#E8B4B8', '#B54A4A', '#C9A84C', '#D4836A', '#FFFFFF'];
      const pieces = 140;
      for (let i = 0; i < pieces; i++) {
        const el = document.createElement('span');
        el.className = 'confetti';
        const typeRoll = Math.random();
        if (typeRoll > 0.72) el.classList.add('is-star');
        else if (typeRoll > 0.38) el.classList.add('is-ribbon');

        const c = colors[Math.floor(Math.random() * colors.length)];
        const w = el.classList.contains('is-star') ? 12 : (6 + Math.random() * 14);
        const h = el.classList.contains('is-star') ? 12 : (4 + Math.random() * 10);
        const dx = (-1 + Math.random() * 2) * (320 + Math.random() * 880);
        const dy = (-1 + Math.random() * 2) * (220 + Math.random() * 520);
        const r  = (-1 + Math.random() * 2) * (240 + Math.random() * 720);
        const d  = 900 + Math.random() * 900;

        el.style.setProperty('--c', c);
        el.style.setProperty('--w', `${w.toFixed(0)}px`);
        el.style.setProperty('--h', `${h.toFixed(0)}px`);
        el.style.setProperty('--dx', `${dx.toFixed(0)}px`);
        el.style.setProperty('--dy', `${dy.toFixed(0)}px`);
        el.style.setProperty('--r', `${r.toFixed(0)}deg`);
        el.style.setProperty('--d', `${d.toFixed(0)}ms`);
        el.style.setProperty('--fs', `${(14 + Math.random() * 14).toFixed(0)}px`);

        container.appendChild(el);
        setTimeout(() => el.remove(), d + 50);
      }
      whoosh(0.22);
      blip(740, 0.1, 'triangle', 0.5);
      setTimeout(() => blip(988, 0.09, 'sine', 0.35), 120);
    },
    once: true
  });

  gsap.to('.replay-btn', {
    opacity: 1, duration: .6, ease: 'power2.out',
    scrollTrigger: { trigger: '.replay-btn', start: 'top 92%', toggleActions: 'play none none none' }
  });
}

// ------------------------------------------------
// 5. FLOATING PARTICLES (page-wide)
// ------------------------------------------------
function spawnParticles() {
  const container = document.getElementById('particles');
  if (!container || container.children.length > 0) return; // don't duplicate on replay
  const types = ['♥', '♡', '❤', '❥', '✦', '✧', '·', '❋', '✿', '✶', '∗'];
  const count = isMobile ? 18 : 34;

  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    el.classList.add('particle');
    el.textContent = types[Math.floor(Math.random() * types.length)];
    el.style.left   = (Math.random() * 100) + '%';
    el.style.top    = (Math.random() * 100) + '%';
    el.style.setProperty('--dur',   (10 + Math.random() * 20) + 's');
    el.style.setProperty('--delay', (Math.random() * 15) + 's');
    el.style.setProperty('--size',  (10 + Math.random() * 18) + 'px');
    el.style.setProperty('--dx',    (-60 + Math.random() * 120) + 'px');
    el.style.setProperty('--dy',    (-150 - Math.random() * 200) + 'px');
    el.style.setProperty('--max-o', (.06 + Math.random() * .1).toFixed(2));
    el.style.color = Math.random() > .5 ? '#E8B4B8' : '#B54A4A';
    container.appendChild(el);
  }
}

// ------------------------------------------------
// 6. CURSOR SPARKLE
// ------------------------------------------------
function initCursorSparkle() {
  if (!hasFinePointer) return;
  const layer = document.getElementById('sparkle-layer');
  if (!layer || layer.dataset.bound === '1') return;
  layer.dataset.bound = '1';
  const sparkles = ['✦', '♥', '✧', '·'];
  let lastTime = 0;

  document.addEventListener('mousemove', (e) => {
    const now = Date.now();
    if (now - lastTime < 80) return; // throttle
    lastTime = now;

    const el = document.createElement('span');
    el.classList.add('sparkle');
    el.textContent = sparkles[Math.floor(Math.random() * sparkles.length)];
    el.style.left = e.clientX + 'px';
    el.style.top  = e.clientY + 'px';
    el.style.color = Math.random() > .5 ? '#E8B4B8' : '#C9A84C';
    layer.appendChild(el);
    setTimeout(() => el.remove(), 700);
  });
}

// ------------------------------------------------
// 7. LIGHTBOX
// ------------------------------------------------
function initLightbox() {
  const lb    = document.getElementById('lightbox');
  if (!lb) return;
  const lbImg = lb.querySelector('.lb-img');
  const lbClose = lb.querySelector('.lb-close');
  if (!lbImg || !lbClose) return;
  if (lb.dataset.bound === '1') return;
  lb.dataset.bound = '1';

  // Open on photo click (delegated; avoids duplicate listeners on replay)
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLImageElement)) return;
    if (!t.closest('.photo-frame')) return;
    // Use original (non-web) image for full view
    const src = t.src.replace('/web/', '/');
    lbImg.src = src;
    lb.classList.add('active');
    document.body.style.overflow = 'hidden';
  });

  function closeLb() {
    lb.classList.remove('active');
    document.body.style.overflow = '';
    setTimeout(() => { lbImg.src = ''; }, 350);
  }

  lbClose.addEventListener('click', closeLb);
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && lb.classList.contains('active')) closeLb(); });
}

// ------------------------------------------------
// 8. FINALE HEARTS
// ------------------------------------------------
function spawnFinaleHearts() {
  const container = document.getElementById('finale-hearts');
  if (container.children.length > 0) return;
  const hearts = ['♥', '♡', '❤', '❥', '💕'];
  for (let i = 0; i < 25; i++) {
    const el = document.createElement('span');
    el.classList.add('fh');
    el.textContent = hearts[Math.floor(Math.random() * hearts.length)];
    el.style.left   = Math.random() * 100 + '%';
    el.style.bottom = '-40px';
    el.style.setProperty('--d', (5 + Math.random() * 10) + 's');
    el.style.setProperty('--del', (Math.random() * 6) + 's');
    el.style.setProperty('--o', (.1 + Math.random() * .15).toFixed(2));
    el.style.setProperty('--r', (30 + Math.random() * 90) + 'deg');
    el.style.fontSize = (.8 + Math.random() * 1.8) + 'rem';
    container.appendChild(el);
  }
}

// ------------------------------------------------
// 9. REPLAY
// ------------------------------------------------
document.getElementById('replay').addEventListener('click', () => {
  window.scrollTo(0, 0);
  ScrollTrigger.getAll().forEach(st => st.kill());

  // Reset states
  document.querySelectorAll('.fade-up').forEach(el => { el.style.opacity = '0'; el.style.transform = 'translateY(40px)'; });
  document.querySelectorAll('.timeline-card').forEach(c => { c.style.opacity = '0'; c.classList.remove('is-revealed'); });
  document.querySelectorAll('.chapter-header').forEach(h => { h.style.opacity = '0'; });
  document.querySelectorAll('.is-visible').forEach(el => el.classList.remove('is-visible'));
  document.querySelectorAll('.timeline-item').forEach(el => el.classList.remove('is-active'));
  document.querySelectorAll('.stat-num').forEach(n => { n.textContent = '0'; });

  document.querySelector('.timeline-line')?.classList.remove('is-active');
  const ch = document.getElementById('center-heart');
  ch?.classList.remove('is-active', 'hit');

  const fw = document.querySelector('.finale-wish');
  fw.style.opacity = '0'; fw.style.transform = 'translateY(40px)';
  document.querySelector('.replay-btn').style.opacity = '0';
  document.getElementById('finale-hearts').innerHTML = '';

  gsap.set('.hero-eyebrow', { opacity: 0 });
  gsap.set('.hero-title',   { opacity: 0 });
  gsap.set('.hero-subtitle',{ opacity: 0 });
  gsap.set('.hero-sound-hint',{ opacity: 0 });
  gsap.set('.scroll-indicator', { opacity: 0 });

  introOverlay.style.display = 'flex';
  introOverlay.style.opacity = '1';
  const progress = document.querySelector('.intro-progress span');
  if (progress) progress.style.width = '0%';
  introLines.forEach(l => l.style.opacity = '0');

  hasInitialized = false;
  setTimeout(playIntro, 200);
});

} // end date gate else
