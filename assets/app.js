/* ============================================================
   STAXSS — 手写脚本，无依赖
   1. 开机动画   2. 粒子背景   3. 终端   4. 命令面板
   5. 滚动入场   6. 卡片光斑   7. 彩蛋
   ============================================================ */
(() => {
  'use strict';

  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* ---------------- 1. 开机动画 ---------------- */
  const boot = $('#boot');
  const bootLog = $('#bootLog');
  const bootSkip = $('#bootSkip');
  const BOOT_LINES = [
    ['ok', '初始化渲染引擎'],
    ['ok', '校准粒子场 128 nodes'],
    ['ok', '挂载终端 /dev/tty0'],
    ['ok', '建立连接 github.com/staxss2008'],
    ['hi', '欢迎回来，staxss']
  ];
  let bootTimers = [];
  const finishBoot = () => {
    bootTimers.forEach(clearTimeout); bootTimers = [];
    boot.classList.add('done');
    document.body.classList.remove('booting');
  };
  const runBoot = () => {
    if (reduce) { bootLog.textContent = BOOT_LINES.map(([, t]) => '[  ok  ] ' + t).join('\n'); setTimeout(finishBoot, 300); return; }
    BOOT_LINES.forEach(([cls, text], i) => {
      bootTimers.push(setTimeout(() => {
        const line = document.createElement('div');
        line.className = cls;
        line.textContent = '[  ' + (cls === 'hi' ? '♥' : 'ok') + '  ] ' + text;
        bootLog.appendChild(line);
        if (i === BOOT_LINES.length - 1) bootTimers.push(setTimeout(finishBoot, 520));
      }, 300 + i * 360));
    });
  };
  bootSkip.addEventListener('click', finishBoot);
  document.addEventListener('keydown', function skip(e) {
    if (boot.classList.contains('done')) return;
    if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') finishBoot();
  });
  boot.addEventListener('click', (e) => { if (e.target === boot) finishBoot(); });
  runBoot();

  /* ---------------- 2. 粒子背景 ---------------- */
  const canvas = $('#field');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, dots = [], raf = 0, phase = 0;
  const mouse = { x: -999, y: -999 };

  function sizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildDots();
  }

  function buildDots() {
    const count = Math.max(38, Math.min(120, Math.round(W * H / 16000)));
    dots = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - .5) * .22,
      vy: (Math.random() - .5) * .22,
      r: Math.random() * 1.5 + .5
    }));
  }

  // 透视地平线：横线由远及近，竖线向消失点收拢
  function drawGrid() {
    const horizon = H * 0.66;
    const cx = W / 2;

    const glow = ctx.createRadialGradient(cx, horizon, 0, cx, horizon, Math.max(W, 420) * .52);
    glow.addColorStop(0, 'rgba(53,224,255,.11)');
    glow.addColorStop(1, 'rgba(53,224,255,0)');
    ctx.save();
    ctx.translate(cx, horizon); ctx.scale(1, .42); ctx.translate(-cx, -horizon);
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, horizon, Math.max(W, 420) * .52, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    const rows = 20;
    for (let i = 0; i < rows; i++) {
      const f = (i + phase) / rows;
      if (f <= 0) continue;
      const y = horizon + Math.pow(f, 2.6) * (H - horizon);
      const a = Math.min(.20, .015 + f * .20);
      ctx.strokeStyle = 'rgba(53,224,255,' + a.toFixed(3) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    const vg = ctx.createLinearGradient(0, horizon, 0, H);
    vg.addColorStop(0, 'rgba(53,224,255,0)');
    vg.addColorStop(.55, 'rgba(53,224,255,.07)');
    vg.addColorStop(1, 'rgba(53,224,255,.17)');
    ctx.strokeStyle = vg;
    ctx.lineWidth = 1;
    const spacing = W / 7;
    for (let k = -12; k <= 12; k++) {
      ctx.beginPath();
      ctx.moveTo(cx, horizon);
      ctx.lineTo(cx + k * spacing, H);
      ctx.stroke();
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    drawGrid();
    phase = (phase + .0022) % 1;
    const linkDist = W < 700 ? 96 : 132;

    for (const d of dots) {
      d.x += d.vx; d.y += d.vy;
      if (d.x < -20) d.x = W + 20; if (d.x > W + 20) d.x = -20;
      if (d.y < -20) d.y = H + 20; if (d.y > H + 20) d.y = -20;

      const dx = d.x - mouse.x, dy = d.y - mouse.y;
      const md = Math.hypot(dx, dy);
      if (md < 120 && md > 0) { d.x += (dx / md) * .5; d.y += (dy / md) * .5; }

      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(120,205,235,.55)';
      ctx.fill();
    }

    for (let i = 0; i < dots.length; i++) {
      for (let j = i + 1; j < dots.length; j++) {
        const a = dots[i], b = dots[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < linkDist) {
          const o = (1 - dist / linkDist) * .14;
          ctx.strokeStyle = 'rgba(53,224,255,' + o.toFixed(3) + ')';
          ctx.lineWidth = .7;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    raf = requestAnimationFrame(draw);
  }

  function paintStatic() {
    drawGrid();
    for (const d of dots) {
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(120,205,235,.4)'; ctx.fill();
    }
  }

  sizeCanvas();
  if (!reduce) draw(); else paintStatic();

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      sizeCanvas();
      if (reduce) paintStatic();
      else { cancelAnimationFrame(raf); draw(); }
    }, 180);
  });

  window.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (!isFine) return;
    const glow = $('#cursorGlow');
    glow.style.opacity = '.9';
    glow.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
  }, { passive: true });

  window.addEventListener('pointerleave', () => { const g = $('#cursorGlow'); if (g) g.style.opacity = '0'; });

  /* ---------------- 3. 时钟 ---------------- */
  const clock = $('#clock');
  const pad = (n) => String(n).padStart(2, '0');
  const tick = () => {
    const d = new Date();
    clock.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  };
  tick(); setInterval(tick, 1000);

  /* ---------------- 4. 首屏打字：角色轮播 ---------------- */
  const roleEl = $('#roleText');
  const ROLES = ['硬件折腾者', '车辆数字化', '脚本自动化', 'Hackintosh 玩家', '报表建模工'];
  let ri = 0, ci = 0, deleting = false;
  function typeRole() {
    const word = ROLES[ri];
    if (reduce) { roleEl.textContent = word; return; }
    ci += deleting ? -1 : 1;
    roleEl.textContent = word.slice(0, ci);
    let delay = deleting ? 55 : 110;
    if (!deleting && ci === word.length) { deleting = true; delay = 1900; }
    else if (deleting && ci === 0) { deleting = false; ri = (ri + 1) % ROLES.length; delay = 320; }
    setTimeout(typeRole, delay);
  }
  typeRole();

  /* ---------------- 5. 终端 ---------------- */
  const termBody = $('#termBody');
  const termForm = $('#termForm');
  const termCmd = $('#termCmd');

  const print = (text, cls = 'out') => {
    String(text).split('\n').forEach((line) => {
      const el = document.createElement('div');
      el.className = 'term-line ' + cls;
      el.textContent = line;
      termBody.appendChild(el);
    });
    termBody.scrollTop = termBody.scrollHeight;
  };
  const printCommand = (text) => {
    const el = document.createElement('div');
    el.className = 'term-line cmd';
    el.textContent = text;
    termBody.appendChild(el);
    termBody.scrollTop = termBody.scrollHeight;
  };

  const go = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

  const COMMANDS = {
    help: () => [
      ['可用命令：', 'dim'],
      ['  whoami     怎么介绍我自己', 'out'],
      ['  skills     技能清单', 'out'],
      ['  projects   项目列表', 'out'],
      ['  contact    联系方式', 'out'],
      ['  goto 名称  跳到区块（about / work / skills / path / contact）', 'out'],
      ['  date / ls / clear / matrix', 'out']
    ],
    whoami: () => [[
      '白天管一批车，晚上拆机箱。\n喜欢把重复的动作换成一行脚本，把表格里手算的东西换成公式。\n目前身份：车辆管理员 / 脚本爱好者 / 硬件折腾者。', 'out']],
    about: () => COMMANDS.whoami(),
    skills: () => [[
      '硬件调试 88 · JavaScript 85 · Python 80\nExcel/数据 78 · PowerShell 75 · 系统/驱动 70', 'hi']],
    projects: () => [[
      '01 远景小助手（油猴脚本）\n02 车队台账与预算模型\n03 黑苹果 EFI 调校\n04 本地资源索引站\n05 桌面美化实验\n06 派车登记系统（开发中）\n07 邮箱快捷登录扩展（上架审核中）', 'out']],
    contact: () => [['GitHub: github.com/staxss2008\n有问题直接开 issue，比发邮件快。', 'hi']],
    ls: () => [['about  work  skills  path  contact  assets/', 'out']],
    date: () => [[new Date().toLocaleString('zh-CN', { hour12: false }), 'out']],
    clear: () => { termBody.innerHTML = ''; return []; },
    matrix: () => { rain(); return [['∎ 数据流已开启', 'hi']]; },
    sudo: () => [['对不起，这里没有 root，只有后悔。', 'err']],
    'rm -rf /': () => [['这个不行。上次这么干的人现在还在重装系统。', 'err']],
    exit: () => [['关不掉的，兄弟。', 'dim']]
  };

  const runCommand = (raw) => {
    const cmd = raw.trim();
    if (!cmd) return;
    printCommand(cmd);
    const [head, ...rest] = cmd.split(/\s+/);
    const key = head.toLowerCase();

    if (key === 'goto' && rest[0] && document.getElementById(rest[0])) {
      go(rest[0]); print('→ 正在前往 #' + rest[0], 'hi'); return;
    }
    const handler = COMMANDS[key] || (COMMANDS[cmd.toLowerCase()] ? COMMANDS[cmd.toLowerCase()] : null);
    if (handler) {
      const out = handler();
      out.forEach(([text, cls]) => print(text, cls));
      return;
    }
    // 前缀容错
    if (key === 'sudo') { print('对不起，这里没有 root，只有后悔。', 'err'); return; }
    print('command not found: ' + cmd + '　输入 help 看看有什么', 'err');
  };

  // 命令历史
  const history = []; let hi = -1;
  termCmd.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') {
      if (history.length) { hi = Math.min(hi + 1, history.length - 1); termCmd.value = history[history.length - 1 - hi] || ''; }
      e.preventDefault();
    }
    if (e.key === 'ArrowDown') {
      if (hi >= 0) { hi--; termCmd.value = hi < 0 ? '' : history[history.length - 1 - hi]; }
      e.preventDefault();
    }
  });

  termForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = termCmd.value;
    termCmd.value = '';
    hi = -1;
    if (v.trim()) history.push(v.trim());
    runCommand(v);
  });

  $('#termClear').addEventListener('click', () => { termBody.innerHTML = ''; termCmd.focus(); });
  $('#focusTerm').addEventListener('click', () => {
    const t = $('#terminal');
    t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    setTimeout(() => termCmd.focus(), reduce ? 0 : 420);
  });

  // 开场白
  const INITIAL = [
    ['whoami', 'cmd'],
    ['车辆管理员 / 脚本爱好者 / 硬件折腾者', 'out'],
    ['ls', 'cmd'],
    ['about  work  skills  path  contact', 'out'],
    ['输入 help 看全部命令，↑↓ 翻历史。', 'dim']
  ];
  let li = 0;
  const typeInitial = () => {
    if (li >= INITIAL.length) { termCmd.focus({ preventScroll: true }); return; }
    const [text, cls] = INITIAL[li++];
    if (cls === 'cmd') printCommand(text); else print(text, cls);
    setTimeout(typeInitial, reduce ? 0 : 420);
  };
  setTimeout(typeInitial, reduce ? 0 : 900);

  /* ---------------- 6. 命令面板 ---------------- */
  const palette = $('#palette');
  const pInput = $('#paletteInput');
  const pList = $('#paletteList');
  const ACTIONS = [
    { label: '关于我', k: '01', run: () => go('about') },
    { label: '项目', k: '02', run: () => go('work') },
    { label: '技能', k: '03', run: () => go('skills') },
    { label: '时间线', k: '04', run: () => go('path') },
    { label: '联系', k: '05', run: () => go('contact') },
    { label: 'GitHub 主页', k: '↗', run: () => window.open('https://github.com/staxss2008', '_blank', 'noopener') },
    { label: '打开数据流（彩蛋）', k: '∎', run: () => rain() }
  ];
  let pActive = 0, pFiltered = ACTIONS;

  function renderPalette() {
    const q = pInput.value.trim().toLowerCase();
    pFiltered = ACTIONS.filter((a) => a.label.toLowerCase().includes(q));
    pActive = Math.min(pActive, Math.max(0, pFiltered.length - 1));
    pList.innerHTML = '';
    pFiltered.forEach((a, i) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(i === pActive));
      li.innerHTML = '<span></span><span class="k"></span>';
      li.firstChild.textContent = a.label;
      li.lastChild.textContent = a.k;
      li.addEventListener('click', () => { closePalette(); a.run(); });
      pList.appendChild(li);
    });
  }
  function openPalette() {
    palette.hidden = false; pInput.value = ''; pActive = 0; renderPalette(); pInput.focus();
  }
  function closePalette() { palette.hidden = true; }

  $('#paletteBtn').addEventListener('click', openPalette);
  palette.addEventListener('click', (e) => { if (e.target === palette) closePalette(); });
  pInput.addEventListener('input', () => { pActive = 0; renderPalette(); });
  pInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePalette();
    if (e.key === 'ArrowDown') { e.preventDefault(); pActive = Math.min(pActive + 1, pFiltered.length - 1); renderPalette(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); pActive = Math.max(pActive - 1, 0); renderPalette(); }
    if (e.key === 'Enter') { const a = pFiltered[pActive]; if (a) { closePalette(); a.run(); } }
  });
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette.hidden ? openPalette() : closePalette(); }
    if (e.key === 'Escape' && !palette.hidden) closePalette();
  });

  /* ---------------- 7. 滚动：进度 / 导航 / 入场 ---------------- */
  const nav = $('#nav');
  const bar = $('#progressBar');
  const links = $$('.nav-links a');

  const onScroll = () => {
    const top = window.scrollY;
    const h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (h > 0 ? (top / h) * 100 : 0) + '%';
    nav.classList.toggle('stuck', top > 24);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      if (en.target.classList.contains('bars')) {
        $$('.fill', en.target).forEach((f) => { f.style.width = f.dataset.value + '%'; });
      }
      io.unobserve(en.target);
    });
  }, { threshold: .18, rootMargin: '0px 0px -60px 0px' });

  $$('.section, .card, .bento-card').forEach((el) => { el.classList.add('reveal'); io.observe(el); });
  const barsBox = $('.bars');
  if (barsBox) { barsBox.classList.add('reveal'); io.observe(barsBox); }

  // 导航高亮
  const sections = ['about', 'work', 'skills', 'path'].map((id) => document.getElementById(id)).filter(Boolean);
  const navIo = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { threshold: .2, rootMargin: '-30% 0px -55% 0px' });
  sections.forEach((s) => navIo.observe(s));

  /* ---------------- 8. 卡片光斑与倾斜 ---------------- */
  if (isFine && !reduce) {
    $$('.card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        card.style.setProperty('--mx', x + 'px');
        card.style.setProperty('--my', y + 'px');
        const rx = (y / r.height - .5) * -4;
        const ry = (x / r.width - .5) * 4;
        card.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-4px)';
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }

  /* ---------------- 9. 彩蛋：数据流 ---------------- */
  let rainCanvas = null, rainRaf = 0, rainStop = 0;
  function rain() {
    if (rainCanvas) return;
    rainCanvas = document.createElement('canvas');
    rainCanvas.className = 'rain';
    document.body.appendChild(rainCanvas);
    const rctx = rainCanvas.getContext('2d');
    const cols = Math.floor(window.innerWidth / 16);
    let drops = Array.from({ length: cols }, () => Math.random() * -60);
    const glyphs = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789STAXSS<>/\\[]{}#$%'.split('');

    const resize = () => { rainCanvas.width = window.innerWidth; rainCanvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);

    const frame = () => {
      rctx.fillStyle = 'rgba(3,6,10,.12)';
      rctx.fillRect(0, 0, rainCanvas.width, rainCanvas.height);
      rctx.font = '15px monospace';
      drops.forEach((y, i) => {
        const ch = glyphs[(Math.random() * glyphs.length) | 0];
        const bright = Math.random() > .93;
        rctx.fillStyle = bright ? 'rgba(190,255,240,.95)' : 'rgba(53,224,255,.55)';
        rctx.fillText(ch, i * 16, y * 16);
        if (y * 16 > rainCanvas.height && Math.random() > .975) drops[i] = 0;
        drops[i] += .55 + Math.random() * .5;
      });
      rainRaf = requestAnimationFrame(frame);
    };
    requestAnimationFrame(() => rainCanvas.classList.add('on'));
    frame();
    rainStop = setTimeout(() => {
      cancelAnimationFrame(rainRaf);
      rainCanvas.classList.remove('on');
      setTimeout(() => { rainCanvas.remove(); rainCanvas = null; }, 450);
    }, 5200);
  }

  // 科纳米指令
  const KONAMI = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  let kpos = 0;
  document.addEventListener('keydown', (e) => {
    if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === KONAMI[kpos]) {
      kpos++;
      if (kpos === KONAMI.length) { kpos = 0; rain(); }
    } else {
      kpos = key === KONAMI[0] ? 1 : 0;
    }
  });

  // 年份
  const foot = $('.foot span');
  if (foot) foot.textContent = foot.textContent.replace('2026', String(new Date().getFullYear()));
})();