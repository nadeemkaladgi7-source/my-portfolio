(() => {
  'use strict';

  /* ==========================================================================
     1. VIDEO-STYLE SEQUENTIAL INTRO LIFECYCLE & MOBILE IMAGE FALLBACK
     ========================================================================== */
  const rootEl = document.documentElement;
  let introSettled = !rootEl.classList.contains('intro-anim');

  function finishIntro() {
    if (introSettled) return;
    introSettled = true;
    rootEl.classList.remove('intro-anim');
    rootEl.classList.add('intro-done');
  }

  if (!introSettled) {
    window.setTimeout(finishIntro, 4550);
    window.addEventListener('scroll', () => {
      if (window.scrollY > 60) finishIntro();
    }, { passive: true });
  }

  document.querySelectorAll('img[data-fallback]').forEach((img) => {
    img.addEventListener('error', () => {
      if (img.dataset.fallbackApplied) return;
      img.dataset.fallbackApplied = '1';
      if (img.dataset.fallback) {
        img.src = img.dataset.fallback;
      }
    });
  });

  /* ==========================================================================
     2. LIGHTWEIGHT 60FPS 3D STARFIELD & ORBITAL PROJECTION CANVAS
     ========================================================================== */
  const canvas = document.getElementById('bg-3d-canvas');
  const ctx = canvas ? canvas.getContext('2d', { alpha: true }) : null;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let stars = [];
  let pointerX = 0;
  let pointerY = 0;
  let smoothPX = 0;
  let smoothPY = 0;
  let animId = null;

  function init3DScene() {
    if (!canvas || !ctx) return;
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = width < 768 ? 42 : 84;
    stars = Array.from({ length: count }, () => ({
      x: (Math.random() - 0.5) * width * 1.6,
      y: (Math.random() - 0.5) * height * 1.6,
      z: Math.random() * 900 + 140,
      size: Math.random() * 1.7 + 0.6,
      alpha: Math.random() * 0.55 + 0.25
    }));
  }

  function render3DFrame(time) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    const isEditorial = document.documentElement.getAttribute('data-theme') === 'editorial';
    const isCrimson = document.documentElement.getAttribute('data-theme') === 'crimson';

    smoothPX += (pointerX - smoothPX) * 0.06;
    smoothPY += (pointerY - smoothPY) * 0.06;

    const cx = width * 0.5 + smoothPX * 24;
    const cy = height * 0.48 + smoothPY * 18;
    const fov = 560;

    const starColor = isEditorial ? '91, 33, 182' : isCrimson ? '251, 113, 133' : '196, 181, 253';
    const ringColor = isEditorial ? 'rgba(109, 40, 217, 0.14)' : isCrimson ? 'rgba(244, 63, 94, 0.18)' : 'rgba(56, 189, 248, 0.16)';

    // Draw 3D projected particles
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.z -= reducedMotion ? 0 : 0.42;
      if (s.z <= 80) s.z = 980;

      const scale = fov / s.z;
      const sx = cx + s.x * scale;
      const sy = cy + s.y * scale;
      if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) continue;

      const r = s.size * scale * 0.9;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.6, r), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${starColor}, ${Math.min(0.85, s.alpha * scale * 0.85)})`;
      ctx.fill();
    }

    // Draw subtle 3D tilted wireframe orbital ellipse
    const t = time * 0.00035;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(t) * 0.08 - 0.18);
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.min(width * 0.42, 460), Math.min(width * 0.15, 165), 0, 0, Math.PI * 2);
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 9]);
    ctx.stroke();
    ctx.restore();

    if (!reducedMotion) {
      animId = window.requestAnimationFrame(render3DFrame);
    }
  }

  init3DScene();
  if (!reducedMotion) {
    animId = window.requestAnimationFrame(render3DFrame);
  } else {
    render3DFrame(0);
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(init3DScene, 150);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && animId) {
      window.cancelAnimationFrame(animId);
      animId = null;
    } else if (!document.hidden && !animId && !reducedMotion) {
      animId = window.requestAnimationFrame(render3DFrame);
    }
  });

  /* ==========================================================================
     3. DESKTOP-ONLY CURSOR AURA, HERO PARALLAX & 3D TILT CARDS
     ========================================================================== */
  const supportsHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const cursorAura = document.getElementById('cursor-aura');
  const heroWatermark = document.getElementById('hero-watermark');

  if (supportsHover && !reducedMotion) {
    window.addEventListener('pointermove', (e) => {
      const nx = (e.clientX / window.innerWidth) - 0.5;
      const ny = (e.clientY / window.innerHeight) - 0.5;
      pointerX = nx;
      pointerY = ny;

      if (cursorAura) {
        cursorAura.style.opacity = '1';
        cursorAura.style.transform = `translate3d(${e.clientX - 170}px, ${e.clientY - 170}px, 0)`;
      }
      if (heroWatermark && introSettled && window.scrollY < window.innerHeight) {
        heroWatermark.style.transform = `translate3d(${nx * -22}px, ${-12 + ny * -14}px, 0)`;
      }
    }, { passive: true });

    document.querySelectorAll('.tilt-card').forEach((card) => {
      const intensity = Number(card.dataset.tiltIntensity || 6);
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(1000px) rotateX(${(-y * intensity).toFixed(2)}deg) rotateY(${(x * intensity).toFixed(2)}deg)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* ==========================================================================
     4. THEME ACCENT SWITCHER (Cosmic / Crimson / Editorial Light)
     ========================================================================== */
  const themeSwitch = document.getElementById('theme-switch');
  const themeLabel = document.getElementById('theme-label');
  const themes = [
    { id: 'cosmic', label: 'Cosmic' },
    { id: 'crimson', label: 'Crimson' },
    { id: 'editorial', label: 'Editorial' }
  ];
  let themeIndex = 0;

  if (themeSwitch) {
    themeSwitch.addEventListener('click', () => {
      themeIndex = (themeIndex + 1) % themes.length;
      const next = themes[themeIndex];
      document.documentElement.setAttribute('data-theme', next.id);
      if (themeLabel) themeLabel.textContent = next.label;
      showToast(`Theme switched to ${next.label}`);
    });
  }

  /* ==========================================================================
     5. TYPING ROLE ROTATOR
     ========================================================================== */
  const typedRoleEl = document.getElementById('typed-role');
  const roles = [
    'Full Stack Developer & AI Builder',
    'Interactive 3D WebGL Engineer',
    'BCA ’27 Software Intern Candidate',
    'PWA & Security Tooling Builder'
  ];
  let roleIdx = 0;
  let charIdx = roles[0].length;
  let deleting = true;

  function stepRoleTyping() {
    if (!typedRoleEl || reducedMotion) return;
    const current = roles[roleIdx];
    if (deleting) {
      charIdx--;
      typedRoleEl.textContent = current.slice(0, charIdx);
      if (charIdx <= 0) {
        deleting = false;
        roleIdx = (roleIdx + 1) % roles.length;
        window.setTimeout(stepRoleTyping, 320);
        return;
      }
      window.setTimeout(stepRoleTyping, 34);
    } else {
      charIdx++;
      typedRoleEl.textContent = current.slice(0, charIdx);
      if (charIdx >= current.length) {
        deleting = true;
        window.setTimeout(stepRoleTyping, 2400);
        return;
      }
      window.setTimeout(stepRoleTyping, 52);
    }
  }
  window.setTimeout(stepRoleTyping, 4800);

  /* ==========================================================================
     6. SCROLL REVEAL & PILL NAVBAR SCROLL-SPY
     ========================================================================== */
  const revealEls = document.querySelectorAll('.reveal-up');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  revealEls.forEach((el) => revealObserver.observe(el));

  const navPills = document.querySelectorAll('.nav-pill');
  const sections = Array.from(document.querySelectorAll('main > section[id]'));
  let spyTicking = false;

  function updateActiveNav() {
    spyTicking = false;
    const triggerY = window.innerHeight * 0.38;
    let currentId = sections[0]?.id || 'home';

    for (let i = 0; i < sections.length; i++) {
      const rect = sections[i].getBoundingClientRect();
      if (rect.top <= triggerY) {
        currentId = sections[i].id;
      }
    }

    if ((window.innerHeight + window.scrollY) >= document.documentElement.scrollHeight - 40) {
      currentId = sections[sections.length - 1]?.id || currentId;
    }

    navPills.forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.section === currentId);
    });
  }

  window.addEventListener('scroll', () => {
    if (!spyTicking) {
      spyTicking = true;
      window.requestAnimationFrame(updateActiveNav);
    }
  }, { passive: true });
  updateActiveNav();

  /* ==========================================================================
     7. PROJECT CATEGORY FILTERING
     ========================================================================== */
  const filterBtns = document.querySelectorAll('.filter-btn');
  const projectCards = document.querySelectorAll('.project-card');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });

      projectCards.forEach((card) => {
        const match = target === 'all' || card.dataset.category === target;
        card.classList.toggle('is-hidden', !match);
        if (match) card.classList.add('in-view');
      });
    });
  });

  /* ==========================================================================
     8. INTERACTIVE PHISHING HEURISTIC PREVIEW MODAL (Mirrors detector.py)
     ========================================================================== */
  const phishModal = document.getElementById('phish-modal');
  const openPhishBtn = document.getElementById('open-phish-demo');
  const closePhishBtn = document.getElementById('close-phish-modal');
  const phishInput = document.getElementById('phish-url-input');
  const runPhishBtn = document.getElementById('run-phish-scan');
  const phishResult = document.getElementById('phish-result');

  function runHeuristicScan(rawUrl) {
    let url = (rawUrl || '').trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) url = 'http://' + url;

    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      renderPhishOutput(100, 'Invalid', ['Invalid URL format']);
      return;
    }

    let score = 0;
    const flags = [];
    const domain = parsed.hostname;

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(domain)) {
      score += 50;
      flags.push('Critical: IP Address used instead of Domain Name (+50)');
    }
    if (url.length > 75) {
      score += 20;
      flags.push('Suspicious: Unusually long URL > 75 chars (+20)');
    }
    if (url.includes('@')) {
      score += 60;
      flags.push('Critical: "@" symbol obfuscation detected (+60)');
    }
    if ((domain.match(/-/g) || []).length > 2) {
      score += 20;
      flags.push('Suspicious: Multiple hyphens in domain (+20)');
    }
    if ((domain.match(/\./g) || []).length > 3) {
      score += 20;
      flags.push('Suspicious: Excessive subdomain nesting (+20)');
    }
    if (!url.startsWith('https://') && score > 0) {
      score += 10;
      flags.push('Info: Missing HTTPS encryption (+10)');
    }
    const keywords = ['login', 'verify', 'update', 'secure', 'account', 'banking', 'free'];
    const hit = keywords.find((k) => url.toLowerCase().includes(k));
    if (hit) {
      score += 15;
      flags.push(`Suspicious: Misleading credential keyword "${hit}" (+15)`);
    }

    score = Math.min(score, 100);
    const status = score >= 60 ? 'Phishing / High Risk' : score >= 25 ? 'Suspicious' : 'Safe';
    renderPhishOutput(score, status, flags.length ? flags : ['No malicious heuristic flags triggered.']);
  }

  function renderPhishOutput(score, status, flags) {
    if (!phishResult) return;
    const color = score >= 60 ? '#fb7185' : score >= 25 ? '#fbbf24' : '#4ade80';
    phishResult.innerHTML = '';

    const head = document.createElement('div');
    head.style.display = 'flex';
    head.style.justifyContent = 'space-between';
    head.style.fontWeight = '700';

    const statusSpan = document.createElement('span');
    statusSpan.style.color = color;
    statusSpan.textContent = `Status: ${status}`;

    const scoreSpan = document.createElement('span');
    scoreSpan.style.color = color;
    scoreSpan.textContent = `Risk Score: ${score}/100`;

    head.append(statusSpan, scoreSpan);

    const list = document.createElement('ul');
    flags.forEach((f) => {
      const li = document.createElement('li');
      li.textContent = f;
      list.appendChild(li);
    });

    phishResult.append(head, list);
  }

  if (openPhishBtn && phishModal) {
    openPhishBtn.addEventListener('click', () => {
      phishModal.hidden = false;
      if (phishInput) runHeuristicScan(phishInput.value);
    });
  }
  if (closePhishBtn && phishModal) {
    closePhishBtn.addEventListener('click', () => {
      phishModal.hidden = true;
    });
  }
  if (phishModal) {
    phishModal.addEventListener('click', (e) => {
      if (e.target === phishModal) phishModal.hidden = true;
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !phishModal.hidden) phishModal.hidden = true;
    });
  }
  if (runPhishBtn && phishInput) {
    runPhishBtn.addEventListener('click', () => runHeuristicScan(phishInput.value));
  }
  document.querySelectorAll('.preset-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (phishInput) {
        phishInput.value = chip.dataset.url || '';
        runHeuristicScan(phishInput.value);
      }
    });
  });

  /* ==========================================================================
     9. COPY TO CLIPBOARD & CONTACT FORM (Email + WhatsApp)
     ========================================================================== */
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        showToast(`Copied: ${text}`);
      } catch {
        showToast(text);
      }
    });
  });

  const contactForm = document.getElementById('contact-form');
  const whatsappBtn = document.getElementById('send-whatsapp-btn');

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('c-name').value.trim();
      const email = document.getElementById('c-email').value.trim();
      const msg = document.getElementById('c-msg').value.trim();
      const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
      const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\nMessage:\n${msg}`);
      window.location.href = `mailto:nadeemkaladgi7@gmail.com?subject=${subject}&body=${body}`;
      showToast('Opening your email app to send message!');
    });
  }

  if (whatsappBtn) {
    whatsappBtn.addEventListener('click', () => {
      const name = (document.getElementById('c-name').value || 'Recruiter / Visitor').trim();
      const msg = (document.getElementById('c-msg').value || 'Hi Nadeem, I saw your portfolio and would like to connect!').trim();
      const text = encodeURIComponent(`Hi Nadeem, I'm ${name}. ${msg}`);
      window.open(`https://wa.me/918050829879?text=${text}`, '_blank', 'noopener,noreferrer');
    });
  }

  let toastTimer = null;
  function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('show');
    }, 2600);
  }
})();
