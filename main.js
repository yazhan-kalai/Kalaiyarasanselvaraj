/* =========================================================
   AFTER EFFECTS TIMELINE INTERACTIVE CANVAS
   Subtle AE timecode ruler, layer bars, diamond keyframes (◆),
   bezier easing curves, and a cursor-scrubbing CTI playhead.
   ========================================================= */
class AfterEffectsTimeline {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.isHero = options.isHero !== false;
    this.palette = [
      '202, 255, 51',   // #CAFF33 Electric Lime
      '66, 133, 244',   // #4285F4 AE Blue
      '167, 139, 250',  // #A78BFA Violet
      '52, 211, 153',   // #34D399 Mint
      '255, 255, 255'   // Crisp White
    ];

    this.tracks = [];
    this.keyframes = [];
    this.mouse = { x: -9999, y: -9999, active: false };
    this.playheadX = -9999;
    this.width = 0;
    this.height = 0;
    this.isVisible = true;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.init();
  }

  init() {
    this.resize();
    this.bindEvents();
    if (this.reducedMotion) {
      this.drawFrame(0);
    } else {
      requestAnimationFrame((t) => this.loop(t));
    }
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.buildTimeline();
  }

  buildTimeline() {
    this.tracks = [];
    this.keyframes = [];

    const trackCount = this.isHero ? 9 : 5;
    const topPad = this.isHero ? 96 : 60;
    const bottomPad = this.isHero ? 150 : 60;
    const usableH = Math.max(160, this.height - topPad - bottomPad);
    const rowStep = usableH / trackCount;

    for (let i = 0; i < trackCount; i++) {
      const y = topPad + rowStep * (i + 0.5);
      const color = this.palette[i % this.palette.length];
      const barStart = Math.random() * (this.width * 0.35);
      const barEnd = this.width * (0.55 + Math.random() * 0.42);
      const speed = (i % 2 === 0 ? 1 : -1) * (0.08 + Math.random() * 0.14);

      this.tracks.push({ y, color, barStart, barEnd, speed, phase: Math.random() * Math.PI * 2 });

      const kfCount = 3 + Math.floor(Math.random() * 3);
      for (let k = 0; k < kfCount; k++) {
        const ratio = (k + 0.4 + Math.random() * 0.35) / kfCount;
        const x = barStart + (barEnd - barStart) * Math.min(0.95, ratio);
        this.keyframes.push({
          trackIdx: i,
          homeX: x,
          x,
          y,
          color,
          size: 4.5 + Math.random() * 2,
          isEasyEase: k % 2 === 1,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
  }

  bindEvents() {
    window.addEventListener('resize', () => this.resize(), { passive: true });
    const target = this.canvas.parentElement;

    target.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
      if (!this.mouse.active) {
        this.playheadX = this.mouse.x;
      }
      this.mouse.active = true;
    }, { passive: true });

    target.addEventListener('mouseleave', () => {
      this.mouse.active = false;
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          this.isVisible = entry.isIntersecting;
        });
      }, { threshold: 0.02 });
      io.observe(this.canvas);
    }
  }

  drawDiamond(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.lineTo(x + s, y);
    ctx.lineTo(x, y + s);
    ctx.lineTo(x - s, y);
    ctx.closePath();
  }

  drawHourglassKeyframe(ctx, x, y, s) {
    // Classic After Effects Easy-Ease hourglass/bezier keyframe silhouette
    ctx.beginPath();
    ctx.moveTo(x - s * 0.75, y - s * 0.75);
    ctx.quadraticCurveTo(x - s * 0.15, y, x - s * 0.75, y + s * 0.75);
    ctx.lineTo(x + s * 0.75, y + s * 0.75);
    ctx.quadraticCurveTo(x + s * 0.15, y, x + s * 0.75, y - s * 0.75);
    ctx.closePath();
  }

  drawFrame(time) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Smoothly glide CTI playhead toward cursor X (or gentle auto-scrub when idle)
    const autoX = ((time * 0.035) % (this.width + 120)) - 60;
    const targetPlayhead = this.mouse.active ? this.mouse.x : autoX;
    if (this.playheadX < -500) this.playheadX = targetPlayhead;
    this.playheadX += (targetPlayhead - this.playheadX) * (this.mouse.active ? 0.18 : 0.04);

    // 1. Subtle AE Timecode Ruler along top
    if (this.isHero) {
      const rulerY = 74;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, rulerY);
      ctx.lineTo(this.width, rulerY);
      ctx.stroke();

      const majorStep = 120;
      const minorStep = 24;
      ctx.font = '500 9px "DM Sans", monospace';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      let sec = 0;
      for (let x = 24; x < this.width; x += minorStep) {
        const isMajor = (x - 24) % majorStep === 0;
        const tickH = isMajor ? 9 : 4;
        ctx.beginPath();
        ctx.moveTo(x, rulerY - tickH);
        ctx.lineTo(x, rulerY);
        ctx.stroke();
        if (isMajor) {
          const tc = `00:${String(sec).padStart(2, '0')}:00`;
          ctx.fillText(tc, x + 4, rulerY - 4);
          sec += 2;
        }
      }
    }

    // 2. Horizontal AE Layer Tracks & Bezier Motion Curves
    for (let i = 0; i < this.tracks.length; i++) {
      const tr = this.tracks[i];
      const drift = this.reducedMotion ? 0 : Math.sin(time * 0.00035 + tr.phase) * 18;
      const x1 = tr.barStart + drift;
      const x2 = tr.barEnd + drift;

      // Subtle full-row guide line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, tr.y);
      ctx.lineTo(this.width, tr.y);
      ctx.stroke();

      // Colored AE layer duration bar
      ctx.strokeStyle = `rgba(${tr.color}, 0.16)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, tr.y);
      ctx.lineTo(x2, tr.y);
      ctx.stroke();

      // Gentle bezier easing wave along the layer bar
      ctx.strokeStyle = `rgba(${tr.color}, 0.11)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const midX = (x1 + x2) * 0.5;
      const amp = 14 * Math.sin(time * 0.0006 + tr.phase);
      ctx.moveTo(x1, tr.y);
      ctx.bezierCurveTo(x1 + (x2 - x1) * 0.28, tr.y - amp, x1 + (x2 - x1) * 0.72, tr.y + amp, x2, tr.y);
      ctx.stroke();

      // End-cap ticks
      ctx.fillStyle = `rgba(${tr.color}, 0.28)`;
      ctx.fillRect(x1 - 1, tr.y - 4, 2, 8);
      ctx.fillRect(x2 - 1, tr.y - 4, 2, 8);
    }

    // 3. Keyframes (◆ & Easy-Ease Hourglass) that light up near Playhead / Cursor
    for (let i = 0; i < this.keyframes.length; i++) {
      const kf = this.keyframes[i];
      const tr = this.tracks[kf.trackIdx];
      const drift = this.reducedMotion ? 0 : Math.sin(time * 0.00035 + tr.phase) * 18;
      kf.x = kf.homeX + drift;

      const distToPlayhead = Math.abs(kf.x - this.playheadX);
      const distToMouse = this.mouse.active ? Math.hypot(kf.x - this.mouse.x, kf.y - this.mouse.y) : 999;

      const playheadBoost = Math.max(0, 1 - distToPlayhead / 90);
      const mouseBoost = Math.max(0, 1 - distToMouse / 130);
      const boost = Math.max(playheadBoost, mouseBoost);

      const s = kf.size * (1 + boost * 0.55);
      const alpha = 0.25 + boost * 0.7;

      ctx.save();
      ctx.strokeStyle = `rgba(${kf.color}, ${alpha.toFixed(3)})`;
      ctx.fillStyle = boost > 0.35
        ? `rgba(${kf.color}, ${(alpha * 0.85).toFixed(3)})`
        : 'rgba(28, 29, 32, 0.9)';
      ctx.lineWidth = 1.4;

      if (kf.isEasyEase) {
        this.drawHourglassKeyframe(ctx, kf.x, kf.y, s);
      } else {
        this.drawDiamond(ctx, kf.x, kf.y, s);
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 4. After Effects CTI Playhead Line + Live Timecode Badge
    if (this.playheadX >= 0 && this.playheadX <= this.width) {
      const topY = this.isHero ? 74 : 20;
      const headColor = this.mouse.active ? 'rgba(202, 255, 51, 0.72)' : 'rgba(66, 133, 244, 0.42)';

      ctx.strokeStyle = headColor;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(this.playheadX, topY);
      ctx.lineTo(this.playheadX, this.height);
      ctx.stroke();

      if (this.isHero) {
        // Classic AE pentagon playhead cap
        ctx.fillStyle = this.mouse.active ? '#CAFF33' : '#4285F4';
        ctx.beginPath();
        ctx.moveTo(this.playheadX - 5, topY - 10);
        ctx.lineTo(this.playheadX + 5, topY - 10);
        ctx.lineTo(this.playheadX + 5, topY - 4);
        ctx.lineTo(this.playheadX, topY + 2);
        ctx.lineTo(this.playheadX - 5, topY - 4);
        ctx.closePath();
        ctx.fill();

        // Live scrubbed frame timecode
        const totalFrames = Math.max(0, Math.round((this.playheadX / Math.max(1, this.width)) * 240));
        const secs = Math.floor(totalFrames / 24);
        const frames = totalFrames % 24;
        const label = `00:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}f`;
        ctx.font = '600 9.5px "DM Sans", monospace';
        ctx.fillStyle = this.mouse.active ? 'rgba(202, 255, 51, 0.85)' : 'rgba(255, 255, 255, 0.35)';
        ctx.fillText(label, this.playheadX + 9, topY - 2);
      }
    }
  }

  loop(time) {
    if (this.isVisible) {
      this.drawFrame(time);
    }
    requestAnimationFrame((t) => this.loop(t));
  }
}

/* =========================================================
   FOOTER KEYFRAME PARTICLE FIELD
   Simple floating After Effects keyframe & keying icons
   (diamond ◆, easy-ease hourglass, hold square ■, bezier node)
   ========================================================= */
class KeyframeParticleField {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.palette = [
      '202, 255, 51',   // #CAFF33 Electric Lime
      '66, 133, 244',   // #4285F4 AE Blue
      '167, 139, 250',  // #A78BFA Violet
      '255, 255, 255'   // Crisp White
    ];
    this.types = ['diamond', 'ease', 'hold', 'bezier'];
    this.particles = [];
    this.mouse = { x: -9999, y: -9999, active: false };
    this.width = 0;
    this.height = 0;
    this.isVisible = true;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.init();
  }

  init() {
    this.resize();
    this.bindEvents();
    if (this.reducedMotion) {
      this.drawFrame(0);
    } else {
      requestAnimationFrame((t) => this.loop(t));
    }
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.buildParticles();
  }

  buildParticles() {
    this.particles = [];
    const count = 48;
    for (let i = 0; i < count; i++) {
      const homeX = Math.random() * this.width;
      const homeY = Math.random() * this.height;
      this.particles.push({
        homeX,
        homeY,
        x: homeX,
        y: homeY,
        vx: 0,
        vy: 0,
        size: 3.5 + Math.random() * 2.5,
        liftSpeed: 0.14 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
        type: this.types[i % this.types.length],
        color: this.palette[i % this.palette.length],
        baseAlpha: 0.2 + Math.random() * 0.25
      });
    }
  }

  bindEvents() {
    window.addEventListener('resize', () => this.resize(), { passive: true });
    const target = this.canvas.parentElement;
    target.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
      this.mouse.active = true;
    }, { passive: true });
    target.addEventListener('mouseleave', () => {
      this.mouse.active = false;
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => { this.isVisible = entry.isIntersecting; });
      }, { threshold: 0.02 });
      io.observe(this.canvas);
    }
  }

  drawKeyIcon(ctx, type, s) {
    if (type === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s, 0);
      ctx.closePath();
      ctx.stroke();
    } else if (type === 'ease') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.75, -s * 0.75);
      ctx.quadraticCurveTo(-s * 0.15, 0, -s * 0.75, s * 0.75);
      ctx.lineTo(s * 0.75, s * 0.75);
      ctx.quadraticCurveTo(s * 0.15, 0, s * 0.75, -s * 0.75);
      ctx.closePath();
      ctx.stroke();
    } else if (type === 'hold') {
      ctx.strokeRect(-s * 0.65, -s * 0.65, s * 1.3, s * 1.3);
    } else {
      ctx.beginPath();
      ctx.moveTo(-s * 0.9, 0);
      ctx.lineTo(s * 0.9, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.36, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawFrame(time) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!this.reducedMotion) {
        p.homeY -= p.liftSpeed;
        if (p.homeY < -20) {
          p.homeY = this.height + 20;
          p.y = p.homeY;
        }
      }

      const waveX = this.reducedMotion ? 0 : Math.sin(time * 0.0007 + p.phase) * 10;
      let tx = p.homeX + waveX;
      let ty = p.homeY;
      let boost = 0;

      if (this.mouse.active && !this.reducedMotion) {
        const dx = p.x - this.mouse.x;
        const dy = p.y - this.mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 140 && dist > 0.1) {
          boost = 1 - dist / 140;
          tx += (dx / dist) * boost * 28;
          ty += (dy / dist) * boost * 28;
        }
      }

      p.vx += (tx - p.x) * 0.06;
      p.vy += (ty - p.y) * 0.06;
      p.vx *= 0.82;
      p.vy *= 0.82;
      p.x += p.vx;
      p.y += p.vy;

      const alpha = Math.min(0.9, p.baseAlpha + boost * 0.6);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.strokeStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`;
      ctx.fillStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.2;
      this.drawKeyIcon(ctx, p.type, p.size * (1 + boost * 0.35));
      ctx.restore();
    }
  }

  loop(time) {
    if (this.isVisible) this.drawFrame(time);
    requestAnimationFrame((t) => this.loop(t));
  }
}

/* =========================================================
   INITIALIZE CANVASES
   ========================================================= */
const heroCanvas = document.getElementById('hero-canvas');
if (heroCanvas) {
  new AfterEffectsTimeline(heroCanvas, { isHero: true });
}

const footerCanvas = document.getElementById('footer-canvas');
if (footerCanvas) {
  new KeyframeParticleField(footerCanvas);
}

/* =========================================================
   PRELOADER CURTAIN
   ========================================================= */
(function initPreloader() {
  const preloader = document.getElementById('preloader');
  const wordEl = document.getElementById('preloader-word');
  if (!preloader || !wordEl) return;

  const words = ['Hello', 'Welcome', 'नमस्ते', 'வணக்கம்'];
  let idx = 0;

  const interval = setInterval(() => {
    idx++;
    if (idx < words.length) {
      wordEl.textContent = words[idx];
    } else {
      clearInterval(interval);
    }
  }, 240);

  window.addEventListener('load', () => {
    setTimeout(() => {
      preloader.classList.add('is-done');
    }, 1050);
  });
})();

/* =========================================================
   CUSTOM CURSOR & MAGNETIC ELEMENTS
   ========================================================= */
(function initCursorAndMagnetics() {
  const dot = document.getElementById('cursor-dot');
  const ring = document.getElementById('cursor-ring');
  const isTouch = window.matchMedia('(hover: none)').matches;
  if (isTouch) return;

  let mouseX = -100, mouseY = -100;
  let ringX = -100, ringY = -100;

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (dot) {
      dot.style.left = `${mouseX}px`;
      dot.style.top = `${mouseY}px`;
    }
  }, { passive: true });

  function animateRing() {
    ringX += (mouseX - ringX) * 0.16;
    ringY += (mouseY - ringY) * 0.16;
    if (ring) {
      ring.style.left = `${ringX}px`;
      ring.style.top = `${ringY}px`;
    }
    requestAnimationFrame(animateRing);
  }
  animateRing();

  document.querySelectorAll('a, button, .work-row-trigger, .spec-pill').forEach((el) => {
    el.addEventListener('mouseenter', () => ring && ring.classList.add('is-hover'));
    el.addEventListener('mouseleave', () => ring && ring.classList.remove('is-hover'));
  });

  // Dennis Snellenberg signature magnetic pull
  document.querySelectorAll('.magnetic').forEach((el) => {
    const strength = parseFloat(el.dataset.strength || '24');
    el.addEventListener('mousemove', (e) => {
      const rect = el.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width - 0.5;
      const relY = (e.clientY - rect.top) / rect.height - 0.5;
      el.style.transform = `translate(${relX * strength}px, ${relY * strength}px)`;
    });
    el.addEventListener('mouseleave', () => {
      el.style.transform = 'translate(0px, 0px)';
    });
  });
})();

/* =========================================================
   FLOATING HAMBURGER & NAVIGATION DRAWER
   ========================================================= */
(function initDrawer() {
  const menuBtn = document.getElementById('floating-menu-btn');
  const drawer = document.getElementById('nav-drawer');
  const backdrop = document.getElementById('nav-drawer-backdrop');
  const curvePath = document.getElementById('drawer-curve-path');

  if (!menuBtn || !drawer) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 220) {
      menuBtn.classList.add('is-visible');
    } else {
      menuBtn.classList.remove('is-visible');
    }
  }, { passive: true });

  function toggleDrawer(forceClose = false) {
    const isOpen = forceClose ? false : !drawer.classList.contains('is-open');
    drawer.classList.toggle('is-open', isOpen);
    menuBtn.classList.toggle('is-open', isOpen);
    menuBtn.setAttribute('aria-expanded', String(isOpen));
    drawer.setAttribute('aria-hidden', String(!isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';

    if (curvePath) {
      curvePath.setAttribute(
        'd',
        isOpen
          ? 'M100,0 L100,1000 L100,1000 Q100,500 100,0 Z'
          : 'M100,0 L100,1000 L100,1000 Q0,500 100,0 Z'
      );
    }
  }

  menuBtn.addEventListener('click', () => toggleDrawer());
  if (backdrop) backdrop.addEventListener('click', () => toggleDrawer(true));

  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => toggleDrawer(true));
  });
})();

/* =========================================================
   WORK ROWS: ACCORDION EXPAND
   ========================================================= */
(function initWorkRows() {
  const rows = document.querySelectorAll('.work-row');

  rows.forEach((row) => {
    const trigger = row.querySelector('.work-row-trigger');
    if (trigger) {
      trigger.addEventListener('click', () => {
        const expanded = row.classList.toggle('is-expanded');
        trigger.setAttribute('aria-expanded', String(expanded));
      });
    }
  });
})();

/* =========================================================
   SCROLL REVEAL
   ========================================================= */
(function initReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

  els.forEach((el) => io.observe(el));
})();

/* =========================================================
   SPEEDOMETER TITLE ANIMATION (Scroll Up & Down)
   Fast start -> smooth slow ease-out deceleration on titles
   ========================================================= */
(function initSpeedoTitles() {
  const titles = document.querySelectorAll('.speedo-title');
  if (!titles.length) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  titles.forEach((title) => {
    const nodes = Array.from(title.childNodes);
    const frag = document.createDocumentFragment();
    let wordIndex = 0;

    nodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const parts = node.textContent.split(/(\s+)/);
        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
          } else {
            const clip = document.createElement('span');
            clip.className = 'speedo-word-clip';
            const inner = document.createElement('span');
            inner.className = 'speedo-word';
            inner.textContent = part;
            inner.style.transitionDelay = `${wordIndex * 65}ms`;
            wordIndex++;
            clip.appendChild(inner);
            frag.appendChild(clip);
          }
        });
      } else {
        frag.appendChild(node.cloneNode(true));
      }
    });

    title.innerHTML = '';
    title.appendChild(frag);
    if (reduced) title.classList.add('is-speedo-in');
  });

  if (reduced || !('IntersectionObserver' in window)) {
    titles.forEach((t) => t.classList.add('is-speedo-in'));
    return;
  }

  // Re-triggers cleanly on both scroll down and scroll up
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-speedo-in');
      } else {
        entry.target.classList.remove('is-speedo-in');
      }
    });
  }, { threshold: 0.15 });

  titles.forEach((t) => io.observe(t));
})();

/* =========================================================
   LIVE CHENNAI IST CLOCK
   ========================================================= */
(function initClock() {
  const clockEl = document.getElementById('ist-clock');
  if (!clockEl) return;

  function updateClock() {
    try {
      const now = new Date();
      const ist = now.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
      clockEl.textContent = `${ist.toUpperCase()} IST`;
    } catch {
      clockEl.textContent = 'Chennai, IN';
    }
  }
  updateClock();
  setInterval(updateClock, 15000);
})();

/* =========================================================
   TOOLS CATEGORY FILTER TABS
   ========================================================= */
(function initToolsFilter() {
  const tabs = document.querySelectorAll('.tool-tab');
  const cells = document.querySelectorAll('#tools-grid .tool-cell');
  if (!tabs.length || !cells.length) return;

  function applyFilter(filter) {
    tabs.forEach((t) => {
      const active = t.dataset.filter === filter;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });

    cells.forEach((cell) => {
      const show = cell.dataset.category === filter;
      cell.classList.toggle('is-hidden', !show);
    });
  }

  const defaultTab = document.querySelector('.tool-tab.is-active');
  applyFilter(defaultTab ? defaultTab.dataset.filter : 'motion');

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => applyFilter(tab.dataset.filter));
  });

  // Feathered cursor-triggered background grid (40% opacity on hover)
  const wrap = document.getElementById('tools-wrap');
  const gridBg = document.getElementById('tools-grid-bg');
  if (wrap && gridBg) {
    wrap.addEventListener('mouseenter', () => {
      wrap.classList.add('is-grid-active');
    });
    wrap.addEventListener('mousemove', (e) => {
      const rect = gridBg.getBoundingClientRect();
      gridBg.style.setProperty('--gx', `${e.clientX - rect.left}px`);
      gridBg.style.setProperty('--gy', `${e.clientY - rect.top}px`);
    }, { passive: true });
    wrap.addEventListener('mouseleave', () => {
      wrap.classList.remove('is-grid-active');
    });
  }
})();

/* =========================================================
   CONTACT FORM (EmailJS Service ID: service_4z5celn)
   ========================================================= */
(function initContactForm() {
  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('form-status');
  const submitBtn = document.getElementById('contact-submit-btn');
  const submitLabel = document.getElementById('contact-submit-label');
  if (!form || !statusEl) return;

  // EmailJS configuration — replace TEMPLATE_ID and PUBLIC_KEY with your EmailJS IDs
  const EMAILJS_SERVICE_ID = 'service_4z5celn';
  const EMAILJS_TEMPLATE_ID = 'template_yxkviq2';
  const EMAILJS_PUBLIC_KEY = 'ucLoidrh-UTZdp-VQ';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = form.from_name.value.trim();
    const email = form.from_email.value.trim();
    const message = form.message.value.trim();

    if (!name || !email || !message) {
      statusEl.textContent = 'Please fill in your name, email, and message.';
      statusEl.classList.add('is-error');
      return;
    }

    statusEl.classList.remove('is-error');
    statusEl.textContent = '';
    if (submitLabel) submitLabel.textContent = 'Sending...';
    if (submitBtn) submitBtn.disabled = true;

    try {
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: EMAILJS_SERVICE_ID,
          template_id: EMAILJS_TEMPLATE_ID,
          user_id: EMAILJS_PUBLIC_KEY,
          template_params: {
            from_name: name,
            from_email: email,
            reply_to: email,
            message
          }
        })
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || `HTTP ${res.status}`);
      }

      statusEl.textContent = 'Message sent! Thank you for reaching out.';
      form.reset();
    } catch (err) {
      statusEl.classList.add('is-error');
      statusEl.textContent =
        EMAILJS_TEMPLATE_ID === 'YOUR_TEMPLATE_ID' || EMAILJS_PUBLIC_KEY === 'YOUR_PUBLIC_KEY'
          ? 'EmailJS Service ID (service_4z5celn) is connected. Add your EmailJS Template ID & Public Key in main.js to enable live sending.'
          : 'Could not send message right now. Please try again.';
    } finally {
      if (submitLabel) submitLabel.textContent = 'Send it';
      if (submitBtn) submitBtn.disabled = false;
    }
  });
})();
