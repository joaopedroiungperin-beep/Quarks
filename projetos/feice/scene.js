/* Cena do capítulo "V FEICE": a molécula da marca vira livro.
   Os 62 átomos e as 65 ligações do símbolo oficial (extraídos do logo) mudam de forma a cada
   trecho da rolagem: perguntas de pesquisa → a molécula com a lâmpada → seis eixos temáticos →
   páginas diagramadas (o sumário se escrevendo) → o livro fechado com o código de barras do ISBN →
   a lâmpada acende e a luz percorre a molécula. O cursor afasta os átomos que estiverem perto.

   Técnica: cada átomo, ligação ou traço é uma cápsula (segmento com raios nas pontas, que também faz
   círculo) desenhada como um quadrilátero instanciado; o fragment shader recorta a cápsula pela
   distância (borda suave) e soma um halo quando o item brilha. Poucas centenas de quadriláteros:
   leve até no celular.

   Contrato: mount(container, { THREE }) → { update(p), resize(), destroy() } */

// átomos [x, y, raio, cor 0 magenta · 1 laranja · 2 azul] e ligações [i, j], em unidades da cena
const ATOMS = [[-0.787,0.004,0.139,0],[-0.209,0.243,0.122,1],[0.135,0.261,0.116,1],[-0.487,0.152,0.109,0],[0.63,0.322,0.09,2],[0.057,0.726,0.09,1],[0.652,0.678,0.087,2],[0.483,-0.83,0.087,2],[0.426,0.296,0.08,2],[-0.774,0.583,0.08,0],[0.2,-0.087,0.075,1],[0.187,0.522,0.075,1],[-0.326,0.783,0.075,1],[1.052,0.117,0.07,2],[0.787,-0.0,0.07,2],[0.452,0.543,0.07,1],[-0.226,-0.043,0.07,1],[-0.804,-0.3,0.07,0],[1.022,0.37,0.068,2],[0.883,-0.222,0.068,2],[-0.343,0.448,0.068,0],[-0.978,-0.178,0.068,0],[-1.061,0.23,0.068,0],[1.091,-0.109,0.062,2],[-0.183,0.596,0.062,1],[-1.1,-0.004,0.062,0],[0.913,0.5,0.058,2],[0.726,0.513,0.058,2],[0.426,-0.626,0.058,2],[-0.622,0.378,0.058,0],[-0.891,0.413,0.058,0],[0.713,-0.196,0.057,2],[-0.561,-0.252,0.057,0],[0.3,0.678,0.055,1],[-0.378,-0.283,0.052,0],[0.565,-0.3,0.051,2],[0.422,0.787,0.051,1],[-0.117,0.804,0.051,1],[-0.487,-0.087,0.051,0],[-0.526,0.6,0.051,0],[0.691,-0.43,0.049,2],[1.009,-0.391,0.047,2],[0.743,-0.678,0.047,2],[0.604,-0.609,0.045,2],[0.252,0.83,0.045,1],[0.883,0.23,0.043,2],[0.339,0.087,0.04,2],[-0.104,-0.178,0.04,1],[-0.143,0.43,0.04,1],[0.665,0.139,0.039,2],[0.487,-0.387,0.039,2],[-0.026,0.491,0.039,1],[0.13,-0.27,0.038,1],[0.774,-0.539,0.035,2],[-0.061,0.004,0.035,1],[0.457,0.039,0.033,2],[-0.043,0.139,0.03,1],[1.1,-0.27,0.029,2],[0.809,-0.396,0.029,2],[0.209,0.087,0.029,1],[-0.674,0.226,0.029,0],[-0.83,0.296,0.029,0]];
const BONDS = [[0,3],[0,17],[0,21],[0,22],[1,3],[1,16],[1,48],[1,54],[1,56],[2,8],[2,11],[2,56],[2,59],[3,29],[4,8],[4,27],[4,49],[5,24],[6,27],[7,28],[8,46],[8,55],[9,29],[9,39],[10,52],[10,55],[10,59],[11,33],[11,51],[12,24],[13,14],[13,23],[14,19],[14,45],[15,33],[16,38],[16,47],[17,32],[18,45],[19,31],[19,41],[19,57],[19,58],[20,29],[22,25],[24,37],[24,48],[26,27],[27,45],[28,43],[29,30],[29,60],[29,61],[32,34],[33,36],[33,44],[34,38],[35,40],[35,50],[40,43],[40,50],[40,53],[40,58],[42,43],[48,51]];
const NA = ATOMS.length, NB = BONDS.length, NE = 40;   // extras: base da lâmpada, páginas, capa, código de barras
const N = NA + NB + NE;
// eixos dos anais e quantos trabalhos cada um tem (26 no total)
const EIXOS = [7, 4, 3, 6, 4, 2];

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

  /* ---------- geometria instanciada ---------- */
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('corner', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); // exigido pelo three, não usado
  const seg = new Float32Array(N * 4), rad = new Float32Array(N * 2), col = new Float32Array(N * 4);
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
  // cores da marca; o azul-marinho vira lilás para aparecer no fundo escuro
  const MAGENTA = hex(0xf0287f), ORANGE = hex(0xff7a1a), LILAC = hex(0xb0b8ff), WHITE = hex(0xeef0f8),
    DIM = hex(0x5a6386), WARM = hex(0xffe08a);
  const BRAND = [MAGENTA, ORANGE, LILAC];
  const EIXO_COL = [hex(0xf0287f), hex(0xff7a1a), hex(0xb0b8ff), hex(0xffb347), hex(0xff8ad0), hex(0x6fe0b0)];

  // item: cápsula de a até b (raios ra e rb), cor c, brilho g
  const S = (ax, ay, bx, by, ra, rb = ra, c = WHITE, g = 0) => ({ a: [ax, ay], b: [bx, by], ra, rb, c, g });
  const C = (x, y, r, c = WHITE, g = 0) => S(x, y, x, y, r, r, c, g);
  const HIDE = -0.03;
  const bondsOf = (A, w = 0.016, alpha = 1) => BONDS.map(([i, j]) => {
    const p = A[i], q = A[j], vis = p.ra > 0 && q.ra > 0;
    return S(p.a[0], p.a[1], q.a[0], q.a[1], vis ? w : HIDE, vis ? w : HIDE, alpha < 1 ? mix3(p.c, DIM, 1 - alpha) : p.c);
  });
  const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

  /* ---------- a molécula oficial (deslocada para caber com a base da lâmpada) ---------- */
  const LIFT = 0.2;
  const molecule = (t, sc = 1, ox = 0, oy = LIFT, glow = null) => ATOMS.map(([x, y, r, c], i) => {
    const br = 1 + 0.03 * Math.sin(t * 1.4 + i * 0.7);            // respiração sutil
    const dx = 0.008 * Math.sin(t * 0.8 + i), dy = 0.008 * Math.cos(t * 0.7 + i * 1.3);
    return C(ox + (x + dx) * sc, oy + (y + dy) * sc, r * br * sc, BRAND[c], glow ? glow(x, y, i) : 0);
  });
  const bulbBase = (sc = 1, ox = 0, oy = LIFT, g = 0) => [
    S(ox + 0.317 * sc, oy - 1.004 * sc, ox + 0.622 * sc, oy - 1.004 * sc, 0.028 * sc, 0.028 * sc, ORANGE, g),
    S(ox + 0.335 * sc, oy - 1.096 * sc, ox + 0.604 * sc, oy - 1.096 * sc, 0.028 * sc, 0.028 * sc, ORANGE, g),
    S(ox + 0.425 * sc, oy - 1.165 * sc, ox + 0.515 * sc, oy - 1.165 * sc, 0.045 * sc, 0.045 * sc, MAGENTA, g),
  ];

  /* ---------- papéis de cada átomo nos seis eixos (fixos: calculados uma vez) ---------- */
  // ordena os átomos pelo ângulo em torno do centro e reparte em seis fatias; em cada fatia o maior
  // átomo é o eixo, os seguintes são os trabalhos e o resto se apaga
  const ROLE = (() => {
    const ord = ATOMS.map((q, i) => i).sort((i, j) => Math.atan2(ATOMS[i][1], ATOMS[i][0]) - Math.atan2(ATOMS[j][1], ATOMS[j][0]));
    const per = Math.floor(NA / 6), role = [];
    for (let e = 0; e < 6; e++) {
      const slice = ord.slice(e * per, e === 5 ? NA : (e + 1) * per).sort((i, j) => ATOMS[j][2] - ATOMS[i][2]);
      slice.forEach((i, k) => { role[i] = { e, k }; });   // k = 0 eixo, 1..n trabalhos, depois apagado
    }
    return role;
  })();

  /* ---------- as formas de cada trecho (t: tempo, u: progresso dentro do trecho) ---------- */
  // cada trecho devolve { atoms: [62], bonds: [65], extra: [até 40] }
  const FRAMES = [
    // 0 · 26 perguntas: os átomos flutuam, cada um uma pesquisa, e começam a se aproximar
    (t, u) => {
      const gather = sm(0.2, 1, u);
      const atoms = ATOMS.map(([x, y, r, c], i) => {
        const th = i * 2.399 + t * 0.05 * (i % 2 ? 1 : -1), R = 0.35 + rand(i) * 0.85;
        const fx = Math.cos(th) * R * 1.2 + 0.05 * Math.sin(t * 0.6 + i), fy = Math.sin(th) * R * 0.78 + 0.05 * Math.cos(t * 0.5 + i * 2);
        return C(lerp(fx, x, gather * 0.25), lerp(fy, y + LIFT, gather * 0.25), r * 0.7, BRAND[c]);
      });
      return { atoms, bonds: bondsOf(atoms.map((q) => ({ ...q, ra: HIDE }))), extra: [] };
    },
    // 1 · a molécula da V FEICE, com a base da lâmpada
    (t) => {
      const atoms = molecule(t);
      return { atoms, bonds: bondsOf(atoms), extra: bulbBase() };
    },
    // 2 · seis eixos: cada eixo é um núcleo com seus trabalhos em órbita, todos ligados em anel
    (t) => {
      const centers = EIXO_COL.map((_, e) => {
        const ang = Math.PI / 2 - e * (Math.PI / 3) + 0.08 * Math.sin(t * 0.3);
        return [Math.cos(ang) * 0.82, Math.sin(ang) * 0.6 + 0.05];
      });
      const atoms = ATOMS.map(([x, y, r], i) => {
        const { e, k } = ROLE[i], [cx, cy] = centers[e];
        if (k === 0) return C(cx, cy, 0.1, EIXO_COL[e], 0.35);
        if (k <= EIXOS[e]) {
          const a = t * (0.35 + e * 0.04) + (k / EIXOS[e]) * Math.PI * 2;
          return C(cx + Math.cos(a) * 0.24, cy + Math.sin(a) * 0.2, 0.042, EIXO_COL[e]);
        }
        return C(cx, cy, HIDE, EIXO_COL[e]);
      });
      // ligações: as 65 vagas viram raios núcleo → trabalho e o anel entre os núcleos
      const hub = ATOMS.map((q, i) => i).filter((i) => ROLE[i].k === 0).sort((i, j) => ROLE[i].e - ROLE[j].e);
      const spokes = ATOMS.map((q, i) => i).filter((i) => ROLE[i].k > 0 && ROLE[i].k <= EIXOS[ROLE[i].e]);
      const bonds = BONDS.map(([i], n) => {
        if (n < spokes.length) {
          const w = atoms[spokes[n]], hbA = atoms[hub[ROLE[spokes[n]].e]];
          return S(hbA.a[0], hbA.a[1], w.a[0], w.a[1], 0.01, 0.01, w.c);
        }
        const m = n - spokes.length;
        if (m < 6) {
          const p = atoms[hub[m]], q = atoms[hub[(m + 1) % 6]];
          return S(p.a[0], p.a[1], q.a[0], q.a[1], 0.007, 0.007, DIM);
        }
        const p = atoms[i];
        return S(p.a[0], p.a[1], p.a[0], p.a[1], HIDE, HIDE, p.c);
      });
      return { atoms, bonds, extra: [] };
    },
    // 3 · páginas: o livro aberto; à direita o sumário se escreve, linha a linha, com o ponto do eixo
    (t, u) => {
      const X0 = 0.06, X1 = 1.12, Y0 = -0.72, Y1 = 0.78, write = sm(0.0, 0.7, u);
      const extra = [
        S(-X1, Y1, -X0, Y1 - 0.03, 0.012), S(-X1, Y0, -X0, Y0 - 0.03, 0.012), S(-X1, Y1, -X1, Y0, 0.012),   // página esquerda
        S(X0, Y1 - 0.03, X1, Y1, 0.012), S(X0, Y0 - 0.03, X1, Y0, 0.012), S(X1, Y1, X1, Y0, 0.012),         // página direita
        S(0, Y1 - 0.02, 0, Y0 - 0.04, 0.02, 0.02, MAGENTA),                                                // lombada
      ];
      // página esquerda: título do resumo, autores e parágrafos justificados
      extra.push(S(-0.98, 0.62, -0.2, 0.62, 0.03, 0.03, ORANGE), S(-0.9, 0.52, -0.28, 0.52, 0.016, 0.016, LILAC));
      for (let k = 0; k < 9; k++) {
        const y = 0.36 - k * 0.1, end = k === 8 ? -0.55 : -0.2;
        extra.push(S(-0.98, y, lerp(-0.98, end, sm(k / 12, k / 12 + 0.3, write)), y, 0.011, 0.011, WHITE));
      }
      // página direita: o sumário — 26 trabalhos, um ponto colorido por eixo e a linha do título
      const atoms = ATOMS.map(([x, y, r, c], i) => {
        if (i < 26) {
          let e = 0, acc = 0; while (i >= acc + EIXOS[e]) { acc += EIXOS[e]; e++; }
          const row = i + e, y2 = 0.64 - row * 0.0435;                       // pequeno espaço entre eixos
          return C(0.2, y2, 0.017, EIXO_COL[e]);
        }
        return C(0.6, 0, HIDE, BRAND[c]);
      });
      const bonds = BONDS.map(([i], n) => {
        if (n < 26) {
          const p = atoms[n], L = 0.36 + 0.3 * rand(n + 3), k = sm(n / 34, n / 34 + 0.25, write);
          return S(0.26, p.a[1], 0.26 + L * k, p.a[1], 0.008, 0.008, mix3(WHITE, DIM, 0.35));
        }
        if (n < 52) {                                                        // número da página, à direita
          const p = atoms[n - 26], k = sm((n - 26) / 34 + 0.2, (n - 26) / 34 + 0.35, write);
          return S(1.0, p.a[1], 1.0, p.a[1], k > 0.05 ? 0.012 * k : HIDE, k > 0.05 ? 0.012 * k : HIDE, p.c);
        }
        return S(0.6, 0, 0.6, 0, HIDE, HIDE, WHITE);
      });
      // a página que vira, da direita para a esquerda: a borda livre corre e sobe um pouco no meio
      const fl = ease(sm(0.15, 0.85, fract(t * 0.14))), ex = Math.cos(fl * Math.PI) * X1, lift = Math.sin(fl * Math.PI) * 0.07;
      const pc = fl > 0.02 && fl < 0.98 ? 0.01 : HIDE;
      extra.push(S(0, Y1 - 0.02, ex, Y1 + lift, pc, pc, ORANGE), S(0, Y0 - 0.04, ex, Y0 + lift, pc, pc, ORANGE), S(ex, Y1 + lift, ex, Y0 + lift, pc, pc, ORANGE));
      return { atoms, bonds, extra };
    },
    // 4 · o livro fechado: a molécula na capa, o título e o código de barras do ISBN
    (t) => {
      const W = 0.62, H = 0.86, cx = 0.05, cy = 0.02, sc = 0.36;
      const atoms = molecule(t, sc, cx + 0.03, cy + 0.4);
      const extra = [
        S(cx - W, cy + H, cx + W, cy + H, 0.014, 0.014, LILAC), S(cx - W, cy - H, cx + W, cy - H, 0.014, 0.014, LILAC),
        S(cx + W, cy + H, cx + W, cy - H, 0.014, 0.014, LILAC), S(cx - W, cy + H, cx - W, cy - H, 0.045, 0.045, MAGENTA),
        S(cx - 0.36, cy - 0.16, cx + 0.42, cy - 0.16, 0.04, 0.04, ORANGE),                    // "ANAIS DO EVENTO"
        S(cx - 0.2, cy - 0.28, cx + 0.26, cy - 0.28, 0.022, 0.022, WHITE),                  // "2025"
        ...bulbBase(sc, cx + 0.03, cy + 0.4),
      ];
      // código de barras: as larguras saem dos dígitos do ISBN 978-65-84002-03-6
      const D = '9786584002036';
      let x = cx + 0.04;
      for (let k = 0; k < 24; k++) {
        const d = +D[k % D.length], w = 0.006 + (d % 3) * 0.004, hgt = k % 6 === 0 ? 0.2 : 0.17;
        extra.push(S(x, cy - 0.5, x, cy - 0.5 - hgt, w, w, WHITE));
        x += 0.022 + (d % 2) * 0.006;
      }
      return { atoms, bonds: bondsOf(atoms, 0.007), extra };
    },
    // 5 · a lâmpada acende: a luz sobe pela molécula, átomo a átomo
    (t, u) => {
      const on = sm(0.05, 0.6, u);
      const B = [0.483, -0.83];                                       // o átomo-lâmpada
      const glow = (x, y, i) => {
        const d = Math.hypot(x - B[0], y - B[1]);
        const wave = Math.exp(-((d - fract(t * 0.25) * 2.4) ** 2) * 18);
        return on * (i === 7 ? 1 : 0.15 + 0.55 * wave);
      };
      const atoms = molecule(t, 1, 0, LIFT, glow);
      atoms[7] = { ...atoms[7], c: mix3(LILAC, WARM, on), ra: atoms[7].ra * (1 + 0.25 * on), rb: atoms[7].rb * (1 + 0.25 * on) };
      return { atoms, bonds: bondsOf(atoms), extra: bulbBase(1, 0, LIFT, on * 0.5) };
    },
  ];
  const K = FRAMES.length;

  /* ---------- enquadramento ---------- */
  let w = 1, h = 1;
  const resize = () => {
    w = container.clientWidth; h = container.clientHeight;
    renderer.setSize(w, h, false);
    const small = w < 760;
    const cx = small ? w * 0.5 : w * (w > 1100 ? 0.64 : 0.6), cy = small ? h * 0.56 : h * 0.52;   // y cresce para cima
    const sc = small ? Math.min(w * 0.37, h * 0.2) : Math.min(w * 0.22, h * 0.3);
    U.uRes.value.set(w * DPR, h * DPR);
    U.uCenter.value.set(cx * DPR, cy * DPR);
    U.uScale.value = sc * DPR;
  };
  resize();
  // o palco muda de tamanho sem "resize" da janela (barra do navegador no celular, painel lateral)
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  /* ---------- o cursor afasta os átomos ---------- */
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
    const f = mouse.k * 0.09 * Math.exp(-d2 / 0.06) / Math.sqrt(d2 + 0.004);
    return [p[0] + dx * f, p[1] + dy * f];
  };

  /* ---------- só desenha quando o palco está na tela ---------- */
  let visible = true;
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0 });
  io.observe(container);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const write = (slot, p, q, m) => {
    // item que só existe de um lado nasce (ou some) no lugar do outro
    if (!p) p = { ...q, ra: HIDE, rb: HIDE, g: 0 };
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
    shown += (progress - shown) * Math.min(1, still ? 1 : dt * 3.5);   // rolagem amortecida
    const x = Math.min(0.9999, clamp(shown) || 0) * K;
    const s = Math.floor(x), u = x - s;
    const m = s < K - 1 ? ease(sm(0.62, 1, u)) : 0;
    const A = FRAMES[s](t, u), B = m > 0 ? FRAMES[s + 1](t, 0) : A;
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 8);
    mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 8);
    mouse.k += ((mouse.on && !still ? 1 : 0) - mouse.k) * Math.min(1, dt * 5);
    for (let i = 0; i < NA; i++) write(i, A.atoms[i], B.atoms[i], m);
    for (let i = 0; i < NB; i++) write(NA + i, A.bonds[i], B.bonds[i], m);
    for (let i = 0; i < NE; i++) {
      const p = A.extra[i], q = B.extra[i];
      if (p || q) write(NA + NB + i, p, q, m);
      else rad[(NA + NB + i) * 2] = rad[(NA + NB + i) * 2 + 1] = -1;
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
