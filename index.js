
// ── PARTICLES ─────────────────────────────────────────────────────────────────
const bgC = document.getElementById('bg'), bgX = bgC.getContext('2d');
let BW, BH, pts = [];
const PAL = ['#89B4FA','#CBA6F7','#89DCEB','#A6E3A1','#FAB387'];
function resizeBg() { BW = bgC.width = innerWidth; BH = bgC.height = innerHeight; }
resizeBg(); window.addEventListener('resize', resizeBg);

class Pt {
  constructor(rand) {
    this.x = Math.random() * BW;
    this.y = rand ? Math.random() * BH : BH + 5;
    this.vx = (Math.random() - 0.5) * 0.2;
    this.vy = -(Math.random() * 0.25 + 0.06);
    this.r = Math.random() * 1.3 + 0.3;
    this.life = 1; this.d = Math.random() * 0.0015 + 0.0004;
    this.c = PAL[Math.random() * PAL.length | 0];
  }
  step() {
    this.x += this.vx; this.y += this.vy; this.life -= this.d;
    if (this.life <= 0 || this.y < -8) { Object.assign(this, new Pt(false)); }
  }
  draw() {
    bgX.save(); bgX.globalAlpha = this.life * 0.4;
    bgX.beginPath(); bgX.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    bgX.fillStyle = this.c; bgX.fill(); bgX.restore();
  }
}
for (let i = 0; i < 90; i++) pts.push(new Pt(true));

(function animBg() {
  bgX.clearRect(0, 0, BW, BH);
  bgX.strokeStyle = 'rgba(137,180,250,0.022)'; bgX.lineWidth = 0.5;
  for (let x = 0; x < BW; x += 58) { bgX.beginPath(); bgX.moveTo(x,0); bgX.lineTo(x,BH); bgX.stroke(); }
  for (let y = 0; y < BH; y += 58) { bgX.beginPath(); bgX.moveTo(0,y); bgX.lineTo(BW,y); bgX.stroke(); }
  for (let i = 0; i < pts.length; i++) {
    for (let j = i+1; j < pts.length; j++) {
      const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
      if (d < 75) {
        bgX.save(); bgX.globalAlpha = (1 - d/75) * 0.055;
        bgX.strokeStyle = pts[i].c; bgX.lineWidth = 0.4;
        bgX.beginPath(); bgX.moveTo(pts[i].x, pts[i].y); bgX.lineTo(pts[j].x, pts[j].y); bgX.stroke(); bgX.restore();
      }
    }
    pts[i].step(); pts[i].draw();
  }
  requestAnimationFrame(animBg);
})();

// ── PARSER ────────────────────────────────────────────────────────────────────
let _uid = 0;
const uid = () => 'n' + (++_uid);

function parseMD(md) {
  const lines = md.split('\n'), roots = [], stack = [];
  for (const raw of lines) {
    const line = raw.trim();
    const hm = line.match(/^(#{1,6})\s+(.+)/);
    if (hm) {
      const lv = hm[1].length, text = hm[2].replace(/[`*_~\[\]]/g,'');
      const node = { type:'h', lv, text, children:[], id:uid() };
      while (stack.length && stack[stack.length-1].lv >= lv) stack.pop();
      (stack.length ? stack[stack.length-1].node.children : roots).push(node);
      stack.push({ lv, node }); continue;
    }
    const cm = line.match(/^[-*]\s+\[( |x|X)\]\s+(.+)/);
    if (cm) {
      const node = { type:'cb', lv:'cb', checked: cm[1].toLowerCase()==='x', text: cm[2].replace(/[`*_~\[\]]/g,''), children:[], id:uid() };
      (stack.length ? stack[stack.length-1].node.children : roots).push(node);
    }
  }
  return roots;
}

function flattenAll(nodes, out=[]) {
  nodes.forEach(n => { out.push(n); flattenAll(n.children, out); });
  return out;
}

// ── STYLE HELPERS ─────────────────────────────────────────────────────────────
const LV_COL = { 1:'#89B4FA', 2:'#CBA6F7', 3:'#89DCEB', 4:'#A6E3A1', 5:'#FAB387', 6:'#FAB387', cb:'#A6E3A1' };
const LV_BG  = { 1:'rgba(137,180,250,0.14)', 2:'rgba(203,166,247,0.14)', 3:'rgba(137,220,235,0.12)', 4:'rgba(166,227,161,0.12)', 5:'rgba(250,179,135,0.12)', 6:'rgba(250,179,135,0.12)', cb:'rgba(166,227,161,0.12)' };
const LV_LBL = { 1:'H1', 2:'H2', 3:'H3', 4:'H4', 5:'H5', 6:'H6', cb:'CB' };

// ── STATE ─────────────────────────────────────────────────────────────────────
// nodeMap: id -> { node, el, x, y, parentId|null, extracted:bool }
let nodeMap = {}, roots = [];
const canvas   = document.getElementById('canvas');
const connSVG  = document.getElementById('conn-svg');
const emptyEl  = document.getElementById('empty');
const badgeEl  = document.getElementById('node-badge');

// ── BUILD HELPERS ─────────────────────────────────────────────────────────────
function makeBadge(lv) {
  const b = document.createElement('span');
  b.className = 'lv-badge';
  b.textContent = LV_LBL[lv];
  b.style.color = LV_COL[lv];
  b.style.background = LV_BG[lv];
  return b;
}

function buildLeaf(node) {
  if (node.type === 'cb') {
    const row = document.createElement('div');
    row.className = 'leaf';
    const box = document.createElement('div');
    box.className = 'cb-box' + (node.checked ? ' done' : '');
    box.style.cssText = 'width:11px;height:11px;flex-shrink:0;';
    const t = document.createElement('span');
    t.className = 'leaf-text' + (node.checked ? ';text-decoration:line-through' : '');
    t.textContent = node.text;
    row.appendChild(box); row.appendChild(t);
    return row;
  }
  const chip = document.createElement('div');
  chip.className = 'leaf';
  chip.appendChild(makeBadge(node.lv));
  const t = document.createElement('span');
  t.className = 'leaf-text';
  t.textContent = node.text;
  chip.appendChild(t);
  return chip;
}

// Build the inner-node DOM element (nested, draggable)
function buildInnerEl(node) {
  const wrap = document.createElement('div');
  wrap.className = 'inner-node';
  wrap.dataset.lv = node.lv;
  wrap.dataset.id = node.id;

  const head = document.createElement('div');
  head.className = 'inner-head';
  head.appendChild(makeBadge(node.lv));
  const title = document.createElement('span');
  title.className = 'card-title';
  title.textContent = node.text;
  head.appendChild(title);
  wrap.appendChild(head);

  if (node.type === 'cb') {
    const row = document.createElement('div');
    row.className = 'cb-row'; row.style.padding = '2px 9px 8px';
    const box = document.createElement('div');
    box.className = 'cb-box' + (node.checked ? ' done' : '');
    const lbl = document.createElement('span');
    lbl.className = 'cb-label' + (node.checked ? ' done' : '');
    lbl.textContent = node.checked ? 'Done' : 'Pending';
    row.appendChild(box); row.appendChild(lbl);
    wrap.appendChild(row);
  }

  if (node.children.length) {
    const btn = document.createElement('button');
    btn.className = 'collapse-btn'; btn.textContent = '▾';
    head.appendChild(btn);
    const body = document.createElement('div');
    body.className = 'card-body';
    const cw = document.createElement('div');
    cw.className = 'children-wrap';
    populateChildren(node, cw);
    body.appendChild(cw); wrap.appendChild(body);
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const c = body.classList.toggle('collapsed');
      btn.textContent = c ? '▸' : '▾';
    });
  }

  // Inner nodes are draggable out of parent
  head.addEventListener('mousedown', e => startDrag(e, node.id));
  head.addEventListener('touchstart', e => startDrag(e, node.id), { passive: false });

  return wrap;
}

// Populate a children-wrap div, respecting extractions
function populateChildren(parentNode, container) {
  container.innerHTML = '';
  parentNode.children.forEach(ch => {
    const st = nodeMap[ch.id];
    if (st && st.extracted) {
      // Show a placeholder pill
      const ph = document.createElement('div');
      ph.className = 'child-placeholder';
      ph.dataset.placeholderFor = ch.id;
      ph.innerHTML = '<span style="opacity:.5">↗</span> ' + ch.text.slice(0, 28);
      container.appendChild(ph);
    } else if (ch.children.length) {
      container.appendChild(buildInnerEl(ch));
    } else {
      container.appendChild(buildLeaf(ch));
    }
  });
}

// Build a top-level floating card
function buildCard(node) {
  const l = node.lv;
  const card = document.createElement('div');
  card.className = 'node-card';
  card.dataset.lv = l;
  card.dataset.id = node.id;

  const head = document.createElement('div');
  head.className = 'card-head';
  head.appendChild(makeBadge(l));
  const title = document.createElement('span');
  title.className = 'card-title';
  title.textContent = node.text;
  head.appendChild(title);

  if (node.type === 'cb') {
    card.appendChild(head);
    const row = document.createElement('div');
    row.className = 'cb-row';
    const box = document.createElement('div');
    box.className = 'cb-box' + (node.checked ? ' done' : '');
    const lbl = document.createElement('span');
    lbl.className = 'cb-label' + (node.checked ? ' done' : '');
    lbl.textContent = node.checked ? 'Done' : 'Pending';
    row.appendChild(box); row.appendChild(lbl);
    card.appendChild(row);
  } else {
    if (node.children.length) {
      const btn = document.createElement('button');
      btn.className = 'collapse-btn'; btn.textContent = '▾';
      head.appendChild(btn);
      card.appendChild(head);

      const body = document.createElement('div');
      body.className = 'card-body';
      const cw = document.createElement('div');
      cw.className = 'children-wrap';
      populateChildren(node, cw);
      body.appendChild(cw);
      card.appendChild(body);

      btn.addEventListener('click', e => {
        e.stopPropagation();
        const c = body.classList.toggle('collapsed');
        btn.textContent = c ? '▸' : '▾';
      });
    } else {
      card.appendChild(head);
    }
  }

  // If this card was extracted from a parent, show a snap-back button
  const st = nodeMap[node.id];
  if (st && st.parentId) {
    const sb = document.createElement('div');
    sb.className = 'snap-back-btn';
    sb.innerHTML = '↩ Return to parent';
    sb.addEventListener('click', e => { e.stopPropagation(); snapBack(node.id); });
    card.appendChild(sb);
  }

  // Drag from head only
  head.addEventListener('mousedown', e => startDrag(e, node.id));
  head.addEventListener('touchstart', e => startDrag(e, node.id), { passive: false });

  return card;
}

// ── EXTRACT a child node out of its parent onto the canvas ────────────────────
function extractChild(id) {
  const st = nodeMap[id];
  if (!st || !st.parentId) return;
  st.extracted = true;

  // Refresh parent card body so placeholder appears
  refreshParentCard(st.parentId);

  // Build & place a floating card for this node
  const card = buildCard(st.node);
  card.style.left = st.x + 'px';
  card.style.top  = st.y + 'px';
  st.el = card;
  canvas.appendChild(card);
  drawConnections();
}

// ── SNAP BACK a child node to its parent ─────────────────────────────────────
function snapBack(id) {
  const st = nodeMap[id];
  if (!st || !st.parentId) return;
  st.extracted = false;

  // Remove the floating card
  if (st.el && st.el.parentNode) st.el.parentNode.removeChild(st.el);
  st.el = null;

  // Refresh parent so inline content is restored
  refreshParentCard(st.parentId);
  drawConnections();
  showToast('↩ Returned to parent');
}

// Rebuild a card's body in-place (preserving position)
function refreshParentCard(parentId) {
  const pst = nodeMap[parentId];
  if (!pst || !pst.el) return;
  const fresh = buildCard(pst.node);
  fresh.style.left = pst.x + 'px';
  fresh.style.top  = pst.y + 'px';
  pst.el.replaceWith(fresh);
  pst.el = fresh;
}

// ── PLACE CARDS ON CANVAS ─────────────────────────────────────────────────────
function buildScene(rootNodes) {
  canvas.querySelectorAll('.node-card').forEach(el => el.remove());
  connSVG.innerHTML = '';
  nodeMap = {};

  const allNodes = flattenAll(rootNodes);
  const total = allNodes.length;
  badgeEl.textContent = total + ' nodes';
  badgeEl.style.display = total ? '' : 'none';
  document.getElementById('btn-clear').style.display = total ? '' : 'none';
  emptyEl.classList.toggle('hidden', total > 0);
  if (!total) return;

  // Register all nodes — roots get no parentId, children get one
  function registerTree(node, parentId) {
    nodeMap[node.id] = { node, el: null, x: 0, y: 0, parentId: parentId || null, extracted: false };
    node.children.forEach(ch => registerTree(ch, node.id));
  }
  rootNodes.forEach(n => registerTree(n, null));

  // Place root cards in a grid
  const startX = 80, startY = 80, colW = 320;
  let col = 0, curY = startY;
  rootNodes.forEach(node => {
    const x = startX + col * colW;
    const y = curY;
    nodeMap[node.id].x = x;
    nodeMap[node.id].y = y;

    const card = buildCard(node);
    card.style.left = x + 'px';
    card.style.top  = y + 'px';
    nodeMap[node.id].el = card;
    canvas.appendChild(card);

    col++;
    if (col >= 3) { col = 0; curY += 280; }
  });

  drawConnections();
}

// ── CONNECTIONS ───────────────────────────────────────────────────────────────
function drawConnections() {
  connSVG.innerHTML = '';
  // Draw connections between any two nodes both currently floating as cards
  Object.values(nodeMap).forEach(st => {
    if (!st.el || !st.parentId) return;
    if (!st.extracted) return; // only draw when child is a standalone card
    const pst = nodeMap[st.parentId];
    if (!pst || !pst.el) return;
    const px = pst.x + 130, py = pst.y + 30;
    const cx = st.x + 130,  cy = st.y + 30;
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    const mx = (px + cx) / 2;
    path.setAttribute('d', `M${px},${py} C${mx},${py} ${mx},${cy} ${cx},${cy}`);
    path.setAttribute('stroke', 'rgba(137,180,250,0.25)');
    path.setAttribute('stroke-width', '1.5');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke-dasharray', '5,4');
    connSVG.appendChild(path);
  });
}

// ── DRAG SYSTEM ───────────────────────────────────────────────────────────────
let drag = null;

function startDrag(e, id) {
  if (e.target.tagName === 'BUTTON') return;
  e.preventDefault(); e.stopPropagation();

  const cx = e.touches ? e.touches[0].clientX : e.clientX;
  const cy = e.touches ? e.touches[0].clientY : e.clientY;

  const st = nodeMap[id];
  if (!st) return;

  // If this is an inner node (not yet a floating card), we need to extract it first
  // But we don't extract immediately — wait until there's real movement
  drag = { id, cx, cy, moved: false, wasExtracted: st.extracted || !st.parentId };

  // For cards already on canvas, record grab offset from card origin
  if (st.el && !st.parentId || st.extracted) {
    const rect = st.el.getBoundingClientRect();
    drag.ox = cx - rect.left;
    drag.oy = cy - rect.top;
  } else {
    drag.ox = 30; drag.oy = 15;
  }

  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup', onDragUp);
  document.addEventListener('touchmove', onDragMove, { passive: false });
  document.addEventListener('touchend', onDragUp);
}

function onDragMove(e) {
  if (!drag) return;
  e.preventDefault();

  const cx = e.touches ? e.touches[0].clientX : e.clientX;
  const cy = e.touches ? e.touches[0].clientY : e.clientY;

  if (!drag.moved) {
    if (Math.hypot(cx - drag.cx, cy - drag.cy) < 5) return;
    drag.moved = true;

    const st = nodeMap[drag.id];
    // If this node is a nested child and not yet extracted, extract it now
    if (st.parentId && !st.extracted) {
      // Position it near the cursor before extracting
      const scroll = document.getElementById('canvas-wrap');
      const cr = scroll.getBoundingClientRect();
      st.x = Math.max(0, cx - cr.left + scroll.scrollLeft - drag.ox);
      st.y = Math.max(0, cy - cr.top  + scroll.scrollTop  - drag.oy);
      extractChild(drag.id);
    }

    if (st.el) st.el.classList.add('dragging');
  }

  const st = nodeMap[drag.id];
  if (!st || !st.el) return;

  const scroll = document.getElementById('canvas-wrap');
  const cr = scroll.getBoundingClientRect();
  st.x = Math.max(0, cx - cr.left + scroll.scrollLeft - drag.ox);
  st.y = Math.max(0, cy - cr.top  + scroll.scrollTop  - drag.oy);
  st.el.style.left = st.x + 'px';
  st.el.style.top  = st.y + 'px';

  drawConnections();
}

function onDragUp() {
  if (!drag) return;
  const st = nodeMap[drag.id];
  if (st && st.el) st.el.classList.remove('dragging');

  document.removeEventListener('mousemove', onDragMove);
  document.removeEventListener('mouseup', onDragUp);
  document.removeEventListener('touchmove', onDragMove);
  document.removeEventListener('touchend', onDragUp);
  drag = null;
}

// ── FILE LOADING ──────────────────────────────────────────────────────────────
function loadMD(text, name) {
  _uid = 0;
  roots = parseMD(text);
  buildScene(roots);
  showToast('Loaded: ' + (name || 'file'));
  localStorage.setItem('mdg-md', text);
}

document.getElementById('btn-open').addEventListener('click', () => {
  document.getElementById('file-input').click();
});
document.getElementById('file-input').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = ev => loadMD(ev.target.result, f.name);
  r.readAsText(f); e.target.value = '';
});
document.getElementById('btn-clear').addEventListener('click', () => {
  roots = []; buildScene([]);
  localStorage.removeItem('mdg-md');
});

// ── FILE DROP ─────────────────────────────────────────────────────────────────
const dropHint = document.getElementById('drop-hint');
let dragCtr = 0;
window.addEventListener('dragenter', e => { e.preventDefault(); dragCtr++; dropHint.classList.add('show'); });
window.addEventListener('dragleave', () => { if (--dragCtr <= 0) { dragCtr = 0; dropHint.classList.remove('show'); } });
window.addEventListener('dragover', e => e.preventDefault());
window.addEventListener('drop', e => {
  e.preventDefault(); dragCtr = 0; dropHint.classList.remove('show');
  const f = e.dataTransfer.files[0];
  if (f && /\.(md|markdown|txt)$/.test(f.name)) {
    const r = new FileReader();
    r.onload = ev => loadMD(ev.target.result, f.name);
    r.readAsText(f);
  }
});

// ── TOAST ─────────────────────────────────────────────────────────────────────
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2400);
}

// ── INIT — no demo, wait for user file ────────────────────────────────────────
const savedMD = localStorage.getItem('mdg-md');
if (savedMD) loadMD(savedMD, 'saved');
// else just show empty state

