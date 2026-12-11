// Deskathon Studio: pasos → POST /api/jobs → snapshot en vivo por SSE → el video toma forma en el teléfono.
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ICON = {
    director: '<path d="M4 7h16v12H4zM4 7l3-4h10l3 4M9 12h6"/>',
    repo: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
    landing: '<path d="M3 5h18v14H3zM3 9h18M7 7h.01"/>',
    guion: '<path d="M5 4h10l4 4v12H5zM9 12h6M9 16h6"/>',
    animador: '<path d="M4 6h16v12H4zM10 9l5 3-5 3z"/>',
    revisor: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/>',
    render: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
  const TEAM = [
    {type: 'repo', label: 'Lee tu código', idle: 'Saca las frases reales de tu README.'},
    {type: 'landing', label: 'Explora tu página', idle: 'Toma tus colores, letras y botones.'},
    {type: 'guion', label: 'Escribe la historia', idle: 'Arma gancho, tensión, giro y cierre.'},
    {type: 'animador', label: 'Anima las escenas', idle: 'Mueve la cámara por tu producto.'},
    {type: 'revisor', label: 'Revisa cuadro por cuadro', idle: 'Mira que todo se lea y se entienda.'},
    {type: 'render', label: 'Renderiza tu video', idle: 'Exporta el video en 1080×1920.'},
  ];
  const CAPTION = {
    sample: 'Así queda un video hecho aquí: YaCayo, 25 segundos.',
    wait: 'Tu video va a aparecer aquí, pieza por pieza.',
    capture: 'Explorando tu página: de aquí salen los primeros planos.',
    palette: 'Tus colores, sacados del código de tu página.',
    story: 'La historia, escena por escena.',
    sheet: 'El revisor mira cada cuadro antes de entregarlo.',
    final: '',
  };

  let step = 1, images = [], es = null, jobId = null, startedAt = 0, clockTimer = null, lastStatus = null, lastArtifacts = {};

  // ---------- pasos ----------
  const setView = (view) => { document.body.dataset.view = view; };
  function go(n) {
    step = n;
    document.body.dataset.step = n;
    $$('.step').forEach((f) => { f.hidden = +f.dataset.step !== n; });
    setRail(n);
    if (n === 4) fillTeam();
    const field = $(`.step[data-step="${n}"] input:not([type=file]), .step[data-step="${n}"] textarea`);
    if (field && n < 5) setTimeout(() => field.focus({preventScroll: true}), 60);
  }
  $('#form').addEventListener('click', (e) => {
    if (e.target.closest('[data-next]')) next();
    if (e.target.closest('[data-back]')) go(step - 1);
  });
  $('#form').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && step < 4) { e.preventDefault(); next(); }
  });
  function next() {
    clearErrors();
    if (step === 1 && !$('#repo').value.trim()) return fieldError('repo_url', 'Pega el link de tu repo de GitHub para seguir.');
    go(step + 1);
  }
  $('[data-example]').addEventListener('click', () => {
    $('#repo').value = 'github.com/JustCarlos30/ya-cayo';
    $('#landing').value = 'd2etpf7qe6whnq.cloudfront.net';
    go(2);
  });
  $$('.chips').forEach((box) => box.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const t = document.getElementById(box.dataset.target);
    t.value = t.value.trim() ? `${t.value.trim()}. ${b.textContent}` : b.textContent;
    t.focus();
  }));

  function fillTeam() {
    $('#crew').innerHTML = `<li class="boss"><span class="av">${svg('director')}</span><div><strong>El director</strong><small>Decide el orden, revisa cada entrega y te avisa qué va pasando.</small></div></li>` +
      TEAM.map((t) => `<li><span class="av">${svg(t.type)}</span><div><strong>${t.label}</strong><small>${t.idle}</small></div></li>`).join('');
    const clean = (u) => u.replace(/^https?:\/\//, '').replace(/\/$/, '');
    const rows = [['Repo', clean($('#repo').value.trim())], ['Página', clean($('#landing').value.trim()) || 'La de tu repo'], ['Idea', $('#prompt').value.trim() || 'La elige el director'], ['Capturas', images.length ? `${images.length}` : 'Ninguna']];
    $('#recap').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
  }

  // ---------- capturas ----------
  const drop = $('#drop'), fileInput = $('#images');
  const addFiles = async (files) => {
    for (const f of [...files]) {
      if (images.length >= 6) break;
      if (!/^image\/(png|jpeg|webp)$/.test(f.type)) continue;
      if (f.size > 4 * 1024 * 1024) { fieldError(null, `«${f.name}» pesa más de 4 MB.`); continue; }
      const data = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); });
      images.push({name: f.name, data});
    }
    renderThumbs();
  };
  const renderThumbs = () => {
    $('#thumbs').innerHTML = images.map((img, i) => `<figure><img src="${img.data}" alt="${esc(img.name)}"><button type="button" data-i="${i}" aria-label="Quitar ${esc(img.name)}">×</button></figure>`).join('');
  };
  $('#thumbs').addEventListener('click', (e) => { const i = e.target.dataset?.i; if (i !== undefined) { images.splice(+i, 1); renderThumbs(); } });
  fileInput.addEventListener('change', () => { addFiles(fileInput.files); fileInput.value = ''; });
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => addFiles(e.dataTransfer.files));

  // ---------- envío ----------
  const clearErrors = () => { $$('.err').forEach((e) => { e.textContent = ''; }); $('#formMsg').textContent = ''; };
  const STEP_OF = {repo_url: 1, landing_url: 2};
  function fieldError(field, msg) {
    const el = field && $(`.err[data-for="${field}"]`);
    if (!el) { $('#formMsg').textContent = msg; return; }
    if (STEP_OF[field] && STEP_OF[field] !== step) go(STEP_OF[field]);
    el.textContent = msg;
    el.previousElementSibling?.querySelector('input')?.focus();
  }
  const setBusy = (on) => { $('#submit').disabled = on; $('#submit').textContent = on ? 'Armando tu equipo…' : 'Escribir mi guion'; };
  const setRail = (now) => $$('#rail li').forEach((li) => { const k = +li.dataset.step; li.classList.toggle('now', k === now); li.classList.toggle('past', k < now); });

  $('#form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (step !== 4) return next();
    clearErrors(); setBusy(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({repo_url: $('#repo').value.trim(), landing_url: $('#landing').value.trim() || undefined, prompt: $('#prompt').value.trim() || undefined, format: 'launch_30', images}),
      });
      const body = await res.json().catch(() => ({}));
      setBusy(false);
      if (!res.ok) return fieldError(body.error?.field, body.error?.message || 'No pude crear tu video. Intenta de nuevo.');
      follow(body.job_id);
    } catch {
      setBusy(false); fieldError(null, 'No hay conexión con el estudio. Revisa tu internet e intenta de nuevo.');
    }
  });

  // ---------- producción en vivo ----------
  function follow(id) {
    jobId = id; lastStatus = null;
    history.replaceState(null, '', `#${id}`);
    es?.close();
    $('#form').hidden = true; $('#done').hidden = true; $('#script').hidden = true; $('#prod').hidden = false;
    setView('prod');
    show($('#phone').dataset.show === 'sample' ? 'wait' : $('#phone').dataset.show);
    es = new EventSource(`/api/jobs/${id}/events`);
    es.onmessage = (ev) => render(JSON.parse(ev.data));
    es.addEventListener('done', () => es.close());
    es.addEventListener('error', (ev) => { if (ev.data) es.close(); });
  }

  function render(s) {
    if (s.status === 'running' && lastStatus !== 'running') { startedAt = Date.now() - (s.metrics?.elapsed_ms || 0); tickClock(); }
    if (lastStatus && s.status !== lastStatus && ['awaiting_approval', 'succeeded', 'failed'].includes(s.status)) alertUser(s.status);
    lastStatus = s.status;
    lastArtifacts = s.artifacts || {};
    setRail(s.phase === 'produce' ? 6 : 5);
    if (s.status === 'awaiting_approval') { stopClock(); renderPhone(s.artifacts || {}); return showScript(s); }
    const pct = Math.round((s.progress || 0) * 100);
    $('#bar').style.width = pct + '%';

    const running = TEAM.filter((t) => s.agents.some((a) => a.type === t.type && a.status === 'running')).map((t) => t.label);
    $('#statusTitle').textContent =
      s.status === 'failed' ? 'No se pudo terminar el video' :
      running.length ? running.join(' y ') : s.phase === 'plan' ? (s.agents.length ? 'El director arma tu guion' : 'Preparando tu proyecto') : 'El director decide el siguiente paso';
    $('#statusSub').textContent = s.status === 'failed' ? (s.error?.message || 'Algo falló.') : `${pct}% · ${s.stages.find((x) => x.id === s.stage)?.label || 'Empezando'}`;

    $('#timeline').innerHTML = TEAM.map((t) => {
      const runs = s.agents.filter((a) => a.type === t.type);
      const a = runs[runs.length - 1];
      const st = a ? a.status : 'pending';
      const current = a?.tools?.filter((x) => x.status === 'running').pop()?.title;
      const text = !a ? t.idle : st === 'done' ? (a.summary || 'Terminó su parte.') : (current || a.msg || 'Empezando…');
      return `<li class="${st}"><span class="node">${st === 'done' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>' : svg(t.type)}</span>
        <div><strong>${t.label}${runs.length > 1 ? `<span class="lap">vuelta ${runs.length}</span>` : ''}</strong><span class="now-text">${esc(text)}</span></div>
        <time>${a?.ms ? fmt(a.ms) : st === 'running' ? fmt(Date.now() - startedAt - (a.started_ms || 0)) : ''}</time></li>`;
    }).join('');

    const last = s.log.filter((l) => l.stage === 'main' || !l.agent).pop();
    $('#director').innerHTML = last ? `<b>Director:</b> ${esc(last.msg)}` : '<b>Director:</b> Leyendo lo que pediste.';

    renderPhone(s.artifacts || {});
    if (s.status === 'succeeded' && s.result) showResult(s);
    if (s.status === 'failed') stopClock();
  }

  // ---------- el teléfono ----------
  function show(what) {
    if (what !== 'game') game.stop();
    $('#phone').dataset.show = what;
    $('#caption').textContent = CAPTION[what] ?? '';
    const sample = $('#sample');
    if (what === 'sample') sample.play().catch(() => {}); else sample.pause();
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
    const m = /^#?([0-9a-f]{6})$/i.exec(hex); if (!m) return '#f4f4f0';
    const n = parseInt(m[1], 16), l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return l > 0.6 ? '#0a0a0a' : '#f4f4f0';
  };

  function showResult(s) {
    stopClock();
    const v = $('#video');
    const src = `${s.result.video_url}?v=${s.metrics?.elapsed_ms || Date.now()}#t=1.5`;
    if (v.dataset.src !== src) { v.src = src; v.dataset.src = src; }
    show('final');
    $('#download').href = s.result.download_url;
    $('#resultMeta').textContent = `Vertical ${s.result.width}×${s.result.height}${s.result.duration_s ? `, ${s.result.duration_s} s` : ''}. Tu equipo lo hizo en ${fmt(s.metrics.elapsed_ms)}.`;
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
      $('#scenes').innerHTML = (a.scenes || []).map((sc) => `<li data-id="${esc(sc.id)}" data-orig="${esc(sc.headline)}"><span class="when"><b>${esc(sc.beat || '')}</b><span>${range(sc)}</span></span><input type="text" maxlength="140" value="${esc(sc.headline)}" aria-label="Texto de la escena ${esc(sc.id)}"></li>`).join('');
    }
    syncStory();
    show('story');
    $('#caption').textContent = 'Edita cualquier frase: aquí ves cómo queda la historia.';
    $('#approve').disabled = false; $('#approve').textContent = 'Animar mi video';
  }
  const editedScenes = () => $$('#scenes li').map((li) => ({id: li.dataset.id, headline: li.querySelector('input').value.trim(), beat: li.querySelector('.when b').textContent}));
  function syncStory() {
    $('#pStory').innerHTML = editedScenes().map((x, i) => `<li style="--i:${i}"><div><strong>${esc(x.headline)}</strong><small>${esc(x.beat)}</small></div></li>`).join('');
    $('#pStory').dataset.html = '';
  }
  $('#scenes').addEventListener('input', (e) => {
    const li = e.target.closest('li'); if (!li) return;
    li.classList.toggle('edited', e.target.value.trim() !== li.dataset.orig);
    syncStory();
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
    $('#approve').disabled = true; $('#approve').textContent = 'Llamando al animador…';
    const style = $('input[name="style"]:checked')?.value || 'plano';
    const res = await fetch(`/api/jobs/${jobId}/approve`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({style, scenes: editedScenes()})}).catch(() => null);
    const body = await res?.json().catch(() => ({}));
    if (!res?.ok) { $('#approve').disabled = false; $('#approve').textContent = 'Animar mi video'; $('#approveErr').textContent = body?.error?.message || 'No pude empezar a animar.'; return; }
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
    es?.close(); jobId = null; history.replaceState(null, '', location.pathname);
    $('#done').hidden = true; $('#prod').hidden = true; $('#script').hidden = true; $('#form').hidden = false;
    $('#video').pause(); $('#form').reset(); images = []; renderThumbs(); stopClock();
    setView('brief'); show('sample'); go(1);
  });

  // ---------- avisos ----------
  const ALERT = {
    awaiting_approval: ['Tu guion está listo', 'Revísalo y elige un estilo para animarlo.'],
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
      const n = new Notification(title, {body, tag: jobId || 'deskathon'});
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

  // ---------- minijuego: atrapa lo bueno, con los colores de tu producto ----------
  const game = (() => {
    const cv = $('#gameCanvas'), ctx = cv.getContext('2d');
    let raf = 0, items = [], score = 0, lives = 3, x = 0.5, last = 0, spawn = 0, speed = 0, colors = null, name = '';
    const pick = (n, fb) => lastArtifacts.palette?.find((c) => c.name === n)?.value || fb;
    function size() { const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1; cv.width = r.width * d; cv.height = r.height * d; }
    function start() {
      colors = {bg: pick('bg', '#0b0b0c'), fg: pick('text', '#f4f4f0'), good: pick('accent', '#c8f135'), bad: '#ff6b4a'};
      $('#game').style.setProperty('--g-bg', colors.bg); $('#game').style.setProperty('--g-fg', colors.fg);
      name = (lastArtifacts.scenes?.find((x) => x.beat === 'Giro')?.headline || $('#repo').value.split('/').pop() || 'Tu app').slice(0, 18);
      items = []; score = 0; lives = 3; speed = 0.28; spawn = 0; last = performance.now();
      $('#gameScore').textContent = '0'; $('#gameOver').hidden = true;
      size(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    }
    function loop(t) {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      const W = cv.width, H = cv.height, d = devicePixelRatio || 1, barW = W * 0.42, barH = 30 * d, barY = H - 56 * d;
      spawn -= dt; speed += dt * 0.012;
      if (spawn <= 0) { items.push({x: 0.08 + Math.random() * 0.84, y: -0.05, good: Math.random() > 0.35, r: 15 + Math.random() * 6}); spawn = Math.max(0.35, 0.95 - speed); }
      ctx.fillStyle = colors.bg; ctx.fillRect(0, 0, W, H);
      for (const it of items) {
        it.y += speed * dt * (it.good ? 1 : 1.15);
        const px = it.x * W, py = it.y * H, r = it.r * d;
        const caught = py + r >= barY && py - r <= barY + barH && Math.abs(px - x * W) <= barW / 2 + r * 0.5;
        if (caught) { it.dead = true; if (it.good) { score++; $('#gameScore').textContent = score; } else lose(); continue; }
        if (py - r > H) { it.dead = true; continue; }
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fillStyle = it.good ? colors.good : colors.bad; ctx.fill();
        ctx.fillStyle = colors.bg; ctx.font = `700 ${r}px "Geist Sans", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(it.good ? '✓' : '✕', px, py + 1);
      }
      items = items.filter((i) => !i.dead);
      ctx.fillStyle = colors.fg; ctx.beginPath(); ctx.roundRect(x * W - barW / 2, barY, barW, barH, barH / 2); ctx.fill();
      ctx.fillStyle = colors.bg; ctx.font = `700 ${13 * d}px "Bricolage Grotesque", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(name, x * W, barY + barH / 2 + 1);
      for (let i = 0; i < 3; i++) { ctx.globalAlpha = i < lives ? 1 : 0.2; ctx.fillStyle = colors.good; ctx.beginPath(); ctx.arc(W - (20 + i * 18) * d, 74 * d, 5 * d, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
      if (lives > 0) raf = requestAnimationFrame(loop);
    }
    function lose() {
      if (--lives > 0) return;
      $('#gameFinal').textContent = `${score} ${score === 1 ? 'pago' : 'pagos'} atrapados. Tu equipo sigue trabajando.`;
      $('#gameOver').hidden = false;
    }
    const move = (clientX) => { const r = cv.getBoundingClientRect(); x = Math.min(0.79, Math.max(0.21, (clientX - r.left) / r.width)); };
    cv.addEventListener('pointermove', (e) => move(e.clientX));
    cv.addEventListener('pointerdown', (e) => move(e.clientX));
    window.addEventListener('keydown', (e) => {
      if ($('#phone').dataset.show !== 'game') return;
      if (e.key === 'ArrowLeft') x = Math.max(0.21, x - 0.07);
      if (e.key === 'ArrowRight') x = Math.min(0.79, x + 0.07);
    });
    $('#gameAgain').addEventListener('click', start);
    return {start, stop: () => cancelAnimationFrame(raf)};
  })();
  $('#play').addEventListener('click', () => { show('game'); $('#caption').textContent = 'Atrapa lo verde. Si atrapas tres rojos, pierdes. Mouse, dedo o flechas.'; game.start(); });
  $('#gameClose').addEventListener('click', () => { show('wait'); renderPhone(lastArtifacts); });

  // ---------- reloj ----------
  const tickClock = () => { stopClock(); clockTimer = setInterval(() => { $('#clock').textContent = fmt(Date.now() - startedAt); }, 1000); };
  const stopClock = () => clearInterval(clockTimer);
  const fmt = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  go(1);
  // Si recargas la página, retoma el video en curso.
  const fromHash = location.hash.match(/^#(j_[0-9a-f]+)$/)?.[1];
  if (fromHash) fetch(`/api/jobs/${fromHash}`).then((r) => r.ok && follow(fromHash)).catch(() => {});
})();
