{
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = d => { const [y, m, day] = String(d).split('-'); return day ? `${+day} ${MONTHS[+m - 1]} ${y}` : m ? `${MONTHS[+m - 1]} ${y}` : y; };

let D = null, byId = {}, catName = {}, viewerCleanup = null, selected = null;

fetch('data/site.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(data => { D = data; init(); })
  .catch(() => { $('#loadfail').hidden = false; });

function link(label) { const l = D.person.links.find(x => x.label === label); return l ? `<a href="${esc(l.url)}" rel="noopener">${esc(l.text || l.label)}</a>` : ''; }

function init() {
  D.projects.forEach(p => byId[p.id] = p);
  D.categories.forEach(c => catName[c.id] = c.label);
  const P = D.person;
  $('#hello').textContent = `Hi, I'm ${P.name.split(' ')[0]}.`;
  $('#about').innerHTML = P.about.map(t => `<p>${esc(t)}</p>`).join('')
    + `<div class="now"><p><b>Right now</b></p>${D.now.map(n => `<p><a href="#p-${esc(n.project)}">${esc(byId[n.project]?.title || n.project)}</a>: ${esc(n.text)}</p>`).join('')}</div>`
    + `<p><mark>${esc(P.status)}</mark> Email me at ${link('Email')}, or find me on ${link('GitHub')} and ${link('LinkedIn')}.</p>`;
  $('#foot').innerHTML = `<p>Last updated ${esc(fmtDate(D.updated))}.</p><p>${link('Email')}  /  ${link('GitHub')}  /  ${link('LinkedIn')}</p>`;
  renderProjects(); renderNotes(); renderSkillList(); initTree();
  window.addEventListener('hashchange', route); route();
}

function renderProjects() {
  $('#groups').innerHTML = D.categories.map(c => {
    const list = D.projects.filter(p => p.category === c.id);
    if (!list.length) return '';
    return `<div class="group"><h3>${esc(c.label)}</h3>${list.map(p => `<a class="pj" href="#p-${esc(p.id)}">
      <span class="pt">${esc(p.title)}</span>
      <span class="when">${p.status === 'In progress' ? '<span class="live">in progress</span>' : ''}${esc(p.dates)}</span>
      <p>${esc(p.summary)}</p>${p.thumb ? `<img src="${esc(p.thumb)}" alt="" loading="lazy">` : ''}</a>`).join('')}</div>`;
  }).join('');
}

function renderNotes() {
  $('#notes').innerHTML = D.log.map(l => {
    const p = byId[l.project];
    const what = p ? `<a href="#p-${esc(p.id)}">${esc(p.title)}</a>` : (l.project === 'site' ? 'This site' : esc(l.project));
    return `<li><time datetime="${esc(l.date)}">${esc(fmtDate(l.date))}</time><span>${esc(l.text)}<span class="what">${what}</span></span></li>`;
  }).join('');
}

/* ---------- skills ---------- */
const allSkills = () => D.skills.flatMap(g => g.items.map(i => ({ ...i, group: g.group })));
const dots = l => `<span class="dots" aria-hidden="true">${[1, 2, 3, 4].map(i => `<i class="${i <= l ? 'f' : ''}"></i>`).join('')}</span>`;
function renderSkillList() {
  $('#skills-sub').textContent = `How well I know each one, from ${D.skillLevels[0].toLowerCase()} to ${D.skillLevels[3].toLowerCase()}. My own honest guess.`;
  $('#skill-list').innerHTML = D.skills.map(g => `<h3>${esc(g.group)}</h3>${g.items.map(i =>
    `<div class="r"><span>${esc(i.name)}</span><span>${dots(i.level)}</span></div>`).join('')}`).join('');
}
function showSkill(s) {
  selected = s.name;
  const used = s.projects.filter(id => byId[id]).map(id => `<a href="#p-${esc(id)}">${esc(byId[id].title)}</a>`);
  $('#skill-card').innerHTML = `<h3>${esc(s.name)}</h3><p class="lvl">${dots(s.level)}${esc(D.skillLevels[s.level - 1])}, ${esc(s.group.toLowerCase())}</p>
    <p>${esc(s.note)}</p>${used.length ? `<p class="used">Used in ${used.join(', ')}</p>` : ''}`;
  document.querySelectorAll('#tree-svg .n').forEach(n => n.classList.toggle('on', n.dataset.s === s.name));
  document.querySelectorAll('#tree-svg .e').forEach(e => e.classList.toggle('on', e.dataset.s === s.name || (e.dataset.g === s.group && e.dataset.k === 'g')));
}
function initTree() {
  const svg = $('#tree-svg'), fig = $('#tree');
  const draw = () => {
    const W = fig.clientWidth, H = fig.clientHeight;
    if (!W || !H) return;
    const cx = W / 2, cy = H / 2, narrow = W < 700;
    const rx2 = Math.max(110, W / 2 - (narrow ? 96 : 150)), ry2 = Math.max(110, H / 2 - 34);
    const rx1 = rx2 * .45, ry1 = ry2 * .45;
    const groups = D.skills, total = groups.reduce((a, g) => a + g.items.length + 1, 0), step = Math.PI * 2 / total;
    let a = -Math.PI / 2 - step * (groups[0].items.length + 1) / 2, E = '', N = '', G = '';
    groups.forEach(g => {
      const span = step * (g.items.length + 1), mid = a + span / 2;
      const gx = cx + rx1 * Math.cos(mid), gy = cy + ry1 * Math.sin(mid);
      E += `<path class="e" data-g="${esc(g.group)}" data-k="g" d="M${cx},${cy} L${gx},${gy}"/>`;
      g.items.forEach((it, i) => {
        const ang = a + step * (i + 1), x = cx + rx2 * Math.cos(ang), y = cy + ry2 * Math.sin(ang);
        const qx = cx + rx2 * .8 * Math.cos(mid), qy = cy + ry2 * .8 * Math.sin(mid);
        E += `<path class="e" data-s="${esc(it.name)}" data-g="${esc(g.group)}" d="M${gx},${gy} Q${qx},${qy} ${x},${y}"/>`;
        const r = 4 + it.level * 1.5, c = Math.cos(ang);
        const anc = c > .06 ? 'start' : c < -.06 ? 'end' : 'middle';
        const tx = anc === 'start' ? r + 6 : anc === 'end' ? -r - 6 : 0;
        const ty = anc === 'middle' ? (Math.sin(ang) > 0 ? r + 17 : -r - 8) : 5;
        N += `<g class="n" tabindex="0" role="button" aria-label="${esc(it.name)}: ${esc(D.skillLevels[it.level - 1])}" data-s="${esc(it.name)}" transform="translate(${x},${y})"><circle r="${r}"/><circle class="lv" r="${r * it.level / 5}"/><text x="${tx}" y="${ty}" text-anchor="${anc}" font-size="${narrow ? 13 : 15}">${esc(it.name)}</text></g>`;
      });
      const gw = g.group.length * 8.4 + 14;
      G += `<g class="g" transform="translate(${gx},${gy})"><rect class="bg" x="${-gw / 2}" y="-12" width="${gw}" height="24" rx="4"/><text text-anchor="middle" y="5">${esc(g.group)}</text></g>`;
      a += span;
    });
    const mw = D.person.name.length * 9.5 + 20;
    svg.innerHTML = E + G + N + `<g class="me" transform="translate(${cx},${cy})"><rect class="bg" x="${-mw / 2}" y="-15" width="${mw}" height="30" fill="var(--bg)"/><text text-anchor="middle" y="6">${esc(D.person.name)}</text></g>`;
    showSkill(allSkills().find(k => k.name === selected) || allSkills()[0]);
  };
  const pick = t => { const n = t.closest('.n'); if (n) showSkill(allSkills().find(k => k.name === n.dataset.s)); };
  svg.addEventListener('click', e => pick(e.target));
  svg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e.target); } });
  const treeRO = new ResizeObserver(draw); treeRO.observe(fig);
}

/* ---------- routing + project pages ---------- */
function route() {
  const h = location.hash.slice(1);
  if (viewerCleanup) { viewerCleanup(); viewerCleanup = null; }
  if (h.startsWith('p-') && byId[h.slice(2)]) { openDetail(byId[h.slice(2)]); return; }
  $('#detail').hidden = true; $('#home').hidden = false;
  if (h) document.getElementById(h)?.scrollIntoView();
}
function openDetail(p) {
  $('#home').hidden = true;
  const d = $('#detail'); d.hidden = false;
  const sec = s => `<h2>${esc(s.h)}</h2>${s.p ? `<p>${esc(s.p)}</p>` : ''}${s.list ? `<ul>${s.list.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}${s.code ? `<details><summary>${esc(s.code.label)}</summary><pre><code>${esc(s.code.text)}</code></pre></details>` : ''}`;
  const meta = [catName[p.category], p.course, p.dates, p.status].filter(Boolean).map(esc).join(', ');
  d.innerHTML = `<a class="back" href="#projects">Back to all projects</a>
    <h1>${esc(p.title)}</h1><p class="meta">${meta}</p>
    <p class="lead">${esc(p.summary)}</p>
    <div class="mine"><b>My part</b>${esc(p.role)}</div>
    ${p.sections.map(sec).join('')}
    ${p.roadmap ? `<h2>Roadmap</h2><ul class="road">${p.roadmap.map(r => `<li class="${r.done ? 'done' : ''}">${esc(r.stage)}</li>`).join('')}</ul>` : ''}
    ${p.gallery ? p.gallery.map(g => `<figure><img src="${esc(g.src)}" alt="${esc(g.caption)}" loading="lazy"><figcaption>${esc(g.caption)}${g.pdf ? `. <a href="${esc(g.pdf)}" rel="noopener">Open the PDF</a>` : ''}</figcaption></figure>`).join('') : ''}
    ${p.viewer ? `<h2>The printed parts</h2><p>These are the actual print files. Drag to turn a part, scroll or pinch to zoom.</p>
      <div class="viewer"><div class="stage" id="stage"><div class="msg" id="vmsg">Loading the 3D viewer…</div></div>
      <div class="parts" id="parts">${p.viewer.parts.map((pt, i) => `<button data-i="${i}" aria-pressed="${i === 0}">${esc(pt.name)}</button>`).join('')}</div></div>` : ''}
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
  const mat = new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: .7, metalness: 0 });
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
  $('#parts').onclick = e => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('#parts button').forEach(c => c.setAttribute('aria-pressed', c === b)); load(+b.dataset.i); };
  load(0);
  const loop = () => { if (!alive) return; controls.update(); renderer.render(scene, cam); requestAnimationFrame(loop); };
  loop();
  viewerCleanup = () => { alive = false; viewRO.disconnect(); controls.dispose(); renderer.dispose(); };
}
}
