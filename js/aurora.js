/* aurora.js — 움직이는 오로라 배경
 * 사용법: <canvas id="aurora"></canvas> 를 두고 이 파일을 불러오면 됩니다.
 * 캔버스는 CSS로 정한 크기(예: 히어로 섹션 전체)를 그대로 채웁니다.
 */
(() => {
  'use strict';
  const canvas = document.getElementById('aurora');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const TAU = Math.PI * 2;
  const FPS = 30;
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = REDUCED ? 0.25 : 1;

  /* ---------- 난수 · 노이즈 ---------- */
  let seed = 20261203;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const TBL = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) TBL[i] = rnd();

  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (a, b, x) => {
    x = (x - a) / (b - a);
    x = x < 0 ? 0 : x > 1 ? 1 : x;
    return x * x * (3 - 2 * x);
  };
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
  function n2(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  /* ---------- 오로라 커튼 설정 ----------
   * base: 커튼 아래쪽 띠(hem)의 높이 (0=하늘 꼭대기, 1=지평선)
   * amp/f1~f3/s1~s3: 띠가 구불거리는 정도·주기·속도
   * h: 커튼 높이, x0~x1: 가로로 펼쳐진 범위, ray: 세로 빛줄기의 촘촘함
   */
  const CURTAINS = [
    { base: 0.52, amp: 0.11, f1: 4.2, f2: 9.5, f3: 21, s1: 0.11, s2: -0.17, s3: 0.29, h: 0.42, x0: -0.15, x1: 0.78, ray: 70, dir: 1, seed: 3, gain: 1.0 },
    { base: 0.34, amp: 0.08, f1: 3.1, f2: 7.7, f3: 17, s1: -0.09, s2: 0.13, s3: -0.23, h: 0.33, x0: 0.22, x1: 1.15, ray: 85, dir: -1, seed: 41, gain: 0.85 },
    { base: 0.70, amp: 0.06, f1: 5.3, f2: 12.1, f3: 26, s1: 0.13, s2: -0.15, s3: 0.31, h: 0.30, x0: -0.05, x1: 1.05, ray: 110, dir: 1, seed: 87, gain: 0.55 },
  ];

  const CHARS = '0101010110011010aurora';

  /* ---------- 크기에 따라 다시 만드는 것들 ---------- */
  let W, H, S, L, dpr, AS, aw, ah;
  let skyC, skyX, auroraC, auroraX, img, glowC, glowX, bgC, treeC;
  let acc, lum, cw, chH, cols, rows, colSpeed, colOff;
  let stars = [], ripples = [];

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, w); c.height = Math.max(1, h);
    return [c, c.getContext('2d')];
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.clientWidth || window.innerWidth;
    const cssH = canvas.clientHeight || window.innerHeight;
    W = canvas.width = Math.round(cssW * dpr);
    H = canvas.height = Math.round(cssH * dpr);
    S = Math.round(H * (cssW < cssH ? 0.56 : 0.6)); // 지평선 위치
    L = H - S;

    AS = 4 * dpr;                     // 오로라 계산 해상도(셀 크기)
    aw = Math.ceil(W / AS); ah = Math.ceil(S / AS);
    [skyC, skyX] = makeCanvas(W, S);
    [auroraC, auroraX] = makeCanvas(aw, ah);
    [glowC, glowX] = makeCanvas(Math.ceil(aw / 5), Math.ceil(ah / 5));
    img = auroraX.createImageData(aw, ah);
    acc = new Float32Array(aw * ah * 3);
    lum = new Float32Array(aw * ah);
    for (const c of CURTAINS) {
      c.hem = new Float32Array(aw); c.hgt = new Float32Array(aw);
      c.bright = new Float32Array(aw); c.rayv = new Float32Array(aw); c.surge = new Float32Array(aw);
    }

    // 글자 격자
    chH = Math.round(10 * dpr); cw = Math.round(chH * 0.66);
    cols = Math.ceil(W / cw); rows = Math.ceil(H / chH);
    colSpeed = new Float32Array(cols); colOff = new Float32Array(cols);
    for (let i = 0; i < cols; i++) { colSpeed[i] = 1.5 + rnd() * 5; colOff[i] = rnd() * 100; }

    buildBackground();
    buildTrees();
    stars = [];
    const nStars = Math.round((W * S) / (dpr * dpr) / 4200);
    for (let i = 0; i < nStars; i++) {
      stars.push({ x: rnd() * W, y: Math.pow(rnd(), 1.4) * S * 0.95, big: rnd() < 0.12, rate: 0.6 + rnd() * 2.5, ph: rnd() * TAU });
    }
    // 수면의 가는 물결 빛줄기: 멀리(지평선 쪽)는 짧고 촘촘하게, 가까이는 길고 드문드문
    ripples = [];
    const nR = Math.round((W / dpr) * (L / dpr) / 700);
    for (let i = 0; i < nR; i++) {
      ripples.push({ x: rnd() * W, z: Math.pow(rnd(), 1.3), len: 0.4 + rnd() * 0.9, rate: 0.4 + rnd() * 1.4, ph: rnd() * TAU, drift: rnd() - 0.5 });
    }
  }

  function buildBackground() {
    let x;
    [bgC, x] = makeCanvas(W, H);
    const g = x.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, '#02040f');
    g.addColorStop(0.45, '#071330');
    g.addColorStop(0.85, '#0f2a4c');
    g.addColorStop(1, '#173a5a');
    x.fillStyle = g; x.fillRect(0, 0, W, S);
    // 지평선 위 대기광: 아주 옅은 청록
    const ag = x.createLinearGradient(0, S * 0.7, 0, S);
    ag.addColorStop(0, 'rgba(70,190,160,0)');
    ag.addColorStop(1, 'rgba(70,190,160,0.10)');
    x.fillStyle = ag; x.fillRect(0, S * 0.7, W, S * 0.3);

    // 은하수: 왼쪽 위에서 오른쪽 아래로 비스듬한 띠
    const mx0 = W * -0.05, my0 = S * 0.05, mx1 = W * 1.05, my1 = S * 0.62;
    const mdx = mx1 - mx0, mdy = my1 - my0, mlen = Math.hypot(mdx, mdy);
    const nx = -mdy / mlen, ny = mdx / mlen;
    const band = S * 0.16;
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {                     // 띠의 뿌연 빛
      const k = i / 25, wob = (n1(k * 6 + 50) - 0.5) * band * 0.8;
      const cx = mx0 + mdx * k + nx * wob, cy = my0 + mdy * k + ny * wob;
      const r = band * (0.9 + 0.8 * n1(k * 9 + 80));
      const rg = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      const warm = n1(k * 4 + 20);
      rg.addColorStop(0, `rgba(${(120 + 60 * warm) | 0},${(120 + 20 * warm) | 0},${(200 - 40 * warm) | 0},0.065)`);
      rg.addColorStop(1, 'rgba(120,120,200,0)');
      x.fillStyle = rg; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    const nDust = Math.round(mlen / dpr * 2.2);         // 띠를 채우는 아주 작은 별 가루
    for (let i = 0; i < nDust; i++) {
      const k = rnd();
      const off = ((rnd() + rnd() + rnd()) / 3 - 0.5) * band * 2.2 + (n1(k * 6 + 50) - 0.5) * band * 0.8;
      const px = mx0 + mdx * k + nx * off, py = my0 + mdy * k + ny * off;
      if (py > S) continue;
      const near = 1 - Math.abs(off) / (band * 1.1);
      x.fillStyle = `rgba(210,220,255,${(0.1 + 0.5 * Math.max(0, near) * rnd()).toFixed(3)})`;
      x.fillRect(px, py, dpr, dpr);
    }
    x.globalCompositeOperation = 'source-over';

    const lg = x.createLinearGradient(0, S, 0, H);
    lg.addColorStop(0, '#0c2240');
    lg.addColorStop(1, '#030918');
    x.fillStyle = lg; x.fillRect(0, S, W, L);
    // 화면 전체에 옅은 점 격자 (글자 화면 느낌)
    x.fillStyle = 'rgba(150,190,255,0.035)';
    const d = Math.max(1, Math.round(dpr));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) x.fillRect(c * cw + cw / 2, r * chH + chH / 2, d, d);
  }

  // 능선 높이: 큰 굴곡 + 잔 굴곡
  const ridge = (px, sc, s0) => n1(px / sc + s0) * 0.65 + n1(px / sc * 3.1 + s0 + 40) * 0.25 + n1(px / sc * 9 + s0 + 90) * 0.1;

  function buildTrees() {
    const th = Math.round(64 * dpr);
    let x;
    [treeC, x] = makeCanvas(W, th);
    // 아주 먼 산: 오로라 빛을 받아 위쪽이 옅은 청록
    const fg = x.createLinearGradient(0, 0, 0, th);
    fg.addColorStop(0, '#2a5a70');
    fg.addColorStop(0.6, '#0c1d36');
    fg.addColorStop(1, '#0a1730');
    x.fillStyle = fg;
    x.beginPath(); x.moveTo(0, th);
    for (let px = 0; px <= W; px += 3 * dpr) x.lineTo(px, th - (8 + 54 * Math.pow(ridge(px / dpr, 260, 7), 1.6)) * dpr);
    x.lineTo(W, th); x.fill();
    // 조금 가까운 산
    x.fillStyle = '#081428';
    x.beginPath(); x.moveTo(0, th);
    for (let px = 0; px <= W; px += 3 * dpr) x.lineTo(px, th - (5 + 26 * Math.pow(ridge(px / dpr, 150, 31), 1.4)) * dpr);
    x.lineTo(W, th); x.fill();
    // 침엽수 무리
    x.fillStyle = '#03070f';
    x.fillRect(0, th - 3 * dpr, W, 3 * dpr);
    for (let px = 0; px < W; px += (2 + rnd() * 4) * dpr) {
      if (n1(px / dpr / 45 + 300) < 0.42) continue;
      const hgt = (8 + rnd() * 18) * dpr * (0.6 + 0.6 * n1(px / dpr / 30));
      const wid = hgt * (0.3 + rnd() * 0.12);
      x.beginPath();
      x.moveTo(px, th - 3 * dpr - hgt);
      x.lineTo(px - wid / 2, th - 2 * dpr);
      x.lineTo(px + wid / 2, th - 2 * dpr);
      x.fill();
    }
  }

  /* ---------- 오로라 계산 ---------- */
  // 움직임 조절 손잡이
  const MOTION = 2.2;     // 커튼이 구불거리고 흐르는 속도 (1 = 느긋, 3 = 빠름)
  const SWING = 1.0;      // 진폭이 랜덤하게 커졌다 작아지는 정도
  const RED = 1.0;        // 붉은 꼭대기가 나오는 빈도·세기
  const BRIGHT = 0.8;     // 오로라 밝기 (1 = 처음 밝기, 낮을수록 은은)
  const SANTA = true;     // 가끔 도트 그림 산타 썰매가 먼 하늘로 날아감 (false = 끔)

  function updateCurtain(c, t) {
    const m = t * MOTION;
    const drift = 0.14 * Math.sin(m * 0.021 + c.seed) + 0.08 * (n1(m * 0.03 + c.seed + 400) - 0.5);
    const x0 = c.x0 + drift + 0.06 * Math.sin(m * 0.033 + c.seed * 2);
    const x1 = c.x1 + drift - 0.06 * Math.sin(m * 0.027 + c.seed);
    const act = 0.45 + 0.55 * smooth(0.15, 0.75, n1(t * 0.09 + c.seed));
    // 진폭: 0.5배 ~ 2.3배 사이를 랜덤하게 오감
    const swing = 1 + SWING * (1.8 * smooth(0.2, 0.85, n1(t * 0.11 + c.seed + 200)) - 0.5);
    // 커튼 전체가 위아래로도 천천히 오르내림
    const lift = 0.1 * SWING * (n1(t * 0.07 + c.seed + 300) - 0.5);
    // 붉은 폭발: 몇 초씩 왔다가 사라짐
    const surgeT = Math.min(1, RED * smooth(0.38, 0.72, n1(t * 0.12 + c.seed + 77)));
    for (let i = 0; i < aw; i++) {
      const x = (i + 0.5) / aw;
      const y = c.base + lift
        + c.amp * swing * (0.6 * Math.sin(x * c.f1 + m * c.s1 + c.seed)
                 + 0.3 * Math.sin(x * c.f2 + m * c.s2 + c.seed * 1.7)
                 + 0.1 * Math.sin(x * c.f3 + m * c.s3 + Math.sin(m * 0.1 + c.seed)))
        + 0.08 * swing * (n1(x * 5 + m * 0.06 + c.seed) - 0.5);
      c.hem[i] = y * ah;
      const sg = surgeT * smooth(0.4, 0.75, n1(x * 3.5 - m * 0.05 + c.seed + 140));
      c.surge[i] = sg;
      c.hgt[i] = c.h * ah * (0.7 + 0.6 * n1(x * 3.5 + m * 0.04 + c.seed + 11)) * (1 + 0.45 * sg);
      const env = smooth(x0, x0 + 0.15, x) * (1 - smooth(x1 - 0.15, x1, x));
      const cluster = 0.35 + 0.65 * smooth(0.25, 0.75, n1(x * 6 + m * 0.1 * c.dir + c.seed + 5));
      c.bright[i] = env * act * cluster * c.gain * (1 + 0.8 * sg);
      let r = 0.65 * n1(x * c.ray + m * 0.4 * c.dir + c.seed) + 0.35 * n1(x * c.ray * 2.3 - m * 0.9 + c.seed + 33);
      r = Math.min(1, 0.12 + 1.3 * r * r);
      c.rayv[i] = r;
    }
    // 커튼이 옆으로 접혀 보이는 곳(기울기 큰 곳)은 더 밝게
    for (let i = 1; i < aw - 1; i++) {
      const slope = Math.abs(c.hem[i + 1] - c.hem[i - 1]) * 0.5;
      c.bright[i] *= 1 + Math.min(1.4, slope * 0.9);
    }
  }

  function computeAurora(t) {
    acc.fill(0);
    for (const c of CURTAINS) {
      updateCurtain(c, t);
      for (let i = 0; i < aw; i++) {
        const a = c.bright[i];
        if (a < 0.01) continue;
        const hy = c.hem[i], hp = c.hgt[i], r = c.rayv[i], sg = c.surge[i];
        const yTop = Math.max(0, Math.floor(hy - hp * 1.6));
        const yBot = Math.min(ah - 1, Math.ceil(hy + 3));
        for (let y = yTop; y <= yBot; y++) {
          const dp = hy - y;
          let v, d;
          if (dp < 0) { d = 0; v = a * Math.exp(-dp * dp / 1.3) * (0.6 + 0.4 * r); }
          else {
            d = dp / hp;
            const hem = Math.exp(-d * d * 300);
            v = a * (hem * (0.55 + 0.45 * r) * 0.9 + Math.exp(-2.1 * d) * (1 - smooth(0.7, 1.6, d)) * r);
          }
          if (v < 0.003) continue;
          const g = Math.exp(-d * 1.7);
          let R = 30 + 70 * g, G = 180 + 75 * g, B = 190 - 55 * g;
          // 커튼 위쪽 끝은 보랏빛으로 옅어짐 (제목 그라데이션과 같은 계열)
          const vt = smooth(0.45, 1.25, d) * 0.85;
          R += (150 - R) * vt; G += (110 - G) * vt; B += (235 - B) * vt;
          const cr = Math.min(1, smooth(0.22, 0.75, d) * sg * 1.3);
          if (cr > 0) {
            // 붉은색 → 위로 갈수록 자주·보라
            const vi = smooth(0.95, 1.5, d);
            R += (255 - 70 * vi - R) * cr; G += (45 + 30 * vi - G) * cr; B += (105 + 150 * vi - B) * cr;
            v *= 1 + cr * 1.1;
            // 가장 센 곳은 하얗게 타오름
            const hot = sg * sg * smooth(0.25, 0.5, d) * (1 - smooth(0.5, 0.9, d)) * r;
            if (hot > 0) { R += (255 - R) * hot; G += (225 - G) * hot * 0.8; B += (240 - B) * hot; v *= 1 + hot; }
          }
          if (sg > 0 && d < 0.08) {
            const w = sg * 0.5 * (1 - d / 0.08);
            R += (255 - R) * w; G += (250 - G) * w * 0.4; B += (235 - B) * w;
          }
          const k = (y * aw + i) * 3;
          acc[k] += R * v / 255; acc[k + 1] += G * v / 255; acc[k + 2] += B * v / 255;
        }
      }
    }
    const p = img.data;
    for (let j = 0, k = 0, q = 0; j < aw * ah; j++, k += 3, q += 4) {
      const R = 1 - Math.exp(-acc[k] * 1.6), G = 1 - Math.exp(-acc[k + 1] * 1.6), B = 1 - Math.exp(-acc[k + 2] * 1.6);
      p[q] = R * 255; p[q + 1] = G * 255; p[q + 2] = B * 255; p[q + 3] = 255;
      lum[j] = Math.max(R, G, B);
    }
    auroraX.putImageData(img, 0, 0);
  }

  /* ---------- 그리기 ---------- */
  let shoot = null, nextShoot = 6;

  function drawSky(t) {
    skyX.globalCompositeOperation = 'source-over';
    skyX.drawImage(bgC, 0, 0, W, S, 0, 0, W, S);

    // 별
    skyX.textAlign = 'center'; skyX.textBaseline = 'middle';
    const d1 = Math.max(1, Math.round(dpr));
    for (const s of stars) {
      const tw = 0.5 + 0.5 * Math.sin(t * s.rate + s.ph);
      const a = 0.3 + 0.7 * tw;
      const col = s.ph < 1 ? '255,226,200' : s.ph < 2 ? '200,220,255' : '232,238,255';   // 별마다 살짝 다른 색
      if (s.big) {
        // 큰 별: 점 하나 + 반짝일 때만 십자 빛
        const x0 = Math.round(s.x), y0 = Math.round(s.y);
        skyX.fillStyle = `rgba(${col},${a.toFixed(2)})`;
        skyX.fillRect(x0 - d1, y0 - d1, d1 * 2, d1 * 2);
        skyX.fillStyle = `rgba(${col},${(a * 0.35 * tw).toFixed(2)})`;
        const arm = d1 * (2 + 3 * tw);
        skyX.fillRect(x0 - arm, y0 - d1 / 2, arm * 2, d1);
        skyX.fillRect(x0 - d1 / 2, y0 - arm, d1, arm * 2);
      } else { skyX.fillStyle = `rgba(${col},${(a * 0.75).toFixed(2)})`; skyX.fillRect(s.x, s.y, d1, d1); }
    }

    // 별똥별
    if (!shoot && t > nextShoot) {
      shoot = { x: rnd() * W * 0.7 + W * 0.15, y: rnd() * S * 0.3, vx: (rnd() < 0.5 ? -1 : 1) * W * 0.35, vy: S * 0.12, t0: t };
      nextShoot = t + 8 + rnd() * 12;
    }
    if (shoot) {
      const k = (t - shoot.t0) / 1.1;
      if (k > 1) shoot = null;
      else {
        const hx = shoot.x + shoot.vx * k, hy = shoot.y + shoot.vy * k;
        const tx = hx - shoot.vx * 0.18, ty = hy - shoot.vy * 0.18;
        const gr = skyX.createLinearGradient(tx, ty, hx, hy);
        gr.addColorStop(0, 'rgba(255,255,255,0)');
        gr.addColorStop(1, `rgba(255,255,255,${0.9 * Math.sin(k * Math.PI)})`);
        skyX.strokeStyle = gr; skyX.lineWidth = 1.2 * dpr;
        skyX.beginPath(); skyX.moveTo(tx, ty); skyX.lineTo(hx, hy); skyX.stroke();
      }
    }

    // 오로라: 번짐(glow) + 본체
    skyX.globalCompositeOperation = 'lighter';
    glowX.clearRect(0, 0, glowC.width, glowC.height);
    glowX.drawImage(auroraC, 0, 0, glowC.width, glowC.height);
    skyX.imageSmoothingEnabled = true;
    skyX.globalAlpha = 1.0 * BRIGHT; skyX.drawImage(glowC, 0, 0, W, S);
    skyX.globalAlpha = 0.8 * BRIGHT; skyX.drawImage(auroraC, 0, 0, W, S);
    // 위로 길게 늘인 사본: 빛줄기가 하늘로 번져 오르는 느낌
    skyX.globalAlpha = 0.22 * BRIGHT; skyX.drawImage(glowC, 0, -S * 0.12, W, S * 1.0);
    skyX.globalAlpha = 1;

    // 빛 위를 흐르는 글자
    skyX.font = `${chH}px "Consolas", "Courier New", monospace`;
    const skyRows = Math.ceil(S / chH);
    const p = img.data;
    for (let c = 0; c < cols; c++) {
      const px = c * cw + cw / 2;
      const ax = Math.min(aw - 1, Math.floor(px / AS));
      const fall = t * colSpeed[c] + colOff[c];
      for (let r = 0; r < skyRows; r++) {
        const py = r * chH + chH / 2;
        const j = Math.min(ah - 1, Math.floor(py / AS)) * aw + ax;
        const l = lum[j];
        if (l < 0.32) continue;                          // 밝은 빛줄기 안에서만 글자가 보이게
        const q = j * 4;
        const a = Math.min(0.5, (l - 0.3) * 1.1) * (0.4 + 0.6 * BRIGHT);
        skyX.fillStyle = `rgba(${Math.min(255, p[q] * 1.2 + 40) | 0},${Math.min(255, p[q + 1] * 1.1 + 40) | 0},${Math.min(255, p[q + 2] * 1.1 + 40) | 0},${a.toFixed(2)})`;
        skyX.fillText(CHARS[(h2(c, Math.floor(r - fall)) * CHARS.length) | 0], px, py);
      }
    }
    skyX.globalCompositeOperation = 'source-over';
    drawSanta(t);   // 하늘에 그리므로 호수에도 저절로 비침
  }

  /* ---------- 루돌프 썰매를 탄 산타 (도트 그림) ----------
   * 글자 한 개 = 점 한 칸. 지평선 쪽 먼 하늘에서 들어와 점점 작아지며 오로라 위쪽으로 멀어진다.
   */
  let santa = null, nextSanta = 3, sparks = [];
  const SANTA_AT = parseFloat(new URLSearchParams(location.search).get('santa')); // ?santa=0.4 처럼 산타 위치 미리보기

  // 밤하늘에 묻히도록 채도를 낮춘 색
  const PAL = {
    b: '#5e4232', d: '#33241c', a: '#b39b7a', n: '#ff5a4e', w: '#d9d0c2', r: '#a8323a',
    h: '#b0343e', W: '#e4ddd2', f: '#d9b08f', s: '#6a5034', R: '#a8323a', S: '#7c1e29', g: '#c99a45',
  };
  function sprite(rows) {
    const out = {};
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') (out[ch] = out[ch] || []).push(x, y); }));
    return out;
  }
  // 순록 (오른쪽을 봄, 14×8칸). 다리를 뻗은 장면 / 접은 장면을 번갈아 그린다. X = 코 자리
  const DEER_TOP = [
    '...........a.a',
    '............a.',
    '...........bb.',
    '..........bbbX',
    'w.bbbbbbbbbb..',
    '.bbbbbbbbrb...',
  ];
  const DEER = [
    sprite([...DEER_TOP, '.d.......d....', 'd.........d...']),
    sprite([...DEER_TOP, '..dd...dd.....', '...d....d.....']),
  ];
  // 썰매와 산타 (오른쪽을 봄, 16×10칸)
  const SLEIGH = sprite([
    '.....hhh........',
    '....W..hh.......',
    '..ss..WffW......',
    '.ssss.WWWRR.....',
    '.ssss.RRRR.RR...',
    'gSSSSSSSSSSg..gS',
    '.SSSSSSSSSSSSSSg',
    '..SSSSSSSSSSSS..',
    '..g.......g...g.',
    '.gggggggggggggg.',
  ]);

  function drawSprite(X, spr, ox, oy, lead) {
    for (const k in spr) {
      if (k === 'X') { if (lead) continue; X.fillStyle = PAL.b; }   // 맨 앞 순록의 코는 따로 그림
      else X.fillStyle = PAL[k];
      const a = spr[k];
      for (let i = 0; i < a.length; i += 2) X.fillRect(ox + a[i], oy + a[i + 1], 1.04, 1.04);
    }
  }

  function drawSanta(t) {
    if (!SANTA) return;
    if (!santa && t > nextSanta) {
      const dir = rnd() < 0.5 ? 1 : -1;
      santa = {
        dir, t0: t, dur: 22 + rnd() * 6,
        y0: S * (0.44 + rnd() * 0.06),                // 지평선 쪽 먼 하늘에서 들어와
        x1: dir > 0 ? W * (0.6 + rnd() * 0.15) : W * (0.25 + rnd() * 0.15),
        y1: S * (0.14 + rnd() * 0.06),                // 오로라 위쪽 하늘로 멀어진다
      };
      if (SANTA_AT >= 0 && SANTA_AT <= 1) santa.t0 = t - santa.dur * SANTA_AT;
    }
    const X = skyX;
    // 썰매 뒤로 떨어지는 금빛 점
    X.save();
    X.globalCompositeOperation = 'lighter';
    sparks = sparks.filter((s) => {
      const a = (t - s.b) / 2.2;
      if (a > 1 || a < 0) return a < 0;
      const tw = 0.5 + 0.5 * Math.sin(t * 10 + s.ph);
      X.fillStyle = `rgba(255,214,140,${((1 - a) * s.o * tw).toFixed(2)})`;
      X.fillRect(s.x, s.y + a * s.fall, s.r, s.r);
      return true;
    });
    X.restore();
    if (!santa) return;

    const k = (t - santa.t0) / santa.dur;
    if (k > 1) { santa = null; nextSanta = t + 15 + rnd() * 20; return; }
    const e = 1 - Math.pow(1 - k, 1.7);                // 멀어질수록 느려 보이게
    const c0 = (W / dpr < 700 ? 1.5 : 2.2) * dpr;      // 처음 점 한 칸 크기
    const c = c0 * lerp(1, 0.22, e);                    // 멀어질수록 작아짐
    const xs = santa.dir > 0 ? -40 * c0 : W + 40 * c0;
    const x = lerp(xs, santa.x1, e);
    const y = lerp(santa.y0, santa.y1, e * e) + Math.sin(t * 1.4) * 1.2 * c;
    const fade = smooth(0, 0.03, k) * (1 - smooth(0.72, 1, k));
    if (fade <= 0) return;

    if (rnd() < 0.6) {
      sparks.push({
        x: x - santa.dir * 39 * c + (rnd() - 0.5) * 2 * c, y: y + (rnd() - 0.2) * 3 * c, b: t,
        r: Math.max(dpr * 0.8, c * (0.6 + rnd() * 0.5)), fall: c * 10, o: 0.7 * fade, ph: rnd() * TAU,
      });
    }

    X.save();
    X.globalAlpha = 0.9 * fade;
    X.setTransform(santa.dir * c, 0, 0, c, x, y);
    X.translate(-38, -5);                               // 전체(76×10칸)의 가운데를 경로 위에
    const deer = [];
    for (let i = 0; i < 4; i++) deer.push([18 + i * 15, 1 + Math.round(Math.sin(t * 3 + i * 1.1) * 0.6), Math.floor(t * 7 + i * 0.5) & 1]);
    // 고삐
    X.strokeStyle = PAL.g; X.lineWidth = 0.4;
    X.beginPath(); X.moveTo(12.5, 4.5);
    for (const [dx, dy] of deer) X.lineTo(dx + 9.5, dy + 5.2);
    X.stroke();
    drawSprite(X, SLEIGH, 0, 0, false);
    deer.forEach(([dx, dy, f], i) => drawSprite(X, DEER[f], dx, dy, i === 3));
    // 맨 앞 순록의 빨간 코
    const [lx, ly] = deer[3];
    const pulse = 0.7 + 0.3 * Math.sin(t * 5);
    X.globalCompositeOperation = 'lighter';
    const rg = X.createRadialGradient(lx + 13.5, ly + 3.5, 0, lx + 13.5, ly + 3.5, 4);
    rg.addColorStop(0, `rgba(255,70,60,${(0.55 * pulse).toFixed(2)})`);
    rg.addColorStop(1, 'rgba(255,70,60,0)');
    X.fillStyle = rg; X.fillRect(lx + 9.5, ly - 0.5, 8, 8);
    X.globalCompositeOperation = 'source-over';
    X.fillStyle = PAL.n; X.fillRect(lx + 13, ly + 3, 1.04, 1.04);
    X.restore();
  }

  function drawLake(t) {
    ctx.drawImage(bgC, 0, S, W, L, 0, S, W, L);

    // 물에 비친 하늘 (가로로 일렁임)
    const step = Math.max(2, Math.round(2 * dpr));
    const REFL = (S * 0.8) / L;
    ctx.globalCompositeOperation = 'lighter';
    for (let y = S; y < H; y += step) {
      const z = (y - S) / L;
      const sy = S - (y - S) * REFL;
      const srcH = Math.max(1, step * REFL);
      if (sy - srcH < 0) break;
      const dx = (Math.sin(y / dpr * 0.09 + t * 1.3) * (1 + z * 5) + Math.sin(y / dpr * 0.021 - t * 0.6) * 3 * z) * dpr;
      ctx.globalAlpha = 0.62 * (1 - z * 0.5);
      ctx.drawImage(skyC, 0, sy - srcH, W, srcH, dx - 16 * dpr, y, W + 32 * dpr, step); // 일렁여도 양쪽 끝이 비지 않게
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // 나무 그림자 반사
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.translate(0, S); ctx.scale(1, -0.7);
    ctx.drawImage(treeC, 0, -treeC.height);
    ctx.restore();

    // 가까운 물은 조금 더 어둡게 (깊이감)
    const dg = ctx.createLinearGradient(0, S, 0, H);
    dg.addColorStop(0, 'rgba(3,8,20,0)');
    dg.addColorStop(1, 'rgba(3,8,20,0.45)');
    ctx.fillStyle = dg; ctx.fillRect(0, S, W, L);

    // 물에 비친 글자
    ctx.font = `${chH}px "Consolas", "Courier New", monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const p = img.data;
    const r0 = Math.ceil(S / chH);
    for (let c = 0; c < cols; c++) {
      const fall = t * colSpeed[c] * 0.5 + colOff[c];
      for (let r = r0; r < rows; r++) {
        const py = r * chH + chH / 2;
        const z = (py - S) / L;
        const sy = S - (py - S) * REFL;
        if (sy < 0) break;
        const dx = Math.sin(py / dpr * 0.09 + t * 1.3) * (1 + z * 5) * dpr;
        const px = c * cw + cw / 2;
        const ax = Math.max(0, Math.min(aw - 1, Math.floor((px - dx) / AS)));
        const j = Math.floor(sy / AS) * aw + ax;
        const l = lum[j];
        if (l < 0.35) continue;
        const q = j * 4;
        ctx.fillStyle = `rgba(${p[q]},${p[q + 1]},${p[q + 2]},${(Math.min(1, l) * 0.22 * (1 - z * 0.6)).toFixed(2)})`;
        ctx.fillText(CHARS[(h2(c + 999, Math.floor(r + fall)) * CHARS.length) | 0], px, py);
      }
    }

    // 수면 물결 빛줄기: 그 자리에 비친 오로라 색을 받아 반짝임
    ctx.globalCompositeOperation = 'lighter';
    for (const r of ripples) {
      const y = S + 2 * dpr + r.z * (L - 2 * dpr);
      const sy = S - (y - S) * REFL;
      if (sy < 0) continue;
      const x = ((r.x + t * r.drift * 10 * dpr) % W + W) % W;
      const j = Math.floor(sy / AS) * aw + Math.min(aw - 1, Math.floor(x / AS));
      const l = lum[j], q = j * 4;
      const tw = 0.5 + 0.5 * Math.sin(t * r.rate + r.ph);
      const a = (0.05 + 0.55 * l) * tw * tw;
      if (a < 0.02) continue;
      const len = (8 + 70 * r.z) * dpr * r.len;
      const th = Math.max(1, (0.5 + 1.3 * r.z) * dpr);
      ctx.fillStyle = `rgba(${(90 + p[q] * 0.7) | 0},${(130 + p[q + 1] * 0.5) | 0},${(170 + p[q + 2] * 0.35) | 0},${a.toFixed(3)})`;
      ctx.fillRect(x - len / 2, y, len, th);
    }
    ctx.globalCompositeOperation = 'source-over';

    // 지평선 안개
    const mg = ctx.createLinearGradient(0, S - 24 * dpr, 0, S + 18 * dpr);
    mg.addColorStop(0, 'rgba(90,170,200,0)');
    mg.addColorStop(0.5, 'rgba(90,170,200,0.12)');
    mg.addColorStop(1, 'rgba(90,170,200,0)');
    ctx.fillStyle = mg; ctx.fillRect(0, S - 24 * dpr, W, 42 * dpr);
  }

  function render(t) {
    computeAurora(t);
    drawSky(t);
    ctx.drawImage(skyC, 0, 0);
    drawLake(t);
    ctx.drawImage(treeC, 0, S - treeC.height);
  }

  /* ---------- 실행 ---------- */
  const T0 = Number(new URLSearchParams(location.search).get('t')) || 40; // ?t=숫자 로 시작 시점 바꾸기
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
