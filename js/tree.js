/* tree.js — 반짝이는 크리스마스 트리 배경
 * 사용법: <canvas id="xmas"></canvas> 를 두고 이 파일을 불러오면 됩니다.
 * 캔버스는 CSS로 정한 크기를 그대로 채웁니다.
 */
(() => {
  'use strict';
  const canvas = document.getElementById('xmas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  // 조절 손잡이
  const SNOW = 1.0;      // 내리는 눈의 양 (0 = 없음, 2 = 펑펑)
  const SPIN = 0.06;     // 전구 줄이 트리를 감아 도는 속도 (1초에 몇 바퀴)
  const TWINKLE = 1.0;   // 전구가 반짝이는 속도

  const TAU = Math.PI * 2;
  const FPS = 30;
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = REDUCED ? 0.3 : 1;
  // 트리 가로 위치: <canvas data-tree-x="0.8"> 처럼 지정 (0.5 = 가운데). 좁은 화면에서는 항상 가운데
  const TREE_X = parseFloat(canvas.dataset.treeX) || 0.5;

  /* ---------- 난수 · 노이즈 ---------- */
  let seed = 1225;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const TBL = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) TBL[i] = rnd();
  const smooth = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
  function n1(x) {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    const a = TBL[i & 1023], b = TBL[(i + 1) & 1023];
    return a + (b - a) * u;
  }
  function h2(x, y) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return TBL[(h ^ (h >>> 16)) & 1023];
  }

  // 전구 색: 금빛, 빨강, 따뜻한 흰색, 파랑, 주황, 초록
  const LIGHTS = [[255, 196, 90], [255, 70, 70], [255, 240, 215], [110, 180, 255], [255, 140, 50], [120, 255, 170]];
  const NEEDLES = '*^*^01*^+*';

  /* ---------- 트리 모양 ---------- */
  // f: 0(꼭대기) ~ 1(밑동). 4단으로 층이 진 원뿔. 반지름과 그 층에서의 위치(p)를 돌려줌
  let tierP = 0;
  function halfW(f) {
    let best = 0; tierP = 0;
    for (let k = 0; k < 4; k++) {
      const a = k === 0 ? 0 : k / 4 - 0.08, b = (k + 1) / 4;
      if (f < a || f > b) continue;
      const p = (f - a) / (b - a);
      const w = (0.2 + 0.8 * b) * 0.42 * (0.32 + 0.68 * p);
      if (w > best) { best = w; tierP = p; }
    }
    return best * Th;
  }

  /* ---------- 크기에 따라 다시 만드는 것들 ---------- */
  let W, H, dpr, G, cx, top, Th, Tb, cw, chH;
  let bgC, treeC, glowC, glowX, haloC, haloX;
  let stars = [], flakes = [], ornaments = [], gifts = [], glints = [], strands = [];

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    return [c, c.getContext('2d')];
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.width = Math.round((canvas.clientWidth || innerWidth) * dpr);
    H = canvas.height = Math.round((canvas.clientHeight || innerHeight) * dpr);
    G = Math.round(H * 0.83);                       // 눈밭 높이
    cx = W * (W / dpr < 900 ? 0.5 : TREE_X);
    const room = Math.min(cx, W - cx) - 24 * dpr;   // 트리가 화면 밖으로 나가지 않게
    const total = Math.min(H * 0.68, W * 0.95, room / 0.4); // 트리 전체 높이(줄기 포함)
    Tb = G - total * 0.07;                          // 잎이 끝나는 곳
    top = G - total;
    Th = Tb - top;
    chH = Math.round(11 * dpr); cw = Math.round(chH * 0.62);

    [glowC, glowX] = makeCanvas(W / 6, H / 6);
    [haloC, haloX] = makeCanvas(W / 18, H / 18);

    buildBackground();
    buildTreeBody();

    stars = [];
    for (let i = 0; i < W * G / (dpr * dpr) / 3500; i++) {
      stars.push({ x: rnd() * W, y: Math.pow(rnd(), 1.5) * G * 0.85, big: rnd() < 0.1, rate: 0.5 + rnd() * 2, ph: rnd() * TAU });
    }
    flakes = [];
    for (let i = 0; i < W * H / (dpr * dpr) / 2600 * SNOW; i++) {
      flakes.push({ x: rnd() * W, y: rnd() * H, z: 0.25 + rnd() * 0.75, ph: rnd() * TAU, sw: 0.5 + rnd() });
    }
    ornaments = [];
    for (let i = 0; i < 26; i++) {
      ornaments.push({ f: 0.16 + rnd() * 0.8, th: rnd() * TAU, col: [[200, 30, 50], [230, 175, 60], [60, 110, 220], [210, 215, 230]][i % 4], r: 0.75 + rnd() * 0.5 });
    }
    // 전구 줄 2가닥 (트리를 나선으로 감음)
    strands = [];
    for (let s = 0; s < 2; s++) {
      const n = Math.round(70 + Th / dpr / 6);
      const bulbs = [];
      for (let i = 0; i < n; i++) bulbs.push({ a: 0.05 + 0.92 * (i / n), col: LIGHTS[(i + s * 3) % LIGHTS.length], rate: 1 + rnd() * 2.5, ph: rnd() * TAU });
      strands.push({ off: s * Math.PI + 0.4, turns: 5.5, bulbs });
    }
    const gs = Th * 0.075;
    gifts = [
      { x: cx - gs * 2.6, w: gs * 1.5, h: gs * 1.1, box: '#a3162b', rib: '#f2c14e' },
      { x: cx + gs * 1.0, w: gs * 1.2, h: gs * 1.4, box: '#1f4f9c', rib: '#e8eef8' },
      { x: cx + gs * 2.4, w: gs * 1.0, h: gs * 0.8, box: '#d9a43a', rib: '#b0182f' },
      { x: cx - gs * 4.0, w: gs * 1.0, h: gs * 0.75, box: '#2e7a4f', rib: '#f2e6c9' },
    ];
    glints = [];
    for (let i = 0; i < W / dpr / 7; i++) glints.push({ x: rnd() * W, y: G + Math.pow(rnd(), 0.8) * (H - G), rate: 0.5 + rnd() * 1.5, ph: rnd() * TAU });
  }

  function buildBackground() {
    let x;
    [bgC, x] = makeCanvas(W, H);
    const g = x.createLinearGradient(0, 0, 0, G);
    g.addColorStop(0, '#040716');
    g.addColorStop(0.6, '#0c1636');
    g.addColorStop(1, '#1d2b55');
    x.fillStyle = g; x.fillRect(0, 0, W, H);

    // 화면 전체 옅은 점 격자
    x.fillStyle = 'rgba(160,190,255,0.05)';
    const d = Math.max(1, Math.round(dpr));
    for (let py = chH / 2; py < H; py += chH) for (let px = cw / 2; px < W; px += cw) x.fillRect(px, py, d, d);

    // 먼 언덕과 숲
    const farY = G - H * 0.05;
    x.fillStyle = '#16244a';
    x.beginPath(); x.moveTo(0, H);
    for (let px = 0; px <= W; px += 4 * dpr) x.lineTo(px, farY - 18 * dpr * n1(px / dpr / 160 + 3));
    x.lineTo(W, H); x.fill();
    x.fillStyle = '#0a1430';
    for (let px = 0; px < W; px += (3 + rnd() * 5) * dpr) {
      if (Math.abs(px - cx) < Th * 0.5 || n1(px / dpr / 50 + 90) < 0.4) continue;
      const base = farY - 18 * dpr * n1(px / dpr / 160 + 3) + 4 * dpr;
      const h = (10 + rnd() * 22) * dpr;
      x.beginPath(); x.moveTo(px, base - h); x.lineTo(px - h * 0.22, base); x.lineTo(px + h * 0.22, base); x.fill();
    }

    // 눈밭
    const sg = x.createLinearGradient(0, G - 20 * dpr, 0, H);
    sg.addColorStop(0, '#8fa3c8');
    sg.addColorStop(1, '#c9d6ec');
    x.fillStyle = sg;
    x.beginPath(); x.moveTo(0, H);
    for (let px = 0; px <= W; px += 4 * dpr) {
      const k = (px - cx) / W;
      x.lineTo(px, G - 10 * dpr * Math.exp(-k * k * 18) + 8 * dpr * (n1(px / dpr / 120) - 0.5));
    }
    x.lineTo(W, H); x.fill();
    // 눈밭 위 픽셀 무늬
    x.fillStyle = 'rgba(255,255,255,0.18)';
    const ps = 3 * dpr;
    for (let py = G; py < H; py += ps) {
      const z = (py - G) / (H - G);
      for (let px = 0; px < W; px += ps) {
        const v = n1(px / dpr / (40 + z * 60) + Math.floor(py / ps) * 7.3);
        if (v > 0.7) x.fillRect(px, py, ps, ps);
      }
    }
  }

  function buildTreeBody() {
    let x;
    [treeC, x] = makeCanvas(W, H);
    // 줄기
    x.fillStyle = '#3a2416';
    x.fillRect(cx - Th * 0.035, Tb - 4 * dpr, Th * 0.07, G - Tb + 6 * dpr);
    // 잎 덩어리 (글자 뒤에 깔리는 어두운 초록)
    const g = x.createLinearGradient(0, top, 0, Tb);
    g.addColorStop(0, '#0f3a26');
    g.addColorStop(1, '#082016');
    x.fillStyle = g;
    x.beginPath();
    const steps = 200;
    for (let i = 0; i <= steps; i++) { const f = i / steps; x.lineTo(cx - halfW(f), top + f * Th); }
    for (let i = steps; i >= 0; i--) { const f = i / steps; x.lineTo(cx + halfW(f), top + f * Th); }
    x.fill();
  }

  /* ---------- 전구 밝기: 8초마다 반짝이는 방식이 바뀜 ---------- */
  function bulbLevel(b, i, t) {
    const T = t * TWINKLE;
    const modes = [
      () => 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(T * b.rate + b.ph), 3),          // 제각각 반짝
      () => 0.2 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(b.a * 45 - T * 5), 4),           // 아래→위로 흐름
      () => 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(T * 2.4)),                             // 다 같이 숨쉬기
      () => (i % 2 === Math.floor(T * 1.6) % 2 ? 1 : 0.18),                            // 번갈아 깜빡
    ];
    const cyc = T / 8, m = Math.floor(cyc) % 4, k = smooth(0.85, 1, cyc % 1);
    return modes[m]() * (1 - k) + modes[(m + 1) % 4]() * k;
  }

  /* ---------- 그리기 ---------- */
  function render(t) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(bgC, 0, 0);
    glowX.clearRect(0, 0, glowC.width, glowC.height);
    const gk = glowC.width / W;

    // 별
    for (const s of stars) {
      const a = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * s.rate + s.ph));
      ctx.fillStyle = `rgba(220,230,255,${(a * (s.big ? 1 : 0.7)).toFixed(2)})`;
      if (s.big) { ctx.fillRect(s.x - 2 * dpr, s.y, 5 * dpr, dpr); ctx.fillRect(s.x, s.y - 2 * dpr, dpr, 5 * dpr); }
      else ctx.fillRect(s.x, s.y, dpr, dpr);
    }

    // 트리 불빛이 눈밭에 번짐
    const pulse = 0.85 + 0.15 * Math.sin(t * 1.3);
    const rg = ctx.createRadialGradient(cx, G, 0, cx, G, Th * 0.9);
    rg.addColorStop(0, `rgba(255,190,110,${0.32 * pulse})`);
    rg.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = rg;
    ctx.save(); ctx.translate(0, G); ctx.scale(1, 0.35); ctx.fillRect(0, -Th * 0.9 / 0.35, W, Th * 1.8 / 0.35); ctx.restore();

    // 뒤쪽 전구(트리에 가려 희미하게)
    const spin = t * SPIN * TAU;
    for (const s of strands) {
      s.bulbs.forEach((b, i) => {
        const th = b.a * s.turns * TAU + spin + s.off;
        const z = Math.cos(th);
        b.x = cx + Math.sin(th) * halfW(b.a) * 0.96; b.y = top + b.a * Th; b.z = z;
        b.lv = bulbLevel(b, i, t);
        if (z >= 0) return;
        ctx.fillStyle = `rgba(${b.col[0]},${b.col[1]},${b.col[2]},${(0.25 * b.lv).toFixed(2)})`;
        ctx.fillRect(b.x - dpr, b.y - dpr, 2 * dpr, 2 * dpr);
      });
    }

    // 트리 몸통
    ctx.drawImage(treeC, 0, 0);

    // 잎: 글자로 채우기
    ctx.font = `${chH}px "Consolas", "Courier New", monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const r0 = Math.floor(top / chH), r1 = Math.ceil(Tb / chH);
    for (let r = r0; r <= r1; r++) {
      const y = r * chH + chH / 2;
      const f = (y - top) / Th;
      if (f < 0 || f > 1) continue;
      const hw = halfW(f) + (h2(r, 7) - 0.5) * cw * 1.2;
      const p = tierP;
      if (hw <= 0) continue;
      const c0 = Math.floor((cx - hw) / cw), c1 = Math.ceil((cx + hw) / cw);
      for (let c = c0; c <= c1; c++) {
        const x = c * cw + cw / 2;
        const u = (x - cx) / hw;
        if (u < -1 || u > 1) continue;
        // 원뿔이라 가운데가 앞으로 나와 밝고, 가장자리는 어둡게. 빛은 왼쪽 위에서
        const shade = 0.3 + 0.7 * Math.max(0, Math.sqrt(1 - u * u) * 0.85 - u * 0.25);
        const cell = h2(c, r);
        const snowy = p > 0.86 && cell > 0.35;            // 층마다 아래 끝에 쌓인 눈
        let ch, R, Gc, B, a;
        if (snowy) {
          ch = cell > 0.7 ? '~' : '*';
          R = 215; Gc = 230; B = 250; a = 0.55 + 0.4 * shade;
        } else {
          ch = u < -0.82 ? '/' : u > 0.82 ? '\\' : NEEDLES[(h2(c * 7 + r, Math.floor(t * 0.6 + cell * 10)) * NEEDLES.length) | 0];
          const tone = n1(c * 0.37 + r * 0.21);
          R = 40 + 40 * tone; Gc = 150 + 80 * tone; B = 80 + 40 * tone; a = 0.25 + 0.75 * shade;
        }
        ctx.fillStyle = `rgba(${(R * (0.5 + 0.5 * shade)) | 0},${(Gc * (0.5 + 0.5 * shade)) | 0},${(B * (0.5 + 0.5 * shade)) | 0},${a.toFixed(2)})`;
        ctx.fillText(ch, x, y);
      }
    }

    // 장식 공 (트리와 함께 돌아감)
    for (const o of ornaments) {
      const th = o.th + spin;
      const z = Math.cos(th);
      if (z < 0.1) continue;
      const hw = halfW(o.f);
      const x = cx + Math.sin(th) * hw * 0.82, y = top + o.f * Th;
      const rad = Th * 0.017 * o.r * (0.7 + 0.3 * z);
      const bg = ctx.createRadialGradient(x - rad * 0.35, y - rad * 0.35, rad * 0.1, x, y, rad);
      bg.addColorStop(0, `rgb(${Math.min(255, o.col[0] + 90)},${Math.min(255, o.col[1] + 90)},${Math.min(255, o.col[2] + 90)})`);
      bg.addColorStop(0.5, `rgb(${o.col[0]},${o.col[1]},${o.col[2]})`);
      bg.addColorStop(1, `rgb(${o.col[0] * 0.35 | 0},${o.col[1] * 0.35 | 0},${o.col[2] * 0.35 | 0})`);
      ctx.globalAlpha = smooth(0.1, 0.4, z);
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
      // 반짝 하이라이트
      const sp = Math.pow(0.5 + 0.5 * Math.sin(t * 1.7 + o.th * 5), 8);
      ctx.fillStyle = `rgba(255,255,255,${(0.5 + 0.5 * sp).toFixed(2)})`;
      ctx.fillRect(x - rad * 0.45, y - rad * 0.45, Math.max(dpr, rad * 0.25), Math.max(dpr, rad * 0.25));
      ctx.globalAlpha = 1;
    }

    // 앞쪽 금빛 장식줄 + 전구
    for (const s of strands) {
      ctx.fillStyle = 'rgba(240,200,110,0.55)';
      for (let k = 0; k < 400; k++) {
        const a = 0.05 + 0.92 * (k / 400);
        const th = a * s.turns * TAU + spin + s.off + 0.12;
        if (Math.cos(th) < 0.05) continue;
        ctx.fillRect(cx + Math.sin(th) * halfW(a) * 0.93 - dpr / 2, top + a * Th + 3 * dpr, dpr, dpr);
      }
      for (const b of s.bulbs) {
        if (b.z < 0) continue;
        const lv = b.lv * (0.55 + 0.45 * b.z);
        const [R, Gc, B] = b.col;
        ctx.fillStyle = `rgba(${R},${Gc},${B},${Math.min(1, 0.35 + lv).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(b.x, b.y, (1.6 + 1.2 * lv) * dpr, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(255,255,240,${(lv * 0.9).toFixed(2)})`;
        ctx.fillRect(b.x - dpr * 0.5, b.y - dpr * 0.5, dpr, dpr);
        glowX.fillStyle = `rgba(${R},${Gc},${B},${(lv * 0.9).toFixed(2)})`;
        glowX.fillRect(b.x * gk - 1, b.y * gk - 1, 2.2, 2.2);
      }
    }

    // 선물 상자
    for (const g of gifts) {
      const gy = G - g.h + 2 * dpr;
      ctx.fillStyle = g.box; ctx.fillRect(g.x, gy, g.w, g.h);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(g.x + g.w * 0.62, gy, g.w * 0.38, g.h);
      ctx.fillStyle = g.rib;
      ctx.fillRect(g.x + g.w * 0.44, gy, g.w * 0.12, g.h);
      ctx.fillRect(g.x, gy + g.h * 0.35, g.w, g.h * 0.12);
      ctx.beginPath();
      ctx.ellipse(g.x + g.w * 0.4, gy - g.h * 0.06, g.w * 0.13, g.h * 0.08, -0.5, 0, TAU);
      ctx.ellipse(g.x + g.w * 0.6, gy - g.h * 0.06, g.w * 0.13, g.h * 0.08, 0.5, 0, TAU);
      ctx.fill();
      // 선물에도 불빛이 비침
      const sx = g.x + g.w / 2;
      glowX.fillStyle = 'rgba(255,170,90,0.12)';
      glowX.fillRect(sx * gk - 2, gy * gk - 1, 4, 3);
    }

    // 꼭대기 별
    const sy = top - Th * 0.015, R1 = Th * 0.055, R2 = R1 * 0.45;
    const sp = 0.8 + 0.2 * Math.sin(t * 2.1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(cx, sy);
    ctx.rotate(t * 0.15);
    for (let i = 0; i < 8; i++) {                         // 회전하는 빛살
      const len = R1 * (i % 2 ? 2.2 : 3.4) * sp;
      const lg = ctx.createLinearGradient(0, 0, len, 0);
      lg.addColorStop(0, 'rgba(255,230,160,0.5)');
      lg.addColorStop(1, 'rgba(255,230,160,0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.moveTo(0, -dpr); ctx.lineTo(len, 0); ctx.lineTo(0, dpr); ctx.fill();
      ctx.rotate(TAU / 8);
    }
    ctx.restore();
    ctx.save();
    ctx.translate(cx, sy);
    const stg = ctx.createRadialGradient(0, -R2 * 0.3, 0, 0, 0, R1);
    stg.addColorStop(0, '#fffbe6'); stg.addColorStop(0.45, '#ffd76a'); stg.addColorStop(1, '#e09a20');
    ctx.fillStyle = stg;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? R2 : R1;
      ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
    glowX.fillStyle = `rgba(255,205,110,${(0.45 * sp).toFixed(2)})`;
    glowX.beginPath(); glowX.arc(cx * gk, sy * gk, R1 * gk * 0.8, 0, TAU); glowX.fill();

    // 빛 번짐(bloom): 작게 그린 빛을 크게 늘려 더하기
    haloX.clearRect(0, 0, haloC.width, haloC.height);
    haloX.drawImage(glowC, 0, 0, haloC.width, haloC.height);
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 0.9; ctx.drawImage(glowC, 0, 0, W, H);
    ctx.globalAlpha = 0.8; ctx.drawImage(haloC, 0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // 눈밭 반짝임
    for (const g of glints) {
      const a = Math.pow(0.5 + 0.5 * Math.sin(t * g.rate + g.ph), 8);
      if (a < 0.05) continue;
      ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
      ctx.fillRect(g.x - 1.5 * dpr, g.y, 4 * dpr, dpr); ctx.fillRect(g.x, g.y - 1.5 * dpr, dpr, 4 * dpr);
    }

    // 내리는 눈
    for (const f of flakes) {
      const vy = (18 + 50 * f.z) * dpr;
      const y = (f.y + t * vy) % (H + 10 * dpr) - 5 * dpr;
      const x = (f.x + Math.sin(t * 0.8 * f.sw + f.ph) * 14 * dpr * f.z + t * 6 * dpr) % W;
      const s = (0.8 + 2 * f.z * f.z) * dpr;
      ctx.fillStyle = `rgba(235,242,255,${(0.35 + 0.6 * f.z).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(x < 0 ? x + W : x, y, s, 0, TAU); ctx.fill();
    }

    // 가장자리 어둡게
    const vg = ctx.createRadialGradient(cx, H * 0.5, Math.min(W, H) * 0.35, cx, H * 0.5, Math.max(W, H) * 0.8);
    vg.addColorStop(0, 'rgba(0,0,10,0)');
    vg.addColorStop(1, 'rgba(0,0,10,0.55)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  /* ---------- 실행 ---------- */
  const T0 = Number(new URLSearchParams(location.search).get('t')) || 3; // ?t=숫자 로 시작 시점 바꾸기
  let last = 0, visible = true;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || now - last < 1000 / FPS - 2) return;
    last = now;
    render((now / 1000) * SPEED + T0);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  }
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); });
  resize();
  render(T0);
  requestAnimationFrame(frame);
})();
