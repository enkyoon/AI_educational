/* AI 챗봇 사용자 레이스 — DAY 01 슬라이드용
   - 슬라이드가 1단계(st1)가 되면 자동 재생, 0단계로 돌아가면 처음 상태로
   - 다른 슬라이드로 넘어가면 일시정지
   - 타임라인 조작은 슬라이드 넘김(클릭)과 분리 */
(function () {
  'use strict';
  var root = document.getElementById('race');
  if (!root) return;
  var slide = root.closest('.slide');

  // ---------- 데이터 (백만 명) ----------
  // anchors: [월 순번(2024-01 = 0), 값]. 사이의 달은 선형 보간. (2026-12-03 자료 조사로 갱신)
  // ChatGPT: OpenAI 발표 주간 사용자 — 2024.08 2억 · 2024.12 3억 · 2025.03 5억 · 2025.08 7억 · 2025.10 8억(DevDay)
  //          · 2026.02 9억 · 2026.09 12억(DevDay)
  // Gemini:  Alphabet 발표 월간 사용자 — 2024.10 9천만 · 2025.03 3.5억 · 2025.05 4억 · 2025.07 4.5억 · 2025.09 6.5억
  //          · 2025.12 7.5억 · 2026.06 9.5억(Q2 실적) · 2026.09 10억 이상(Q3 실적)
  // Claude:  공식 수치 없음 — Similarweb · Sensor Tower 등 외부 추정을 낮은 쪽으로 잡음
  var SERIES = [
    { name: 'ChatGPT', color: '#34e0a1', anchors: [[0,100],[7,200],[11,300],[13,400],[14,500],[19,700],[21,800],[25,900],[32,1200],[33,1200]] },
    { name: 'Gemini',  color: '#4f8ff7', anchors: [[0,40],[5,70],[9,90],[14,350],[16,400],[18,450],[20,650],[23,750],[29,950],[32,1000],[33,1000]] },
    { name: 'Claude',  color: '#f2784b', anchors: [[0,5],[5,10],[11,18],[17,30],[23,45],[26,80],[29,110],[33,160]] }
  ];
  // 큰 업데이트(버전이 바뀐 시점) — [월 순번, 이름]. 2026-12-04 웹 확인 기준
  //   ChatGPT: GPT-4o 2024.05 · o1 2024.09 · GPT-5 2025.08 · GPT-5.5 2026.04
  //   Gemini : Gemini 2.0 2024.12 · 2.5 2025.03 · 3 2025.11 · 3.5 2026.05
  //   Claude : Claude 3 2024.03 · 3.5 2024.06 · 4 2025.05 · 5 2026.06
  var EVENTS = {
    ChatGPT: [[4, 'GPT-4o'], [8, 'o1'], [19, 'GPT-5'], [27, 'GPT-5.5']],
    Gemini:  [[11, 'Gemini 2.0'], [14, 'Gemini 2.5'], [22, 'Gemini 3'], [28, 'Gemini 3.5']],
    Claude:  [[2, 'Claude 3'], [5, 'Claude 3.5'], [16, 'Claude 4'], [29, 'Claude 5']]
  };
  var N = 34;               // 2024.01 ~ 2026.10 (마지막 공식 발표 시점)
  var FORECAST_FROM = N;    // 점선 구간 없음 (전부 발표 · 보도 수치)
  var MS_PER_MONTH = 762;   // 전체 약 27초 (457ms의 0.6배속)

  SERIES.forEach(function (s) {
    s.values = [];
    for (var i = 0; i < N; i++) {
      var a = s.anchors, k = 0;
      while (a[k][0] < i) k++;
      if (a[k][0] === i) { s.values.push(a[k][1]); continue; }
      var x0 = a[k - 1][0], y0 = a[k - 1][1], x1 = a[k][0], y1 = a[k][1];
      s.values.push(y0 + (y1 - y0) * (i - x0) / (x1 - x0));
    }
  });

  function label(i) { return (2024 + Math.floor(i / 12)) + '.' + String(i % 12 + 1).padStart(2, '0'); }
  function fmt(v) {
    return v >= 100 ? '약 ' + (+(v / 100).toFixed(1)) + '억 명' : '약 ' + (Math.round(v) * 100).toLocaleString() + '만 명';
  }
  function tickFmt(v) { return v === 0 ? '0' : v >= 100 ? (+(v / 100).toFixed(1)) + '억' : (v * 100).toLocaleString() + '만'; }
  function valAt(s, time) {
    var i = Math.floor(time);
    return i >= N - 1 ? s.values[N - 1] : s.values[i] + (s.values[i + 1] - s.values[i]) * (time - i);
  }
  // y축은 몇 단계로만 바뀜 (최대값, 눈금 간격) — 백만 단위
  var TIERS = [[250, 50], [600, 100], [1400, 200]];
  var tier = 0;

  // ---------- 그리기 ----------
  var svg = root.querySelector('.race-svg');
  var stage = root.querySelector('.race-stage');
  var W, H, M, iw, ih;
  var t = 0, yMax = TIERS[0][0];
  var started = true;    // 재생 전에도 2024.01 시작점(점 · 이름 · 수치)을 보여 줌

  function resize() {
    W = stage.clientWidth; H = stage.clientHeight;
    if (!W || !H) return;
    M = { t: 16, r: 20, b: 40, l: 168 };   // 아래 타임라인 막대와 x 위치를 맞춤 (왼쪽 20+42+18+70+18, 오른쪽 20). 이름 · 수치는 오른쪽 바깥으로 나감
    iw = W - M.l - M.r; ih = H - M.t - M.b;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    render();
  }
  function xs(i) { return M.l + (i / (N - 1)) * iw; }
  function ys(v) { return M.t + ih - (v / yMax) * ih; }

  var defs = '<defs><filter id="raceGlow" x="-20%" y="-20%" width="140%" height="140%">' +
    '<feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
    SERIES.map(function (s, k) {
      return '<linearGradient id="raceFill' + k + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="' + s.color + '" stop-opacity=".18"/>' +
        '<stop offset="1" stop-color="' + s.color + '" stop-opacity="0"/></linearGradient>';
    }).join('') + '</defs>';

  function render() {
    if (!W) return;
    var out = defs;

    // 배경 월 표시
    var mi = Math.min(N - 1, Math.floor(t + 1e-6));
    out += '<text class="race-month" x="' + (M.l + iw) + '" y="' + (M.t + ih - 20) + '" text-anchor="end">' + label(mi) + '</text>';

    // y 그리드
    var step = TIERS[tier][1];
    for (var v = 0; v <= yMax; v += step) {
      var y = ys(v);
      out += '<line class="race-grid" x1="' + M.l + '" x2="' + (M.l + iw) + '" y1="' + y + '" y2="' + y + '"/>';
      out += '<text class="race-tick" x="' + (M.l - 12) + '" y="' + (y + 5) + '" text-anchor="end">' + tickFmt(v) + '</text>';
    }
    // x 눈금 (반기)
    for (var i = 0; i < N; i += 6) {
      out += '<text class="race-tick" x="' + xs(i) + '" y="' + (M.t + ih + 28) + '" text-anchor="middle">' + label(i) + '</text>';
    }

    if (!started) { svg.innerHTML = out; return; }

    var labels = [];
    SERIES.forEach(function (s, k) {
      var pts = [];
      for (var i = 0; i <= Math.floor(t); i++) pts.push([i, s.values[i]]);
      if (t % 1 > 0) pts.push([t, valAt(s, t)]);
      var d = function (arr) {
        return arr.map(function (p, j) { return (j ? 'L' : 'M') + xs(p[0]).toFixed(1) + ',' + ys(p[1]).toFixed(1); }).join('');
      };
      var solid = pts.filter(function (p) { return p[0] <= FORECAST_FROM; });
      var dash = pts.filter(function (p) { return p[0] >= FORECAST_FROM; });
      if (dash.length && dash[0][0] > FORECAST_FROM) dash.unshift([FORECAST_FROM, s.values[FORECAST_FROM]]);

      if (pts.length > 1) {
        out += '<path d="' + d(pts) + 'L' + xs(t) + ',' + (M.t + ih) + 'L' + xs(0) + ',' + (M.t + ih) + 'Z" fill="url(#raceFill' + k + ')"/>';
      }
      out += '<path d="' + d(solid) + '" fill="none" stroke="' + s.color + '" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" filter="url(#raceGlow)"/>';
      if (dash.length > 1) {
        out += '<path d="' + d(dash) + '" fill="none" stroke="' + s.color + '" stroke-width="3.5" stroke-dasharray="6 7" stroke-linecap="round" opacity=".8"/>';
      }
      var val = valAt(s, t);
      labels.push({ s: s, v: val, x: xs(t), y: ys(val) });
    });

    // 큰 업데이트 표시: 레이스가 그 달을 지나면 나타남 (막 지난 것은 크게 빛남)
    SERIES.forEach(function (s) {
      (EVENTS[s.name] || []).forEach(function (e, j) {
        if (t < e[0]) return;
        var ex = xs(e[0]), ey = ys(s.values[e[0]]);
        var fresh = Math.max(0, 1 - (t - e[0]) / 2);
        var below = s.name === 'Gemini';
        var ty = below ? ey + 26 : ey - 16;
        out += '<circle cx="' + ex + '" cy="' + ey + '" r="' + (6 + fresh * 8) + '" fill="none" stroke="' + s.color + '" stroke-width="2" opacity="' + (0.5 + fresh * 0.5) + '"/>';
        out += '<circle cx="' + ex + '" cy="' + ey + '" r="3.5" fill="#050d0b" stroke="' + s.color + '" stroke-width="2"/>';
        out += '<text class="race-ev" x="' + ex + '" y="' + ty + '" text-anchor="middle" fill="' + s.color + '" opacity="' + (0.7 + fresh * 0.3) + '">' + e[1] + '</text>';
      });
    });

    // 끝점 + 라벨 (겹침 방지)
    labels.sort(function (a, b) { return a.y - b.y; });
    for (var n = 1; n < labels.length; n++) {
      var prevY = labels[n - 1].ly != null ? labels[n - 1].ly : labels[n - 1].y;
      if (labels[n].y - prevY < 28) labels[n].ly = prevY + 28;
    }
    labels.forEach(function (l) {
      var ly = l.ly != null ? l.ly : l.y;
      out += '<circle cx="' + l.x + '" cy="' + l.y + '" r="11" fill="' + l.s.color + '" opacity=".18"/>';
      out += '<circle cx="' + l.x + '" cy="' + l.y + '" r="5.5" fill="' + l.s.color + '" stroke="#050d0b" stroke-width="2"/>';
      out += '<text x="' + (l.x + 18) + '" y="' + (ly + 6) + '"><tspan class="race-name">' + l.s.name +
        '</tspan><tspan class="race-val" dx="8" fill="' + l.s.color + '">' + fmt(l.v) + '</tspan></text>';
    });

    svg.innerHTML = out;
  }

  // ---------- 재생 / 타임라인 ----------
  var playBtn = root.querySelector('.race-play');
  var curEl = root.querySelector('.race-cur');
  var fillEl = root.querySelector('.race-fill');
  var thumbEl = root.querySelector('.race-thumb');
  var trackEl = root.querySelector('.race-track-wrap');

  root.querySelector('.race-years').innerHTML = [0, 12, 24, N - 1].map(function (i) {
    return '<span style="left:' + (i / (N - 1)) * 100 + '%">' + (i === N - 1 ? label(N - 1) : 2024 + i / 12) + '</span>';
  }).join('');

  var playing = false, dragging = false, wasPlaying = false, last = null;

  function setPlaying(p) {
    playing = p;
    if (p) started = true;
    playBtn.classList.toggle('is-playing', p);
    playBtn.classList.toggle('is-ended', !p && t >= N - 1);
    playBtn.setAttribute('aria-label', p ? '일시정지' : '재생');
  }
  function updateTimeline() {
    var pct = (t / (N - 1)) * 100;
    fillEl.style.width = pct + '%';
    thumbEl.style.left = pct + '%';
    curEl.textContent = label(Math.min(N - 1, Math.floor(t + 1e-6)));
  }
  // 현재 선두 값에 맞는 y축 단계 (되감기 시 다시 작아짐)
  function tierFor(time) {
    var curMax = Math.max.apply(null, SERIES.map(function (s) { return valAt(s, time); }));
    for (var k = 0; k < TIERS.length; k++) if (curMax * 1.1 <= TIERS[k][0]) return k;
    return TIERS.length - 1;
  }

  function frame(now) {
    var dt = last === null ? 0 : now - last;
    last = now;
    if (slide.classList.contains('is-active')) {
      if (playing) {
        t = Math.min(N - 1, t + dt / MS_PER_MONTH);
        if (t >= N - 1) setPlaying(false);
      }
      tier = tierFor(t);
      yMax += (TIERS[tier][0] - yMax) * 0.08;   // 단계가 바뀔 때만 부드럽게 전환
      render();
      updateTimeline();
    }
    requestAnimationFrame(frame);
  }

  function reset() {
    setPlaying(false);
    t = 0; tier = 0; yMax = TIERS[0][0];
    playBtn.classList.remove('is-ended');
  }

  // 슬라이드 단계와 연결: 1단계가 되면 재생, 0단계로 돌아오면 처음 상태
  var wasStep = false;
  function syncWithSlide() {
    var active = slide.classList.contains('is-active');
    var onStep = active && slide.classList.contains('st1');
    if (!active && playing) setPlaying(false);
    if (onStep && !wasStep) { if (t >= N - 1) t = 0; setPlaying(true); }
    if (active && !onStep && wasStep) reset();
    wasStep = onStep;
  }
  new MutationObserver(syncWithSlide).observe(slide, { attributes: true, attributeFilter: ['class'] });
  syncWithSlide();   // 주소(#3.1 등)로 바로 열었을 때

  // 타임라인을 눌러도 슬라이드가 넘어가지 않게
  root.querySelector('.race-timeline').addEventListener('click', function (e) { e.stopPropagation(); });

  playBtn.addEventListener('click', function () {
    if (!playing && t >= N - 1) t = 0;     // 끝났으면 처음부터
    setPlaying(!playing);
  });

  // 타임라인 클릭·드래그로 이동
  function seek(e) {
    var r = trackEl.getBoundingClientRect();
    t = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (N - 1);
    started = true;
    playBtn.classList.toggle('is-ended', !playing && t >= N - 1);
  }
  trackEl.addEventListener('pointerdown', function (e) {
    dragging = true; wasPlaying = playing; setPlaying(false);
    trackEl.setPointerCapture(e.pointerId); seek(e);
  });
  trackEl.addEventListener('pointermove', function (e) { if (dragging) seek(e); });
  trackEl.addEventListener('pointerup', function () {
    dragging = false;
    if (wasPlaying && t < N - 1) setPlaying(true);
  });

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
})();
