/* =========================================================
   ANTIGRAVITY MICRO-DOTTED PARTICLE & GRAPH ENGINE
   Clean, neat micro-dots with gentle float, spring physics,
   and cursor-reactive graph connections.
   ========================================================= */
class MicroDotGraph {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.density = options.density || 1;
    this.linkDist = options.linkDist || 115;
    this.mouseRadius = options.mouseRadius || 165;
    this.accentRGB = options.accentRGB || '202, 255, 51';
    this.baseRGB = options.baseRGB || '255, 255, 255';

    this.particles = [];
    this.mouse = { x: -9999, y: -9999, active: false };
    this.width = 0;
    this.height = 0;
    this.rafId = null;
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
      this.loop(0);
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
    // Structured organic micro-grid with subtle jitter for a neat, clean graph
    const spacing = Math.max(46, Math.round(62 / Math.sqrt(this.density)));
    const cols = Math.ceil(this.width / spacing) + 1;
    const rows = Math.ceil(this.height / spacing) + 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const jitterX = (Math.random() - 0.5) * spacing * 0.58;
        const jitterY = (Math.random() - 0.5) * spacing * 0.58;
        const homeX = c * spacing + jitterX;
        const homeY = r * spacing + jitterY;

        this.particles.push({
          homeX,
          homeY,
          x: homeX,
          y: homeY,
          vx: 0,
          vy: 0,
          radius: 0.9 + Math.random() * 1.15,
          phase: Math.random() * Math.PI * 2,
          speed: 0.00045 + Math.random() * 0.00055,
          amp: 4 + Math.random() * 6,
          isAccentSeed: Math.random() < 0.14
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

  drawFrame(time) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    const pts = this.particles;
    const len = pts.length;
    const linkDistSq = this.linkDist * this.linkDist;
    const mouseRadSq = this.mouseRadius * this.mouseRadius;

    // 1. Update positions with anti-gravity float + mouse spring repulsion
    for (let i = 0; i < len; i++) {
      const p = pts[i];
      const floatX = this.reducedMotion ? 0 : Math.cos(time * p.speed + p.phase) * p.amp;
      const floatY = this.reducedMotion ? 0 : Math.sin(time * p.speed * 1.15 + p.phase) * p.amp;

      const targetX = p.homeX + floatX;
      const targetY = p.homeY + floatY;

      if (this.mouse.active && !this.reducedMotion) {
        const dx = p.x - this.mouse.x;
        const dy = p.y - this.mouse.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < mouseRadSq && dSq > 0.01) {
          const dist = Math.sqrt(dSq);
          const force = (1 - dist / this.mouseRadius) * 2.2;
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
        }
      }

      // Spring back to floating home position
      p.vx += (targetX - p.x) * 0.045;
      p.vy += (targetY - p.y) * 0.045;
      p.vx *= 0.86;
      p.vy *= 0.86;

      p.x += p.vx;
      p.y += p.vy;
    }

    // 2. Draw clean graph edges between neighboring micro-dots
    ctx.lineWidth = 0.7;
    for (let i = 0; i < len; i++) {
      const a = pts[i];
      let aMouseBoost = 0;
      if (this.mouse.active) {
        const mdx = a.x - this.mouse.x;
        const mdy = a.y - this.mouse.y;
        const mdSq = mdx * mdx + mdy * mdy;
        if (mdSq < mouseRadSq) {
          aMouseBoost = 1 - Math.sqrt(mdSq) / this.mouseRadius;
        }
      }

      for (let j = i + 1; j < len; j++) {
        const b = pts[j];
        const dx = a.x - b.x;
        if (dx > this.linkDist || dx < -this.linkDist) continue;
        const dy = a.y - b.y;
        if (dy > this.linkDist || dy < -this.linkDist) continue;

        const dSq = dx * dx + dy * dy;
        if (dSq < linkDistSq) {
          const distFactor = 1 - Math.sqrt(dSq) / this.linkDist;
          if (aMouseBoost > 0.08) {
            const alpha = distFactor * (0.1 + aMouseBoost * 0.38);
            ctx.strokeStyle = `rgba(${this.accentRGB}, ${alpha.toFixed(3)})`;
          } else {
            const alpha = distFactor * 0.11;
            ctx.strokeStyle = `rgba(${this.baseRGB}, ${alpha.toFixed(3)})`;
          }
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // 3. Draw micro-dotted particle nodes
    for (let i = 0; i < len; i++) {
      const p = pts[i];
      let boost = 0;
      if (this.mouse.active) {
        const dx = p.x - this.mouse.x;
        const dy = p.y - this.mouse.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < mouseRadSq) {
          boost = 1 - Math.sqrt(dSq) / this.mouseRadius;
        }
      }

      const r = p.radius + boost * 1.3;
      if (p.isAccentSeed || boost > 0.22) {
        const alpha = Math.min(0.95, 0.35 + boost * 0.65);
        ctx.fillStyle = `rgba(${this.accentRGB}, ${alpha.toFixed(3)})`;
      } else {
        const alpha = 0.28 + boost * 0.45;
        ctx.fillStyle = `rgba(${this.baseRGB}, ${alpha.toFixed(3)})`;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  loop(time) {
    if (this.isVisible) {
      this.drawFrame(time);
    }
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }
}

/* =========================================================
   INITIALIZE PARTICLE CANVASES
   ========================================================= */
const heroCanvas = document.getElementById('hero-canvas');
if (heroCanvas) {
  new MicroDotGraph(heroCanvas, { density: 1.05, linkDist: 112, mouseRadius: 175 });
}

const footerCanvas = document.getElementById('footer-canvas');
if (footerCanvas) {
  new MicroDotGraph(footerCanvas, { density: 0.65, linkDist: 105, mouseRadius: 145 });
}

/* =========================================================
   PRELOADER CURTAIN
   ========================================================= */
(function initPreloader() {
  const preloader = document.getElementById('preloader');
  const wordEl = document.getElementById('preloader-word');
  if (!preloader || !wordEl) return;

  const words = ['Hello', 'Vanakkam', 'Motion', 'KS.'];
  let idx = 0;

  const interval = setInterval(() => {
    idx++;
    if (idx < words.length) {
      wordEl.textContent = words[idx];
    } else {
      clearInterval(interval);
    }
  }, 210);

  window.addEventListener('load', () => {
    setTimeout(() => {
      preloader.classList.add('is-done');
    }, 900);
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
   WORK ROWS: FLOATING PREVIEW CARD + ACCORDION EXPAND
   ========================================================= */
(function initWorkRows() {
  const preview = document.getElementById('work-preview');
  const sectorEl = document.getElementById('preview-sector');
  const titleEl = document.getElementById('preview-title');
  const descEl = document.getElementById('preview-desc');
  const tagsEl = document.getElementById('preview-tags');
  const rows = document.querySelectorAll('.work-row');

  let targetX = 0, targetY = 0, curX = 0, curY = 0;
  let active = false;

  document.addEventListener('mousemove', (e) => {
    targetX = e.clientX;
    targetY = e.clientY;
  }, { passive: true });

  function followPreview() {
    if (active && preview) {
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;
      preview.style.left = `${curX}px`;
      preview.style.top = `${curY}px`;
    }
    requestAnimationFrame(followPreview);
  }
  followPreview();

  rows.forEach((row) => {
    const trigger = row.querySelector('.work-row-trigger');

    row.addEventListener('mouseenter', () => {
      if (!preview) return;
      active = true;
      sectorEl.textContent = row.dataset.sector || '';
      titleEl.textContent = row.dataset.title || '';
      descEl.textContent = row.dataset.desc || '';
      tagsEl.innerHTML = '';
      (row.dataset.tags || '').split(',').filter(Boolean).forEach((t) => {
        const span = document.createElement('span');
        span.textContent = t.trim();
        tagsEl.appendChild(span);
      });
      preview.classList.add('is-active');
    });

    row.addEventListener('mouseleave', () => {
      active = false;
      if (preview) preview.classList.remove('is-active');
    });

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
  const EMAILJS_TEMPLATE_ID = 'YOUR_TEMPLATE_ID';
  const EMAILJS_PUBLIC_KEY = 'YOUR_PUBLIC_KEY';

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
