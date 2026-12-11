// Deskathon Studio: formulario → POST /api/jobs → snapshot en vivo por SSE → video.
(() => {
  const $ = (s) => document.querySelector(s);
  const ORDER = [
    {type: 'repo', label: 'Lee tu código', idle: 'Leerá tu README y tu package.json.'},
    {type: 'landing', label: 'Explora tu página', idle: 'Tomará tus colores, letras y botones.'},
    {type: 'guion', label: 'Escribe la historia', idle: 'Convertirá los datos en una historia.'},
    {type: 'animador', label: 'Anima las escenas', idle: 'Moverá la cámara por tu producto.'},
    {type: 'revisor', label: 'Revisa cuadro por cuadro', idle: 'Revisará que todo se lea y se entienda.'},
    {type: 'render', label: 'Renderiza tu video', idle: 'Exportará el video final.'},
  ];
  const STATUS_TEXT = {pending: 'En espera', running: 'Trabajando', done: 'Listo', error: 'Con problemas'};

  let images = []; // {name, data}
  let es = null, jobId = null, startedAt = 0, clockTimer = null, lastStatus = null, userTab = null;

  // ---------- imágenes ----------
  const drop = $('#drop'), fileInput = $('#images');
  const addFiles = async (files) => {
    for (const f of [...files]) {
      if (images.length >= 6) break;
      if (!/^image\/(png|jpeg|webp)$/.test(f.type)) continue;
      if (f.size > 4 * 1024 * 1024) { showFormMsg(`«${f.name}» pesa más de 4 MB.`); continue; }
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
  const showFormMsg = (m) => { $('#formMsg').textContent = m || ''; };
  const clearErrors = () => document.querySelectorAll('.field').forEach((f) => { f.classList.remove('invalid'); const e = f.querySelector('.err'); if (e) e.textContent = ''; });

  $('#form').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors(); showFormMsg('');
    const repo = $('#repo').value.trim();
    if (!repo) return fieldError('repo_url', 'Pega el link de tu repo de GitHub.');
    setBusy(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({repo_url: repo, landing_url: $('#landing').value.trim() || undefined, prompt: $('#prompt').value.trim() || undefined, format: 'launch_30', images}),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { setBusy(false); return body.error?.field ? fieldError(body.error.field, body.error.message) : showFormMsg(body.error?.message || 'No pude crear tu video. Intenta de nuevo.'); }
      follow(body.job_id);
    } catch {
      setBusy(false); showFormMsg('No hay conexión con el estudio. Revisa tu internet e intenta de nuevo.');
    }
  });

  const fieldError = (field, msg) => {
    const el = document.querySelector(`.err[data-for="${field}"]`);
    if (el) { el.textContent = msg; el.closest('.field').classList.add('invalid'); el.closest('.field').querySelector('input,textarea')?.focus(); }
    else showFormMsg(msg);
  };
  const setBusy = (on) => {
    $('#submit').disabled = on;
    $('#submit').textContent = on ? 'Creando tu video…' : 'Crear mi video';
    document.querySelectorAll('#form input, #form textarea').forEach((el) => { el.disabled = on; });
  };

  // ---------- seguimiento en vivo ----------
  function follow(id) {
    jobId = id;
    history.replaceState(null, '', `#${id}`);
    es?.close();
    lastStatus = null;
    $('#empty').hidden = true; $('#live').hidden = false;
    document.body.classList.add('working');
    userTab = null;
    es = new EventSource(`/api/jobs/${id}/events`);
    es.onmessage = (ev) => render(JSON.parse(ev.data));
    es.addEventListener('done', () => es.close());
    es.addEventListener('error', (ev) => { if (ev.data) es.close(); });
  }

  function render(s) {
    if (s.status === 'running' && lastStatus !== 'running') { startedAt = Date.now() - (s.metrics?.elapsed_ms || 0); tickClock(); }
    lastStatus = s.status;

    const pct = Math.round((s.progress || 0) * 100);
    $('#bar').style.width = pct + '%';
    const running = s.agents.filter((a) => a.status === 'running').map((a) => a.label);
    $('#statusTitle').textContent =
      s.status === 'succeeded' ? 'Tu video está listo' :
      s.status === 'failed' ? 'No se pudo terminar el video' :
      running.length ? running.join(' y ') : (s.agents.length ? 'El director decide el siguiente paso' : 'Preparando tu proyecto');
    $('#statusSub').textContent = s.status === 'failed' ? (s.error?.message || 'Algo falló.') : s.status === 'succeeded' ? 'Míralo abajo y descárgalo.' : `${pct}% · ${s.stages.find((x) => x.id === s.stage)?.label || ''}`;

    $('#stages').innerHTML = s.stages.map((st) => `<li class="${st.status}">${esc(st.label)}</li>`).join('');

    // Una tarjeta por especialista (la última vez que trabajó), en el orden del equipo.
    $('#agents').innerHTML = ORDER.map((o) => {
      const runs = s.agents.filter((a) => a.type === o.type);
      const a = runs[runs.length - 1];
      const st = a ? a.status : 'pending';
      const time = a?.ms ? fmt(a.ms) : '';
      const tools = (a?.tools || []).slice(-3).map((t) => `<li class="${t.status}">${esc(t.title)}</li>`).join('');
      const current = a?.tools?.filter((t) => t.status === 'running').pop()?.title;
      const text = a ? (a.status === 'done' ? (a.summary || 'Terminó su parte.') : (current || a.msg || 'Empezando…')) : '';
      return `<article class="agent ${st}">
        <div class="agent-head"><span class="st"></span><strong>${o.label}</strong><small>${runs.length > 1 ? `vuelta ${runs.length} · ` : ''}${time || STATUS_TEXT[st]}</small></div>
        ${a ? `<p class="msg">${esc(text)}</p>${tools && st === 'running' ? `<ul>${tools}</ul>` : ''}` : `<p class="waiting">${o.idle}</p>`}
      </article>`;
    }).join('');

    renderBrief(s);
    renderMonitor(s.artifacts || {});

    const lines = s.log.filter((l) => l.stage === 'main' || !l.agent).slice(-5).reverse();
    $('#log').innerHTML = lines.length ? lines.map((l) => `<li><time>${fmt(l.t * 1000)}</time><span>${esc(l.msg)}</span></li>`).join('') : '<li><time>0:00</time><span>Leyendo lo que pediste…</span></li>';

    if (s.status === 'succeeded' && s.result) showResult(s);
    if (s.status === 'failed') { stopClock(); setBusy(false); }
  }

  function showResult(s) {
    stopClock();
    setBusy(false);
    const v = $('#video');
    const src = `${s.result.video_url}?v=${s.metrics?.elapsed_ms || Date.now()}#t=1.5`;
    if (v.dataset.src !== src) { v.src = src; v.dataset.src = src; }
    $('#download').href = s.result.download_url;
    $('#resultMeta').textContent = `Vertical ${s.result.width}×${s.result.height}${s.result.duration_s ? ` · ${s.result.duration_s} s` : ''}. Hecho en ${fmt(s.metrics.elapsed_ms)}.`;
    $('#result').hidden = false;
    $('#result').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start'});
  }

  // ---------- resumen del pedido ----------
  function renderBrief(s) {
    const b = s.brief; if (!b) return;
    const html = `<span>Repo <b>${esc(b.repo)}</b></span>${b.landing_url ? `<span>Página <b>${esc(b.landing_url.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</b></span>` : ''}${b.prompt ? `<span>Idea <b>${esc(b.prompt)}</b></span>` : ''}${b.images ? `<span><b>${b.images}</b> imágenes</span>` : ''}`;
    if ($('#brief').dataset.html !== html) { $('#brief').innerHTML = html; $('#brief').dataset.html = html; }
  }

  // ---------- monitor: lo que va saliendo ----------
  const tabs = () => [...document.querySelectorAll('.mon-tabs button')];
  tabs().forEach((t) => t.addEventListener('click', () => { if (!t.disabled) { userTab = t.dataset.tab; showTab(userTab); } }));
  function showTab(name) {
    tabs().forEach((t) => t.setAttribute('aria-selected', t.dataset.tab === name ? 'true' : 'false'));
    document.querySelectorAll('.mon-pane').forEach((p) => { p.hidden = p.dataset.pane !== name; });
    $('#monEmpty').hidden = Boolean(name);
  }
  function renderMonitor(a) {
    const have = {page: !!a.capture_url, brand: !!(a.palette && a.palette.length), story: !!(a.scenes && a.scenes.length), review: !!a.sheet_url};
    tabs().forEach((t) => { t.disabled = !have[t.dataset.tab]; });
    if (have.page && $('#monCapture').getAttribute('src') !== a.capture_url) $('#monCapture').src = a.capture_url;
    if (have.review && $('#monSheet').getAttribute('src') !== a.sheet_url) $('#monSheet').src = a.sheet_url;
    if (have.brand) $('#monPalette').innerHTML = a.palette.map((c) => `<div><i style="background:${esc(c.value)}"></i><span>${esc(PALETTE_NAMES[c.name] || c.name)}<code>${esc(c.value)}</code></span></div>`).join('');
    if (have.story) $('#monScenes').innerHTML = a.scenes.map((x) => `<li><strong>${esc(x.headline)}</strong>${x.beat ? `<small>${esc(x.beat)}</small>` : ''}</li>`).join('');
    const latest = ['review', 'story', 'brand', 'page'].find((k) => have[k]) || null;
    showTab(userTab && have[userTab] ? userTab : latest);
  }
  const PALETTE_NAMES = {bg: 'Fondo', surface: 'Superficie', text: 'Texto', muted: 'Texto suave', accent: 'Acento', border: 'Bordes'};

  // ---------- revisiones ----------
  $('#revise').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#reviseMsg').value.trim();
    $('#reviseMsgErr').textContent = '';
    if (!msg) { $('#reviseMsgErr').textContent = 'Escribe qué quieres cambiar.'; return; }
    const res = await fetch(`/api/jobs/${jobId}/revise`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({message: msg})}).catch(() => null);
    const body = await res?.json().catch(() => ({}));
    if (!res?.ok) { $('#reviseMsgErr').textContent = body?.error?.message || 'No pude pedir el cambio.'; return; }
    $('#reviseMsg').value = '';
    $('#result').hidden = true;
    follow(jobId);
    $('#board').scrollIntoView({behavior: 'smooth', block: 'start'});
  });

  $('#again').addEventListener('click', () => {
    es?.close(); jobId = null; history.replaceState(null, '', location.pathname);
    $('#result').hidden = true; $('#live').hidden = true; $('#empty').hidden = false;
    document.body.classList.remove('working');
    $('#form').reset(); images = []; renderThumbs(); setBusy(false); stopClock();
    window.scrollTo({top: 0, behavior: 'smooth'});
  });

  // ---------- reloj ----------
  const tickClock = () => { stopClock(); clockTimer = setInterval(() => { $('#clock').textContent = fmt(Date.now() - startedAt); }, 1000); };
  const stopClock = () => clearInterval(clockTimer);

  const fmt = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  // Si recargas la página, retoma el video en curso.
  const fromHash = location.hash.match(/^#(j_[0-9a-f]+)$/)?.[1];
  if (fromHash) fetch(`/api/jobs/${fromHash}`).then((r) => r.ok && (setBusy(true), follow(fromHash))).catch(() => {});
})();
