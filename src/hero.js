(() => {
  'use strict';
  const cover = document.querySelector('#home .cover');
  const canvas = document.getElementById('hero-fx');
  const dock = document.getElementById('crew-dock');
  const tagLine = document.getElementById('crew-tagline');
  if (!cover || !canvas) return;

  const ctx = canvas.getContext('2d');
  const home = document.getElementById('home');
  const palette = [
    { color: '#f6c46d', glow: 'rgba(246,196,109,.28)', tip: 'Goldie · 金铃围巾 · 蓄力横扫送队友越过雪夜断桥' },
    { color: '#8edbd2', glow: 'rgba(142,219,210,.28)', tip: 'Bailey · 圣诞毛线帽 · 冰面高速滑铲与抓檐接应' },
    { color: '#ff8476', glow: 'rgba(255,132,118,.28)', tip: 'Boss · 驯鹿耳机 · 踩中第二拍发出八音雪浪' }
  ];
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0, height = 0, dpr = 1, raf = 0, last = 0, selected = 0;
  let pointerX = 0.68, pointerY = 0.42, activeHover = false;

  const farSnow = Array.from({ length: 46 }, (_, i) => ({
    x: ((i * 73) % 1000) / 1000,
    y: ((i * 197) % 1000) / 1000,
    r: 1.0 + (i % 3) * 0.55,
    speed: 0.055 + (i % 6) * 0.015,
    sway: 0.012 + (i % 4) * 0.004,
    phase: i * 0.71,
    alpha: 0.24 + (i % 4) * 0.08,
    hue: i % 5 === 0 ? '#d8f3f0' : '#f4f8fb'
  }));
  const nearSnow = Array.from({ length: 24 }, (_, i) => ({
    x: ((i * 131 + 41) % 1000) / 1000,
    y: ((i * 257 + 19) % 1000) / 1000,
    r: 1.9 + (i % 3) * 1.15,
    speed: 0.1 + (i % 5) * 0.025,
    sway: 0.022 + (i % 3) * 0.007,
    phase: i * 1.15,
    alpha: 0.34 + (i % 4) * 0.1,
    hue: i % 3 === 0 ? '#ffe5b0' : '#fff8ee'
  }));
  const stringLights = Array.from({ length: 10 }, (_, i) => ({
    x: 0.42 + i * 0.058,
    y: 0.08 + Math.sin(i * 0.7) * 0.045,
    r: 18 + (i % 3) * 7,
    phase: i * 0.9,
    hue: i % 4 === 0 ? '#ff8476' : i % 3 === 0 ? '#8edbd2' : '#f6c46d'
  }));
  const bursts = [];
  const ripples = [];

  function reduced() {
    return reduceQuery.matches || Boolean(window.RainSave?.data?.prefs?.reduced);
  }
  function resize() {
    const rect = cover.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  function spawnRipple(nx, ny, color) {
    ripples.push({ x: nx * width, y: ny * height, r: 4, max: 36 + Math.random() * 22, life: 0.78, maxLife: 0.78, color });
    if (ripples.length > 22) ripples.shift();
  }
  function triggerCatFx(idx, originX = 0.72, originY = 0.56) {
    selected = idx;
    const item = palette[idx] || palette[0];
    cover.style.setProperty('--hero-accent', item.color);
    cover.style.setProperty('--hero-glow', item.glow);
    if (tagLine) tagLine.textContent = item.tip;
    if (dock) {
      dock.querySelectorAll('[data-hero-cat]').forEach(btn => {
        const active = Number(btn.dataset.heroCat) === idx;
        btn.setAttribute('aria-pressed', String(active));
      });
    }
    if (!width || !height || reduced()) return;
    bursts.push({
      type: idx,
      x: originX * width,
      y: originY * height,
      life: 0.85,
      maxLife: 0.85,
      color: item.color
    });
    spawnRipple(originX, 0.88, item.color);
  }

  function renderFrame(now) {
    raf = 0;
    if (!home || home.hidden || document.hidden) return;
    if (!width || !height) resize();
    const dt = Math.min(0.05, Math.max(0.001, (now - (last || now)) / 1000));
    last = now;
    const isReduced = reduced();
    if (isReduced) { bursts.length = 0; ripples.length = 0; }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const t = now / 1000;
    // Warm golden Christmas canopy fairy lights
    for (const light of stringLights) {
      const lx = light.x * width, ly = light.y * height;
      const pulse = isReduced ? 0.58 : 0.45 + 0.55 * Math.sin(t * 1.8 + light.phase);
      const grad = ctx.createRadialGradient(lx, ly, 1, lx, ly, light.r);
      grad.addColorStop(0, light.hue);
      grad.addColorStop(1, 'transparent');
      ctx.globalAlpha = 0.14 * pulse;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, light.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dual-layer snowfall
    for (const layer of [farSnow, nearSnow]) {
      const isNear = layer === nearSnow;
      for (const f of layer) {
        if (!isReduced) {
          f.y += f.speed * dt;
          f.x += (-0.018 + Math.sin(t * 1.4 + f.phase) * f.sway) * dt;
          if (f.y > 0.96) {
            if (isNear && Math.random() < 0.16) spawnRipple(f.x, 0.86 + Math.random() * 0.09, f.hue);
            f.y = -0.04;
            f.x = Math.random() * 1.08;
          }
          if (f.x < -0.05) f.x += 1.08;
          else if (f.x > 1.05) f.x -= 1.08;
        }
        const fx = (f.x + (isReduced ? 0 : Math.sin(t + f.phase) * 0.004)) * width;
        const fy = f.y * height;
        ctx.globalAlpha = f.alpha * (activeHover ? 1.12 : 0.94);
        ctx.fillStyle = f.hue;
        ctx.beginPath();
        ctx.arc(fx, fy, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Soft snow ground ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      if (!isReduced) r.life -= dt;
      if (r.life <= 0) { ripples.splice(i, 1); continue; }
      const p = 1 - r.life / r.maxLife;
      const rad = r.r + p * r.max;
      ctx.globalAlpha = (1 - p) * 0.42;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, rad, rad * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Signature cat bursts
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      if (!isReduced) b.life -= dt;
      if (b.life <= 0) { bursts.splice(i, 1); continue; }
      const p = 1 - b.life / b.maxLife;
      const alpha = Math.max(0, 1 - p);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = b.color;
      if (b.type === 0) {
        for (let k = -1; k <= 1; k++) {
          ctx.lineWidth = (3.2 - Math.abs(k) * 0.8) * alpha;
          ctx.beginPath();
          ctx.arc(-20, k * 14, 48 + p * 85, -0.75, 0.55);
          ctx.stroke();
        }
      } else if (b.type === 1) {
        for (let k = -2; k <= 2; k++) {
          const sx = -90 + p * 180 + k * 14;
          ctx.lineWidth = 2.2 * alpha;
          ctx.beginPath();
          ctx.moveTo(sx - 55, k * 11);
          ctx.lineTo(sx + 35, k * 11);
          ctx.stroke();
        }
      } else {
        for (let k = 0; k < 3; k++) {
          const rp = Math.max(0, p - k * 0.12);
          if (rp <= 0) continue;
          ctx.lineWidth = 2.4 * (1 - rp);
          ctx.beginPath();
          ctx.ellipse(0, 0, 22 + rp * 155, 14 + rp * 95, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    if (!isReduced) raf = requestAnimationFrame(renderFrame);
  }

  function start() {
    resize();
    if (!raf && home && !home.hidden && !document.hidden) {
      last = 0;
      raf = requestAnimationFrame(renderFrame);
    }
  }

  cover.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const rect = cover.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerX = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    pointerY = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    activeHover = true;
    if (!reduced() && Math.random() < 0.14) {
      spawnRipple(pointerX, Math.max(0.74, pointerY), palette[selected].color);
    }
  });
  cover.addEventListener('pointerleave', () => {
    activeHover = false;
  });
  cover.addEventListener('pointerdown', event => {
    if (event.target.closest('button, a')) return;
    const rect = cover.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (event.clientX - rect.left) / rect.width;
    const ny = (event.clientY - rect.top) / rect.height;
    triggerCatFx(selected, nx, ny);
  });

  if (dock) {
    const pills = Array.from(dock.querySelectorAll('[data-hero-cat]'));
    pills.forEach(btn => {
      const idx = Number(btn.dataset.heroCat);
      btn.addEventListener('mouseenter', () => triggerCatFx(idx, [0.35, 0.56, 0.78][idx], 0.52));
      btn.addEventListener('click', () => {
        window.RainSound?.wake?.();
        window.RainSound?.play?.(['swipe', 'slide', 'pulse'][idx]);
        triggerCatFx(idx, [0.35, 0.56, 0.78][idx], 0.52);
      });
      btn.addEventListener('keydown', e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : pills.length - 1)) % pills.length;
        const target = pills[nextIdx];
        if (target) {
          target.focus();
          triggerCatFx(nextIdx, [0.35, 0.56, 0.78][nextIdx], 0.52);
        }
      });
    });
  }

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  window.addEventListener('mee-yao:home-refresh', start);
  triggerCatFx(0);
  if (reduced()) cover.classList.add('is-entered');
  else requestAnimationFrame(() => cover.classList.add('is-entered'));
  start();
})();
