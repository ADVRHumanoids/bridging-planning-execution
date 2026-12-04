// Inside the Pipeline 2.0: interactive long-horizon walkthrough (scoped to #inside2).
// Tab 1 (scene graph): animated overlay on the initial frame, looping.
// Tabs 2 and 3 (plan, scheduling & execution): the real video plays and the panel follows it.
(function () {
  var root = document.getElementById('inside2');
  if (!root) return;
  // ======================= DATA =======================
  // Boxes in the 900x510 frame (first frame of the official clip). Colours are display colours only.
  var OBJ = {
    blue_box:     { b:[493,214,658,286], c:'#3b8fd9', cat:'box',    col:'blue' },
    green_box:    { b:[476,279,637,345], c:'#57a33b', cat:'box',    col:'green', attr:'fragile' },
    yellow_box:   { b:[637,267,728,340], c:'#e3b341', cat:'box',    col:'yellow', dark:true },
    white_box:    { b:[464,336,719,443], c:'#ffffff', cat:'box',    col:'white', dark:true },
    red_box:      { b:[323,375,465,459], c:'#d1453b', cat:'box',    col:'red' },
    black_bottle: { b:[365,298,399,385], c:'#cbd5e1', cat:'bottle', col:'transparent', dark:true }
  };
  var ORDER = ['blue_box','green_box','yellow_box','white_box','red_box','black_bottle'];

  // Verbatim from the scene-graph output (robot frame).
  var REL = [
    { s:'yellow_box',   r:'on top of', o:'white_box',  a:[683,306], z:[667,376], p:[706,371] },
    { s:'green_box',    r:'on top of', o:'white_box',  a:[548,313], z:[541,387], p:[512,369] },
    { s:'blue_box',     r:'on top of', o:'yellow_box', a:[633,251], z:[677,301], p:[703,247] },
    { s:'black_bottle', r:'on top of', o:'red_box',    a:[382,348], z:[388,413], p:[344,408] },
    { s:'red_box',      r:'right of',  o:'white_box',  a:[446,425], z:[488,425], p:[468,409] },
    { s:'green_box',    r:'right of',  o:'yellow_box', a:[611,318], z:[664,318], p:[637,302] }
  ];

  var SIDES = {
    white_box:    { left:'accessible', right:'blocked by red_box', front:'accessible', back:'not reachable', top:'blocked by green_box, yellow_box', bottom:'blocked by the table' },
    yellow_box:   { left:'accessible', right:'blocked by green_box', front:'accessible', back:'not reachable', top:'blocked by blue_box', bottom:'blocked by white_box' },
    green_box:    { left:'blocked by yellow_box', right:'accessible', front:'accessible', back:'not reachable', top:'accessible', bottom:'blocked by white_box' },
    blue_box:     { left:'accessible', right:'accessible', front:'accessible', back:'not reachable', top:'accessible', bottom:'blocked by yellow_box' },
    red_box:      { left:'blocked by white_box', right:'accessible', front:'accessible', back:'not reachable', top:'blocked by black_bottle', bottom:'blocked by the table' },
    black_bottle: { left:'accessible', right:'accessible', front:'accessible', back:'accessible', top:'accessible', bottom:'blocked by red_box' }
  };

  // Plan as executed in the video. Field values follow the run log; to verify.
  var STEPS = [
    { p:'Grasp', t:'blue_box',     m:'dual-arm symmetric', c:'w/o claw',  s:'right & left' },
    { p:'Place', t:'Table',        m:'dual-arm symmetric', c:'w/o claw',  s:'bottom' },
    { p:'Push',  t:'yellow_box',   m:'single-arm (left)',  c:'w/o claw',  s:'front' },
    { p:'Grasp', t:'black_bottle', m:'single-arm (right)', c:'with claw', s:'right & left' },
    { p:'Place', t:'Table',        m:'single-arm (right)', c:'with claw', s:'bottom' },
    { p:'Push',  t:'red_box',      m:'single-arm (right)', c:'w/o claw',  s:'front' },
    { p:'Grasp', t:'green_box',    m:'dual-arm symmetric', c:'w/o claw',  s:'right & left' },
    { p:'Place', t:'Table',        m:'dual-arm symmetric', c:'w/o claw',  s:'bottom' },
    { p:'Grasp', t:'white_box',    m:'dual-arm symmetric', c:'w/o claw',  s:'right & left' }
  ];

  // Stages with timings in the official 10x clip (estimated by eye) and conditions from the log.
  var STAGES = [
    { id:1, steps:[1], t0:0.0,  t1:1.5,  lanes:'dual', short:'Grasp blue',
      goal:'Grasp blue_box with both arms.',
      pre:['green_box is undamaged.','end_effector_left is grasping nothing.','end_effector_right is grasping nothing.','blue_box is accessible from left and right sides.'],
      post:['green_box is undamaged.','end_effector_left is grasping blue_box.','end_effector_right is grasping blue_box.'] },
    { id:2, steps:[2], t0:1.5,  t1:2.5,  lanes:'dual', short:'Place blue',
      goal:'Place blue_box on the table.',
      pre:['green_box is undamaged.','end_effector_left is grasping blue_box.','end_effector_right is grasping blue_box.'],
      post:['green_box is undamaged.','blue_box is on the table.','end_effector_left is grasping nothing.','end_effector_right is grasping nothing.'] },
    { id:3, steps:[3,4], t0:2.5, t1:5.0, lanes:'par', short:['Push yellow','Grasp bottle'],
      goal:'Push yellow_box with the left arm and grasp black_bottle with the right arm.',
      pre:['green_box is undamaged.','end_effector_left is grasping nothing.','end_effector_right is grasping nothing.','yellow_box is accessible from the front.','black_bottle is accessible.'],
      post:['green_box is undamaged.','yellow_box has been pushed to unblock green_box.','end_effector_right is grasping black_bottle.'] },
    { id:4, steps:[5], t0:5.0,  t1:8.8,  lanes:'R', short:'Place bottle',
      goal:'Place black_bottle on the table.',
      pre:['green_box is undamaged.','end_effector_right is grasping black_bottle.'],
      post:['green_box is undamaged.','black_bottle is on the table.','end_effector_right is grasping nothing.'] },
    { id:5, steps:[6], t0:8.8,  t1:12.4, lanes:'R', short:'Push red',
      goal:'Push red_box with the right arm to unblock white_box.',
      pre:['green_box is undamaged.','end_effector_right is grasping nothing.','red_box is accessible from the front.'],
      post:['green_box is undamaged.','red_box has been pushed to unblock white_box.'] },
    { id:6, steps:[7], t0:12.4, t1:15.2, lanes:'dual', short:'Grasp green',
      goal:'Grasp green_box with both arms.',
      pre:['green_box is undamaged.','end_effector_left is grasping nothing.','end_effector_right is grasping nothing.','green_box is accessible from left and right sides.'],
      post:['green_box is undamaged.','end_effector_left is grasping green_box.','end_effector_right is grasping green_box.'] },
    { id:7, steps:[8], t0:15.2, t1:19.0, lanes:'dual', short:'Place green',
      goal:'Place green_box on the table.',
      pre:['green_box is undamaged.','end_effector_left is grasping green_box.','end_effector_right is grasping green_box.'],
      post:['green_box is undamaged.','green_box is on the table.','end_effector_left is grasping nothing.','end_effector_right is grasping nothing.'] },
    { id:8, steps:[9], t0:19.0, t1:22.67, lanes:'dual', short:'Grasp white',
      goal:'Grasp white_box with both arms.',
      pre:['green_box is undamaged.','end_effector_left is grasping nothing.','end_effector_right is grasping nothing.','white_box is accessible from left and right sides.'],
      post:['green_box is undamaged.','end_effector_left is grasping white_box.','end_effector_right is grasping white_box.'] }
  ];
  var DUR = 22.67;
  // step index -> stage (steps 3 and 4 run in parallel in stage 3)
  function stageOfStep(i) { return STAGES.filter(function (s) { return s.steps.indexOf(i + 1) >= 0; })[0]; }

  // Scene-graph animation timeline (seconds).
  // Relations: each one alone for REL_DT seconds, then all of them together.
  var REL_DT = 1.7, ACC_DT = 2.6;
  var SG = { obj:[0.3, 6.5], rel:[6.5, 6.5 + 6 * REL_DT + 3.5] };
  SG.acc = [SG.rel[1], SG.rel[1] + 6 * ACC_DT];
  SG.out = [SG.acc[1], SG.acc[1] + 7.0];
  var SG_LEN = SG.out[1], HOLD = 0;
  var RATE = 0.5;                                   // video played at half speed (10x footage -> 5x)
  var ACC_CYCLE = ['white_box', 'red_box', 'green_box', 'yellow_box', 'blue_box', 'black_bottle'];

  // Draggable progress bar: onSeek(fraction, dragging) while held, then once more on release.
  function scrub(el, onSeek) {
    var drag = false;
    function at(e) { var r = el.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); }
    el.addEventListener('pointerdown', function (e) { drag = true; try { el.setPointerCapture(e.pointerId); } catch (x) {} onSeek(at(e), true); e.preventDefault(); });
    el.addEventListener('pointermove', function (e) { if (drag) onSeek(at(e), true); });
    function end(e) { if (!drag) return; drag = false; onSeek(at(e), false); }
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }

  // ======================= SVG OVERLAY =======================
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.getElementById('ov');
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(e);
    return e;
  }

  var gRel = el('g', {});
  var gObj = el('g', {});
  var gSide = el('g', {});
  var objEls = {};

  ORDER.forEach(function (name) {
    var o = OBJ[name], b = o.b;
    var g = el('g', { 'class': 'ov-obj' + (o.dark ? ' dark-text' : ''), style: '--oc:' + o.c, 'data-o': name }, gObj);
    el('rect', { 'class': 'halo', x: b[0], y: b[1], width: b[2] - b[0], height: b[3] - b[1] }, g);
    el('rect', { 'class': 'box', x: b[0], y: b[1], width: b[2] - b[0], height: b[3] - b[1] }, g);
    var tg = el('g', { 'class': 'tag' }, g);
    var label = name;
    var w = label.length * 8 + 12;
    var tx = Math.min(b[0], 900 - w - 2), ty = Math.max(b[1] - 24, 2);
    if (name === 'white_box') ty = b[3] - 26;
    if (name === 'red_box') { tx = b[0] + 4; ty = b[3] - 26; }
    el('rect', { x: tx, y: ty, width: w, height: 22 }, tg);
    var t = el('text', { x: tx + 6, y: ty + 16 }, tg);
    t.textContent = label;
    objEls[name] = g;
  });

  svg.insertBefore(gRel, gSide);          // arrows above the boxes
  var defs = el('defs', {});
  [['top', '#f59e0b'], ['right', '#c084fc']].forEach(function (k) {
    var mk = el('marker', { id: 'arr-' + k[0], viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M0,0 L10,5 L0,10 z', fill: k[1] }, mk);
  });
  function centre(n) { var b = OBJ[n].b; return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }
  REL.forEach(function (r, i) {
    var a = centre(r.s), z = centre(r.o);
    // bend the curve sideways so stacked objects get a visible arc
    var mx = (a[0] + z[0]) / 2, my = (a[1] + z[1]) / 2, dx = z[0] - a[0], dy = z[1] - a[1];
    var len = Math.sqrt(dx * dx + dy * dy) || 1, bend = 38;
    var cx = mx - dy / len * bend, cy = my + dx / len * bend;
    var d = 'M' + a[0] + ',' + a[1] + ' Q' + cx + ',' + cy + ' ' + z[0] + ',' + z[1];
    var kd = r.r === 'right of' ? 'right' : 'top';
    var g = el('g', { 'class': 'ov-rel2 k-' + kd }, gRel);
    el('path', { 'class': 'halo', d: d }, g);
    var ln = el('path', { 'class': 'ln', d: d, 'marker-end': 'url(#arr-' + kd + ')' }, g);
    el('circle', { 'class': 'dot', cx: a[0], cy: a[1], r: 5 }, g);
    var px = 0.25 * a[0] + 0.5 * cx + 0.25 * z[0], py = 0.25 * a[1] + 0.5 * cy + 0.25 * z[1];
    var bd = el('g', { 'class': 'badge' }, g);              // number on the arc, drawn above it
    el('circle', { cx: px, cy: py, r: 13 }, bd);
    var tb = el('text', { x: px, y: py + 1 }, bd); tb.textContent = i + 1;
    r.g = g; r.bd = bd; r.ln = ln; r.len = ln.getTotalLength ? ln.getTotalLength() : 300;
    g.style.display = 'none';
  });

  // "All relations": the image dims and the objects spread out into a readable graph.
  var GPOS = { blue_box:[760,95], yellow_box:[760,250], green_box:[450,190], white_box:[610,410], red_box:[250,410], black_bottle:[250,235] };
  var gGraph = el('g', { 'class': 'ov-graph' });
  el('rect', { 'class': 'dim', x: 0, y: 0, width: 900, height: 506 }, gGraph);
  var gEdges = el('g', {}, gGraph), gNodes = el('g', {}, gGraph);
  var nodes = {};
  ORDER.forEach(function (n) {
    var w = n.length * 8.6 + 24, h = 32;
    var g = el('g', { 'class': 'gnode', style: '--oc:' + OBJ[n].c }, gNodes);
    el('rect', { x: -w / 2, y: -h / 2, width: w, height: h }, g);
    var t = el('text', { x: 0, y: 1 }, g); t.textContent = n;
    nodes[n] = { g: g, w: w, h: h, x: 0, y: 0 };
  });
  var edges = REL.map(function (r, i) {
    var kd = r.r === 'right of' ? 'right' : 'top';
    var g = el('g', { 'class': 'gedge ov-rel2 k-' + kd }, gEdges);
    var halo = el('line', { 'class': 'halo' }, g);
    var ln = el('line', { 'class': 'ln', 'marker-end': 'url(#arr-' + kd + ')' }, g);
    var bd = el('g', { 'class': 'badge' }, g);
    el('circle', { cx: 0, cy: 0, r: 12 }, bd);
    var t = el('text', { x: 0, y: 1 }, bd); t.textContent = i + 1;
    return { g: g, halo: halo, ln: ln, bd: bd, r: r };
  });
  function clip(n, dx, dy) {     // distance from a node centre to its border along (dx, dy)
    var N = nodes[n], ax = Math.abs(dx) || 1e-6, ay = Math.abs(dy) || 1e-6;
    return Math.min((N.w / 2 + 6) / ax, (N.h / 2 + 6) / ay);
  }
  function drawGraph(p, hover) {
    gGraph.style.display = p > 0 ? '' : 'none';
    if (p <= 0) return;
    var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    gGraph.querySelector('.dim').style.opacity = 0.72 * e;
    ORDER.forEach(function (n) {
      var c = centre(n), N = nodes[n];
      N.x = c[0] + (GPOS[n][0] - c[0]) * e; N.y = c[1] + (GPOS[n][1] - c[1]) * e;
      N.g.setAttribute('transform', 'translate(' + N.x + ',' + N.y + ')');
      N.g.classList.toggle('faint', hover !== null && REL[hover].s !== n && REL[hover].o !== n);
    });
    edges.forEach(function (E, i) {
      var a = nodes[E.r.s], z = nodes[E.r.o], dx = z.x - a.x, dy = z.y - a.y;
      var k0 = clip(E.r.s, dx, dy), k1 = 1 - clip(E.r.o, dx, dy);
      var x1 = a.x + dx * k0, y1 = a.y + dy * k0, x2 = a.x + dx * k1, y2 = a.y + dy * k1;
      [E.halo, E.ln].forEach(function (l) { l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2); });
      E.bd.setAttribute('transform', 'translate(' + (x1 + x2) / 2 + ',' + (y1 + y2) / 2 + ')');
      E.g.style.opacity = e;
      E.g.classList.toggle('faint', hover !== null && hover !== i);
    });
  }

  var gStatus = el('g', { 'class': 'ov-status' });
  var statusRect = el('rect', { x: 0, y: 591, width: 200, height: 32 }, gStatus);
  var statusText = el('text', { x: 0, y: 612 }, gStatus);
  function setStatus(txt) {
    if (statusText.textContent === txt) return;
    statusText.textContent = txt;
    gStatus.classList.toggle('on', !!txt);
    var w = txt.length * 8.2 + 24;
    statusRect.setAttribute('width', w); statusRect.setAttribute('x', 888 - w); statusText.setAttribute('x', 900 - w);
  }

  // Robot-frame sides drawn on the image: robot right = image left.
  var sideEls = [], sidesFor = null;
  function kind(v) { return v === 'accessible' ? 'acc' : (v === 'not reachable' ? 'nr' : 'blk'); }
  function drawSides(name) {
    if (sidesFor === name) return;
    sidesFor = name;
    sideEls.forEach(function (s) { s.remove(); });
    sideEls = [];
    if (!name) return;
    var b = OBJ[name].b, S = SIDES[name], m = 4;
    var segs = {
      top:    [b[0] + m, b[1], b[2] - m, b[1]],
      bottom: [b[0] + m, b[3], b[2] - m, b[3]],
      right:  [b[0], b[1] + m, b[0], b[3] - m],
      left:   [b[2], b[1] + m, b[2], b[3] - m]
    };
    Object.keys(segs).forEach(function (k) {
      var s = segs[k];
      sideEls.push(el('line', { 'class': 'ov-side on ' + kind(S[k]), x1: s[0], y1: s[1], x2: s[2], y2: s[3] }, gSide));
    });
  }

  // ======================= SCENE-GRAPH PANEL =======================
  var objList = document.getElementById('obj-list');
  var objLis = ORDER.map(function (name) {
    var o = OBJ[name];
    var li = document.createElement('li');
    li.dataset.o = name;
    li.innerHTML = '<span class="sw" style="--oc:' + o.c + '"></span><span class="mono">' + name + '</span>' +
      '<span style="color:var(--muted);font-size:.8rem">' + o.cat + ', ' + o.col + '</span>' + (o.attr ? '<span class="attr">' + o.attr.toUpperCase() + '</span>' : '');
    objList.appendChild(li);
    return li;
  });

  var hoverRel = null, hoverObj = null, pinObj = null, accSince = null, accLast = null, paused = false;
  function pause() { paused = true; playBtn(); }
  var relList = document.getElementById('rel-list');
  var relLis = REL.map(function (r, i) {
    var li = document.createElement('li');
    if (r.r === 'right of') li.className = 'k-right';
    li.innerHTML = '<span class="num">' + (i + 1) + '</span><span class="mono">' + r.s + '</span><span class="rel">' + r.r + '</span><span class="mono">' + r.o + '</span>';
    li.addEventListener('mouseenter', function () { hoverRel = i; render(); });
    li.addEventListener('mouseleave', function () { hoverRel = null; render(); });
    li.addEventListener('click', function () { pause(); T = KF_REL(i); render(); });
    relList.appendChild(li);
    return li;
  });

  var pick = document.getElementById('acc-pick');
  ORDER.forEach(function (name) {
    var bt = document.createElement('button');
    bt.textContent = name; bt.dataset.o = name;
    bt.addEventListener('click', function () { pause(); T = KF_ACC(name); render(); });
    pick.appendChild(bt);
  });
  var sidesTbl = document.getElementById('sides');
  var tableFor = null;
  function fillSides(name) {
    if (tableFor === name) return;
    tableFor = name;
    pick.querySelectorAll('button').forEach(function (b) { b.classList.toggle('sel', b.dataset.o === name); });
    var S = SIDES[name];
    sidesTbl.innerHTML = ['top','left','right','front','back','bottom'].map(function (k) {
      return '<tr><td>' + k + '</td><td><span class="st ' + kind(S[k]) + '">' + S[k] + '</span></td></tr>';
    }).join('');
  }

  ORDER.forEach(function (name, i) {
    [objEls[name], objLis[i]].forEach(function (x) {
      x.addEventListener('mouseenter', function () { hoverObj = name; render(); });
      x.addEventListener('mouseleave', function () { hoverObj = null; render(); });
    });
    objLis[i].addEventListener('click', function () { pause(); pinObj = pinObj === name ? null : name; T = KF_PH.obj; render(); });
    objEls[name].addEventListener('click', function () { if (tab !== 'sg') return; pause(); T = KF_ACC(name); render(); });
  });

  var phaseBtns = root.querySelectorAll('.sg-phase');
  var views = root.querySelectorAll('.sg-view');
  var sgBar = document.getElementById('sg-bar');
  phaseBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      pinObj = null; accLast = null; T = PH_START[b.dataset.ph];
      paused = false; playBtn(); render();
    });
  });

  // Key moments of the sequence, for pausing and stepping through it.
  function KF_REL(i) { return SG.rel[0] + i * REL_DT + 0.75; }
  function KF_ACC(n) { return SG.acc[0] + ACC_CYCLE.indexOf(n) * ACC_DT + 1.0; }
  var KF_PH = { obj: SG.obj[1] - 0.2, rel: KF_REL(0), acc: KF_ACC(ACC_CYCLE[0]), out: SG.out[0] + 0.1 };
  var PH_START = { obj: 0, rel: SG.rel[0] + 0.01, acc: SG.acc[0] + 0.01, out: SG.out[0] + 0.01 };
  var KF = [{ t: KF_PH.obj, l: 'Objects' }];
  REL.forEach(function (r, i) { KF.push({ t: KF_REL(i), l: 'Relation ' + (i + 1) + ' / ' + REL.length }); });
  KF.push({ t: SG.rel[0] + REL.length * REL_DT + 0.2, l: 'All relations' });
  ACC_CYCLE.forEach(function (n) { KF.push({ t: KF_ACC(n), l: 'Accessibility · ' + n }); });
  KF.push({ t: KF_PH.out, l: 'Output' });
  function kfAt(t) { var k = 0; KF.forEach(function (x, i) { if (x.t <= t + 0.01) k = i; }); return k; }
  document.getElementById('rel-all').addEventListener('click', function (e) { e.preventDefault(); pause(); T = KF[REL.length + 1].t; render(); });
  document.getElementById('sg-prev').addEventListener('click', function () {
    pause(); pinObj = null; var k = KF.filter(function (x) { return x.t < T - 0.05; }); T = k.length ? k[k.length - 1].t : KF[0].t; render();
  });
  document.getElementById('sg-next').addEventListener('click', function () {
    pause(); pinObj = null; var k = KF.filter(function (x) { return x.t > T + 0.05; }); T = k.length ? k[0].t : KF[0].t; render();
  });
  var playEl = document.getElementById('sg-play');
  function playBtn() { playEl.innerHTML = paused ? '&#9654;' : '&#10074;&#10074;'; playEl.setAttribute('aria-label', paused ? 'Play' : 'Pause'); }
  playEl.addEventListener('click', function () { paused = !paused; pinObj = null; if (!paused && T >= SG_LEN - 0.01) T = 0; playBtn(); render(); });
  var sgHeld = false;
  scrub(document.getElementById('sg-progress'), function (f, dragging) { sgHeld = dragging; T = SG_LEN * f; accLast = null; render(); });
  var whereEl = document.getElementById('sg-where');

  // Final scene-graph output, same structure as the VLM response.
  var sgOut = { scene_description: {
    objects: ORDER.map(function (n) { return { name: n, category: OBJ[n].cat, color: OBJ[n].col, sides: SIDES[n] }; }),
    end_effectors: [{ name: 'end_effector_left', grasping: 'nothing' }, { name: 'end_effector_right', grasping: 'nothing' }],
    spatial_relationships: REL.map(function (r) { return { subject: r.s, relation: r.r, object: r.o }; })
  } };
  function esc(x) { return x.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  var jsonLines = JSON.stringify(sgOut, null, 2).split('\n').map(function (l) {
    return esc(l).replace(/"([^"]+)":/g, '<span class="j-k">"$1"</span>:')
      .replace(/: "accessible"/g, ': <span class="j-acc">"accessible"</span>')
      .replace(/: "(blocked[^"]*|not reachable)"/g, ': <span class="j-blk">"$1"</span>')
      .replace(/: "([^"]*)"/g, ': <span class="j-s">"$1"</span>');
  });
  document.getElementById('sg-json').innerHTML = jsonLines.join('\n');
  ['wheel', 'touchstart', 'mousedown'].forEach(function (ev) {   // reading the JSON pauses the sequence
    document.getElementById('sg-json').addEventListener(ev, function () { pause(); }, { passive: true });
  });

  // ======================= PLAN PANEL =======================
  var v = document.getElementById('lhv');
  v.defaultPlaybackRate = 0.5; v.playbackRate = 0.5;
  var plan = document.getElementById('plan');
  var stepEls = STEPS.map(function (s, i) {
    var d = document.createElement('div');
    d.className = 'step';
    d.innerHTML = '<div class="step-h"><b>Step ' + (i + 1) + '</b><span class="now">&#9679; executing</span></div><div class="fields">' +
      '<span class="chip f-primitive">' + s.p.toLowerCase() + '</span><span class="chip f-target">' + s.t + '</span>' +
      '<span class="chip f-mode">' + s.m + '</span><span class="chip f-contact">' + s.c + '</span><span class="chip f-side">' + s.s + '</span></div>';
    d.addEventListener('click', function () { v.currentTime = stageOfStep(i).t0 + 0.05; vidPlay(); });
    plan.appendChild(d);
    return d;
  });
  root.querySelectorAll('#tab-plan .tuple-legend .chip').forEach(function (c) {
    c.addEventListener('mouseenter', function () {
      plan.classList.add('dim');
      plan.querySelectorAll('.' + c.dataset.f).forEach(function (x) { x.classList.add('hl'); });
    });
    c.addEventListener('mouseleave', function () {
      plan.classList.remove('dim');
      plan.querySelectorAll('.hl').forEach(function (x) { x.classList.remove('hl'); });
    });
  });

  // ======================= GANTT + STAGES =======================
  var track = document.getElementById('g-track');
  var head = document.getElementById('g-head');
  document.getElementById('g-end').textContent = DUR.toFixed(1) + ' s';
  var blocks = [];
  function block(stage, cls, label) {
    var b = document.createElement('div');
    b.className = 'g-blk ' + cls + ((stage.t1 - stage.t0) / DUR < 0.08 ? ' narrow' : '');
    b.style.left = (100 * stage.t0 / DUR) + '%';
    b.style.width = 'calc(' + (100 * (stage.t1 - stage.t0) / DUR) + '% - 2px)';
    b.innerHTML = '<span>S' + stage.id + '</span><small>' + label + '</small>';
    b.title = 'Stage ' + stage.id + ': ' + stage.goal;
    b.addEventListener('click', function () { v.currentTime = stage.t0 + 0.05; vidPlay(); });
    track.appendChild(b);
    blocks.push({ el: b, s: stage });
  }
  STAGES.forEach(function (s) {
    if (s.lanes === 'dual') block(s, 'dual', s.short);
    else if (s.lanes === 'par') { block(s, 'L par', s.short[0]); block(s, 'R par', s.short[1]); }
    else block(s, s.lanes, s.short);
  });

  var stageBox = document.getElementById('stage-box');
  var current = null, cst = { pre: null, post: null };
  function renderStage(s) {
    var acts = s.steps.map(function (n) {
      var st = STEPS[n - 1];
      return '<div class="fields"><span class="chip f-primitive">' + st.p + '</span><span class="chip f-target">' + st.t + '</span>' +
        '<span class="chip f-mode">' + st.m + '</span><span class="chip f-contact">' + st.c + '</span><span class="chip f-side">' + st.s + '</span></div>';
    }).join('');
    stageBox.innerHTML =
      '<div class="stage-h"><b>Stage ' + s.id + (s.steps.length > 1 ? ' &middot; parallel' : '') + '</b><span>step' + (s.steps.length > 1 ? 's ' : ' ') + s.steps.join(' & ') + '</span></div>' +
      '<div class="acts">' + acts + '</div>' +
      '<div class="goal"><b>Local goal:</b> ' + s.goal + '</div>' +
      '<div class="cond-title">Pre-conditions <span class="verdict" id="lh-vd-pre">pending</span></div><ul class="conds" id="lh-c-pre">' +
      s.pre.map(function (c) { return '<li><span class="ck">&#10003;</span>' + c + '</li>'; }).join('') + '</ul>' +
      '<div class="cond-title">Post-conditions <span class="verdict" id="lh-vd-post">pending</span></div><ul class="conds" id="lh-c-post">' +
      s.post.map(function (c) { return '<li><span class="ck">&#10003;</span>' + c + '</li>'; }).join('') + '</ul>';
  }
  function mark(listId, vdId, ok) {
    var lis = stageBox.querySelectorAll('#' + listId + ' li');
    lis.forEach(function (li, i) { setTimeout(function () { li.classList.toggle('ok', ok); }, ok ? i * 90 : 0); });
    var vd = document.getElementById(vdId);
    if (vd) { vd.textContent = ok ? 'satisfied' : 'pending'; vd.classList.toggle('ok', ok); }
  }
  function stageAt(tv) { return STAGES.filter(function (x) { return tv >= x.t0 && tv < x.t1; })[0] || STAGES[STAGES.length - 1]; }

  // ======================= VALIDATION & RECOVERY =======================
  // One real robot clip per strategy (5x). The clip pauses at the failure while the validation loop is shown.
  // Texts follow the log format and the recovery module's own reasons; per-clip details are reconstructed from the videos (to verify).
  var REASON = {
    progress: 'The postcondition validator observed the scene moving closer to satisfying the postcondition between I_pre and I_post, even though it is not yet fully satisfied.',
    noMod: 'No concrete symbolic modification is supported.',
    replanOk: 'Global replanning remains available from the latest observed world state.',
    noChange: 'The completed action produced no verified target-state change and no postcondition improvement.',
    modOk: 'At least one explicit, represented symbolic change is supported by the failure report.',
    notApplicable: 'The current scene no longer supports the failed local stage.'
  };
  var CASES = {
    repeat: {
      clip: './static/videos/recovery_repeat.mp4', a: 7.6, ok: 12.8,
      src: '<em>Bottle Failure</em> &middot; &ldquo;Pick up the bottle&rdquo; &middot; 5&times; &middot; the clip pauses while the validator decides',
      goal: 'Grasp the bottle with the right end-effector.',
      act: ['grasp', 'bottle', 'single-arm (right)', 'with claw', 'right & left'], short: 'Grasp bottle', short2: 'Grasp bottle (again)',
      post: [{ c: 'end_effector_right is grasping bottle.', ok: false,
               why: 'The right end-effector has reached the bottle, but it is not grasping it.' }],
      cand: { repeat: [true, REASON.progress], modify: [false, REASON.noMod], replan: [true, REASON.replanOk] },
      dec: 'repeat', decWhy: 'Progress was observed and the stage still applies: the same action is executed again.',
      outcome: '<div class="cond-title">Attempt 2 &middot; same action</div>',
      done: '<ul class="vc"><li><span class="ic y">&#10003;</span><span class="c">end_effector_right is grasping bottle.</span><span class="why">Post-condition satisfied: the stage is completed.</span></li></ul>'
    },
    modify: {
      clip: './static/videos/recovery_modify.mp4', a: 9.2, ok: 14.6,
      src: '<em>Push Failure</em> &middot; &ldquo;Move the red box away from the white box&rdquo; &middot; 5&times; &middot; the clip pauses while the validator decides',
      goal: 'Push red_box away from white_box with the right arm.',
      act: ['push', 'red_box', 'single-arm (right)', 'without claw', 'right'], short: 'Push red_box', short2: 'Push red_box from the back',
      post: [{ c: 'red_box is away from white_box.', ok: false,
               why: 'The red box has not moved between the pre and post images.' }],
      cand: { repeat: [false, REASON.noChange], modify: [true, REASON.modOk], replan: [true, REASON.replanOk] },
      dec: 'modify', decWhy: 'The failure report supports concrete changes to symbolic fields already represented by the action.',
      outcome: '<div class="cond-title">Attempt 2 &middot; modified action</div>' +
        '<div class="diff"><span class="mono">Object contact side:</span><span class="chip f-side old">right</span>&rarr;<span class="chip f-side">back</span></div>',
      done: '<ul class="vc"><li><span class="ic y">&#10003;</span><span class="c">red_box is away from white_box.</span><span class="why">Post-condition satisfied: the stage is completed.</span></li></ul>'
    },
    replan: {
      clip: './static/videos/recovery_replan.mp4', a: 9.6, ok: 21.4,
      src: '<em>Stacked Boxes w/ Failure</em> &middot; &ldquo;Grasp the white box&rdquo; &middot; 5&times; &middot; the clip pauses while the validator decides',
      goal: 'Grasp red_box with both arms.',
      act: ['grasp', 'red_box', 'dual-arm symmetric', 'without claw', 'right & left'], short: 'Grasp red_box', short2: 'New plan: push red_box',
      post: [{ c: 'end_effector_left is grasping red_box.', ok: false, why: 'The grasp was prevented: the red box is still on top of the white box.' },
             { c: 'end_effector_right is grasping red_box.', ok: false, why: 'The grasp was prevented: the red box is still on top of the white box.' }],
      cand: { repeat: [false, REASON.notApplicable], modify: [false, REASON.noMod], replan: [true, REASON.replanOk] },
      dec: 'replan', decWhy: 'No local recovery strategy is sufficiently supported by the available evidence; replan from the latest world state.',
      outcome: '<div class="cond-title">New plan from the current scene</div><div class="newplan">' +
        [['push', 'red_box', 'single-arm (right)', 'without claw', 'back'],
         ['grasp', 'white_box', 'dual-arm symmetric', 'without claw', 'right & left']].map(function (a, i) {
          return '<div class="fields"><span class="k">Step ' + (i + 1) + '</span>' + chips(a) + '</div>';
        }).join('') + '</div>',
      done: '<ul class="vc"><li><span class="ic y">&#10003;</span><span class="c">end_effector_left/right are grasping white_box.</span><span class="why">The task goal is reached.</span></li></ul>'
    }
  };
  var CASE_ORDER = ['repeat', 'modify', 'replan'];
  CASE_ORDER.forEach(function (k) { CASES[k].key = k; });
  function chips(a) {
    return '<span class="chip f-primitive">' + a[0] + '</span><span class="chip f-target">' + a[1] + '</span><span class="chip f-mode">' + a[2] +
      '</span><span class="chip f-contact">' + a[3] + '</span><span class="chip f-side">' + a[4] + '</span>';
  }
  // Story clock: video 0..a, hold (validation shown, video paused), video a..end.
  var HOLD_B = [0, 1.8, 4.0, 7.0, 9.4], VEND = 21.9, MOD_DT = 3.6;
  function HD(C) { return HOLD_B[4] + USES[C.key].length * MOD_DT + 0.4; }   // validation hold for this case
  var BL = ['Execute the stage', 'Validate post-conditions', 'Post-condition violated', 'Recovery candidates', 'Decision', 'Re-invoke modules', 'Resume', 'Stage completed'];
  function beats(C) { var H = HD(C); return [0, C.a, C.a + HOLD_B[1], C.a + HOLD_B[2], C.a + HOLD_B[3], C.a + HOLD_B[4], C.a + H, C.a + H + (C.ok - C.a)]; }
  // Table II of the paper: modules re-invoked by each strategy (each one is a VLM query).
  var MODS = [['perc', 'Scene Perception'], ['rev', 'Action Revision'], ['plan', 'Manip. Planning'], ['sched', 'Scheduler']];
  var USES = { repeat: ['perc'], modify: ['perc', 'rev'], replan: ['perc', 'plan', 'sched'] };
  function vlen(C) { return VEND + HD(C); }
  function vidAt(C, st) { var H = HD(C); return st < C.a ? st : st < C.a + H ? C.a : st - H; }

  var vf = document.getElementById('vf');
  function vel(tag, attrs, parent) { return el(tag, attrs, parent || vf); }
  var vdefs = vel('defs', {});
  [['vfa', 'var(--rule)'], ['vfa-on', 'var(--accent)'], ['vfa-red', '#e5534b'], ['vfa-green', '#2da44e']].forEach(function (m) {
    var mk = vel('marker', { id: m[0], viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, vdefs);
    vel('path', { d: 'M0,0 L10,5 L0,10 z', style: 'fill:' + m[1] }, mk);
  });
  var gEdgesV = vel('g', {}), gNodesV = vel('g', {});
  var VN = {
    exec:    { x: 6,   y: 72,  w: 138, h: 50, t: 'Execute stage', s: 'stage' },
    check:   { x: 174, y: 72,  w: 138, h: 50, t: 'Validator', s: 'post-conditions' },
    next:    { x: 174, y: 6,   w: 138, h: 34, t: 'Next stage' },
    analyse: { x: 342, y: 72,  w: 138, h: 50, t: 'Failure analysis', s: 'failure report' },
    repeat:  { x: 516, y: 6,   w: 118, h: 50, t: 'Repeat', s: '1 VLM query' },
    modify:  { x: 516, y: 72,  w: 118, h: 50, t: 'Modify', s: '2 VLM queries' },
    replan:  { x: 516, y: 138, w: 118, h: 50, t: 'Replan', s: '3 VLM queries' }
  };
  Object.keys(VN).forEach(function (k) {
    var n = VN[k], g = vel('g', { 'class': 'vf-node' }, gNodesV);
    vel('rect', { x: n.x, y: n.y, width: n.w, height: n.h }, g);
    vel('text', { x: n.x + n.w / 2, y: n.y + n.h / 2 - (n.s ? 8 : 0) }, g).textContent = n.t;
    n.sub = vel('text', { 'class': 'sub', x: n.x + n.w / 2, y: n.y + n.h / 2 + 10 }, g); n.sub.textContent = n.s || '';
    if (n.y && k !== 'exec' && k !== 'check' && k !== 'analyse' && k !== 'next') {
      n.mark = vel('g', { 'class': 'mark' }, g);
      vel('circle', { cx: n.x + n.w - 2, cy: n.y + 2, r: 9 }, n.mark);
      n.markT = vel('text', { x: n.x + n.w - 2, y: n.y + 3, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, n.mark);
    }
    n.g = g;
  });
  var VE = {};
  function vedge(k, d, label, lx, ly, cls) {
    var g = vel('g', { 'class': 'vf-edge ' + (cls || '') }, gEdgesV);
    var p = vel('path', { d: d, 'marker-end': 'url(#vfa)' }, g);
    if (label) vel('text', { x: lx, y: ly }, g).textContent = label;
    VE[k] = { g: g, p: p };
  }
  vedge('e1', 'M144,97 L168,97');
  vedge('ok', 'M243,72 L243,45', 'satisfied', 278, 62);
  vedge('ko', 'M312,97 L336,97', 'violated', 324, 140);
  vedge('cr', 'M480,97 L498,97 L498,31 L510,31');
  vedge('cm', 'M480,97 L510,97');
  vedge('cp', 'M480,97 L498,97 L498,163 L510,163');
  vedge('rr', 'M634,31 L638,31 L638,200 L75,200 L75,128', 'retry: same action', 300, 195, 'ret');
  vedge('rm', 'M634,97 L638,97 L638,200 L75,200 L75,128', 'retry: modified action', 300, 195, 'ret');
  vedge('rp', 'M634,163 L638,163 L638,200 L75,200 L75,128', 'execute the new plan', 300, 195, 'ret');

  // strip of the pipeline modules re-invoked by the chosen strategy
  var gMods = vel('g', { 'class': 'vf-mods' });
  vel('rect', { 'class': 'strip', x: 2, y: 210, width: 636, height: 52 }, gMods);
  vel('text', { 'class': 'mt', x: 52, y: 230 }, gMods).textContent = 'Re-invoked';
  var qText = vel('text', { 'class': 'mq', x: 52, y: 248 }, gMods);
  var MN = {};
  MODS.forEach(function (m, i) {
    var x = 106 + i * 133, g = vel('g', { 'class': 'vf-mod' }, gMods);
    vel('rect', { x: x, y: 217, width: 124, height: 38 }, g);
    vel('text', { x: x + 62, y: 236 }, g).textContent = m[1];
    var bd = vel('g', { 'class': 'qb' }, g);
    vel('circle', { cx: x + 122, cy: 219, r: 8 }, bd);
    var bt = vel('text', { x: x + 122, y: 220 }, bd);
    MN[m[0]] = { g: g, bt: bt };
    g.addEventListener('click', function () {
      var C = CASES[vcase], i = USES[vcase].indexOf(m[0]);
      if (i < 0) return;
      vpause(); seekVal(beats(C)[5] + i * MOD_DT + 0.05); render();
    });
  });

  // Input and output of each re-invoked module, per case (reconstructed from the videos in the log format; to verify).
  function J(o) {                               // pretty JSON with the site's colours
    return JSON.stringify(o, null, 1).replace(/\n\s*/g, function (m) { return '\n' + '  '.repeat(m.length - 1); })
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/"([^"]+)":/g, '<span class="j-k">"$1"</span>:')
      .replace(/: "accessible"/g, ': <span class="j-acc">"accessible"</span>')
      .replace(/: "(blocked[^"]*|not reachable)"/g, ': <span class="j-blk">"$1"</span>')
      .replace(/: "([^"]*)"/g, ': <span class="j-s">"$1"</span>');
  }
  var IMG = '<span class="io-ic">&#9635;</span>', TXT = '<span class="io-ic">&#8801;</span>';
  var IO = {
    repeat: {
      perc: { in: [IMG + 'Current image <b>I<sub>post</sub></b>', TXT + 'Object poses'],
              out: J({ objects: [{ name: 'bottle', sides: { left: 'accessible', right: 'accessible', top: 'accessible', bottom: 'blocked by the table' } }],
                       end_effectors: [{ name: 'end_effector_right', grasping: 'nothing' }] }),
              note: 'The stage is then re-executed unchanged.' }
    },
    modify: {
      perc: { in: [IMG + 'Current image <b>I<sub>post</sub></b>', TXT + 'Object poses'],
              out: J({ objects: [{ name: 'red_box', sides: { right: 'accessible', back: 'accessible', left: 'blocked by white_box' } }],
                       spatial_relationships: [{ subject: 'red_box', relation: 'right of', object: 'white_box' }] }) },
      rev:  { in: [TXT + 'Failed action: <span class="mono">push &middot; red_box &middot; single-arm (right) &middot; without claw &middot; right</span>',
                   TXT + 'Violated: <span class="mono">red_box is away from white_box.</span>',
                   IMG + 'Previous attempts: <b>I<sub>pre</sub></b>, <b>I<sub>post</sub></b>',
                   TXT + 'Values already tried in <b>L<sub>i</sub></b>: <span class="mono">side = right</span>'],
              out: J({ modification_supported: true, modifications: [{ field: 'Object contact side', new_value: 'back',
                       justification: 'Pushing from the right did not move the box; pushing from the back moves it away from the white box.' }] }) }
    },
    replan: {
      perc: { in: [IMG + 'Current image <b>I<sub>post</sub></b>', TXT + 'Object poses'],
              out: J({ spatial_relationships: [{ subject: 'red_box', relation: 'on top of', object: 'white_box' }],
                       objects: [{ name: 'white_box', sides: { top: 'blocked by red_box' } }] }) },
      plan: { in: [TXT + 'Task: <q>Grasp the white box.</q>', TXT + 'Updated scene graph',
                   TXT + 'Failure summary: stage 1 <span class="mono">grasp red_box</span>, grasp prevented',
                   TXT + 'Strategies already tried in <b>L<sub>i</sub></b>'],
              out: J([{ Step_id: 1, 'Action concept': 'Push', Target: 'red_box', 'Manipulation mode': 'single-arm (right)', 'Contact mode': 'without claw', 'Object contact side': 'back' },
                      { Step_id: 2, 'Action concept': 'Grasp', Target: 'white_box', 'Manipulation mode': 'dual-arm symmetric', 'Contact mode': 'without claw', 'Object contact side': 'right & left' }]) },
      sched: { in: [TXT + 'New action sequence (2 steps)'],
               out: J([{ Stage_id: 1, Step_id: [1], Local_goal: 'Push red_box off white_box.', Postconditions: ['The top of white_box is accessible.'] },
                       { Stage_id: 2, Step_id: [2], Local_goal: 'Grasp white_box with both arms.', Postconditions: ['end_effector_left is grasping white_box.', 'end_effector_right is grasping white_box.'] }]) }
    }
  };
  function ioCard(mod, n, tot) {
    var d = IO[vcase][mod], name = MODS.filter(function (m) { return m[0] === mod; })[0][1];
    return '<div class="mio" data-mi="' + (n - 1) + '"><div class="mio-h"><span class="qn">' + n + '</span>' + name +
      '<span class="io-q">VLM query ' + n + ' of ' + tot + '</span></div>' +
      '<div class="io-l">Input</div><ul class="mio-in">' + d.in.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' +
      '<div class="io-l">Output</div><pre class="json">' + d.out + '</pre>' +
      (d.note ? '<div class="io-note">' + d.note + '</div>' : '') + '</div>';
  }

  var valBody = document.getElementById('val-body'), valDiagram = document.getElementById('val-diagram');
  var vv = document.getElementById('valv');
  var caseBtns = root.querySelectorAll('.val-cases .sg-phase');
  var vcase = null, ST = 0, vpaused = false, vblks = [], vlastBeat = -1, vlastMod = -1;
  function buildCase(k) {
    vcase = k;
    var C = CASES[k];
    caseBtns.forEach(function (b) { b.classList.toggle('is-active', b.dataset.case === k); });
    if (vv.getAttribute('src') !== C.clip) { vv.setAttribute('src', C.clip); vv.load(); }
    var bad = C.post.filter(function (p) { return !p.ok; }).length;
    valBody.innerHTML =
      '<div class="val-blk" data-k="0"><div class="goal"><b>Local goal:</b> ' + C.goal + '</div><div class="fields">' + chips(C.act) + '</div></div>' +
      '<div class="val-blk" data-k="1"><div class="cond-title">Post-conditions <span class="verdict" data-k="2">violated</span></div><ul class="vc">' +
        C.post.map(function (p) {
          return '<li data-k="2"><span class="ic ' + (p.ok ? 'y">&#10003;' : 'n">&#10007;') + '</span><span class="c">' + p.c + '</span><span class="why">' + p.why + '</span></li>';
        }).join('') + '</ul></div>' +
      '<div class="val-blk" data-k="3"><div class="cond-title">Recovery candidates</div><ul class="vc">' +
        CASE_ORDER.map(function (s) {
          var c = C.cand[s];
          return '<li data-s="' + s + '"><span class="ic ' + (c[0] ? 'y">&#10003;' : 'g">&#10007;') + '</span><span class="c">' + s + ' &middot; ' + (c[0] ? 'admissible' : 'not admissible') + '</span><span class="why">' + c[1] + '</span></li>';
        }).join('') + '</ul></div>' +
      '<div class="val-blk" data-k="4"><div class="val-dec">Decision: <b class="d">' + C.dec + '</b><span class="why">' + C.decWhy + '</span></div></div>' +
      '<div class="val-blk" data-k="5"><div class="cond-title">Modules re-invoked <span class="verdict q">' + USES[k].length + ' VLM quer' + (USES[k].length > 1 ? 'ies' : 'y') + '</span></div>' +
        '<div class="mods">' + MODS.map(function (m) {
          var on = USES[k].indexOf(m[0]) >= 0;
          return '<span class="mod' + (on ? ' on' : '') + '">' + (on ? '&#10003; ' : '&times; ') + m[1] + '</span>';
        }).join('') + '</div>' +
        USES[k].map(function (m, i) { return ioCard(m, i + 1, USES[k].length); }).join('') + '</div>' +
      '<div class="val-blk" data-k="6">' + C.outcome + '</div>' +
      '<div class="val-blk" data-k="7">' + C.done + '</div>';
    vblks = valBody.querySelectorAll('[data-k]');
    vlastBeat = -1; vlastMod = -1; valBody.scrollTop = 0;
    VN.exec.sub.textContent = C.short;
    if (tab === 'val') note.innerHTML = C.src;
  }
  function vbeat(C, t) { var b = 0; beats(C).forEach(function (x, i) { if (t >= x) b = i; }); return b; }
  function seekVal(st) {                       // jump the story (and the clip) to st, paused
    var C = CASES[vcase];
    ST = Math.max(0, Math.min(st, vlen(C) - 0.01));
    vv.pause();
    try { vv.currentTime = vidAt(C, ST); } catch (e) {}
  }
  function valTick(dt) {
    var C = CASES[vcase];
    if (vpaused) return;
    if (ST < C.a) {
      if (vv.paused) vv.play().catch(function () {});
      ST = vv.currentTime;
      if (ST >= C.a) { vv.pause(); ST = C.a; }
    } else if (ST < C.a + HD(C)) {
      if (!vv.paused) vv.pause();
      ST += dt;
      if (ST >= C.a + HD(C)) { try { vv.currentTime = C.a; } catch (e) {} vv.play().catch(function () {}); }
    } else {
      if (vv.paused && !vv.ended) vv.play().catch(function () {});
      ST = Math.max(ST, vv.currentTime + HD(C));
      if (vv.ended || vv.currentTime >= VEND - 0.08) {     // next case, like a story: repeat -> modify -> replan
        buildCase(CASE_ORDER[(CASE_ORDER.indexOf(vcase) + 1) % 3]); ST = 0;
        try { vv.currentTime = 0; } catch (e) {}
      }
    }
  }
  function renderVal() {
    var C = CASES[vcase], t = ST, b = vbeat(C, t);
    document.getElementById('val-bar').style.width = (100 * t / vlen(C)) + '%';
    document.getElementById('val-where').textContent = (b + 1) + ' / ' + BL.length + ' · ' + BL[b];
    vblks.forEach(function (x) {
      var k = +x.dataset.k;
      if (x.classList.contains('val-blk')) x.classList.toggle('pending', k > b);
      else x.style.visibility = k > b ? 'hidden' : '';
    });
    if (b !== vlastBeat) {
      vlastBeat = b;
      var cur = valBody.querySelector('.val-blk[data-k="' + b + '"]');
      if (cur) valBody.scrollTop = Math.max(0, cur.offsetTop + cur.offsetHeight - valBody.clientHeight + 8);
    }
    valBody.querySelectorAll('li[data-s]').forEach(function (li) { li.classList.toggle('chosen', b >= 4 && li.dataset.s === C.dec); });
    function node(k, cls) { var n = VN[k].g; ['on', 'good', 'bad', 'chosen', 'dim'].forEach(function (c) { n.classList.toggle(c, cls.indexOf(c) >= 0); }); }
    function edge(k, cls) {
      var e = VE[k]; ['on', 'red', 'green', 'show'].forEach(function (c) { e.g.classList.toggle(c, cls.indexOf(c) >= 0); });
      e.p.setAttribute('marker-end', 'url(#' + (cls.indexOf('red') >= 0 ? 'vfa-red' : cls.indexOf('green') >= 0 ? 'vfa-green' : cls.indexOf('on') >= 0 ? 'vfa-on' : 'vfa') + ')');
    }
    var done = b >= 7;
    VN.exec.sub.textContent = b >= 6 ? C.short2 : C.short;
    // modules: light up one by one during the re-invoke beat, then stay lit while resuming
    var use = USES[vcase], tm = t - beats(C)[5], nOn = b < 5 ? 0 : b > 5 ? use.length : Math.min(use.length, Math.floor(tm / MOD_DT) + 1);
    MODS.forEach(function (m) {
      var i = use.indexOf(m[0]), N = MN[m[0]];
      N.g.classList.toggle('on', i >= 0 && i < nOn && !done);
      N.g.classList.toggle('used', i >= 0 && i < nOn && done);
      N.g.classList.toggle('off', b >= 5 && i < 0);
      N.bt.textContent = i >= 0 ? i + 1 : '';
    });
    qText.textContent = b < 5 ? '' : nOn + ' VLM quer' + (nOn === 1 ? 'y' : 'ies');
    var cards = valBody.querySelectorAll('.mio');
    cards.forEach(function (c, i) { c.classList.toggle('pending', i >= nOn); c.classList.toggle('now', b === 5 && i === nOn - 1); });
    if (nOn !== vlastMod) {                    // follow the newest module card
      vlastMod = nOn;
      var lastCard = cards[nOn - 1];
      if (lastCard && b === 5) valBody.scrollTop = Math.max(0, lastCard.offsetTop + lastCard.offsetHeight - valBody.clientHeight + 8);
    }
    node('exec', b === 0 || b === 6 ? ['on'] : []);
    node('check', b === 1 ? ['on'] : done ? ['good'] : b >= 2 ? ['bad'] : []);
    node('next', done ? ['good'] : ['dim']);
    node('analyse', b === 3 ? ['on'] : b >= 4 && !done ? [] : b < 3 || done ? ['dim'] : []);
    CASE_ORDER.forEach(function (s) {
      var n = VN[s], adm = C.cand[s][0];
      n.mark.classList.toggle('on', b >= 3 && !done);
      n.mark.classList.toggle('yes', adm); n.mark.classList.toggle('no', !adm);
      n.markT.textContent = adm ? '✓' : '✗';
      node(s, b < 3 ? ['dim'] : b >= 4 ? (s === C.dec ? (done ? [] : ['chosen']) : ['dim']) : (adm ? [] : ['dim']));
    });
    edge('e1', b >= 1 ? ['on'] : []);
    edge('ok', done ? ['green'] : []);
    edge('ko', b >= 2 && !done ? ['red'] : []);
    ['cr', 'cm', 'cp'].forEach(function (k, i) { edge(k, b >= 4 && !done && C.dec === CASE_ORDER[i] ? ['on'] : []); });
    var top = VE[{ repeat: 'cr', modify: 'cm', replan: 'cp' }[C.dec]].g;
    if (gEdgesV.lastChild !== top) gEdgesV.appendChild(top);       // chosen branch above the grey ones
    ['rr', 'rm', 'rp'].forEach(function (k, i) { edge(k, b === 6 && C.dec === CASE_ORDER[i] ? ['on', 'show'] : []); });
  }
  function vpause() { vpaused = true; vv.pause(); vPlayBtn(); }
  var vPlay = document.getElementById('val-play');
  function vPlayBtn() { vPlay.innerHTML = vpaused ? '&#9654;' : '&#10074;&#10074;'; vPlay.setAttribute('aria-label', vpaused ? 'Play' : 'Pause'); }
  vPlay.addEventListener('click', function () {
    vpaused = !vpaused;
    if (vpaused) vv.pause();
    else { var C = CASES[vcase]; if (ST >= vlen(C) - 0.05) seekVal(0); try { vv.currentTime = vidAt(C, ST); } catch (e) {} }
    vPlayBtn(); render();
  });
  caseBtns.forEach(function (b) { b.addEventListener('click', function () {
    buildCase(b.dataset.case); seekVal(0); vpaused = false; vPlayBtn(); render();
  }); });
  document.getElementById('val-next').addEventListener('click', function () {
    vpause(); var C = CASES[vcase], B = beats(C), b = vbeat(C, ST);
    if (b < B.length - 1) seekVal(B[b + 1] + 0.01);
    else { buildCase(CASE_ORDER[(CASE_ORDER.indexOf(vcase) + 1) % 3]); seekVal(0.01); }
    render();
  });
  document.getElementById('val-prev').addEventListener('click', function () {
    vpause(); var C = CASES[vcase], B = beats(C), b = vbeat(C, ST);
    if (ST > B[b] + 0.3) seekVal(B[b] + 0.01);
    else if (b > 0) seekVal(B[b - 1] + 0.01);
    else { buildCase(CASE_ORDER[(CASE_ORDER.indexOf(vcase) + 2) % 3]); seekVal(beats(CASES[vcase])[7] + 0.01); }
    render();
  });
  var valHeld = false, valWasPaused = false;
  scrub(document.getElementById('val-progress'), function (f, dragging) {
    if (dragging && !valHeld) { valWasPaused = vpaused; vpaused = true; }
    valHeld = dragging;
    seekVal(vlen(CASES[vcase]) * f);
    if (!dragging) { vpaused = valWasPaused; vPlayBtn(); }
    render();
  });
  buildCase('repeat');

  // ======================= PLAN / EXEC VIDEO CONTROLS =======================
  var vidPaused = false, vidHeld = false;
  function vidPlay() { vidPaused = false; if (running) v.play().catch(function () {}); vidBtns(); }
  function vidPause() { vidPaused = true; v.pause(); vidBtns(); }
  function vidBtns() {
    ['plan', 'exec'].forEach(function (k) {
      var b = document.getElementById(k + '-play');
      b.innerHTML = vidPaused ? '&#9654;' : '&#10074;&#10074;'; b.setAttribute('aria-label', vidPaused ? 'Play' : 'Pause');
    });
  }
  function vidSeek(t) { v.currentTime = Math.max(0, Math.min(DUR - 0.05, t)); render(); }
  var STARTS = STAGES.map(function (x) { return x.t0; });
  ['plan', 'exec'].forEach(function (k) {
    document.getElementById(k + '-play').addEventListener('click', function () { if (vidPaused) vidPlay(); else vidPause(); });
    document.getElementById(k + '-next').addEventListener('click', function () {
      vidPause(); var n = STARTS.filter(function (x) { return x > v.currentTime + 0.1; }); vidSeek((n.length ? n[0] : 0) + 0.05);
    });
    document.getElementById(k + '-prev').addEventListener('click', function () {
      vidPause(); var tv = v.currentTime, cur = stageAt(tv);
      var p = tv > cur.t0 + 0.4 ? cur.t0 : (STARTS.filter(function (x) { return x < cur.t0 - 0.01; }).pop() || 0);
      vidSeek(p + 0.05);
    });
    scrub(document.getElementById(k + '-progress'), function (f, dragging) {
      if (dragging && !vidHeld) v.pause();
      vidHeld = dragging;
      vidSeek(DUR * f);
      if (!dragging && !vidPaused && running) v.play().catch(function () {});
    });
  });
  function vidCtl(k) {
    var tv = v.currentTime, s = stageAt(tv);
    document.getElementById(k + '-bar').style.width = (100 * tv / DUR) + '%';
    document.getElementById(k + '-where').textContent = k === 'plan'
      ? 'Step' + (s.steps.length > 1 ? 's ' : ' ') + s.steps.join(' & ') + ' / ' + STEPS.length
      : 'Stage ' + s.id + ' / ' + STAGES.length + (s.steps.length > 1 ? ' \u00b7 parallel' : '');
  }

  // ======================= TABS + CLOCK =======================
  var tab = 'sg', T = 0, last = 0, running = false;
  var media = document.getElementById('media');
  var tabs = root.querySelectorAll('.ip-tab');
  var gantt = document.getElementById('gantt');
  var note = document.getElementById('media-note');
  var NOTES = {
    sg: '<em>Long Horizon</em> &middot; initial scene &middot; left/right are in the robot’s frame (mirrored w.r.t. the camera)',
    plan: '<em>Long Horizon</em> &middot; 5&times; &middot; click a step to jump to it',
    exec: '<em>Long Horizon</em> &middot; 5&times; &middot; click a stage in the timeline to jump to it',
    val: 'Failures injected on the real robot &middot; the clip pauses while the validator decides'
  };

  function setTab(k) {
    tab = k;
    tabs.forEach(function (x) { x.classList.toggle('is-active', x.dataset.tab === k); });
    ['sg', 'plan', 'exec', 'val'].forEach(function (p) { document.getElementById('tab-' + p).classList.toggle('is-active', p === k); });
    gantt.hidden = k !== 'exec';
    media.classList.toggle('show-video', k === 'plan' || k === 'exec');
    media.classList.toggle('show-val', k === 'val');
    note.innerHTML = k === 'val' && vcase ? CASES[vcase].src : NOTES[k];
    if (k === 'sg') { v.pause(); T = 0; pinObj = null; }
    else if (k === 'val') { v.pause(); vpaused = false; vPlayBtn(); buildCase('repeat'); ST = 0; try { vv.currentTime = 0; } catch (e) {} }
    else { v.currentTime = 0; v.playbackRate = RATE; current = null; planShown = null; vidPlay(); }
    if (k !== 'val') vv.pause();
    valDiagram.hidden = k !== 'val';
    render();
  }
  tabs.forEach(function (tb) { tb.addEventListener('click', function () { setTab(tb.dataset.tab); }); });

  function renderSG() {
    var t = Math.min(T, SG_LEN - 0.001);
    var ph = t < SG.rel[0] ? 'obj' : t < SG.acc[0] ? 'rel' : t < SG.out[0] ? 'acc' : 'out';
    media.classList.remove('phase-obj', 'phase-rel', 'phase-acc', 'phase-ee');
    media.classList.add('phase-obj');
    media.classList.toggle('phase-acc', ph === 'acc');
    phaseBtns.forEach(function (b) { b.classList.toggle('is-active', b.dataset.ph === ph); });
    views.forEach(function (x) { x.classList.toggle('is-active', x.dataset.view === ph); });
    sgBar.style.width = (100 * t / SG_LEN) + '%';

    var focus = null, selObj = null, only = null, plain = false;

    // --- objects appear one by one (and stay visible in the next phases)
    var nObj = Math.floor((t - SG.obj[0]) / ((SG.obj[1] - SG.obj[0] - 0.6) / ORDER.length)) + 1;
    ORDER.forEach(function (n, i) { objLis[i].classList.toggle('pending', i >= nObj); });

    // --- relations: one at a time, then all; a clicked one stays highlighted
    var tr = t - SG.rel[0], cur = -1, all = false;
    if (ph === 'rel') { cur = Math.floor(tr / REL_DT); if (cur >= REL.length) { all = true; cur = -1; } }
    drawGraph(all ? Math.min(1, (tr - REL.length * REL_DT) / 0.9) : 0, hoverRel);
    REL.forEach(function (r, i) {
      var show = ph === 'rel' && i === cur;
      r.g.style.display = show ? '' : 'none';
      r.g.classList.toggle('faint', all && hoverRel !== null && hoverRel !== i);
      if (show && i === cur) {           // draw the arrow progressively
        var f = Math.min(1, (tr - i * REL_DT) / 0.6);
        r.ln.style.strokeDasharray = r.len; r.ln.style.strokeDashoffset = r.len * (1 - f); r.bd.style.opacity = f < 0.5 ? 0 : 1;
      } else { r.ln.style.strokeDasharray = ''; r.ln.style.strokeDashoffset = ''; }
      relLis[i].classList.toggle('pending', ph === 'rel' && !all && i > cur);
      relLis[i].classList.toggle('sel', ph === 'rel' && (i === cur || (all && hoverRel === i)));
    });
    if (ph === 'rel') {
      var ri = cur >= 0 ? cur : hoverRel;
      if (cur >= 0) focus = [REL[cur].s, REL[cur].o];
    }

    // --- accessibility: only the object being analysed is shown
    if (ph === 'acc') {
      var a = Math.min(Math.floor((t - SG.acc[0]) / ((SG.acc[1] - SG.acc[0]) / ACC_CYCLE.length)), ACC_CYCLE.length - 1);
      selObj = ACC_CYCLE[a];
      if (selObj !== accLast) { accLast = selObj; accSince = t; }
      plain = !paused && t - accSince < 0.8;   // plain box first, then the coloured sides (straight to the sides when paused/clicked)
      only = selObj;
      fillSides(selObj);
      drawSides(plain ? null : selObj);
    } else { drawSides(null); accLast = null; }

    whereEl.textContent = KF[kfAt(t)].l;

    if (ph === 'obj' && (hoverObj || pinObj)) focus = [hoverObj || pinObj];
    ORDER.forEach(function (n, i) { objLis[i].classList.toggle('sel', ph === 'obj' && n === (hoverObj || pinObj)); });
    ORDER.forEach(function (n, i) {
      var e = objEls[n];
      e.classList.toggle('on', i < nObj);
      e.classList.toggle('hidden', !!only && n !== only || all);
      e.classList.toggle('plain-hide', !!only && n === only && !plain);
      e.classList.toggle('faded', !!focus && focus.indexOf(n) < 0);
      e.classList.toggle('sel', n === selObj && plain || ph === 'obj' && n === pinObj);
    });
  }

  var planShown = null;
  function renderPlan() {
    var tv = v.currentTime, s = stageAt(tv);
    stepEls.forEach(function (d, i) { d.classList.toggle('is-active', s.steps.indexOf(i + 1) >= 0); });
    if (s === planShown) return;              // scroll only when the step changes, so the list can be scrolled freely
    planShown = s;
    var e = stepEls[s.steps[0] - 1];
    plan.scrollTop = Math.max(0, e.offsetTop - plan.clientHeight / 2 + e.offsetHeight);
  }

  function renderExec() {
    var tv = v.currentTime;
    head.style.left = (100 * tv / DUR) + '%';
    var s = stageAt(tv);
    if (s !== current) { current = s; renderStage(s); cst = { pre: null, post: null }; }
    blocks.forEach(function (b) { b.el.classList.toggle('is-active', b.s === s); });
    var pre = tv >= s.t0 + 0.15, post = tv >= s.t1 - 0.35;
    if (pre !== cst.pre) { mark('lh-c-pre', 'lh-vd-pre', pre); cst.pre = pre; }
    if (post !== cst.post) { mark('lh-c-post', 'lh-vd-post', post); cst.post = post; }
  }

  function render() {
    if (tab === 'sg') renderSG();
    else setStatus('');
    if (tab === 'plan') { renderPlan(); vidCtl('plan'); }
    if (tab === 'exec') { renderExec(); vidCtl('exec'); }
    if (tab === 'val') renderVal();
  }

  function tick(now) {
    if (!running) return;
    var dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (tab === 'sg' && !paused && !sgHeld) {
      T += dt;
      if (T >= SG_LEN + HOLD) { T = 0; pinObj = null; }   // loop, like the videos
    }
    if (tab === 'val') valTick(dt);
    render();
    requestAnimationFrame(tick);
  }

  function start() { if (running) return; running = true; last = performance.now(); if ((tab === 'plan' || tab === 'exec') && !vidPaused) v.play().catch(function () {}); requestAnimationFrame(tick); }
  function stop() { running = false; v.pause(); vv.pause(); }

  // Run while the section is on screen.
  setTab('sg');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) start(); else stop(); });
  }, { threshold: 0.25 });
  io.observe(root);

})();
