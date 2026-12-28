{
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = d => { const [y, m, day] = String(d).split('-'); return day ? `${+day} ${MONTHS[+m - 1]} ${y}` : m ? `${MONTHS[+m - 1]} ${y}` : y; };

let D = null, byId = {}, catName = {}, viewerCleanup = null, selected = null;

fetch('data/site.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(data => { D = data; init(); })
  .catch(() => { $('#loadfail').hidden = false; });

function link(label) { const l = D.person.links.find(x => x.label === label); return l ? `<a href="${esc(l.url)}" rel="noopener">${esc(l.text || l.label)}</a>` : ''; }
const COLORS = { firmware: '--c-firmware', testing: '--c-testing', digital: '--c-digital', hardware: '--c-hardware', mechanical: '--c-mechanical', software: '--c-software' };
const colorOf = g => `var(${COLORS[g.toLowerCase().split(' ')[0]] || '--muted'})`;
let filter = 'all';

function init() {
  D.projects.forEach(p => byId[p.id] = p);
  D.categories.forEach(c => catName[c.id] = c.label);
  const P = D.person;
  $('#hello').textContent = `Hey there! I'm ${P.name.split(' ')[0]}.`;
  stars();
  $('#about').innerHTML = P.about.map(t => `<p>${esc(t)}</p>`).join('')
    + `<p class="status"><i></i>${esc(P.status)}</p>`
    + `<p class="btns">${[...P.links].reverse().map(l => `<a class="btn" href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a>`).join('')}</p>`
    + `<p>What I'm working on right now:</p><ul class="now">${D.now.map(n => `<li><a href="#p-${esc(n.project)}">${esc(byId[n.project]?.title || n.project)}</a>. ${esc(n.text)}</li>`).join('')}</ul>`;
  $('#foot').innerHTML = `<p>last updated ${esc(fmtDate(D.updated).toLowerCase())}. thanks for stopping by.</p><p>${link('Email')} / ${link('GitHub')} / ${link('LinkedIn')}</p>`;
  renderFilters(); renderProjects(); renderNotes(); renderTeaser(); initGraph();
  window.addEventListener('hashchange', route); route();
}

function renderFilters() {
  const tabs = [{ id: 'all', label: 'All' }, ...D.categories];
  $('#filters').innerHTML = tabs.map(t => `<button class="chip" role="tab" data-f="${esc(t.id)}" aria-selected="${t.id === filter}">${esc(t.label.toLowerCase())}</button>`).join('');
  $('#filters').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; filter = b.dataset.f; renderFilters(); renderProjects(); };
}
function renderProjects() {
  const list = D.projects.filter(p => filter === 'all' || p.category === filter);
  $('#plist').innerHTML = list.map(p => `<a class="pj" href="#p-${esc(p.id)}">
    ${p.thumb ? `<img src="${esc(p.thumb)}" alt="" loading="lazy">` : ''}
    <span class="pt">${esc(p.title)}</span><span class="when">${esc(p.dates)}</span>
    <p>${esc(p.summary)}</p>
    <span class="cat"><span>${esc(catName[p.category].toLowerCase())}</span>${p.status === 'In progress' ? '<span class="live">in progress</span>' : ''}</span></a>`).join('');
}
function renderTeaser() {
  const top = (D.featured || []).map(id => byId[id]).filter(Boolean), rest = D.projects.filter(p => !top.includes(p));
  const quick = p => p.quick ? `<ul>${p.quick.slice(0, 3).map(q => `<li>${esc(q)}</li>`).join('')}</ul>` : '';
  $('#top3').innerHTML = top.map(p => `<a class="pj" href="#p-${esc(p.id)}">${p.thumb ? `<img src="${esc(p.thumb)}" alt="">` : ''}
    <span class="pt">${esc(p.title)}</span><p>${esc(p.summary)}</p>${quick(p)}<span class="more">how I made it →</span></a>`).join('');
  $('#rest').innerHTML = rest.map(p => `<a class="mini" href="#p-${esc(p.id)}">${p.thumb ? `<img src="${esc(p.thumb)}" alt="" loading="lazy">` : ''}
    <span><b>${esc(p.title)}</b><small>${esc(p.summary)}</small></span></a>`).join('');
}
function renderNotes() {
  const items = D.log.map(l => {
    const p = byId[l.project];
    const what = p ? `<a href="#p-${esc(p.id)}">${esc(p.title)}</a>` : (l.project === 'site' ? 'this site' : esc(l.project));
    return `<li><time datetime="${esc(l.date)}">${esc(fmtDate(l.date).toLowerCase())}</time>${esc(l.text)}<br><span class="what">${what}</span></li>`;
  });
  $('#notes').innerHTML = items.join('');
  $('#latest').innerHTML = items.slice(0, 3).join('');
}

/* ---------- starfield ---------- */
function stars() {
  const cv = $('#stars'), ctx = cv.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let S = [], W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, 2);
  const make = () => {
    W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(W * H / 2600);
    S = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() < .9 ? Math.random() * .9 + .2 : Math.random() * 1.4 + .8, a: Math.random() * .6 + .25, t: Math.random() * 6.28, s: Math.random() < .15 ? Math.random() * .02 + .005 : 0, hue: Math.random() < .12 ? (Math.random() < .5 ? '190,210,255' : '255,230,200') : '255,255,255' }));
  };
  const frame = () => {
    ctx.clearRect(0, 0, W, H);
    for (const p of S) { p.t += p.s; const a = p.s ? p.a * (.55 + .45 * Math.sin(p.t)) : p.a; ctx.fillStyle = `rgba(${p.hue},${a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
    if (!still) requestAnimationFrame(frame);
  };
  make(); frame(); addEventListener('resize', () => { make(); if (still) frame(); });
}

/* ---------- skill graph ---------- */
const allSkills = () => D.skills.flatMap(g => g.items.map(i => ({ ...i, group: g.group })));
const R1 = 62, R2 = 150;
let view = { x: 0, y: 0, k: 1 };
function showSkill(s) {
  selected = s.name;
  const c = colorOf(s.group);
  const used = s.projects.filter(id => byId[id]).map(id => `<a href="#p-${esc(id)}">${esc(byId[id].title)}</a>`);
  $('#skill-card').innerHTML = `<div class="box"><span class="tag" style="background:${c}">${esc(s.group.toLowerCase())}</span>
    <h3>${esc(s.name)}</h3><p>${esc(s.note)}</p>
    ${used.length ? `<div class="used">where I've used it: ${used.join(', ')}</div>` : ''}</div>`;
  document.querySelectorAll('#tree-svg .n').forEach(n => { n.classList.toggle('on', n.dataset.s === s.name); });
  document.querySelectorAll('#tree-svg .e').forEach(e => e.classList.toggle('on', e.dataset.s === s.name || (e.dataset.g === s.group && e.dataset.k === 'g')));
}
function initGraph() {
  const svg = $('#tree-svg'), fig = $('#tree');
  const groups = D.skills, total = groups.reduce((a, g) => a + g.items.length + 1, 0), step = Math.PI * 2 / total;
  let a = -Math.PI / 2 - step * (groups[0].items.length + 1) / 2, E = '', N = '', G = '';
  groups.forEach(g => {
    const c = colorOf(g.group), span = step * (g.items.length + 1), mid = a + span / 2;
    const gx = R1 * Math.cos(mid), gy = R1 * Math.sin(mid);
    E += `<path class="e" stroke="${c}" data-g="${esc(g.group)}" data-k="g" d="M0,0 L${gx},${gy}"/>`;
    g.items.forEach((it, i) => {
      const ang = a + step * (i + 1), x = R2 * Math.cos(ang), y = R2 * Math.sin(ang);
      const qx = (R1 + 36) * Math.cos(ang), qy = (R1 + 36) * Math.sin(ang);
      E += `<path class="e" stroke="${c}" data-s="${esc(it.name)}" data-g="${esc(g.group)}" d="M${gx},${gy} Q${qx},${qy} ${x},${y}"/>`;
      const r = 6.5, deg = ang * 180 / Math.PI, left = Math.cos(ang) < 0;
      N += `<g class="n" tabindex="0" role="button" aria-label="${esc(it.name)}" data-s="${esc(it.name)}" transform="translate(${x},${y})">
        <circle class="ring" r="${r + 5}" stroke="${c}"/><circle class="star" r="${r}" fill="${c}" style="color:${c}"/>
        <text transform="rotate(${left ? deg + 180 : deg})" x="${left ? -(r + 8) : r + 8}" y="4" text-anchor="${left ? 'end' : 'start'}">${esc(it.name)}</text></g>`;
    });
    G += `<g class="g" style="color:${c}"><circle cx="${gx}" cy="${gy}" r="6" fill="${c}"/></g>`;
    a += span;
  });
  svg.innerHTML = `<g id="vp">${E}${G}${N}<g class="me"><circle r="24"/><text text-anchor="middle" y="4">${esc(D.person.name.split(' ')[0].toLowerCase())}</text></g></g>`;
  const vp = $('#vp');
  const apply = () => vp.setAttribute('transform', `translate(${view.x},${view.y}) scale(${view.k})`);
  const fit = () => { const W = fig.clientWidth, H = fig.clientHeight; if (!W) return; view.k = Math.min(W, H) / (2 * (R2 + 138)); view.x = W / 2; view.y = H / 2; apply(); };
  fit(); const graphRO = new ResizeObserver(fit); graphRO.observe(fig);
  $('#families').innerHTML = groups.map(g => `<span><b style="background:${colorOf(g.group)}"></b>${esc(g.group.toLowerCase())}</span>`).join('');
  $('#reset').onclick = fit;
  // pan, zoom, pinch
  const pts = new Map(); let moved = 0, last = null, pinch = null;
  fig.addEventListener('pointerdown', e => { if (e.target.closest('.zoom-btns')) return; fig.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; last = { x: e.clientX, y: e.clientY }; if (pts.size === 2) { const [p, q] = [...pts.values()]; pinch = { d: Math.hypot(p.x - q.x, p.y - q.y), k: view.k }; } fig.classList.add('drag'); });
  fig.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && pinch) { const [p, q] = [...pts.values()]; const r = fig.getBoundingClientRect(); zoomAt((p.x + q.x) / 2 - r.left, (p.y + q.y) / 2 - r.top, pinch.k * Math.hypot(p.x - q.x, p.y - q.y) / pinch.d / view.k); moved = 99; return; }
    const dx = e.clientX - last.x, dy = e.clientY - last.y; moved += Math.abs(dx) + Math.abs(dy); last = { x: e.clientX, y: e.clientY };
    view.x += dx; view.y += dy; apply();
  });
  const end = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) fig.classList.remove('drag'); if (pts.size === 1) last = [...pts.values()][0]; };
  fig.addEventListener('pointerup', e => { if (moved < 6) { const n = document.elementFromPoint(e.clientX, e.clientY)?.closest('.n'); if (n) showSkill(allSkills().find(k => k.name === n.dataset.s)); } end(e); });
  fig.addEventListener('pointercancel', end);
  const zoomAt = (px, py, f) => { const k = Math.max(.35, Math.min(3.5, view.k * f)); f = k / view.k; view.x = px - (px - view.x) * f; view.y = py - (py - view.y) * f; view.k = k; apply(); };
  // plain scrolling passes through to the page; only ctrl/cmd + scroll (or a trackpad pinch) zooms
  let hintT; const hint = $('#zoom-hint');
  fig.addEventListener('wheel', e => {
    if (!(e.ctrlKey || e.metaKey)) { if (hint) { hint.classList.add('show'); clearTimeout(hintT); hintT = setTimeout(() => hint.classList.remove('show'), 1400); } return; }
    e.preventDefault(); const r = fig.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * .0015));
  }, { passive: false });
  $('#zin').onclick = () => zoomAt(fig.clientWidth / 2, fig.clientHeight / 2, 1.3);
  $('#zout').onclick = () => zoomAt(fig.clientWidth / 2, fig.clientHeight / 2, 1 / 1.3);
  svg.addEventListener('keydown', e => { const n = e.target.closest('.n'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); showSkill(allSkills().find(k => k.name === n.dataset.s)); } });
  showSkill(allSkills()[0]);
}

/* ---------- routing + project pages ---------- */
function route() {
  const h = location.hash.slice(1);
  if (viewerCleanup) { viewerCleanup(); viewerCleanup = null; }
  if (h.startsWith('p-') && byId[h.slice(2)]) { openDetail(byId[h.slice(2)]); return; }
  const page = h === 'projects' ? '#all-projects' : (h === 'log' || h === 'notebook') ? '#all-log' : '#home';
  ['#detail', '#home', '#all-projects', '#all-log'].forEach(s => { $(s).hidden = s !== page; });
  if (page === '#home' && h) document.getElementById(h === 'graph' ? 'skills' : h)?.scrollIntoView(); else window.scrollTo(0, 0);
}
function openDetail(p) {
  ['#home', '#all-projects', '#all-log'].forEach(s => { $(s).hidden = true; });
  const d = $('#detail'); d.hidden = false;
  const fig = g => `<figure>${g.video ? `<video src="${esc(g.video)}" poster="${esc(g.poster || '')}" controls muted playsinline preload="none"></video>` : `<img src="${esc(g.src)}" alt="${esc(g.caption)}" loading="lazy">`}<figcaption>${esc(g.caption)}${g.pdf ? `. <a href="${esc(g.pdf)}" rel="noopener">Open the PDF</a>` : ''}</figcaption></figure>`;
  const pre = c => `<pre class="cmd"><code>${esc(c)}</code></pre>`;
  const sec = s => `<h2>${esc(s.h)}</h2>${[].concat(s.p || []).map(t => t.code ? pre(t.code) : `<p>${esc(t)}</p>`).join('')}${s.list ? `<ul>${s.list.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}${s.steps ? `<ol>${s.steps.map(i => i.code ? `<li>${esc(i.t)}${pre(i.code)}</li>` : `<li>${esc(i)}</li>`).join('')}</ol>` : ''}${(s.figs || []).map(fig).join('')}${s.code ? `<details><summary>${esc(s.code.label)}</summary><pre><code>${esc(s.code.text)}</code></pre></details>` : ''}`;
  const meta = [catName[p.category], p.course, p.dates, p.status].filter(Boolean).map(x => esc(String(x).toLowerCase())).join(' · ');
  d.innerHTML = `<a class="back" href="#projects">← all projects</a>
    <h1>${esc(p.title)}</h1><p class="meta">${meta}</p>
    <p class="lead">${esc(p.summary)}</p>
    <div class="mine"><b>My part</b>${esc(p.role)}</div>
    ${p.quick ? `<div class="mine quick"><b>The quick version</b><ul>${p.quick.map(q => `<li>${esc(q)}</li>`).join('')}</ul></div>` : ''}
    ${p.sections.map(sec).join('')}
    ${p.roadmap ? `<h2>The whole roadmap</h2><ul class="road">${p.roadmap.map(r => `<li class="${r.done ? 'done' : ''}">${esc(r.stage)}${r.used?.length ? `<span class="srcs">used: ${r.used.map(u => u.url ? `<a href="${esc(u.url)}" rel="noopener">${esc(u.label)}</a>` : esc(u.label)).join(', ')}</span>` : ''}</li>`).join('')}</ul>` : ''}
    ${(p.gallery || []).map(fig).join('')}
    ${p.viewer ? `<h2>The parts in 3D</h2><p>These are the actual files we printed. Drag to spin them around, scroll to zoom.</p>
      <div class="viewer"><div class="stage" id="stage"><div class="msg" id="vmsg">Loading the 3D viewer…</div></div>
      <div class="parts" id="parts">${p.viewer.parts.map((pt, i) => `<button class="chip" data-i="${i}" aria-selected="${i === 0}">${esc(pt.name)}</button>`).join('')}</div></div>` : ''}
    <p class="tools">Tools: ${p.tags.map(esc).join(', ')}</p>
    ${p.links?.length ? `<p>${p.links.map(l => `<a href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a>`).join('  /  ')}</p>` : ''}`;
  window.scrollTo(0, 0);
  document.title = `${p.title} | ${D.person.name}`;
  if (p.viewer) startViewer(p.viewer.parts);
}
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#p-') && D) document.title = D.person.name; });

async function startViewer(parts) {
  const stage = $('#stage'), msg = $('#vmsg');
  let THREE, OrbitControls;
  try {
    THREE = await import('three');
    ({ OrbitControls } = await import('three/addons/controls/OrbitControls.js'));
  } catch { msg.textContent = 'The 3D viewer could not load here. The drawing above shows every part.'; return; }
  if (!document.body.contains(stage)) return;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .1, 5000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x998877, 1.5));
  const dl = new THREE.DirectionalLight(0xffffff, 1.5); dl.position.set(1, 2, 1.5); scene.add(dl);
  const controls = new OrbitControls(cam, renderer.domElement); controls.enableDamping = true;
  const mat = new THREE.MeshStandardMaterial({ color: 0x9fbcff, roughness: .5, metalness: .1 });
  let mesh = null, alive = true;
  const size = () => { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const viewRO = new ResizeObserver(size); viewRO.observe(stage); size();
  const load = i => {
    msg.style.display = 'grid'; msg.textContent = `Loading ${parts[i].name}…`;
    fetch(parts[i].file).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => {
      if (!alive) return;
      const bin = atob(j.positions), buf = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) buf[k] = bin.charCodeAt(k);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf.buffer), 3));
      if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); }
      geo.computeVertexNormals(); geo.center(); geo.computeBoundingSphere();
      mesh = new THREE.Mesh(geo, mat); mesh.rotation.x = -Math.PI / 2; scene.add(mesh);
      const r = geo.boundingSphere.radius;
      cam.position.set(r * 1.6, r * 1.3, r * 1.9); controls.target.set(0, 0, 0); controls.update();
      msg.style.display = 'none';
    }).catch(() => { msg.textContent = 'This part did not load.'; });
  };
  $('#parts').onclick = e => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('#parts button').forEach(c => c.setAttribute('aria-selected', c === b)); load(+b.dataset.i); };
  load(0);
  const loop = () => { if (!alive) return; controls.update(); renderer.render(scene, cam); requestAnimationFrame(loop); };
  loop();
  viewerCleanup = () => { alive = false; viewRO.disconnect(); controls.dispose(); renderer.dispose(); };
}
}
