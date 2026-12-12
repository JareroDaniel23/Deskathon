// Pitchar: pasos del creador → /api/jobs → progreso en vivo → guion y voz → video vertical.
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ICON = {
    director: '<path d="M4 7h16v12H4zM4 7l3-4h10l3 4M9 12h6"/>',
    repo: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
    landing: '<path d="M3 5h18v14H3zM3 9h18M7 7h.01"/>',
    guion: '<path d="M5 4h10l4 4v12H5zM9 12h6M9 16h6"/>',
    voz: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3ZM19 10v2a7 7 0 0 1-14 0v-2M12 19v3M8 22h8"/>',
    animador: '<path d="M4 6h16v12H4zM10 9l5 3-5 3z"/>',
    revisor: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/>',
    sonido: '<path d="M11 5 6 9H2v6h4l5 4V5ZM15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    render: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
  const TEAM = [
    {type: 'landing', label: 'Explora tu página', idle: 'Lee qué promete y toma tus colores, tipografía y botones.'},
    {type: 'repo', label: 'Entiende tu producto', idle: 'Saca qué problema resuelve y qué ofrece.'},
    {type: 'guion', label: 'Escribe la historia', idle: 'Arma gancho, desarrollo, giro y cierre.'},
    {type: 'voz', label: 'Escribe la voz', idle: 'Prepara las frases para narrar con ritmo.'},
    {type: 'animador', label: 'Anima las escenas', idle: 'Da movimiento y ritmo visual a tu producto.'},
    {type: 'revisor', label: 'Revisa cuadro por cuadro', idle: 'Verifica que todo se lea y se entienda.'},
    {type: 'sonido', label: 'Pone el sonido', idle: 'Añade efectos de audio en cada corte.'},
    {type: 'render', label: 'Prepara tu video', idle: 'Exporta el archivo final en formato vertical.'},
  ];
  const CAPTION = {
    sample: '',
    first: 'Así empezaría tu video.',
    fprev: '',
    wait: 'Tu video tomará forma aquí, paso a paso.',
    capture: 'Explorando tu página: de aquí salen las tomas reales.',
    palette: 'Tus colores reales, detectados automáticamente.',
    story: 'La historia, escena por escena.',
    sheet: 'El especialista revisa cada cuadro antes de entregar.',
    final: 'Tu video vertical está listo para reproducir o descargar.',
  };

  let step = 1, images = [], es = null, pollTimer = 0, jobId = null, startedAt = 0, clockTimer = null, lastStatus = null, lastArtifacts = {};
  let inviteRequired = true;

  // ---------- estado inicial del estudio ----------
  fetch('/api/health').then((r) => r.json()).then((h) => {
    if (h?.mock) $('#modePill').hidden = false;
    if (h && h.invite_required === false) {
      inviteRequired = false;
      $('#inviteCode').required = false;
      $('#inviteGroup').hidden = true;
    }
  }).catch(() => {});

  // ---------- errores accesibles ----------
  const linkError = (el, shown) => {
    const errorId = el?.dataset?.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };
  const clearFieldError = (el) => {
    if (!el) return;
    el.setAttribute('aria-invalid', 'false');
    linkError(el, false);
    const errEl = el.dataset?.error ? document.getElementById(el.dataset.error) : null;
    if (errEl) errEl.textContent = '';
  };

  // ---------- formulario por pasos ----------
  const setView = (view) => { document.body.dataset.view = view; setRail(); };
  function setHome() {
    const home = step === 1 && !product && document.body.dataset.view === 'brief';
    document.body.classList.toggle('home', home);
    $$('#wall video').forEach((v) => { if (home && !reduce) v.play().catch(() => {}); else v.pause(); });
  }
  function go(n) {
    step = n; document.body.dataset.step = n; setRail(n);
    $$('.step').forEach((f) => { f.hidden = +f.dataset.step !== n; });
    if (n === 2) formatPreview($('input[name="format"]:checked').value);
    if (n === 1) { if (product) showCover(); else demoReel(); }
    setHome();
    const field = n === 1 ? $('#repo') : n === 2 ? $('input[name="format"]:checked') : $('#prompt');
    if (field) setTimeout(() => field.focus({preventScroll: true}), 60);
  }
  $('#form').addEventListener('click', (e) => {
    if (e.target.closest('[data-next]')) next();
    if (e.target.closest('[data-back]')) go(step - 1);
  });
  $('#form').addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && step < 3) { e.preventDefault(); next(); }
  });
  $('#form').addEventListener('input', (e) => {
    if (e.target.matches('input, textarea')) clearFieldError(e.target);
    $('#formMsg').textContent = '';
  });
  $('#inviteCode').addEventListener('blur', () => {
    const el = $('#inviteCode');
    el.value = el.value.trim().toUpperCase();
  });
  const parseGithubRepo = (raw) => {
    const s = String(raw ?? '').trim();
    const m = s.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,38})?)\/([A-Za-z0-9._-]+?)(?:\.git)?\/?$/i);
    if (!m) return null;
    const [, owner, repo] = m;
    if (owner.endsWith('-') || owner.includes('--') || repo === '.' || repo === '..') return null;
    return {owner, repo, url: `https://github.com/${owner}/${repo}`};
  };
  function next() {
    clearErrors();
    if (step === 1) {
      const raw = $('#repo').value.trim();
      if (!raw) return fieldError('repo_url', 'Pega el enlace de tu repositorio en GitHub para seguir.');
      const parsed = parseGithubRepo(raw);
      if (!parsed) return fieldError('repo_url', 'Ingresa un enlace válido de GitHub, como https://github.com/usuario/tu-app');
      $('#repo').value = parsed.url;
    }
    go(step + 1);
  }
  $('[data-example]').addEventListener('click', () => {
    $('#repo').value = 'https://github.com/JustCarlos30/ya-cayo';
    $('#landing').value = 'd2etpf7qe6whnq.cloudfront.net';
    clearFieldError($('#repo'));
    lookup(true);
  });
  $$('.chips').forEach((box) => box.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const t = document.getElementById(box.dataset.target);
    t.value = t.value.trim() ? `${t.value.trim()}. ${b.textContent}` : b.textContent;
    t.focus();
  }));

  // Vista previa instantánea al pegar el enlace
  let lookTimer = 0, lookSeq = 0, product = null;
  const clean = (u) => (u || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  function lookup(now = false) {
    clearTimeout(lookTimer);
    const parsed = parseGithubRepo($('#repo').value);
    if (!parsed) {
      if (product) { product = null; $('#product').hidden = true; $('#try').hidden = false; demoReel(); setHome(); }
      return;
    }
    const repo = parsed.url;
    lookTimer = setTimeout(async () => {
      const seq = ++lookSeq;
      $('#repoSpin').classList.add('on'); clearErrors();
      const q = new URLSearchParams({repo});
      if ($('#landing').value.trim()) q.set('landing', $('#landing').value.trim());
      const res = await fetch(`/api/preview?${q}`).catch(() => null);
      if (seq !== lookSeq) return;
      $('#repoSpin').classList.remove('on');
      const body = res ? await res.json().catch(() => ({})) : {};
      if (!res || !res.ok) { $('#product').hidden = true; product = null; return fieldError('repo_url', body.error?.message || 'No pude leer ese repositorio.'); }
      product = body; showProduct(body); setHome();
    }, now ? 0 : 450);
  }
  function showProduct(p) {
    $('#pAvatar').src = p.avatar || ''; $('#pAvatar').hidden = !p.avatar;
    const name = p.landing?.title?.split(/\s[|·–—-]\s/)[0].trim() || p.name;
    const desc = p.landing?.description || p.description || 'Tu proyecto no tiene descripción corta; el equipo la toma del documento principal.';
    $('#pName').textContent = name;
    $('#pDesc').textContent = desc;
    const page = p.landing?.url || p.homepage;
    $('#pageText').textContent = page ? clean(page) : 'Sin página web: solo con tu repositorio';
    $('#product').hidden = false; $('#try').hidden = true;
    const first = $('#pFirst');
    const img = p.landing?.image;
    const line = desc.split(/(?<=[.!?:])\s/)[0].replace(/[:.]$/, '');
    const short = line.length > 70 ? line.slice(0, line.lastIndexOf(' ', 68)) + '…' : line;
    const words = (s) => s.split(' ').map((w, i) => `<span style="--i:${i}"><i>${esc(w)}</i></span>`).join(' ');
    const brand = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(p.landing?.theme_color || '') ? p.landing.theme_color : '#141418';
    first.style.setProperty('--brand', brand);
    // Si el color de la marca es claro y no hay imagen que lo oscurezca, el texto va oscuro para que se lea.
    const hex = brand.length === 4 ? brand.slice(1).replace(/./g, '$&$&') : brand.slice(1, 7);
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    first.classList.toggle('on-light', !img && 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4);
    first.innerHTML = `${img ? `<div class="cv-bg" style="background-image:url('${esc(img)}')"></div><img class="cv-shot" src="${esc(img)}" alt="Portada de ${esc(name)}">` : `${p.avatar ? `<img class="cv-avatar" src="${esc(p.avatar)}" alt="">` : ''}`}
      <div class="cv-text"><strong>${words(name)}</strong><p>${words(short)}</p></div>`;
    if (step === 1) showCover();
  }
  function showCover() {
    const f = $('#pFirst'); f.innerHTML = f.innerHTML;
    show('first');
    $('#caption').textContent = `Así empezaría el video de ${$('#pName').textContent}.`;
  }
  const normalizeRepoInput = () => {
    const parsed = parseGithubRepo($('#repo').value);
    if (parsed) $('#repo').value = parsed.url;
  };
  $('#repo').addEventListener('input', () => lookup());
  $('#repo').addEventListener('paste', () => setTimeout(() => { normalizeRepoInput(); lookup(true); }, 0));
  $('#repo').addEventListener('blur', normalizeRepoInput);
  $('#pagePill').addEventListener('click', () => { const open = $('#pageEdit').hidden; $('#pageEdit').hidden = !open; $('#pagePill').setAttribute('aria-expanded', String(open)); $('#pagePill').textContent = open ? 'Listo' : 'Cambiar'; if (open) $('#landing').focus(); });
  $('#landing').addEventListener('change', () => lookup(true));

  const FORMAT_CAPTION = {
    auto: 'El director lee tu proyecto y elige la mejor historia.',
    dia: 'Una persona con un problema real; tu producto le cambia el día.',
    codigo: 'Tu idea técnica se transforma en tu interfaz real.',
    publico: 'Desde tu primera versión hasta el lanzamiento de hoy.',
  };
  // Productos de ejemplo: repos públicos reales, hechos por el estudio con voz.
  const DEMOS = [
    {fmt: 'dia', name: 'Excalidraw', repo: 'excalidraw/excalidraw', slug: 'excalidraw', video: '/mock/demos/excalidraw.mp4', poster: '/mock/demos/excalidraw.jpg', desc: 'Pizarrón virtual con trazo a mano, colaborativo y cifrado de extremo a extremo.',
      ui: ['Lienzo infinito', 'En tiempo real'], history: {commits: 4203, days: 2536, first_date: '2020-01-02', first_message: 'Initial commit'},
      theme: {bg: '#ffffff', surface: '#f1f0ff', text: '#1e1e1e', muted: '#5c5c66', accent: '#6965db', on: '#ffffff'}},
    {fmt: 'codigo', name: 'Bun', repo: 'oven-sh/bun', slug: 'bun', video: '/mock/demos/bun.mp4', poster: '/mock/demos/bun.jpg', desc: 'Entorno, gestor de paquetes y pruebas para JavaScript en un solo binario.',
      ui: ['bun install · 0,21 s', 'bun test · 0,23 s'], history: {commits: 19104, days: 2065, first_date: '2021-04-17', first_message: 'woot'},
      theme: {bg: '#0b0b0c', surface: '#1a1a1d', text: '#f6f6f6', muted: '#a1a1aa', accent: '#ff2d92', on: '#0b0b0c'}},
    {fmt: 'publico', name: 'Hono', repo: 'honojs/hono', slug: 'hono', video: '/mock/demos/hono.mp4', poster: '/mock/demos/hono.jpg', desc: 'Marco web sobre estándares modernos: el mismo proyecto corre en cualquier entorno.',
      ui: ['391 personas', 'v5.0.1'], history: {commits: 3047, days: 1824, first_date: '2021-12-14', first_message: 'Initial commit'},
      theme: {bg: '#1c1c1e', surface: '#2a2a2d', text: '#f5f5f5', muted: '#a3a3a3', accent: '#e36002', on: '#ffffff'}},
  ];
  const fakeUI = (d) => `<div class="fake-ui"><b>${esc(d.name)}</b><i>${esc(d.ui[0])}</i><span>${esc(d.ui[1])}</span></div>`;
  function previewData(demo) {
    if (demo) return {...demo, cover: fakeUI(demo)};
    const p = product;
    const name = $('#pName').textContent || p.name;
    return {name, repo: p.repo, slug: (p.name || 'app').replace(/[^\w]/g, ''), history: p.history, theme: null,
      desc: p.landing?.description || p.description || 'Hace por ti lo que hoy haces a mano.',
      cover: p.landing?.image ? `<img src="${esc(p.landing.image)}" alt="">` : `<b class="fp-name">${esc(name)}</b>`};
  }
  const FORMAT_NAME = {dia: 'Un día con tu producto', codigo: 'Del código al producto', publico: 'Hecho en público'};
  let demoIdx = 0, demoList = [];
  function playDemos(list) {
    demoList = list; demoIdx = 0;
    playDemo();
  }
  function playDemo() {
    const d = demoList[demoIdx % demoList.length];
    const v = $('#sample');
    v.loop = demoList.length === 1;
    if (v.getAttribute('src') !== d.video) { v.poster = d.poster; v.src = d.video; } else v.currentTime = 0;
    show('sample');
    const mine = product && ($('#pName').textContent || product.name);
    $('#caption').textContent = mine
      ? `Ejemplo: ${d.name} · ${FORMAT_NAME[d.fmt]}. El de ${mine} usará su página y sus colores.`
      : `${d.name}, hecho por el estudio · ${FORMAT_NAME[d.fmt]}`;
  }
  $('#sample').addEventListener('ended', () => { if (demoList.length > 1) { demoIdx++; playDemo(); } });
  function formatPreview(fmt, demo = !product ? (DEMOS.find((x) => x.fmt === fmt) || DEMOS[0]) : null) {
    if (demo) { playDemos(fmt === 'auto' ? DEMOS : [demo]); return; }
    const d = previewData(demo);
    const first = d.desc.split(/(?<=[.!?])\s/)[0];
    const short = first.length > 90 ? first.slice(0, first.lastIndexOf(' ', 88)) + '…' : first;
    const h = d.history;
    const html = {
      dia: `<div class="fp-world">
          <section><time>9:00</time><strong>Otro día con todo a mano.</strong></section>
          <section><time>13:40</time><p class="bubble">${esc(short)}</p></section>
          <section><time>19:00</time>${d.cover}<strong>${esc(d.name)}</strong></section>
        </div>`,
      codigo: `<div class="fp-code">
          <pre><i>// ${esc(d.name)}</i>
<i>iniciar("${esc(d.slug)}")</i>
<i class="hl">publicar.ahora()</i></pre>
          <div class="fp-ui">${d.cover}<strong>${esc(d.name)}</strong></div>
        </div>`,
      publico: `<div class="fp-pub">
          <section class="first"><time>${esc(h?.first_date || 'Día 1')}</time><code>${esc(h?.first_message || 'Primera versión')}</code></section>
          <section class="count"><span style="--to:${h?.commits || 100}"></span><small>avances${h ? ` en ${h.days} días` : ''}</small></section>
          <section class="line"><i></i><i></i><i></i><i></i></section>
          <section class="today"><small>Hoy</small><strong>Lo lanzamos.</strong>${d.cover}</section>
        </div>`,
      auto: `<div class="fp-auto"><i>Un día con tu producto</i><i>Del código al producto</i><i>Hecho en público</i><strong>El director elige al leer tu proyecto.</strong></div>`,
    }[fmt];
    const layer = $('#pFormat');
    layer.innerHTML = html;
    layer.dataset.format = fmt;
    layer.removeAttribute('style');
    if (d.theme) Object.entries({'--bg': d.theme.bg, '--surface': d.theme.surface, '--surface-2': d.theme.surface, '--text': d.theme.text, '--muted': d.theme.muted, '--accent': d.theme.accent, '--on-accent': d.theme.on, '--border': d.theme.surface}).forEach(([k, v]) => layer.style.setProperty(k, v));
    show('fprev');
    $('#caption').textContent = FORMAT_CAPTION[fmt];
  }
  function demoReel() { playDemos(DEMOS); }
  $$('input[name="format"]').forEach((r) => r.addEventListener('change', () => formatPreview(r.value)));

  // ---------- capturas ----------
  const drop = $('#drop'), fileInput = $('#images');
  const addFiles = async (files) => {
    for (const f of [...files]) {
      if (images.length >= 8) break;
      const isVideo = /^video\/(mp4|webm|quicktime)$/.test(f.type);
      if (!isVideo && !/^image\/(png|jpeg|webp)$/.test(f.type)) continue;
      if (isVideo && images.filter((x) => x.data.startsWith('data:video')).length >= 2) { fieldError(null, 'Puedes subir hasta 2 videos de tu app.'); continue; }
      if (isVideo ? f.size > 30 * 1024 * 1024 : f.size > 4 * 1024 * 1024) { fieldError(null, `«${f.name}» pesa más de ${isVideo ? 30 : 4} MB.`); continue; }
      const data = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); });
      images.push({name: f.name, data});
    }
    renderThumbs();
  };
  const renderThumbs = () => {
    $('#shotsCount').textContent = images.length ? `(${images.length})` : '';
    $('#thumbs').innerHTML = images.map((img, i) => `<figure>${img.data.startsWith('data:video') ? `<video src="${img.data}" muted playsinline loop autoplay aria-label="${esc(img.name)}"></video>` : `<img src="${img.data}" alt="${esc(img.name)}">`}<button type="button" data-i="${i}" aria-label="Quitar ${esc(img.name)}">×</button></figure>`).join('');
  };
  $('#thumbs').addEventListener('click', (e) => { const i = e.target.dataset?.i; if (i !== undefined) { images.splice(+i, 1); renderThumbs(); } });
  fileInput.addEventListener('change', () => { addFiles(fileInput.files); fileInput.value = ''; });
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => addFiles(e.dataTransfer.files));

  // ---------- envío ----------
  const clearErrors = () => {
    $$('.err').forEach((e) => { e.textContent = ''; });
    $$('#form input, #form textarea').forEach((el) => { el.setAttribute('aria-invalid', 'false'); linkError(el, false); });
    $('#formMsg').textContent = '';
  };
  function fieldError(field, msg) {
    const el = field && $(`.err[data-for="${field}"]`);
    if (!el) { $('#formMsg').textContent = msg; return; }
    if ((field === 'repo_url' || field === 'landing_url') && step !== 1) go(1);
    else if ((field === 'invite_code' || field === 'prompt') && step !== 3) go(3);
    if (field === 'landing_url') { $('#pageEdit').hidden = false; $('#pagePill').setAttribute('aria-expanded', 'true'); }
    el.textContent = msg;
    const input = el.previousElementSibling?.querySelector('input, textarea') || (field === 'prompt' ? $('#prompt') : null);
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      linkError(input, true);
      setTimeout(() => input.focus(), 60);
    }
    const announcer = $('#srAnnouncer');
    if (announcer) announcer.textContent = msg;
  }
  const setBusy = (on) => { $('#submit').disabled = on; $('#submit').classList.toggle('busy', on); $('#submit').setAttribute('aria-busy', String(on)); $('#submit .cta-text').textContent = on ? 'Armando tu equipo…' : 'Crear mi guion'; };
  const RAIL = {1: 'Tu proyecto', 2: 'La historia', 3: 'Detalles', 5: 'Tu guion', 6: 'Tu video'};
  let railAt = 1;
  const setRail = (now = railAt) => {
    railAt = now;
    const done = document.body.dataset.view === 'done';
    const brief = document.body.dataset.view === 'brief';
    $$('#rail li').forEach((li, i) => {
      const k = +li.dataset.step;
      const past = k < now || done;
      li.classList.toggle('now', k === now && !done);
      li.classList.toggle('past', past);
      // Solo se puede volver a pasos anteriores mientras se arma el pedido.
      li.querySelector('button').disabled = !(brief && k < now);
      li.querySelector('button').setAttribute('aria-label', `Paso ${i + 1}: ${RAIL[k]}${past ? ', completado' : k === now ? ', actual' : ''}`);
      if (k === now && !done) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
    });
    const idx = Object.keys(RAIL).map(Number).indexOf(now);
    $('#railNow').textContent = done ? 'Listo · Tu video' : `Paso ${idx + 1} de 5 · ${RAIL[now]}`;
  };
  $('#rail').addEventListener('click', (e) => {
    const b = e.target.closest('[data-goto]');
    if (b && !b.disabled) { clearErrors(); go(+b.dataset.goto); }
  });

  $('#form').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();
    const rawRepo = $('#repo').value.trim();
    if (!rawRepo) return fieldError('repo_url', 'Pega el enlace de tu repositorio en GitHub para empezar.');
    const parsedRepo = parseGithubRepo(rawRepo);
    if (!parsedRepo) return fieldError('repo_url', 'Ingresa un enlace válido de GitHub, como https://github.com/usuario/tu-app');
    $('#repo').value = parsedRepo.url;
    const inviteCode = $('#inviteCode').value.trim().toUpperCase();
    $('#inviteCode').value = inviteCode;
    if (inviteRequired && !inviteCode) return fieldError('invite_code', 'Ingresa tu código de invitación para crear el video.');
    setBusy(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          repo_url: parsedRepo.url,
          landing_url: $('#landing').value.trim() || undefined,
          prompt: $('#prompt').value.trim() || undefined,
          format: $('input[name="format"]:checked')?.value || 'auto',
          invite_code: inviteCode || undefined,
          images,
        }),
      });
      const body = await res.json().catch(() => ({}));
      setBusy(false);
      if (!res.ok) return fieldError(body.error?.field, body.error?.message || 'No pude crear tu video. Intenta de nuevo.');
      follow(body.job_id);
    } catch {
      setBusy(false); fieldError(null, 'No hay conexión con el estudio. Revisa tu internet e intenta de nuevo.');
    }
  });

  // ---------- progreso en vivo ----------
  const stopUpdates = () => { es?.close(); es = null; clearInterval(pollTimer); pollTimer = 0; };
  function startPolling(id) {
    if (pollTimer) return;
    pollTimer = setInterval(async () => {
      try {
        const r = await fetch(`/api/jobs/${id}`);
        if (!r.ok) return;
        const snap = await r.json();
        render(snap);
        if (['awaiting_approval', 'succeeded', 'failed'].includes(snap.status)) stopUpdates();
      } catch { /* reintenta en el siguiente ciclo */ }
    }, 1500);
  }
  function follow(id) {
    jobId = id; lastStatus = null;
    try { localStorage.setItem('dk-job', id); } catch { /* sin almacenamiento */ }
    history.replaceState(null, '', `#${id}`);
    stopUpdates();
    $('#form').hidden = true; $('#done').hidden = true; $('#script').hidden = true; $('#prod').hidden = false;
    setView('prod');
    show(['sample', 'fprev', 'first'].includes($('#phone').dataset.show) ? 'wait' : $('#phone').dataset.show);
    es = new EventSource(`/api/jobs/${id}/events`);
    es.onmessage = (ev) => render(JSON.parse(ev.data));
    es.addEventListener('done', () => stopUpdates());
    es.addEventListener('error', (ev) => {
      if (ev.data) { stopUpdates(); return; }
      if (!['awaiting_approval', 'succeeded', 'failed'].includes(lastStatus)) startPolling(id);
    });
  }

  function render(s) {
    if (s.status === 'running' && lastStatus !== 'running') { startedAt = Date.now() - (s.metrics?.elapsed_ms || 0); tickClock(); }
    if (lastStatus && s.status !== lastStatus && ['awaiting_approval', 'succeeded', 'failed'].includes(s.status)) alertUser(s.status);
    lastStatus = s.status;
    lastArtifacts = s.artifacts || {};
    setRail(s.phase === 'produce' ? 6 : 5);
    if (s.status === 'awaiting_approval') { stopUpdates(); stopClock(); renderPhone(s.artifacts || {}); return showScript(s); }
    const pct = Math.round((s.progress || 0) * 100);
    $('#bar').style.width = pct + '%';
    $('.meter')?.setAttribute('aria-valuenow', String(pct));
    $('#phasePill').textContent = s.status === 'failed' ? 'Se detuvo' : s.phase === 'produce' ? 'Fase 2 de 2 · Produciendo tu video' : 'Fase 1 de 2 · Creando el guion';

    const running = TEAM.filter((t) => s.agents.some((a) => a.type === t.type && a.status === 'running')).map((t) => t.label);
    $('#statusTitle').textContent =
      s.status === 'failed' ? 'No se pudo terminar el video' :
      running.length ? running.map((l, i) => (i ? l[0].toLowerCase() + l.slice(1) : l)).join(' y ') : s.phase === 'plan' ? (s.agents.length ? 'El director arma tu guion' : 'Preparando tu proyecto') : 'El director prepara el siguiente paso';
    $('#statusSub').textContent = s.status === 'failed' ? (s.error?.message || 'Algo salió mal.') : s.phase === 'plan' ? 'Tu guion estará listo en unos instantes para que lo apruebes.' : 'Tu video vertical se está animando y renderizando.';

    $('#timeline').innerHTML = TEAM.map((t) => {
      const runs = s.agents.filter((a) => a.type === t.type);
      const live = runs.filter((x) => x.status === 'running');
      const a = live[live.length - 1] ?? runs[runs.length - 1];
      const st = a ? a.status : 'pending';
      const current = a?.tools?.filter((x) => x.status === 'running').pop()?.title;
      const text = !a ? t.idle : st === 'done' ? (a.summary || 'Terminó su parte.') : (current || a.msg || 'Empezando…');
      return `<li class="${st}"><span class="node">${st === 'done' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>' : svg(t.type)}</span>
        <div><strong>${t.label}${live.length > 1 ? `<span class="lap">${live.length} a la vez</span>` : ''}</strong><span class="now-text">${esc(text)}</span>${st !== 'pending' && a?.card?.length ? `<ul class="card">${a.card.map((c) => `<li class="${c.ok ? 'ok' : 'no'}"><span class="sr-only">${c.ok ? 'Cumple:' : 'Pendiente:'} </span>${esc(c.text)}</li>`).join('')}</ul>` : ''}</div>
        <time>${a?.ms ? fmt(a.ms) : st === 'running' ? fmt(Date.now() - startedAt - (a.started_ms || 0)) : ''}</time></li>`;
    }).join('');

    const last = s.log.filter((l) => l.stage === 'main' || !l.agent).pop();
    $('#director').innerHTML = `<b>Director</b><span>${esc(last ? last.msg : 'Leyendo lo que pediste.')}</span>`;
    document.body.classList.toggle('failed', s.status === 'failed');

    renderPhone(s.artifacts || {});
    if (s.status === 'succeeded' && s.result) { stopUpdates(); showResult(s); if (!s.result.youtube_url) waitExtras(s.job_id || jobId); }
    if (s.status === 'failed') { stopUpdates(); stopClock(); }
  }

  // ---------- el teléfono ----------
  function show(what) {
    if (what !== 'game') game.stop();
    $('#phone').dataset.show = what;
    $('#caption').textContent = CAPTION[what] ?? '';
    const sample = $('#sample');
    if (what === 'sample' && !reduce) sample.play().catch(() => {}); else sample.pause();
  }
  function renderPhone(a) {
    if (a.capture_url && $('#pCapture').getAttribute('src') !== a.capture_url) $('#pCapture').src = a.capture_url;
    if (a.sheet_url && $('#pSheet').getAttribute('src') !== a.sheet_url) $('#pSheet').src = a.sheet_url;
    const pal = (a.palette || []).map((c, i) => `<div style="--i:${i};background:${esc(c.value)};color:${contrast(c.value)}"><span>${esc(NAMES[c.name] || c.name)}</span><code>${esc(c.value)}</code></div>`).join('');
    if ($('#pPalette').dataset.html !== pal) { $('#pPalette').innerHTML = pal; $('#pPalette').dataset.html = pal; $('#pPalette').style.setProperty('--n', a.palette?.length || 5); }
    const story = (a.scenes || []).map((x, i) => `<li style="--i:${i}"><div><strong>${esc(x.headline)}</strong>${x.beat ? `<small>${esc(x.beat)}</small>` : ''}</div></li>`).join('');
    if ($('#pStory').dataset.html !== story) { $('#pStory').innerHTML = story; $('#pStory').dataset.html = story; }
    if (document.body.dataset.view === 'script') return;
    const what = a.sheet_url ? 'sheet' : a.scenes?.length ? 'story' : a.palette?.length ? 'palette' : a.capture_url ? 'capture' : 'wait';
    if (!['final', 'game', what].includes($('#phone').dataset.show)) show(what);
  }
  const NAMES = {bg: 'Fondo', surface: 'Superficie', text: 'Texto', muted: 'Texto suave', accent: 'Acento', border: 'Bordes'};
  const contrast = (hex) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex); if (!m) return '#f5f5f2';
    const n = parseInt(m[1], 16), l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return l > 0.6 ? '#09090b' : '#f5f5f2';
  };

  // La versión para YouTube se arma unos segundos después del video vertical.
  let extrasTimer = 0;
  function waitExtras(id) {
    clearInterval(extrasTimer); let tries = 0;
    extrasTimer = setInterval(async () => {
      if (++tries > 60 || id !== jobId) return clearInterval(extrasTimer);
      try { const s = await (await fetch(`/api/jobs/${id}`)).json(); if (s.result?.youtube_url) { clearInterval(extrasTimer); showResult(s); } } catch { /* reintenta */ }
    }, 3000);
  }
  function showResult(s) {
    stopClock();
    const v = $('#video');
    const src = `${s.result.video_url}?v=${s.metrics?.elapsed_ms || Date.now()}#t=0.5`;
    if (v.dataset.src !== src) { v.src = src; v.dataset.src = src; }
    show('final');
    $('#download').href = s.result.download_url;
    $('#extras').innerHTML = s.result.youtube_url
      ? `Para YouTube: <a href="${s.result.youtube_url}?download=1" download>video 16:9 con subtítulos</a> · <a href="${s.result.srt_url}" download>subtítulos (.srt)</a>`
      : 'Preparando la versión para YouTube con subtítulos…';
    $('#resultMeta').textContent = `Vertical ${s.result.width}×${s.result.height}${s.result.duration_s ? `, ${s.result.duration_s} s` : ''}. Tu equipo lo creó en ${fmt(s.metrics.elapsed_ms)}.`;
    $('#prod').hidden = true; $('#done').hidden = false;
    setView('done');
    if (!reduce) v.play().catch(() => {});
  }

  // ---------- tu guion ----------
  const range = (sc) => (sc.from != null && sc.dur != null ? `${(+sc.from).toFixed(1)}–${(+sc.from + +sc.dur).toFixed(1)} s` : '');
  function showScript(s) {
    const a = s.artifacts || {};
    $('#prod').hidden = true; $('#done').hidden = true; $('#script').hidden = false;
    setView('script');
    $('#idea').textContent = a.idea || 'Así va a contar tu producto el video. Edita cualquier frase antes de animar.';
    const key = JSON.stringify(a.scenes);
    if ($('#scenes').dataset.key !== key) {
      $('#scenes').dataset.key = key;
      $('#scenes').innerHTML = (a.scenes || []).map((sc, i) => `<li data-id="${esc(sc.id)}" data-orig="${esc(sc.headline)}" data-orig-vo="${esc(sc.vo || '')}" data-beat="${esc(sc.beat || '')}"><span class="when"><b>Escena ${i + 1}</b><span>${range(sc)}</span></span><div class="fields"><label class="f-vo"><span>Voz en off</span><textarea rows="2" maxlength="300" aria-label="Lo que dice el narrador en la escena ${i + 1}">${esc(sc.vo || '')}</textarea></label><label class="f-txt"><span>Texto en pantalla</span><input type="text" maxlength="140" value="${esc(sc.headline)}" placeholder="Sin texto" aria-label="Texto en pantalla de la escena ${i + 1}"></label></div></li>`).join('');
    }
    const lang = a.lang || 'es';
    $('#langAsk').hidden = !(a.repo_lang && a.repo_lang !== 'es') && lang === 'es';
    $$('#langAsk [data-lang]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.lang === lang)));
    $('#langQ').textContent = a.repo_lang === 'en' ? 'Tu proyecto está en inglés. ¿En qué idioma hacemos el video?' : '¿En qué idioma hacemos el video?';
    loadVoices();
    $('#approveErr').textContent = s.error?.code === 'voice_failed' ? s.error.message : '';
    syncStory();
    show('story');
    $('#caption').textContent = 'Edita cualquier frase: aquí ves cómo queda la historia.';
    setApprove(false);
  }
  function setApprove(busy, text = 'Animar mi video') {
    const b = $('#approve'); b.disabled = busy; b.classList.toggle('busy', busy); b.setAttribute('aria-busy', String(busy));
    $('#approve .cta-text').textContent = busy ? text : 'Animar mi video';
  }
  const editedScenes = () => $$('#scenes li').map((li) => ({id: li.dataset.id, headline: li.querySelector('input').value.trim(), vo: li.querySelector('textarea').value.trim(), beat: li.dataset.beat}));
  function syncStory() {
    $('#pStory').innerHTML = editedScenes().map((x, i) => `<li style="--i:${i}"><div><strong>${esc(x.headline || x.vo)}</strong>${x.headline && x.vo ? `<small>${esc(x.vo)}</small>` : ''}</div></li>`).join('');
    $('#pStory').dataset.html = '';
  }
  $('#scenes').addEventListener('input', (e) => {
    const li = e.target.closest('li'); if (!li) return;
    li.classList.toggle('edited', li.querySelector('input').value.trim() !== li.dataset.orig || li.querySelector('textarea').value.trim() !== li.dataset.origVo);
    syncStory();
  });

  // ---------- idioma y voz ----------
  $('#langAsk').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-lang]'); if (!b || b.getAttribute('aria-checked') === 'true') return;
    $$('#langAsk [data-lang]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    const res = await fetch(`/api/jobs/${jobId}/lang`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({lang: b.dataset.lang})}).catch(() => null);
    const body = await res?.json().catch(() => ({}));
    if (!res?.ok) { $('#approveErr').textContent = body?.error?.message || 'No pude cambiar el idioma.'; return; }
    follow(jobId);
  });
  let voices = null, voiceId = null;
  const player = new Audio();
  async function loadVoices() {
    if (voices) return;
    const r = await fetch('/api/voices').then((x) => x.json()).catch(() => ({enabled: false, voices: []}));
    voices = r.enabled ? r.voices : [];
    $('#voiceBox').hidden = !voices.length;
    if (!voices.length) return;
    voiceId = voices[0].voice_id;
    const row = (v) => `<li><label class="voice"><input type="radio" name="voice" value="${esc(v.voice_id)}" ${v.voice_id === voiceId ? 'checked' : ''}><span class="v-name">${esc(v.name)}</span><span class="v-desc">${esc(v.description || '')}</span></label>${v.preview_url ? `<button type="button" class="v-play" data-src="${esc(v.preview_url)}" aria-label="Escuchar a ${esc(v.name)}">Escuchar</button>` : ''}</li>`;
    $('#voices').innerHTML = voices.slice(0, 12).map(row).join('') + `<li><label class="voice"><input type="radio" name="voice" value=""><span class="v-name">Sin voz</span><span class="v-desc">Solo imagen, texto y efectos</span></label></li>`;
  }
  $('#voices').addEventListener('change', (e) => { if (e.target.name === 'voice') voiceId = e.target.value || null; });
  $('#voices').addEventListener('click', (e) => {
    const b = e.target.closest('.v-play'); if (!b) return;
    const playing = b.classList.contains('on');
    $$('#voices .v-play').forEach((x) => { x.classList.remove('on'); x.textContent = 'Escuchar'; });
    player.pause();
    if (playing) return;
    player.src = b.dataset.src; player.play().catch(() => {});
    b.classList.add('on'); b.textContent = 'Detener';
    player.onended = () => { b.classList.remove('on'); b.textContent = 'Escuchar'; };
  });
  $('#rescript').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#rescriptMsg').value.trim();
    $('#rescriptErr').textContent = '';
    if (!msg) { $('#rescriptErr').textContent = 'Elige un cambio o escríbelo.'; return; }
    const res = await fetch(`/api/jobs/${jobId}/script`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({message: msg})}).catch(() => null);
    const body = await res?.json().catch(() => ({}));
    if (!res?.ok) { $('#rescriptErr').textContent = body?.error?.message || 'No pude pedir el cambio.'; return; }
    $('#rescriptMsg').value = '';
    follow(jobId);
  });
  $('#approve').addEventListener('click', async () => {
    $('#approveErr').textContent = '';
    setApprove(true, voiceId ? 'Grabando la voz…' : 'Llamando al animador…');
    player.pause();
    const res = await fetch(`/api/jobs/${jobId}/approve`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({scenes: editedScenes(), voice_id: voiceId})}).catch(() => null);
    const body = await res?.json().catch(() => ({}));
    if (!res?.ok) {
      // Si este mismo video ya se aprobó (doble clic u otra pestaña), no es un error: se sigue su avance.
      if (res?.status === 409) {
        const cur = await fetch(`/api/jobs/${jobId}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
        if (cur && ['running', 'succeeded'].includes(cur.status) && cur.phase === 'produce') return follow(jobId);
      }
      setApprove(false); $('#approveErr').textContent = body?.error?.message || 'No pude empezar a animar.'; return;
    }
    follow(jobId);
  });

  // ---------- cambios ----------
  $('#revise').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#reviseMsg').value.trim();
    $('#reviseMsgErr').textContent = '';
    if (!msg) { $('#reviseMsgErr').textContent = 'Elige un cambio o escríbelo.'; return; }
    const res = await fetch(`/api/jobs/${jobId}/revise`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({message: msg})}).catch(() => null);
    const body = await res?.json().catch(() => ({}));
    if (!res?.ok) { $('#reviseMsgErr').textContent = body?.error?.message || 'No pude pedir el cambio.'; return; }
    $('#reviseMsg').value = '';
    $('#video').pause();
    follow(jobId);
  });

  $('#again').addEventListener('click', () => {
    stopUpdates(); jobId = null; history.replaceState(null, '', location.pathname);
    $('#done').hidden = true; $('#prod').hidden = true; $('#script').hidden = true; $('#form').hidden = false;
    $('#video').pause(); $('#form').reset(); $('#inviteCode').value = ''; images = []; renderThumbs(); stopClock(); clearErrors();
    product = null; $('#product').hidden = true; $('#try').hidden = false;
    setView('brief'); go(1);
  });

  // ---------- avisos ----------
  const ALERT = {
    awaiting_approval: ['Tu guion está listo', 'Revísalo y elige una voz para animarlo.'],
    succeeded: ['Tu video está listo', 'Míralo y descárgalo.'],
    failed: ['No se pudo terminar', 'Entra para ver qué pasó.'],
  };
  let notifyOn = false, flashTimer = null;
  const baseTitle = document.title;
  $('#notify').addEventListener('click', async () => {
    notifyOn = !notifyOn;
    if (notifyOn && 'Notification' in window && Notification.permission === 'default') await Notification.requestPermission().catch(() => {});
    const native = 'Notification' in window && Notification.permission === 'granted';
    $('#notify').setAttribute('aria-pressed', String(notifyOn));
    $('#notify').textContent = !notifyOn ? 'Avísame cuando esté listo' : native ? 'Te avisamos aunque cambies de pestaña' : 'Te avisamos con sonido en esta pestaña';
    if (notifyOn) chime();
  });
  function alertUser(status) {
    const [title, body] = ALERT[status];
    if (notifyOn) chime();
    if (notifyOn && document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      const n = new Notification(title, {body, tag: jobId || 'pitchar'});
      n.onclick = () => { window.focus(); n.close(); };
    }
    if (document.hidden) {
      clearInterval(flashTimer);
      let on = false;
      flashTimer = setInterval(() => { document.title = (on = !on) ? `● ${title}` : baseTitle; }, 1000);
    }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { clearInterval(flashTimer); document.title = baseTitle; } });
  function chime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [660, 880].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = f; o.type = 'sine';
        g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.16);
        g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.16 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.16 + 0.35);
        o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + i * 0.16); o.stop(ctx.currentTime + i * 0.16 + 0.4);
      });
    } catch { /* sin audio */ }
  }

  // ---------- minijuego ----------
  const game = (() => {
    const cv = $('#gameCanvas'), ctx = cv.getContext('2d');
    const POWERS = {
      magnet: {icon: '🧲', label: 'Imán', ms: 7000},
      shield: {icon: '🛡️', label: 'Escudo', ms: 0},
      wide: {icon: '↔', label: 'Barra ancha', ms: 8000},
      slow: {icon: '⏳', label: 'Cámara lenta', ms: 6000},
    };
    let raf = 0, items = [], fx = [], score = 0, best = 0, lives = 3, combo = 0, level = 1, caught = 0;
    let x = 0.5, tx = 0.5, last = 0, spawn = 0, t0 = 0, active = {}, shield = false, banner = null, colors = null, name = '', running = false;
    try { best = +localStorage.getItem('dk-best') || 0; } catch { /* sin almacenamiento */ }
    const pick = (n, fb) => lastArtifacts.palette?.find((c) => c.name === n)?.value || fb;
    const d = () => devicePixelRatio || 1;
    function size() { const r = cv.getBoundingClientRect(); cv.width = r.width * d(); cv.height = r.height * d(); }
    function start() {
      colors = {bg: pick('bg', '#09090b'), fg: pick('text', '#f5f5f2'), good: pick('accent', '#c8f135'), bad: '#ff6b57', gold: '#ffd23f', power: '#7cc4ff'};
      $('#game').style.setProperty('--g-bg', colors.bg); $('#game').style.setProperty('--g-fg', colors.fg);
      name = (lastArtifacts.scenes?.find((x) => x.beat === 'Giro')?.headline || $('#repo').value.split('/').pop() || 'Tu app').slice(0, 16);
      items = []; fx = []; score = 0; lives = 3; combo = 0; level = 1; caught = 0; active = {}; shield = false; spawn = 0.4;
      x = tx = 0.5; t0 = last = performance.now(); banner = {text: '¡Atrapa los pagos!', until: t0 + 1600};
      $('#gameScore').textContent = '0'; $('#gameOver').hidden = true;
      document.body.classList.add('gaming');
      requestAnimationFrame(() => { size(); running = true; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); });
    }
    function stop() { running = false; cancelAnimationFrame(raf); document.body.classList.remove('gaming'); }
    const on = (k, t) => active[k] && active[k] > t;
    function spawnItem(t) {
      const r = Math.random();
      const kind = r < 0.06 ? 'gold' : r < 0.14 ? 'power' : r < 0.14 + Math.min(0.42, 0.22 + level * 0.03) ? 'bad' : 'good';
      const power = kind === 'power' ? Object.keys(POWERS)[Math.floor(Math.random() * 4)] : null;
      items.push({x: 0.08 + Math.random() * 0.84, y: -0.04, kind, power, r: kind === 'gold' ? 20 : 16, wob: Math.random() * 6, born: t});
    }
    function pop(text, px, py, color) { fx.push({text, x: px, y: py, color, born: performance.now()}); }
    function loop(t) {
      if (!running) return;
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      const D = d(), W = cv.width, H = cv.height;
      level = 1 + Math.floor(caught / 12);
      const slow = on('slow', t) ? 0.5 : 1;
      const speed = (0.26 + level * 0.045) * slow;
      const barW = W * (on('wide', t) ? 0.6 : 0.38), barH = 30 * D, barY = H - 70 * D;
      x += (tx - x) * Math.min(1, dt * 18);
      spawn -= dt * slow;
      if (spawn <= 0) { spawnItem(t); spawn = Math.max(0.28, 0.9 - level * 0.07); }

      ctx.fillStyle = colors.bg; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 0.06; ctx.fillStyle = colors.fg;
      for (let k = 1; k < 4; k++) ctx.fillRect((W / 4) * k, 0, D, H);
      ctx.globalAlpha = 1;

      for (const it of items) {
        it.y += speed * dt * (it.kind === 'bad' ? 1.12 : 1);
        if (on('magnet', t) && (it.kind === 'good' || it.kind === 'gold')) it.x += (x - it.x) * Math.min(1, dt * 3.2);
        const px = (it.x + Math.sin((t - it.born) / 400 + it.wob) * (it.kind === 'power' ? 0.015 : 0)) * W, py = it.y * H, r = it.r * D;
        const hit = py + r >= barY && py - r <= barY + barH && Math.abs(px - x * W) <= barW / 2 + r * 0.6;
        if (hit) { it.dead = true; collect(it, px, barY, t); continue; }
        if (py - r > H) { it.dead = true; if (it.kind === 'good' || it.kind === 'gold') combo = 0; continue; }
        drawItem(it, px, py, r, t);
      }
      items = items.filter((i) => !i.dead);

      const bx = x * W - barW / 2;
      if (shield) { ctx.strokeStyle = colors.power; ctx.lineWidth = 3 * D; ctx.beginPath(); ctx.roundRect(bx - 6 * D, barY - 6 * D, barW + 12 * D, barH + 12 * D, barH); ctx.stroke(); }
      if (on('magnet', t)) { ctx.globalAlpha = 0.15 + 0.1 * Math.sin(t / 120); ctx.fillStyle = colors.good; ctx.beginPath(); ctx.arc(x * W, barY, W * 0.32, Math.PI, 0); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.fillStyle = colors.fg; ctx.beginPath(); ctx.roundRect(bx, barY, barW, barH, barH / 2); ctx.fill();
      ctx.fillStyle = colors.bg; ctx.font = `700 ${13 * D}px "Bricolage Grotesque", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(name, x * W, barY + barH / 2 + 1);

      for (let k = 0; k < 3; k++) { ctx.globalAlpha = k < lives ? 1 : 0.18; ctx.fillStyle = colors.good; ctx.beginPath(); ctx.arc(W - (22 + k * 18) * D, 74 * D, 5 * D, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.textAlign = 'left'; ctx.fillStyle = colors.fg; ctx.font = `600 ${12 * D}px "Geist Sans", sans-serif`;
      ctx.fillText(`Nivel ${level}${combo >= 3 ? `  ·  combo x${mult()}` : ''}`, 18 * D, 74 * D);
      let row = 0;
      for (const [k, until] of Object.entries(active)) {
        if (until <= t) continue;
        const left = (until - t) / POWERS[k].ms;
        ctx.globalAlpha = 0.9; ctx.fillText(`${POWERS[k].icon} ${POWERS[k].label}`, 18 * D, (98 + row * 20) * D);
        ctx.fillStyle = colors.power; ctx.fillRect(18 * D, (106 + row * 20) * D, 90 * D * left, 2 * D); ctx.fillStyle = colors.fg;
        row++;
      }
      ctx.globalAlpha = 1;

      fx = fx.filter((f) => t - f.born < 900);
      for (const f of fx) { const k = (t - f.born) / 900; ctx.globalAlpha = 1 - k; ctx.fillStyle = f.color; ctx.font = `800 ${18 * D}px "Bricolage Grotesque", sans-serif`; ctx.textAlign = 'center'; ctx.fillText(f.text, f.x, f.y - k * 60 * D); }
      ctx.globalAlpha = 1;
      if (banner && t < banner.until) { ctx.fillStyle = colors.fg; ctx.font = `800 ${24 * D}px "Bricolage Grotesque", sans-serif`; ctx.textAlign = 'center'; ctx.fillText(banner.text, W / 2, H * 0.4); }

      if (lives > 0) raf = requestAnimationFrame(loop); else over();
    }
    const mult = () => (combo >= 15 ? 4 : combo >= 8 ? 3 : combo >= 3 ? 2 : 1);
    function collect(it, px, py, t) {
      if (it.kind === 'bad') {
        combo = 0;
        if (shield) { shield = false; pop('¡Bloqueado!', px, py, colors.power); return; }
        lives--; pop('−1', px, py, colors.bad); navigator.vibrate?.(60); return;
      }
      if (it.kind === 'power') {
        if (it.power === 'shield') shield = true; else active[it.power] = t + POWERS[it.power].ms;
        pop(POWERS[it.power].label, px, py, colors.power); return;
      }
      combo++; caught++;
      const pts = (it.kind === 'gold' ? 5 : 1) * mult();
      score += pts; $('#gameScore').textContent = score;
      pop(it.kind === 'gold' ? `¡Ya cayó! +${pts}` : `+${pts}`, px, py, it.kind === 'gold' ? colors.gold : colors.good);
      if (caught % 12 === 0) banner = {text: `Nivel ${1 + caught / 12}`, until: t + 1200};
    }
    function drawItem(it, px, py, r, t) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (it.kind === 'power') {
        ctx.fillStyle = colors.power; ctx.beginPath(); ctx.roundRect(px - r, py - r, r * 2, r * 2, r * 0.45); ctx.fill();
        ctx.font = `${r * 1.1}px system-ui, sans-serif`; ctx.fillText(POWERS[it.power].icon, px, py + 1); return;
      }
      if (it.kind === 'gold') { ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t / 90); ctx.fillStyle = colors.gold; ctx.beginPath(); ctx.arc(px, py, r * 1.6, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.fillStyle = it.kind === 'good' ? colors.good : it.kind === 'gold' ? colors.gold : colors.bad;
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = colors.bg; ctx.font = `700 ${r}px "Geist Sans", sans-serif`;
      ctx.fillText(it.kind === 'bad' ? '✕' : it.kind === 'gold' ? '$' : '✓', px, py + 1);
    }
    function over() {
      running = false;
      if (score > best) { best = score; try { localStorage.setItem('dk-best', String(best)); } catch { /* sin almacenamiento */ } }
      $('#gameFinal').textContent = `${score} puntos · nivel ${level}. Tu récord: ${best}. Tu equipo sigue trabajando.`;
      $('#gameOver').hidden = false;
    }
    const move = (clientX) => { const r = cv.getBoundingClientRect(); tx = Math.min(0.8, Math.max(0.2, (clientX - r.left) / r.width)); };
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture?.(e.pointerId); move(e.clientX); });
    cv.addEventListener('pointermove', (e) => move(e.clientX));
    cv.addEventListener('touchmove', (e) => e.preventDefault(), {passive: false});
    window.addEventListener('keydown', (e) => {
      if (!running) return;
      if (e.key === 'ArrowLeft') { tx = Math.max(0.2, tx - 0.09); e.preventDefault(); }
      if (e.key === 'ArrowRight') { tx = Math.min(0.8, tx + 0.09); e.preventDefault(); }
    });
    window.addEventListener('resize', () => running && size());
    $('#gameAgain').addEventListener('click', start);
    return {start, stop};
  })();
  $('#play').addEventListener('click', () => { show('game'); $('#caption').textContent = 'Verde suma, dorado vale 5, rojo quita vida. Los azules son mejoras.'; game.start(); });
  $('#gameClose').addEventListener('click', () => { show('wait'); renderPhone(lastArtifacts); });

  // ---------- reloj y utilidades ----------
  const tickClock = () => { stopClock(); clockTimer = setInterval(() => { $('#clock').textContent = fmt(Date.now() - startedAt); }, 1000); };
  const stopClock = () => clearInterval(clockTimer);
  const fmt = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  // Tema claro/oscuro: sigue al sistema hasta que la persona elige; la elección se recuerda.
  $('#themeBtn')?.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('dk-theme', next); } catch { /* sin almacenamiento */ }
  });
  go(1);
  const fromHash = location.hash.match(/^#(j_[0-9a-f]+)$/)?.[1];
  if (fromHash) fetch(`/api/jobs/${fromHash}`).then((r) => r.ok && follow(fromHash)).catch(() => {});
  else {
    // Sin enlace: si este navegador ya tenía un video, ofrece retomarlo.
    let saved = null; try { saved = localStorage.getItem('dk-job'); } catch { /* sin almacenamiento */ }
    if (saved && /^j_[0-9a-f]+$/.test(saved)) fetch(`/api/jobs/${saved}`).then((r) => (r.ok ? r.json() : null)).then((s) => {
      if (!s) { try { localStorage.removeItem('dk-job'); } catch { /* */ } return; }
      const name = s.brief?.repo?.split('/')[1] || 'tu proyecto';
      const text = {running: `Tu video de ${name} se está haciendo.`, queued: `Tu video de ${name} está en fila.`, awaiting_approval: `El guion de ${name} espera tu aprobación.`, succeeded: `Tu video de ${name} está listo.`, failed: `El video de ${name} no se pudo terminar.`}[s.status];
      if (!text || s.status === 'failed') return;
      $('#resumeText').textContent = text;
      $('#resumeBtn').textContent = s.status === 'succeeded' ? 'Verlo' : 'Continuar';
      $('#resume').hidden = false;
      $('#resumeBtn').onclick = () => { $('#resume').hidden = true; follow(saved); };
    }).catch(() => {});
  }
})();
