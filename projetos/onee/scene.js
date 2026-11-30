/* Cena do capítulo "ONEE 2026": como Sergipe chegou a 288% da meta.
   Mistura três leituras dos dados — a curva de inscrições, o circuito pelas escolas e a lâmpada da ONEE —
   com o alcance no Instagram:
     agosto (243 inscrições por dia) → o Quarks entra em campo: o mapa vira placa de circuito e a corrente
     acende 16 escolas em 6 cidades → Instagram: ondas de sinal e 17.361 pessoas alcançadas → professores:
     100 escolas em 32 municípios → setembro (803 por dia) → a lâmpada enche, acende na meta e transborda
     até 288% → as nove distribuidoras da Energisa, com Sergipe em 1º (236%).
   O contorno é o de Sergipe (malha municipal do IBGE, simplificada). Os pontos do Instagram e das escolas
   dos professores são ilustrativos; os números vêm do painel de BI da ONEE e do relatório do Quarks.

   Técnica: o mesmo motor da cena da V FEICE — cada traço é uma cápsula desenhada num quadrilátero
   instanciado, recortada pela distância no fragment shader, com halo quando brilha.
   Contrato: mount(container, { THREE }) → { update(p), resize(), destroy() } */

// contorno de Sergipe, cidades visitadas (Aracaju, São Cristóvão, Socorro, Lagarto, Itabaiana, Estância)
// e os 32 municípios com educadores cadastrados (as 6 cidades + 26 ilustrativos), em unidades da cena
const OUTLINE = [[0.343,0.362],[0.516,0.243],[0.598,0.25],[0.649,0.186],[0.652,0.107],[0.697,0.096],[0.743,0.118],[0.797,0.033],[0.602,-0.042],[0.401,-0.177],[0.05,-0.655],[-0.009,-0.792],[-0.173,-0.883],[-0.286,-0.856],[-0.305,-0.9],[-0.425,-0.854],[-0.472,-0.775],[-0.5,-0.785],[-0.506,-0.759],[-0.539,-0.772],[-0.567,-0.747],[-0.599,-0.652],[-0.575,-0.64],[-0.564,-0.573],[-0.639,-0.552],[-0.665,-0.452],[-0.674,-0.415],[-0.698,-0.418],[-0.781,-0.328],[-0.797,-0.246],[-0.772,-0.161],[-0.627,-0.133],[-0.573,-0.19],[-0.426,-0.131],[-0.449,-0.007],[-0.425,0.029],[-0.465,0.098],[-0.448,0.143],[-0.358,0.183],[-0.443,0.476],[-0.55,0.5],[-0.584,0.548],[-0.558,0.636],[-0.611,0.671],[-0.624,0.727],[-0.576,0.784],[-0.621,0.823],[-0.589,0.9],[-0.495,0.879],[-0.401,0.792],[-0.338,0.798],[-0.217,0.704],[-0.025,0.656],[0.072,0.566],[0.143,0.562],[0.237,0.485],[0.28,0.497]];
const CITIES = [[0.194,-0.394],[0.085,-0.369],[0.148,-0.283],[-0.297,-0.317],[-0.088,-0.126],[-0.068,-0.62]];
const EDU = [[0.194,-0.394],[0.085,-0.369],[0.148,-0.283],[-0.297,-0.317],[-0.088,-0.126],[-0.068,-0.62],[-0.139,-0.457],[0.58,0.021],[-0.482,-0.721],[0.362,0.241],[0.389,0.181],[-0.011,-0.215],[0.244,-0.124],[0.115,-0.231],[-0.512,0.727],[-0.296,-0.751],[-0.589,-0.439],[0.22,0.246],[-0.095,0.033],[0.323,0.186],[0.371,0.306],[-0.181,-0.818],[0.299,-0.273],[0.31,0.138],[0.167,-0.029],[0.457,0.092],[-0.438,-0.186],[0.73,0.056],[-0.16,0.161],[0.442,0.26],[-0.22,-0.211],[0.274,0.344]];

// grupos de cápsulas, cada um com vagas fixas: assim cada peça muda de forma no lugar certo
const G = { AXIS: 3, BARS: 46, MAP: OUTLINE.length, CITY: 7, TRACE: 10, LED: 16, DOT: 100, LINK: 40, RING: 24, BULB: 40, RAY: 12, DIST: 11 };
const ORDER = Object.keys(G);
const N = ORDER.reduce((s, k) => s + G[k], 0);
// razão inscritos/meta das nove distribuidoras da Energisa (painel da ONEE, 21/09/2026); Sergipe primeiro
const DIST = [236, 212, 175, 171, 165, 164, 148, 131, 111];

const VERT = /* glsl */`
  attribute vec2 corner;      // canto do quadrilátero, de -1 a 1
  attribute vec4 iSeg;        // pontas a e b
  attribute vec2 iRad;        // raios nas pontas (negativo = escondido)
  attribute vec4 iCol;        // cor e brilho
  uniform vec2 uRes, uCenter; // canvas e centro da cena, em pixels
  uniform float uScale;       // pixels por unidade
  varying vec2 vP; varying vec4 vSeg; varying vec2 vRad; varying vec4 vCol;
  void main() {
    vSeg = iSeg; vRad = iRad; vCol = iCol;
    float R = max(iRad.x, iRad.y);
    if (R <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    R += iCol.a * R * 2.2 + 2.0 / uScale;            // espaço para o halo e a borda suave
    vec2 a = iSeg.xy, b = iSeg.zw, d = b - a;
    float L = length(d);
    vec2 u = L > 1e-5 ? d / L : vec2(1.0, 0.0), v = vec2(-u.y, u.x);
    vec2 p = (a + b) * 0.5 + u * corner.x * (L * 0.5 + R) + v * corner.y * R;
    vP = p;
    gl_Position = vec4((p * uScale + uCenter) / uRes * 2.0 - 1.0, 0.0, 1.0);
  }
`;

const FRAG = /* glsl */`
  precision highp float;
  uniform float uScale;
  varying vec2 vP; varying vec4 vSeg; varying vec2 vRad; varying vec4 vCol;
  float cro(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x; }
  // cápsula de raios diferentes nas pontas (Inigo Quilez, "uneven capsule")
  float sdCap(vec2 p, vec2 pa, vec2 pb, float ra, float rb) {
    p -= pa; pb -= pa;
    float h = dot(pb, pb);
    if (h < 1e-8) return length(p) - max(ra, rb);
    float b = ra - rb;
    if (b * b >= h) return min(length(p) - ra, length(p - pb) - rb);
    vec2 q = vec2(dot(p, vec2(pb.y, -pb.x)), dot(p, pb)) / h;
    q.x = abs(q.x);
    vec2 c = vec2(sqrt(h - b * b), b);
    float k = cro(c, q), m = dot(c, q), n = dot(q, q);
    if (k < 0.0) return sqrt(h * n) - ra;
    if (k > c.x) return sqrt(h * (n + 1.0 - 2.0 * q.y)) - rb;
    return m - ra;
  }
  void main() {
    float d = sdCap(vP, vSeg.xy, vSeg.zw, max(vRad.x, 0.0), max(vRad.y, 0.0));
    float aa = 1.1 / uScale;
    float fill = 1.0 - smoothstep(-aa, aa, d);
    float R = max(vRad.x, vRad.y);
    float halo = vCol.a * exp(-max(d, 0.0) / (R * 0.9 + 1e-4) * 1.6) * 0.75;
    float a = max(fill, halo);
    if (a < 0.004) discard;
    vec3 col = vCol.rgb * (1.0 + vCol.a * 0.35 * fill);
    gl_FragColor = vec4(col, a);
  }
`;

export function mount(container, { THREE }) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
  const DPR = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(DPR);
  renderer.setClearColor(0x000000, 0);
  container.append(renderer.domElement);

  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('corner', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); // exigido pelo three, não usado
  const seg = new Float32Array(N * 4), rad = new Float32Array(N * 2).fill(-1), col = new Float32Array(N * 4);
  const aSeg = new THREE.InstancedBufferAttribute(seg, 4), aRad = new THREE.InstancedBufferAttribute(rad, 2), aCol = new THREE.InstancedBufferAttribute(col, 4);
  [aSeg, aRad, aCol].forEach((a) => a.setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('iSeg', aSeg); geo.setAttribute('iRad', aRad); geo.setAttribute('iCol', aCol);
  geo.instanceCount = N;
  const U = { uRes: { value: new THREE.Vector2(1, 1) }, uCenter: { value: new THREE.Vector2() }, uScale: { value: 300 } };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, transparent: true, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  /* ---------- utilidades ---------- */
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const fract = (x) => x - Math.floor(x);
  const rand = (i) => fract(Math.sin(i * 127.1 + 311.7) * 43758.5453);
  const hex = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
  const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  // cores da marca ONEE (o azul clareado para o fundo escuro) e o rosa do Instagram
  const BLUE = hex(0x4aa8ff), GREEN = hex(0x7cc242), YELLOW = hex(0xffc915), ORANGE = hex(0xf7941d), RED = hex(0xef3b2c),
    PINK = hex(0xe1306c), WHITE = hex(0xeef0f8), DIM = hex(0x4a5578);
  const HIDE = -0.03;
  const S = (ax, ay, bx, by, ra, rb = ra, c = WHITE, g = 0) => ({ a: [ax, ay], b: [bx, by], ra, rb, c, g });
  const C = (x, y, r, c = WHITE, g = 0) => S(x, y, x, y, r, r, c, g);
  const ring = (cx, cy, R, n, r, c, a0 = 0, a1 = Math.PI * 2, g = 0) => Array.from({ length: n }, (_, i) => {
    const p = a0 + (a1 - a0) * (i / n), q = a0 + (a1 - a0) * ((i + 1) / n);
    return S(cx + Math.cos(p) * R, cy + Math.sin(p) * R, cx + Math.cos(q) * R, cy + Math.sin(q) * R, r, r, c, g);
  });

  /* ---------- dados fixos ---------- */
  // ponto dentro do contorno de Sergipe (para sortear os pontos do mapa)
  const inside = (x, y) => {
    let o = false;
    for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
      const [xi, yi] = OUTLINE[i], [xj, yj] = OUTLINE[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) o = !o;
    }
    return o;
  };
  const AUD = []; // público do Instagram, espalhado pelo estado
  for (let i = 0; AUD.length < G.DOT; i++) { const x = rand(i * 2 + 7) * 1.7 - 0.85, y = rand(i * 2 + 8) * 1.9 - 0.95; if (inside(x, y)) AUD.push([x, y]); }
  const SCH = Array.from({ length: G.DOT }, (_, i) => {   // escolas com educadores, em volta dos 32 municípios
    const m = EDU[i < 16 ? Math.floor(i / 3) : i % EDU.length], a = rand(i + 50) * 6.283, r = 0.02 + rand(i + 90) * 0.05;
    return [m[0] + Math.cos(a) * r, m[1] + Math.sin(a) * r];
  });
  const AJU = CITIES[0];
  const order = SCH.map((p, i) => [Math.hypot(p[0] - AJU[0], p[1] - AJU[1]), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const rank = []; order.forEach((i, k) => { rank[i] = k / order.length; });
  // LEDs das 16 escolas: 11 em Aracaju (num arco ao lado da cidade) e 1 em cada outra unidade
  const LEDS = [
    ...Array.from({ length: 11 }, (_, k) => { const a = -1.15 + k * 0.23; return [AJU[0] + 0.2 + Math.cos(a) * 0.16, AJU[1] + Math.sin(a) * 0.16]; }),
    [CITIES[1][0] - 0.05, CITIES[1][1] - 0.06], [CITIES[2][0] + 0.06, CITIES[2][1] + 0.05], [CITIES[2][0] - 0.03, CITIES[2][1] + 0.08],
    [CITIES[3][0] - 0.07, CITIES[3][1]], [CITIES[4][0], CITIES[4][1] + 0.07],
  ];
  LEDS[13] = [CITIES[5][0] + 0.07, CITIES[5][1]];   // o 14º LED fica em Estância
  // trilhas octogonais de Aracaju até as outras cidades (como numa placa de circuito)
  const route = (a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], ax = Math.abs(dx), ay = Math.abs(dy);
    const m = ax > ay ? [b[0] - Math.sign(dx) * ay, a[1]] : [a[0], b[1] - Math.sign(dy) * ax];
    return [[a, m], [m, b]];
  };
  const TRACES = CITIES.slice(1).flatMap((c) => route([AJU[0] + 0.03, AJU[1]], c));
  // barras diárias: 31 de agosto (média de 243) e 15 de setembro (média de 803), com variação dia a dia
  const BX0 = -1.15, BDX = 0.05, BY0 = -0.5, BK = 1.25 / 1000;
  const day = (i) => (i < 31 ? 243 * (0.6 + 0.8 * rand(i + 3)) * (0.85 + 0.3 * (i / 30)) : 803 * (0.55 + 0.6 * rand(i + 3)) * (0.75 + 0.5 * ((i - 31) / 14)));

  /* ---------- peças de cada trecho ---------- */
  const bars = (growAug, growSep, dimAug = 0) => Array.from({ length: G.BARS }, (_, i) => {
    const x = BX0 + i * BDX, sep = i >= 31;
    const k = sep ? sm((i - 31) / 15 * 0.6, (i - 31) / 15 * 0.6 + 0.4, growSep) : sm(i / 31 * 0.6, i / 31 * 0.6 + 0.4, growAug);
    const hgt = day(i) * BK * k;
    const c = sep ? mix3(ORANGE, YELLOW, clamp(day(i) / 1000)) : mix3(BLUE, DIM, dimAug);
    return hgt > 0.004 ? S(x, BY0, x, BY0 + hgt, 0.016, 0.016, c, sep ? 0.25 : 0) : S(x, BY0, x, BY0, HIDE, HIDE, c);
  });
  const axis = (marker) => [
    S(BX0 - 0.06, BY0 - 0.035, BX0 + 45 * BDX + 0.06, BY0 - 0.035, 0.008, 0.008, DIM),
    marker > 0.02 ? S(BX0 + 30.5 * BDX, BY0 - 0.06, BX0 + 30.5 * BDX, BY0 + 1.15 * marker, 0.006, 0.006, ORANGE, 0.4) : S(0, 0, 0, 0, HIDE, HIDE, ORANGE),
    marker > 0.02 ? C(BX0 + 30.5 * BDX, BY0 + 1.15 * marker, 0.03, ORANGE, 0.6) : C(0, 0, HIDE, ORANGE),
  ];
  const map = (c, r = 0.009, g = 0, grow = 1) => OUTLINE.map((p, i) => {
    const q = OUTLINE[(i + 1) % OUTLINE.length], k = sm(i / OUTLINE.length * 0.7, i / OUTLINE.length * 0.7 + 0.3, grow);
    return k > 0.01 ? S(p[0], p[1], lerp(p[0], q[0], k), lerp(p[1], q[1], k), r, r, c, g) : S(p[0], p[1], p[0], p[1], HIDE, HIDE, c);
  });
  const cities = (t, glow = 0.5) => [
    C(AJU[0], AJU[1], 0.05 * (1 + 0.08 * Math.sin(t * 3)), ORANGE, 0.9),           // o Quarks, a partir de Aracaju
    ...CITIES.map((c) => C(c[0], c[1], 0.024, YELLOW, glow)),
  ];
  const leds = (on) => LEDS.map((p, i) => {
    const k = sm(0.25 + i * 0.035, 0.35 + i * 0.035, on);
    return C(p[0], p[1], lerp(0.012, 0.022, k), mix3(DIM, GREEN, k), k * 0.9);
  });
  const traces = (on) => TRACES.map(([a, b], i) => {
    const k = sm(Math.floor(i / 2) * 0.05 + (i % 2) * 0.08, Math.floor(i / 2) * 0.05 + (i % 2) * 0.08 + 0.12, on);
    return k > 0.01 ? S(a[0], a[1], lerp(a[0], b[0], k), lerp(a[1], b[1], k), 0.008, 0.008, YELLOW, 0.5) : S(a[0], a[1], a[0], a[1], HIDE, HIDE, YELLOW);
  });
  // a lâmpada da ONEE com a engrenagem; fill de 0 a 1 = 0 a 100% da meta (o que passa disso vira raios)
  const bulb = (t, fill, cx = 0, cy = 0.12, sc = 1) => {
    const lit = sm(0.85, 1, fill), out = [];
    const R = 0.5 * sc, bc = mix3(BLUE, YELLOW, lit);
    out.push(...ring(cx, cy, R, 14, 0.014 * sc, bc, -0.85, Math.PI + 0.85, lit * 0.6));           // vidro
    const nx = Math.cos(-0.85) * R, ny = cy + Math.sin(-0.85) * R;
    out.push(S(cx + nx, ny, cx + 0.2 * sc, cy - 0.62 * sc, 0.014 * sc, 0.014 * sc, bc, lit * 0.6), S(cx - nx, ny, cx - 0.2 * sc, cy - 0.62 * sc, 0.014 * sc, 0.014 * sc, bc, lit * 0.6));
    [0.68, 0.76, 0.84].forEach((d, k) => out.push(S(cx - 0.19 * sc, cy - d * sc, cx + 0.19 * sc, cy - d * sc, 0.028 * sc, 0.028 * sc, [GREEN, YELLOW, RED][k])));
    // nível de energia subindo dentro do vidro (desenhado antes, fica atrás da engrenagem)
    const lvl = cy - 0.55 * sc + fill * 1.0 * sc;
    for (let k = 0; k < 4; k++) {
      const y = cy - 0.5 * sc + k * 0.25 * sc, half = Math.sqrt(Math.max(0, R * R - (y - cy) ** 2)) * 0.8;
      out.push(y < lvl && half > 0.02 ? S(cx - half, y, cx + half, y, 0.016 * sc, 0.016 * sc, mix3(ORANGE, YELLOW, lit), lit * 0.3) : S(cx, y, cx, y, HIDE, HIDE, ORANGE));
    }
    const spin = t * 0.8 * (0.3 + fill);                                                          // engrenagem
    out.push(...ring(cx, cy, 0.17 * sc, 8, 0.03 * sc, mix3(GREEN, YELLOW, lit), spin, spin + Math.PI * 2, lit * 0.4));
    for (let k = 0; k < 8; k++) { const a = spin + (k + 0.5) * Math.PI / 4; out.push(S(cx + Math.cos(a) * 0.19 * sc, cy + Math.sin(a) * 0.19 * sc, cx + Math.cos(a) * 0.27 * sc, cy + Math.sin(a) * 0.27 * sc, 0.04 * sc, 0.03 * sc, mix3(RED, ORANGE, lit))); }
    return out;
  };
  const rays = (t, over, cx = 0, cy = 0.12, sc = 1) => Array.from({ length: G.RAY }, (_, k) => {
    const a = Math.PI / 2 + (k - (G.RAY - 1) / 2) * 0.32, L = (0.12 + 0.55 * over) * (0.8 + 0.2 * Math.sin(t * 4 + k)) * sc;
    const r0 = 0.62 * sc;
    return over > 0.02 ? S(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * (r0 + L), cy + Math.sin(a) * (r0 + L), 0.016 * sc, 0.006 * sc, YELLOW, 0.8) : S(cx, cy, cx, cy, HIDE, HIDE, YELLOW);
  });

  /* ---------- os trechos (t: tempo, u: progresso dentro do trecho) ---------- */
  const FRAMES = [
    // 0 · agosto: barras baixas, uma por dia
    (t, u) => ({ AXIS: axis(0), BARS: bars(0.35 + 0.65 * u, 0) }),
    // 1 · o Quarks entra em campo: o mapa vira placa e a corrente acende as 16 escolas
    (t, u) => ({ MAP: map(GREEN, 0.009, 0.15), CITY: cities(t), TRACE: traces(sm(0, 0.7, u)), LED: leds(sm(0.1, 0.9, u)) }),
    // 2 · Instagram: ondas de sinal saem de Aracaju e alcançam o estado; alguns pontos voltam como cliques
    (t, u) => {
      const RING = [];
      for (let j = 0; j < 3; j++) { const R = 0.15 + fract(t * 0.25 + j / 3) * 1.25, fade = 1 - fract(t * 0.25 + j / 3); RING.push(...ring(AJU[0], AJU[1], R, 8, 0.007 * (0.4 + fade), mix3(DIM, PINK, fade), Math.PI * 0.45, Math.PI * 1.15, fade * 0.4)); }
      const DOT = AUD.map(([x, y], i) => { const k = sm(rand(i) * 0.6, rand(i) * 0.6 + 0.2, sm(0, 0.8, u)), tw = 0.7 + 0.3 * Math.sin(t * 3 + i); return C(x, y, k > 0.02 ? 0.014 * k * tw : HIDE, i % 3 ? PINK : ORANGE, 0.5 * k); });
      const LINK = Array.from({ length: G.LINK }, (_, i) => {
        if (i >= 22) return S(AJU[0], AJU[1], AJU[0], AJU[1], HIDE, HIDE, YELLOW);
        const p = AUD[(i * 7) % AUD.length], f = fract(t * 0.35 + rand(i + 9)), f2 = Math.min(1, f + 0.08);
        return S(lerp(p[0], AJU[0], f), lerp(p[1], AJU[1], f), lerp(p[0], AJU[0], f2), lerp(p[1], AJU[1], f2), 0.008, 0.008, YELLOW, 0.6 * sm(0.3, 0.6, u));
      });
      return { MAP: map(mix3(GREEN, DIM, 0.55)), CITY: cities(t, 0.3), RING, DOT, LINK };
    },
    // 3 · professores: 100 escolas em 32 municípios acendem em onda a partir de Aracaju, ligadas às cidades
    (t, u) => {
      const on = sm(0, 0.85, u);
      const DOT = SCH.map(([x, y], i) => { const k = sm(rank[i] * 0.8, rank[i] * 0.8 + 0.2, on); return C(x, y, k > 0.02 ? 0.013 * k : HIDE, mix3(DIM, YELLOW, k), 0.6 * k); });
      const LINK = Array.from({ length: G.LINK }, (_, i) => {
        const p = SCH[order[i * 2]], near = CITIES.reduce((b, c) => (Math.hypot(c[0] - p[0], c[1] - p[1]) < Math.hypot(b[0] - p[0], b[1] - p[1]) ? c : b));
        const k = sm(rank[order[i * 2]] * 0.8, rank[order[i * 2]] * 0.8 + 0.2, on);
        return k > 0.02 ? S(near[0], near[1], lerp(near[0], p[0], k), lerp(near[1], p[1], k), 0.004, 0.004, mix3(DIM, GREEN, 0.6)) : S(near[0], near[1], near[0], near[1], HIDE, HIDE, GREEN);
      });
      return { MAP: map(GREEN), CITY: cities(t), LED: leds(1), DOT, LINK };
    },
    // 4 · setembro: as barras disparam depois da linha do Quarks (3,3 vezes o ritmo de agosto)
    (t, u) => ({ AXIS: axis(sm(0, 0.3, u)), BARS: bars(1, sm(0.1, 0.9, u), 0.4) }),
    // 5 · a meta: a lâmpada enche até 100%, acende e transborda até 288%
    (t, u) => {
      const p = sm(0.05, 0.9, u) * 2.88;   // 0 → 288%
      return { BULB: bulb(t, Math.min(1, p)), RAY: rays(t, clamp((p - 1) / 1.88)) };
    },
    // 6 · as nove distribuidoras da Energisa: Sergipe em 1º, com 236% da meta
    (t, u) => {
      const grow = sm(0, 0.7, u), x0 = -0.95, dx = 0.24, K = 0.0052, y0 = -0.65;
      const DIST_ = DIST.map((v, i) => { const h = v * K * sm(i * 0.05, i * 0.05 + 0.5, grow); return S(x0 + i * dx, y0, x0 + i * dx, y0 + Math.max(0.001, h), 0.055, 0.055, i === 0 ? ORANGE : mix3(BLUE, DIM, 0.25), i === 0 ? 0.5 : 0); });
      DIST_.push(S(x0 - 0.12, y0 + 100 * K, x0 + 8 * dx + 0.12, y0 + 100 * K, 0.006, 0.006, WHITE, 0.2));   // meta (100%)
      DIST_.push(S(x0 - 0.12, y0 + 160 * K, x0 + 8 * dx + 0.12, y0 + 160 * K, 0.005, 0.005, YELLOW));        // média das outras oito (~160%)
      const top = y0 + 236 * K * sm(0, 0.5, grow);
      return { DIST: DIST_, BULB: bulb(t, grow, x0, top + 0.2, 0.22), RAY: rays(t, sm(0.6, 1, grow) * 0.5, x0, top + 0.2, 0.22) };
    },
  ];
  const K = FRAMES.length;

  /* ---------- enquadramento ---------- */
  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    const small = w < 760;
    const cx = small ? w * 0.5 : w * (w > 1100 ? 0.64 : 0.6), cy = small ? h * 0.56 : h * 0.52;
    const sc = small ? Math.min(w * 0.37, h * 0.2) : Math.min(w * 0.22, h * 0.3);
    U.uRes.value.set(w * DPR, h * DPR);
    U.uCenter.value.set(cx * DPR, cy * DPR);
    U.uScale.value = sc * DPR;
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  /* ---------- o cursor afasta as peças ---------- */
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, k: 0, on: false };
  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    const b = container.getBoundingClientRect();
    mouse.on = e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom;
    if (!mouse.on) return;
    const sc = U.uScale.value / DPR;
    mouse.tx = (e.clientX - b.left - U.uCenter.value.x / DPR) / sc;
    mouse.ty = (b.bottom - e.clientY - U.uCenter.value.y / DPR) / sc;
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  // no toque, o dedo que desliza pela tela também empurra as partículas
  const onTouch = (e) => { const p0 = e.touches[0]; if (p0) onMove({ pointerType: 'mouse', clientX: p0.clientX, clientY: p0.clientY }); };
  const offTouch = () => { mouse.on = false; };
  window.addEventListener('touchstart', onTouch, { passive: true });
  window.addEventListener('touchmove', onTouch, { passive: true });
  window.addEventListener('touchend', offTouch, { passive: true });
  const push = (p) => {
    if (mouse.k < 0.01) return p;
    const dx = p[0] - mouse.x, dy = p[1] - mouse.y, d2 = dx * dx + dy * dy;
    const f = mouse.k * 0.07 * Math.exp(-d2 / 0.05) / Math.sqrt(d2 + 0.004);
    return [p[0] + dx * f, p[1] + dy * f];
  };

  let visible = true;
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0 });
  io.observe(container);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const write = (slot, p, q, m) => {
    if (!p && !q) { rad[slot * 2] = rad[slot * 2 + 1] = -1; return; }
    if (!p) p = { ...q, ra: HIDE, rb: HIDE, g: 0 };   // peça que só existe de um lado nasce (ou some) no lugar do outro
    if (!q) q = { ...p, ra: HIDE, rb: HIDE, g: 0 };
    const a = push([lerp(p.a[0], q.a[0], m), lerp(p.a[1], q.a[1], m)]);
    const b = push([lerp(p.b[0], q.b[0], m), lerp(p.b[1], q.b[1], m)]);
    seg.set([a[0], a[1], b[0], b[1]], slot * 4);
    rad[slot * 2] = lerp(p.ra, q.ra, m); rad[slot * 2 + 1] = lerp(p.rb, q.rb, m);
    col.set([lerp(p.c[0], q.c[0], m), lerp(p.c[1], q.c[1], m), lerp(p.c[2], q.c[2], m), lerp(p.g, q.g, m)], slot * 4);
  };

  let progress = 0, shown = 0, raf = 0, t = 0, last = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!visible) return;
    if (!still) t += dt;
    shown += (progress - shown) * Math.min(1, still ? 1 : dt * 3.5);
    const x = Math.min(0.9999, clamp(shown) || 0) * K;
    const s = Math.floor(x), u = x - s;
    const m = s < K - 1 ? ease(sm(0.62, 1, u)) : 0;
    const A = FRAMES[s](t, u), B = m > 0 ? FRAMES[s + 1](t, 0) : A;
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 8);
    mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 8);
    mouse.k += ((mouse.on && !still ? 1 : 0) - mouse.k) * Math.min(1, dt * 5);
    let slot = 0;
    for (const g of ORDER) {
      const pa = A[g] || [], pb = B[g] || [];
      for (let i = 0; i < G[g]; i++) write(slot++, pa[i], pb[i], m);
    }
    aSeg.needsUpdate = true; aRad.needsUpdate = true; aCol.needsUpdate = true;
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  return {
    update(p) { progress = Number.isFinite(p) ? p : 0; },
    resize,
    destroy() {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); window.removeEventListener('pointermove', onMove); window.removeEventListener('touchstart', onTouch); window.removeEventListener('touchmove', onTouch); window.removeEventListener('touchend', offTouch);
      geo.dispose(); mat.dispose(); renderer.dispose(); renderer.domElement.remove();
    },
  };
}
