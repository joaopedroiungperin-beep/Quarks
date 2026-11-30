/* Seções da home: renderização a partir de data/*.json e interações. */

import { $, $$, h, asset, loadJSON, hasGSAP, reducedMotion, drawer, lenis } from './core.js';
import { t } from './i18n.js';

const ICON_ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const ICON_DOC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/></svg>';

/* Ilustração de cada frente de atuação (SVG desenhado aqui, animado em main.css).
   O estado padrão de cada peça é o final; as animações partem do início e só rodam com o card na tela. */
const gear = (cx, cy, r, n) => {
  const pts = [];
  for (let i = 0; i < n * 4; i++) {
    const a = (i / (n * 4)) * Math.PI * 2, rr = i % 4 < 2 ? r + 7 : r;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}"/><circle cx="${cx}" cy="${cy}" r="${(r * 0.32).toFixed(1)}"/>`;
};
const ART = {
  kits: '<rect x="26" y="44" width="34" height="52" rx="4"/><path d="M43 44v-8M36 60h14M43 53v14M36 82h14"/><path class="ln" pathLength="1" d="M60 70h50V40h60v30h12"/><circle class="led" cx="196" cy="70" r="14"/><path d="M190 84v14M202 84v14"/>',
  formacao: '<rect x="30" y="14" width="180" height="78" rx="3"/><path d="M120 92v14M98 106h44"/><path class="ln" pathLength="1" d="M48 78c32-2 50-46 80-42s48 26 66-8"/><circle class="pop" cx="194" cy="28" r="4"/>',
  feiras: '<path d="M30 108h180"/><rect class="up" x="96" y="50" width="48" height="58"/><rect class="up up--2" x="48" y="70" width="48" height="38"/><rect class="up up--3" x="144" y="82" width="48" height="26"/><g class="swing"><path d="M120 6v16"/><circle cx="120" cy="31" r="9"/></g>',
  mobilizacao: '<path d="M20 100h200"/><ellipse class="ring" cx="60" cy="100" rx="18" ry="5"/><ellipse class="ring ring--2" cx="120" cy="100" rx="18" ry="5"/><ellipse class="ring ring--3" cx="180" cy="100" rx="18" ry="5"/><g class="drop"><path d="M60 94c-10-12-14-20-14-28a14 14 0 0 1 28 0c0 8-4 16-14 28z"/><circle cx="60" cy="66" r="5"/></g><g class="drop drop--2"><path d="M120 94c-10-12-14-20-14-28a14 14 0 0 1 28 0c0 8-4 16-14 28z"/><circle cx="120" cy="66" r="5"/></g><g class="drop drop--3"><path d="M180 94c-10-12-14-20-14-28a14 14 0 0 1 28 0c0 8-4 16-14 28z"/><circle cx="180" cy="66" r="5"/></g>',
  comunicacao: '<path d="M40 50h22l48-26v72L62 70H40z"/><path d="M62 70l8 26h12l-6-26"/><path class="wave" d="M128 46a20 20 0 0 1 0 28"/><path class="wave wave--2" d="M142 34a38 38 0 0 1 0 52"/><path class="wave wave--3" d="M156 22a56 56 0 0 1 0 76"/>',
  transmissao: '<rect x="30" y="12" width="180" height="88" rx="4"/><path d="M100 100l-8 12h56l-8-12"/><circle class="rec" cx="50" cy="30" r="6"/><rect class="eq" x="78" y="44" width="12" height="44"/><rect class="eq eq--2" x="100" y="44" width="12" height="44"/><rect class="eq eq--3" x="122" y="44" width="12" height="44"/><rect class="eq eq--4" x="144" y="44" width="12" height="44"/><rect class="eq eq--5" x="166" y="44" width="12" height="44"/>',
  publicacoes: '<path d="M120 26c-20-10-50-12-80-6v80c30-6 60-4 80 6"/><path d="M120 26c20-10 50-12 80-6v80c-30-6-60-4-80 6"/><path d="M120 26v80"/><path class="flip" d="M120 26c20-10 50-12 80-6v80c-30-6-60-4-80 6z"/>',
  editorial: '<rect x="40" y="10" width="110" height="100" rx="2"/><path class="ln" pathLength="1" d="M56 28h76"/><path class="ln ln--2" pathLength="1" d="M56 44h82"/><path class="ln ln--3" pathLength="1" d="M56 58h66"/><path class="ln ln--4" pathLength="1" d="M56 72h78"/><path class="ln ln--5" pathLength="1" d="M56 86h50"/><path class="bars" d="M168 40v52M173 40v52M176 40v52M182 40v52M186 40v52M189 40v52M195 40v52M200 40v52M204 40v52"/>',
  inovacao: '<path d="M120 16a30 30 0 0 0-18 54c4 4 6 8 6 14h24c0-6 2-10 6-14a30 30 0 0 0-18-54z"/><path d="M108 92h24M111 100h18"/><path class="ln" pathLength="1" d="M110 70l5-20 5 11 5-11 5 20"/><path class="ray" d="M78 30l-14-8M162 30l14-8M72 52H56M168 52h16M120 4V-6"/>',
  ambiental: '<path d="M60 106h120"/><path class="ln" pathLength="1" d="M120 106V54"/><path class="leaf" d="M120 76c-6-14-22-18-34-14 4 12 18 18 34 14z"/><path class="leaf leaf--2" d="M120 62c6-14 22-18 34-14-4 12-18 18-34 14z"/><path class="fall" d="M172 12c-6 8-8 12-8 15a8 8 0 0 0 16 0c0-3-2-7-8-15z"/>',
  consultoria: '<rect x="70" y="8" width="100" height="104" rx="3"/><rect x="84" y="24" width="14" height="14"/><rect x="84" y="54" width="14" height="14"/><rect x="84" y="84" width="14" height="14"/><path d="M108 31h46M108 61h46M108 91h46"/><path class="ln" pathLength="1" d="M86 31l4 4 8-9"/><path class="ln ln--3" pathLength="1" d="M86 61l4 4 8-9"/><path class="ln ln--5" pathLength="1" d="M86 91l4 4 8-9"/>',
  personalizados: `<g class="cog">${gear(96, 62, 30, 8)}</g><g class="cog cog--2">${gear(150, 50, 20, 6)}</g>`,
};
const art = (id) => h('div', { class: `svc__art svc__art--${id}`, 'aria-hidden': 'true', html: `<svg viewBox="0 0 240 120">${ART[id] || ART.personalizados}</svg>` });

/* ---------- 04 · Atuação: vitrine horizontal ---------- */
export async function initShowcase() {
  const track = $('#showcaseTrack');
  if (!track) return;
  const [services, projects] = await Promise.all([loadJSON('services'), loadJSON('projects')]);
  const bySlug = Object.fromEntries(projects.map((p) => [p.slug, p]));
  services.forEach((s) => {
    const used = (s.projects || []).map((slug) => bySlug[slug]).filter(Boolean);
    track.append(h('article', { class: 'svc', 'data-accent': s.accent, id: `atuacao-${s.id}` },
      art(s.id),
      h('h3', {}, s.title),
      h('p', { class: 'svc__kicker' }, s.kicker),
      h('p', { class: 'svc__sum' }, s.summary),
      h('ul', {}, s.points.map((p) => h('li', {}, p))),
      used.length ? h('p', { class: 'svc__proj' }, h('span', {}, t('Onde já aplicamos:')), ' ',
        ...used.flatMap((p, i) => [i ? ', ' : '', h('a', { href: asset(p.url) }, p.title)])) : null,
    ));
  });
  // as ilustrações só animam com o card na tela
  const io = new IntersectionObserver((ents) => ents.forEach((e) => e.target.classList.toggle('is-on', e.isIntersecting)), { threshold: 0.35 });
  $$('.svc', track).forEach((c) => io.observe(c));

  if (!hasGSAP() || reducedMotion) return;
  const { gsap, ScrollTrigger } = window;
  const section = $('#atuacao');
  const pin = $('.showcase__pin', section);
  const bar = $('#showcaseBar');
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px)', () => {
    section.classList.add('is-pinned');
    const dist = () => track.scrollWidth - window.innerWidth;
    const tween = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: pin, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: (st) => gsap.set(bar, { scaleX: st.progress }),
      },
    });
    // profundidade: cada card ganha leve rotação conforme cruza a tela
    $$('.svc', track).forEach((card) => {
      gsap.fromTo(card, { rotateY: -14, z: -120, opacity: 0.4 }, {
        rotateY: 0, z: 0, opacity: 1, ease: 'none',
        scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 100%', end: 'left 55%', scrub: true },
      });
    });
    gsap.set(track, { transformPerspective: 1200 });
    return () => section.classList.remove('is-pinned');
  });
  mm.add('(max-width: 899px)', () => {
    const onScroll = () => {
      const max = track.scrollWidth - track.clientWidth;
      bar.style.transform = `scaleX(${max > 0 ? track.scrollLeft / max : 0})`;
    };
    track.addEventListener('scroll', onScroll, { passive: true });
    return () => track.removeEventListener('scroll', onScroll);
  });
  ScrollTrigger.refresh();
}

/* ---------- 02 · Método: benefícios, estudos, comparador ---------- */
export function initBenefits() {
  const items = $$('.benefits__list li');
  const meter = $('#benefitIndex');
  const note = $('#benefitNote');
  const viz = $('.bviz');
  const icons = $$('.bviz__icon');
  const ticks = $$('.bviz__ticks circle');
  const list = $('.benefits__list');
  if (!items.length) return;
  let cur = -1;
  const setActive = (n) => {
    if (n === cur) return;
    cur = n;
    items.forEach((li, i) => { li.classList.toggle('is-on', i <= n); li.classList.toggle('is-current', i === n); });
    icons.forEach((g, i) => g.classList.toggle('is-current', i === n));
    ticks.forEach((t, i) => t.classList.toggle('is-on', i <= n));
    if (meter) meter.style.setProperty('--i', n); // odômetro: a faixa 01…07 desliza
    if (note) { note.classList.remove('is-in'); void note.offsetWidth; note.textContent = items[n].dataset.note || ''; note.classList.add('is-in'); }
    // régua graduada: preenche até o centro do tópico atual
    if (list) { const li = items[n]; list.style.setProperty('--fill', ((li.offsetTop + li.offsetHeight / 2) / list.offsetHeight).toFixed(4)); }
  };
  // progresso contínuo: o anel avança a cada pixel de rolagem, não só a cada troca de tópico
  const setProgress = (p) => viz && viz.style.setProperty('--p', p.toFixed(4));
  if (!hasGSAP() || reducedMotion) {
    setActive(0); setProgress(1 / items.length);
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { const i = items.indexOf(e.target); setActive(i); setProgress((i + 1) / items.length); }
    }), { rootMargin: '-45% 0px -45% 0px' });
    items.forEach((li) => io.observe(li));
    return;
  }
  const { gsap } = window;
  const mm = gsap.matchMedia();
  mm.add('(min-width: 960px)', () => {
    window.ScrollTrigger.create({
      trigger: '#benefits', start: 'top top', end: '+=' + items.length * 62 + '%', pin: '.benefits__inner', scrub: true,
      onUpdate: (st) => { setProgress(st.progress); setActive(Math.min(items.length - 1, Math.floor(st.progress * items.length))); },
    });
  });
  // telas menores: o bloco também fica preso, logo abaixo da barra, e cada benefício ganha meia tela de rolagem
  mm.add('(max-width: 959px)', () => {
    window.ScrollTrigger.create({
      trigger: '.benefits__inner', start: 'top 72px', end: '+=' + items.length * 55 + '%', pin: true, scrub: true,
      onUpdate: (st) => { setProgress(st.progress); setActive(Math.min(items.length - 1, Math.floor(st.progress * items.length))); },
    });
  });
  setActive(0);
  window.addEventListener('resize', () => { const n = cur; cur = -1; setActive(Math.max(0, n)); }, { passive: true });
}

/* ---------- 01 · IDEB: o Brasil se desenha e a lupa amplia Sergipe ---------- */
// cada parte do mapa tem uma janela [a, b] dentro do progresso da rolagem (--m, 0→1)
const MAP_STEPS = [
  ['#brrasil\\.svg', 0, 0.42, 'draw'],                 // contorno do Brasil
  ['.str0', 0.32, 0.46, 'draw'],                       // Sergipe, pequeno
  ['.str2, .str7', 0.42, 0.54, 'draw'],                // lupa sobre Sergipe
  ['line', 0.5, 0.64, 'draw'],                         // feixes até a lente
  ['.fil6', 0.56, 0.7, 'fade'],                        // cone de luz
  ['.str3, .str5', 0.58, 0.78, 'draw zoom'],           // lente ampliada
  ['#BRSE', 0.66, 0.9, 'draw zoom'],                   // Sergipe ampliado
];
export async function initIdebMap() {
  const fig = $('.ideb__map');
  const img = fig && fig.querySelector('img');
  if (!img) return;
  let svg;
  try {
    const txt = await fetch(img.getAttribute('src')).then((r) => r.text());
    svg = new DOMParser().parseFromString(txt, 'image/svg+xml').querySelector('svg');
  } catch (e) { return; } // sem SVG embutido, fica a imagem estática
  if (!svg) return;
  ['width', 'height', 'style'].forEach((a) => svg.removeAttribute(a));
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', img.alt);
  MAP_STEPS.forEach(([sel, a, b, mode]) => svg.querySelectorAll(sel).forEach((el) => {
    mode.split(' ').forEach((m) => el.classList.add('mp-' + m));
    if (mode.includes('draw')) el.setAttribute('pathLength', '1');
    el.style.setProperty('--a', a);
    el.style.setProperty('--b', b);
  }));
  svg.querySelector('#BRSE')?.classList.add('mp-fill');
  img.replaceWith(svg);
  if (!hasGSAP() || reducedMotion) { svg.style.setProperty('--m', 1); return; }
  window.ScrollTrigger.create({
    trigger: fig, start: 'top 85%', end: 'bottom 45%', scrub: 0.6,
    onUpdate: (st) => svg.style.setProperty('--m', st.progress.toFixed(4)),
  });
}

/* ---------- 01 · IDEB: corrida no anel (Sergipe persegue o Brasil) ---------- */
export function initRace() {
  const canvas = $('#raceCanvas');
  const btn = $('#raceBoost');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const TOP = -Math.PI / 2;
  const lanes = { br: { a: TOP + 0.9, v: 0.5, s: 1, c: '127,231,242' }, se: { a: TOP, v: 0.53, s: 0.8, c: '242,166,90' } };
  let w = 0, h = 0, boost = 0, boosting = false, running = false, last = 0;

  const pt = (a, s) => [w / 2 + w * 0.44 * s * Math.cos(a), h / 2 + h * 0.38 * s * Math.sin(a)];
  const mono = '10px "JetBrains Mono", monospace';

  function draw() {
    if (!w) return;
    ctx.clearRect(0, 0, w, h);
    // pista: duas raias e marcações de telemetria
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(243,234,216,0.12)';
    [1, 0.8].forEach((s) => { ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w * 0.44 * s, h * 0.38 * s, 0, 0, Math.PI * 2); ctx.stroke(); });
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const [x1, y1] = pt(a, 1.04);
      const [x2, y2] = pt(a, i % 5 ? 1.07 : 1.1);
      ctx.strokeStyle = `rgba(243,234,216,${i % 5 ? 0.12 : 0.28})`;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    // linha de chegada: a média nacional
    const [fx1, fy1] = pt(TOP, 0.7);
    const [fx2, fy2] = pt(TOP, 1.1);
    ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(243,234,216,0.5)';
    ctx.beginPath(); ctx.moveTo(fx1, fy1); ctx.lineTo(fx2, fy2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(243,234,216,0.55)'; ctx.font = mono; ctx.textAlign = 'center';
    ctx.fillText(t('MÉDIA NACIONAL'), w / 2, fy1 + 16);
    // pulsos com rastro (o de Sergipe se alonga com o impulso)
    Object.values(lanes).forEach((l) => {
      const k = l === lanes.se ? boost : 0;
      const len = 0.5 + k * 0.9;
      for (let i = 0; i < 28; i++) {
        const q = i / 27;
        const [x, y] = pt(l.a - len * (1 - q), l.s);
        ctx.fillStyle = `rgba(${l.c},${(q * q * 0.7).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x, y, 1 + q * 2.4, 0, Math.PI * 2); ctx.fill();
      }
      const [x, y] = pt(l.a, l.s);
      ctx.shadowColor = `rgb(${l.c})`; ctx.shadowBlur = 16 + k * 18;
      ctx.fillStyle = `rgb(${l.c})`; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    });
    // centro: indicador de impulso
    const on = boost > 0.05;
    ctx.fillStyle = `rgba(242,166,90,${(0.2 + boost * 0.8).toFixed(3)})`;
    ctx.font = `500 ${Math.round(Math.min(w, 520) / 18)}px Unbounded, sans-serif`;
    ctx.fillText(on ? t('IMPULSO') : t('SERGIPE'), w / 2, h / 2 + 4);
    ctx.fillStyle = 'rgba(243,234,216,0.45)'; ctx.font = mono;
    ctx.fillText(on ? t('ensino experimental') : t('acelerando'), w / 2, h / 2 + 22);
  }

  const resize = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  };

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    boost += ((boosting ? 1 : 0) - boost) * Math.min(1, dt * 4);
    lanes.br.a += lanes.br.v * dt;
    lanes.se.a += (lanes.se.v + boost * 1.1) * dt;
    draw();
    requestAnimationFrame(frame);
  }
  const play = (on) => {
    if (on === running || reducedMotion) return;
    running = on; last = 0;
    if (on) requestAnimationFrame(frame);
  };

  const press = (on) => {
    boosting = on;
    if (btn) btn.setAttribute('aria-pressed', String(on));
    // movimento reduzido: um salto discreto em vez da aceleração contínua
    if (reducedMotion && on) { lanes.se.a += 0.35; boost = 1; draw(); boost = 0; }
  };
  if (btn) {
    btn.addEventListener('pointerdown', (e) => { try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ok */ } press(true); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => btn.addEventListener(ev, () => press(false)));
    btn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(true); } });
    btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') press(false); });
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  new ResizeObserver(resize).observe(canvas);
  // só anima enquanto o anel está na tela e a aba está visível
  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(visible && !document.hidden); }).observe(canvas);
  document.addEventListener('visibilitychange', () => play(visible && !document.hidden));
}

/* ---------- 02 · A virada: sala tradicional, bancada (balança) e o método ---------- */
export function initVirada() {
  const bench = $('#bench');
  const method = $('#method');
  const steps = $$('#method li');

  // 3. o caminho do método segue a rolagem: enche ao descer e volta ao subir
  const setDone = (d) => {
    method.style.setProperty('--done', d.toFixed(3));
    steps.forEach((li, i) => li.classList.toggle('is-on', d >= i + 0.35));
  };
  if (method) {
    if (!hasGSAP() || reducedMotion) setDone(steps.length);
    else {
      window.ScrollTrigger.create({
        trigger: method, start: 'top 85%', end: 'bottom 45%', scrub: 0.4,
        onUpdate: (st) => setDone(st.progress * steps.length),
      });
    }
  }

  // 1. antes: sistema rígido, só para assistir. As peças tentam chegar aos encaixes,
  //    emperram, tremem e voltam; a cada rodada tentam com menos força, até quase desistir.
  const puzzle = initPuzzle();

  // 2. balança: caixa (x = 4) + 3 blocos à esquerda; o visitante põe blocos à direita
  if (!bench) return;
  const LEFT = 7, MAX = 12, PX = 180, PY = 64, ARM = 120;
  const beam = $('.bench__beam', bench);
  const [panL, panR] = $$('.bench__pan', bench);
  const right = $('#benchRight');
  const out = $('#benchOut');
  const msg = $('#benchMsg');
  const puzzleMsg = $('#puzzleMsg');
  const puzzleText = puzzleMsg ? puzzleMsg.textContent : '';
  const tray = $('#benchTray');
  const card = bench.closest('.lab__act');
  const lab = bench.closest('.lab');
  const st = { t: 18 }; // inclinação em graus; positivo = esquerda para baixo
  let n = 0;
  const render = () => {
    const r = (st.t * Math.PI) / 180;
    const c = Math.cos(r) * ARM, s = Math.sin(r) * ARM;
    beam.setAttribute('transform', `rotate(${(-st.t).toFixed(2)} ${PX} ${PY})`);
    panL.setAttribute('transform', `translate(${(PX - c).toFixed(1)} ${(PY + s).toFixed(1)})`);
    panR.setAttribute('transform', `translate(${(PX + c).toFixed(1)} ${(PY - s).toFixed(1)})`);
  };
  const cube = (i) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    const attrs = { class: 'bench__cube', x: -33 + (i % 6) * 11, y: 48 - Math.floor(i / 6) * 12, width: 10, height: 10, rx: 2 };
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  };
  const setN = (next) => {
    n = Math.max(0, Math.min(MAX, next));
    while (right.children.length < n) right.append(cube(right.children.length));
    while (right.children.length > n) right.lastElementChild.remove();
    const target = Math.max(-18, Math.min(18, (LEFT - n) * 3));
    if (hasGSAP() && !reducedMotion) window.gsap.to(st, { t: target, duration: 1.4, ease: 'elastic.out(1, 0.4)', onUpdate: render, overwrite: true });
    else { st.t = target; render(); }
    out.textContent = n === 1 ? t('1 bloco') : t('{n} blocos', { n });
    const solved = n === LEFT;
    lab.classList.toggle('is-solved', solved);
    puzzle?.solve(solved);
    if (solved) msg.textContent = t('Equilíbrio! Os 7 blocos da direita pesam o mesmo que a caixa e os 3 blocos da esquerda. Abrindo a caixa: ela escondia 4 blocos, então x = 4.');
    else if (n < LEFT) msg.textContent = t('A esquerda ainda pesa mais. Continue pondo blocos e observe o ponteiro.');
    else msg.textContent = t('Passou do ponto: agora a direita pesa mais. Arraste um bloco do prato de volta para a bandeja.');
    if (puzzleMsg) puzzleMsg.textContent = solved ? t('Depois da experiência, as peças se encaixam: a caixa “x” guardava 4 blocos. Agora o símbolo tem significado.') : puzzleText;
  };
  const touched = () => card.classList.add('is-touched');
  $$('[data-bench]', card).forEach((b) => b.addEventListener('click', () => { touched(); setN(n + Number(b.dataset.bench)); }));

  // arrastar nos dois sentidos: bandeja → prato põe um bloco; prato → fora tira um
  // (um toque rápido na bandeja põe, um toque rápido no prato tira)
  const toSvg = (e) => {
    const p = bench.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(bench.getScreenCTM().inverse());
  };
  const overPan = (p) => {
    const r = (st.t * Math.PI) / 180;
    return Math.hypot(p.x - (PX + Math.cos(r) * ARM), p.y - (PY - Math.sin(r) * ARM + 50)) < 62;
  };
  const panHit = $('.bench__panhit', bench);
  let drag = null;
  const clearDrag = () => {
    if (!drag) return;
    drag.el.remove();
    if (drag.hidden) drag.hidden.style.visibility = '';
    drag = null;
    bench.classList.remove('is-over', 'is-over-tray');
  };
  const startDrag = (src, from) => (e) => {
    if (from === 'pan' && n === 0) return;
    e.preventDefault(); touched();
    try { src.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
    const p = toSvg(e);
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    Object.entries({ class: 'bench__drag', width: 18, height: 18, rx: 3, x: p.x - 9, y: p.y - 9 }).forEach(([k, v]) => el.setAttribute(k, v));
    bench.append(el);
    // ao tirar do prato, o último bloco "sai" de lá enquanto é arrastado
    const hidden = from === 'pan' ? right.lastElementChild : null;
    if (hidden) hidden.style.visibility = 'hidden';
    drag = { el, from, hidden, x0: p.x, y0: p.y, moved: false };
  };
  const moveDrag = (e) => {
    if (!drag) return;
    const p = toSvg(e);
    drag.moved = drag.moved || Math.hypot(p.x - drag.x0, p.y - drag.y0) > 6;
    drag.el.setAttribute('x', p.x - 9); drag.el.setAttribute('y', p.y - 9);
    const onPan = overPan(p);
    bench.classList.toggle('is-over', drag.from === 'tray' && onPan);
    bench.classList.toggle('is-over-tray', drag.from === 'pan' && !onPan);
  };
  const endDrag = (e) => {
    if (!drag) return;
    const { from, moved } = drag;
    const onPan = overPan(toSvg(e));
    clearDrag();
    if (from === 'tray' && (!moved || onPan)) setN(n + 1);
    if (from === 'pan' && (!moved || !onPan)) setN(n - 1);
  };
  [[tray, 'tray'], [panHit, 'pan']].forEach(([src, from]) => {
    src.addEventListener('pointerdown', startDrag(src, from));
    src.addEventListener('pointermove', moveDrag);
    src.addEventListener('pointerup', endDrag);
    src.addEventListener('pointercancel', clearDrag);
  });
  render();
}

function initPuzzle() {
  const svg = $('.puzzle');
  if (!svg || !hasGSAP() || reducedMotion) return null;
  const { gsap } = window;
  const slots = $$('.puzzle__slot', svg);
  const pieces = $$('.loose', svg).map((g, i) => ({
    g, f: $('.loose__float', g), slot: slots[i],
    tx: parseFloat(g.style.getPropertyValue('--tx')), ty: parseFloat(g.style.getPropertyValue('--ty')),
  }));
  const floats = pieces.map((p) => p.f);
  svg.classList.add('is-struggling');
  gsap.set(floats, { transformOrigin: '50% 100%' });

  const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.4, paused: true });
  const hit = (p, on) => () => { p.g.classList.toggle('is-hit', on); p.slot.classList.toggle('is-hit', on); };
  // uma tentativa: avança uma fração k do caminho, bate, treme e volta
  const attempt = (p, k, at, tired) => {
    tl.to(p.f, { x: p.tx * k, y: p.ty * k, rotation: 0, opacity: 1, duration: 0.9, ease: 'power2.inOut' }, at)
      .call(hit(p, true), null, at + 0.85)
      .to(p.f, { keyframes: [{ rotation: 8 }, { rotation: -7 }, { rotation: 4 }, { rotation: 0 }], duration: 0.45, ease: 'none' }, at + 0.9)
      .call(hit(p, false), null, at + 1.35)
      .to(p.f, tired
        ? { x: p.tx * k * 0.4, y: p.ty * k * 0.4 + 10, rotation: 14, opacity: 0.55, duration: 1.1, ease: 'power1.out' } // quase desiste: murcha
        : { x: 0, y: 0, duration: 0.8, ease: 'back.out(1.7)' }, at + 1.35);
  };
  pieces.forEach((p, i) => attempt(p, 0.62, i * 0.28, false));        // 1ª rodada: com vontade
  pieces.forEach((p, i) => attempt(p, 0.4, 2.9 + i * 0.28, false));   // 2ª: mais fraca
  pieces.forEach((p, i) => attempt(p, 0.18, 5.6 + i * 0.32, true));   // 3ª: quase desiste
  tl.to(floats, { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.9, ease: 'power2.inOut', stagger: 0.1 }, 9.4);

  let solved = false, visible = false, settle = null;
  const sync = () => { if (visible && !solved) tl.play(); else tl.pause(); };
  window.ScrollTrigger.create({ trigger: svg, start: 'top bottom', end: 'bottom top', onToggle: (st) => { visible = st.isActive; sync(); } });
  return {
    solve(on) {
      if (on === solved) return;
      solved = on;
      if (on) {
        tl.pause();
        pieces.forEach((p) => { p.g.classList.remove('is-hit'); p.slot.classList.remove('is-hit'); });
        // sem overwrite: ele apagaria as tentativas guardadas no próprio loop
        settle = gsap.to(floats, { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.35 });
      } else { settle?.kill(); tl.restart(); }
      sync();
    },
  };
}

/* ---------- 03 · Proposta: circuito, lupa e rede ---------- */
export function initProposta() {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    parent.append(n);
    return n;
  };

  // mini tutorial de cada experimento: etiqueta pulsando com o que fazer e uma demonstração
  // que se repete sempre que o cartão volta à tela, até o visitante interagir
  const tutorial = (card, control, hint, demo) => {
    const tag = h('span', { class: 'demo__hint mono', 'aria-hidden': 'true' }, t(hint));
    control.before(tag);
    let touched = false, tl = null;
    const touch = () => { if (touched) return; touched = true; tl?.kill(); card.classList.add('is-touched'); };
    ['pointerdown', 'keydown', 'input'].forEach((ev) => control.addEventListener(ev, touch));
    if (!hasGSAP() || reducedMotion) return touch;
    const play = () => { if (touched) return; tl?.kill(); tl = demo(window.gsap.timeline({ delay: 0.5 })); };
    window.ScrollTrigger.create({ trigger: card, start: 'top 75%', end: 'bottom 25%', onEnter: play, onEnterBack: play });
    return touch;
  };

  // 01 · circuito: fechar o interruptor acende o LED
  const circuit = $('#demoCircuit');
  const cBtn = $('#circuitBtn');
  if (circuit && cBtn) {
    const card = circuit.closest('.step');
    let on = false;
    const toggle = () => {
      on = !on;
      card.classList.toggle('is-on', on);
      cBtn.setAttribute('aria-pressed', String(on));
      cBtn.textContent = on ? t('Desligar') : t('Ligar o circuito');
    };
    const touch = tutorial(card, cBtn, 'Toque para ligar', (tl) => tl
      .call(() => cBtn.classList.add('is-demo')).call(() => { if (!on) toggle(); }, null, 0.25)
      .call(() => cBtn.classList.remove('is-demo'), null, 0.5)
      .call(() => { if (on) toggle(); }, null, 2.0));
    cBtn.addEventListener('click', toggle);
    circuit.addEventListener('click', () => { touch(); toggle(); });
  }

  // 02 · lupa: o foco faz os raios espalhados convergirem num ponto
  const lens = $('#demoLens');
  const range = $('#lensRange');
  if (lens && range) {
    const g = $('.lens__rays', lens);
    const spot = $('.lens__spot', lens);
    const state = $('.lens__state', lens);
    const ys = [35, 60, 85, 110, 135];
    const rays = ys.map((y) => {
      el('line', { x1: 38, y1: y, x2: 140, y2: y }, g);
      return el('line', { x1: 140, y1: y }, g);
    });
    const apply = () => {
      const f = range.value / 100;
      const k = 1.5 * (1 - f); // 1,5 = espalhada · 0 = tudo num ponto
      rays.forEach((r, i) => { r.setAttribute('x2', 262); r.setAttribute('y2', (85 + (ys[i] - 85) * k).toFixed(1)); });
      spot.style.setProperty('--f', (f * f).toFixed(3));
      state.textContent = f > 0.92 ? t('foco: ponto quente!') : f > 0.45 ? t('quase lá…') : t('luz espalhada');
    };
    range.addEventListener('input', apply);
    apply();
    const o = { v: 0 };
    tutorial(lens.closest('.step'), range.closest('.demo__range'), 'Arraste o foco →', (tl) => tl
      .to(o, { v: 82, duration: 1.4, ease: 'power2.inOut', onUpdate: () => { range.value = o.v; apply(); } })
      .to(o, { v: 0, duration: 1.2, ease: 'power2.inOut', delay: 0.5, onUpdate: () => { range.value = o.v; apply(); } }));
  }

  // 03 · rede: cada ano letivo acende mais turmas, que ficam acesas
  const net = $('#demoNet');
  const nBtn = $('#netBtn');
  const out = $('#netOut');
  if (net && nBtn) {
    const edges = $('.net__edges', net);
    const nodes = $('.net__nodes', net);
    const ring = (n, rx, ry, off) => Array.from({ length: n }, (_, i) => {
      const a = off + (i / n) * Math.PI * 2;
      return [150 + rx * Math.cos(a), 85 + ry * Math.sin(a)];
    });
    const r1 = ring(6, 62, 44, -Math.PI / 2);
    const r2 = ring(10, 128, 72, -Math.PI / 2 + 0.3);
    const near = (p) => r1.reduce((best, q, i) => (Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.hypot(p[0] - r1[best][0], p[1] - r1[best][1]) ? i : best), 0);
    const line = (a, b, year) => el('line', { x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: b[0].toFixed(1), y2: b[1].toFixed(1), 'data-year': year }, edges);
    r1.forEach((p) => line([150, 85], p, 1));
    r2.forEach((p) => line(r1[near(p)], p, 2));
    r2.forEach((p, i) => line(p, r2[(i + 1) % r2.length], 3));
    r1.forEach((p) => el('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 6, 'data-year': 1 }, nodes));
    r2.forEach((p) => el('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 5, 'data-year': 2 }, nodes));
    const LABELS = ['Ano 0 · toque para começar', 'Ano 1 · primeiras turmas', 'Ano 2 · mais turmas e escolas', 'Ano 3 · a rede segue sozinha'];
    let year = 0;
    const set = (y) => {
      year = y;
      $$('[data-year]', net).forEach((n) => n.classList.toggle('is-lit', Number(n.dataset.year) <= year));
      out.textContent = t(LABELS[year]);
      nBtn.textContent = year >= 3 ? t('Recomeçar') : t('+1 ano letivo');
    };
    const next = () => set(year >= 3 ? 0 : year + 1);
    const touch = tutorial(net.closest('.step'), nBtn.closest('.demo__row'), 'Toque para avançar os anos', (tl) => tl
      .call(() => nBtn.classList.add('is-demo')).call(() => set(1), null, 0.2).call(() => nBtn.classList.remove('is-demo'), null, 0.45)
      .call(() => nBtn.classList.add('is-demo'), null, 1.1).call(() => set(2), null, 1.3).call(() => nBtn.classList.remove('is-demo'), null, 1.55)
      .call(() => set(0), null, 3.0));
    nBtn.addEventListener('click', next);
    $('.net__core', net).addEventListener('click', () => { touch(); next(); });
    set(0);
  }
}

export async function initStudies() {
  const data = await loadJSON('studies');
  $$('[data-studies]').forEach((row) => {
    const kind = row.dataset.studies;
    const list = [...(data[kind] || [])].sort((a, b) => a.year - b.year);
    const count = $(`[data-count-of="${kind}"]`);
    if (count) count.textContent = t('{n} estudos', { n: list.length });
    // onde ler: o domínio do link (scielo.br, eric.ed.gov…)
    const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
    const make = (hidden) => list.map((s) => h('a', {
      class: 'study', href: s.url, target: '_blank', rel: 'noopener',
      tabindex: hidden ? '-1' : null, 'aria-hidden': hidden ? 'true' : null,
      'aria-label': hidden ? null : `${s.authors}, ${s.year} ${t('(abre em nova aba)')}`,
    },
    h('span', { class: 'study__year' }, String(s.year)),
    h('span', { class: 'study__authors' }, s.authors),
    h('span', { class: 'study__host' }, host(s.url), ' ↗')));
    // duas cópias para o loop contínuo
    row.append(h('div', { class: 'ticker__track' }, make(false), make(true)));
  });
}

export function initCompare() {
  const range = $('#compareRange');
  const rows = $$('#compareRows li');
  const ctrl = $('.compare__control');
  const count = $('#compareCount');
  if (!range || !rows.length) return;
  const apply = (v) => {
    const k = v / 100;
    ctrl.style.setProperty('--t', v);
    rows.forEach((li, i) => {
      // cada linha "converte" em sequência
      const start = i / rows.length * 0.85;
      const p = Math.min(1, Math.max(0, (k - start) / 0.15));
      li.style.setProperty('--p', p.toFixed(3));
      li.classList.toggle('is-new', p > 0.5);
    });
    const done = rows.filter((li) => li.classList.contains('is-new')).length;
    if (count) count.textContent = done;
    range.setAttribute('aria-valuetext', t('{n} de {total} aspectos transformados', { n: done, total: rows.length }));
  };
  // depois que o visitante mexe no seletor, a dica some e o mini tutorial para de repetir
  let touched = false, demo = null;
  const touch = () => { touched = true; demo?.kill(); ctrl.classList.add('is-touched'); };
  range.addEventListener('input', () => { touch(); apply(+range.value); });
  range.addEventListener('pointerdown', touch);
  apply(+range.value);

  // atalhos: tocar no ícone leva o seletor até a ponta
  const o = { v: +range.value };
  $$('.compare__jump', ctrl).forEach((b) => b.addEventListener('click', () => {
    touch();
    const to = +b.dataset.to;
    if (!hasGSAP() || reducedMotion) { range.value = to; apply(to); return; }
    o.v = +range.value;
    window.gsap.to(o, { v: to, duration: 1.4, ease: 'power2.inOut', onUpdate: () => { range.value = o.v; apply(o.v); } });
  }));

  // mini tutorial: sempre que o comparador volta à tela e ninguém arrastou ainda, o seletor avança e volta
  if (hasGSAP() && !reducedMotion) {
    const nudge = () => {
      if (touched) return;
      demo?.kill(); o.v = 0;
      demo = window.gsap.to(o, { v: 35, duration: 1.4, ease: 'power2.inOut', yoyo: true, repeat: 1, delay: 0.3, onUpdate: () => { range.value = o.v; apply(o.v); } });
    };
    window.ScrollTrigger.create({ trigger: '#compareRows', start: 'top 75%', end: 'bottom 25%', onEnter: nudge, onEnterBack: nudge });
  }
}

/* ---------- 05 · Portfólio ---------- */
export async function initPortfolio() {
  const list = $('#projectList');
  if (!list) return;
  const [projects, partners] = await Promise.all([loadJSON('projects'), loadJSON('partners')]);
  const partnerName = (id) => partners.find((p) => p.id === id)?.name;

  projects.forEach((p) => {
    const li = h('li', { class: 'project' },
      h('a', { href: asset(p.url), 'data-wormhole': '' },
        // ano e marca dividem a mesma célula: no hover o ano sobe e a marca entra em órbita
        h('span', { class: 'project__lead' },
          h('span', { class: 'project__year' }, p.year),
          h('span', { class: 'project__mark', 'aria-hidden': 'true' }, h('img', { src: asset(p.cover), alt: '', loading: 'lazy', width: '96', height: '96' }))),
        h('span', {},
          h('span', { class: 'project__title' }, p.title),
          p.subtitle ? h('span', { class: 'project__sub' }, p.subtitle) : null,
        ),
        h('span', { class: 'project__meta' },
          ...(p.keywords || []).map((k) => h('span', { class: 'tag' }, k)),
          p.partner ? h('span', { class: 'tag' }, partnerName(p.partner)) : null,
          p.with ? h('span', { class: 'tag' }, p.with) : null,
          ...p.places.map((c) => h('span', { class: 'tag' }, c)),
        ),
        h('span', { class: 'project__go', html: ICON_ARROW }),
      ));
    list.append(li);
  });
  list.append(h('li', { class: 'project project--soon' },
    h('div', {},
      h('span', { class: 'project__lead' }, h('span', { class: 'project__year' }, '2026 →')),
      h('span', { class: 'project__title' }, 'Próximo capítulo em construção'),
      h('span', { class: 'project__meta' }, h('span', { class: 'tag' }, 'MOSEE')),
      h('span', {}),
    )));
}

/* ---------- 07 · Time ---------- */
export async function initTeam() {
  const grid = $('#teamGrid');
  if (!grid) return;
  const team = await loadJSON('team');
  const dw = drawer();
  // mini bio: abre no painel lateral ao clicar (ou Enter/Espaço) no cartão
  const openBio = (m) => dw.open(h('div', { class: 'bio' },
    h('div', { class: 'bio__head' },
      h('img', { src: asset(m.photo), alt: t('Foto de {name}', { name: m.name }), width: '480', height: '640' }),
      h('div', {},
        h('p', { class: 'mono drawer__crumb' }, 'Nosso time'),
        h('h2', { id: 'drawerTitle' }, m.name),
        h('p', { class: 'bio__role mono' }, m.role),
        m.diteq ? h('p', { class: 'member__diteq' }, `DITeQ · ${t(m.diteq)}`) : null)),
    m.areas?.length ? h('ul', { class: 'bio__areas' }, ...m.areas.map((a) => h('li', { class: 'tag' }, a))) : null,
    h('p', { class: 'bio__about' }, m.about || m.bio),
    m.formation?.length ? h('div', { class: 'bio__formation' },
      h('p', { class: 'mono bio__label' }, 'Formação'),
      h('ul', {}, ...m.formation.map((f) => h('li', {}, f)))) : null,
    m.lattes ? h('a', { class: 'btn btn--ghost bio__lattes', href: m.lattes, target: '_blank', rel: 'noopener' }, 'Currículo Lattes ↗') : null,
  ));
  team.forEach((m) => {
    const card = h('li', { class: 'member', tabindex: '0', role: 'button', 'aria-haspopup': 'dialog', 'aria-label': t('Ver mini bio de {name}', { name: m.name }) },
      h('img', { src: asset(m.photo), alt: t('Foto de {name}', { name: m.name }), loading: 'lazy', width: '480', height: '640' }),
      h('div', { class: 'member__info' },
        h('p', { class: 'member__role' }, m.role),
        m.diteq ? h('p', { class: 'member__diteq' }, `DITeQ · ${t(m.diteq)}`) : null,
        h('h4', {}, m.name),
        h('p', { class: 'member__bio' }, m.bio),
        h('span', { class: 'member__more mono', 'aria-hidden': 'true' }, 'Ver mini bio →'),
      ));
    card.addEventListener('click', () => openBio(m));
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openBio(m); } });
    grid.append(card);
  });
  if (hasGSAP() && !reducedMotion) {
    window.gsap.from($$('.member', grid), {
      y: 60, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.07,
      scrollTrigger: { trigger: grid, start: 'top 85%', once: true },
    });
  }
}

// a faixa de slides saiu da página; o export vazio evita que um main.js antigo em cache quebre o site
export function initRegistros() {}

/* ---------- 08 · Transparência ---------- */
export async function initTransparency() {
  const tabs = $('#docTabs');
  const panel = $('#docPanel');
  if (!tabs || !panel) return;
  const cats = await loadJSON('documents');
  const dw = drawer();

  const pending = () => h('span', { class: 'tag tag--pending' }, 'Em publicação');
  const thumb = (cover) => h('span', { class: 'doc__thumb', html: cover ? '' : ICON_DOC },
    cover ? h('img', { src: asset(cover), alt: '', loading: 'lazy' }) : null);

  const openItem = (cat, item) => {
    const content = h('div', {},
      h('p', { class: 'mono drawer__crumb' }, `${t('Transparência')} / ${t(cat.title)}`),
      h('h2', { id: 'drawerTitle' }, t(item.title) + (item.date ? ` · ${t(item.date)}` : '')),
      item.note ? h('p', { class: 'tag tag--pending', style: 'margin-bottom:18px' }, item.note) : null,
      h('div', { class: 'drawer__files' }, item.files.map((f) =>
        h('a', { class: 'drawer__file', href: asset(f.file), target: '_blank', rel: 'noopener' },
          f.cover ? h('img', { src: asset(f.cover), alt: '', loading: 'lazy' }) : h('span', { class: 'doc__thumb', html: ICON_DOC }),
          h('span', {}, h('strong', {}, f.label), h('span', {}, 'Abrir PDF ↗'))))),
    );
    dw.open(content);
  };

  const render = (cat) => {
    panel.replaceChildren();
    panel.setAttribute('aria-labelledby', `tab-${cat.id}`);
    cat.items.forEach((item) => {
      const isPending = item.status === 'em-publicacao' || !item.files?.length;
      const single = !isPending && item.files.length === 1 && cat.id === 'institucional';
      const inner = [
        thumb(item.files?.[0]?.cover),
        h('span', {},
          h('span', { class: 'doc__title' }, item.title),
          h('span', { class: 'doc__sub' }, item.date || cat.title),
          isPending ? pending() : h('span', { class: 'tag' }, single ? 'Abrir PDF ↗' : (item.files.length > 1 ? t('{n} documentos', { n: item.files.length }) : t('1 documento'))),
        ),
      ];
      let el;
      if (isPending) el = h('div', { class: 'doc', 'aria-disabled': 'true' }, inner);
      else if (single) el = h('a', { class: 'doc', href: asset(item.files[0].file), target: '_blank', rel: 'noopener' }, inner);
      else el = h('button', { class: 'doc', type: 'button', onclick: () => openItem(cat, item) }, inner);
      panel.append(el);
    });
    if (hasGSAP() && !reducedMotion) window.gsap.from(panel.children, { y: 20, opacity: 0, duration: 0.6, stagger: 0.04, ease: 'expo.out' });
  };

  cats.forEach((cat, i) => {
    const btn = h('button', { role: 'tab', id: `tab-${cat.id}`, 'aria-selected': i === 0 ? 'true' : 'false', tabindex: i === 0 ? '0' : '-1', type: 'button' },
      h('span', {}, cat.title), h('span', { class: 'count' }, String(cat.items.length)));
    btn.addEventListener('click', () => {
      $$('[role="tab"]', tabs).forEach((b) => { b.setAttribute('aria-selected', 'false'); b.tabIndex = -1; });
      btn.setAttribute('aria-selected', 'true'); btn.tabIndex = 0;
      render(cat);
    });
    tabs.append(btn);
  });
  tabs.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const all = $$('[role="tab"]', tabs);
    const i = all.indexOf(document.activeElement);
    const n = all[(i + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length];
    n.focus(); n.click();
  });
  render(cats[0]);

  // atalhos externos para uma aba (ex.: botão na seção DITeQ)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-doc-tab]');
    if (!a) return;
    const btn = document.getElementById(`tab-${a.dataset.docTab}`);
    if (btn) setTimeout(() => btn.click(), 50);
  });
}

/* ---------- DITeQ: as duas patentes, como foram apresentadas no projeto ESF ---------- */
// palco em canvas com coordenadas lógicas 400×250; redimensiona com o card e só anima quando está na tela
function stage(card, draw) {
  const cv = $('canvas', card);
  const ctx = cv.getContext('2d');
  let w = 0, seen = false, raf = 0, last = 0;
  const fit = () => {
    const r = cv.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1);
    w = r.width; cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    ctx.setTransform((r.width * d) / 400, 0, 0, (r.height * d) / 250, 0, 0);
  };
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    ctx.clearRect(0, 0, 400, 250); draw(ctx, now / 1000, dt);
    raf = seen ? requestAnimationFrame(loop) : 0;
  };
  const kick = () => { if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  new ResizeObserver(() => { fit(); if (!seen) { ctx.clearRect(0, 0, 400, 250); draw(ctx, performance.now() / 1000, 0); } }).observe(cv);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; kick(); }).observe(card);
  return { cv, kick, width: () => w };
}
const rrect = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const glowDot = (c, x, y, r, col, a = 1) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r * 4);
  g.addColorStop(0, col); g.addColorStop(1, 'transparent');
  c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 4, 0, 7); c.fill(); c.globalAlpha = 1;
};

export function initPatents() {
  const optic = $('[data-patent="optica"]');
  const cond = $('[data-patent="condutivimetro"]');

  if (optic) {
    // caixinha com LED bicolor: vermelho (5B), verde (5A) e chave de fase (5C), ligada nos 60 Hz da rede.
    // O rastro é calculado a cada 0,5 ms a partir do movimento: em fase as duas cores somam amarelo;
    // fora de fase, cada cor acende num meio ciclo e só o balanço separa as duas.
    const S = { r: false, g: false, f: false, s: false };
    const done = new Set();
    const read = $('.patent__read', optic);
    const hist = []; // posições recentes da caixinha {t, x}
    let x = 0, amp = 0, drag = null, phase = 0;
    const RED = '#ff4a3d', GREEN = '#3ee07a', YEL = '#ffd23c';
    const say = () => {
      const both = S.r && S.g, moving = S.s || drag;
      read.textContent = t(!S.r && !S.g ? 'LED apagado. Comece pelo vermelho.'
        : !both ? (moving ? 'No balanço, o rastro tem uma cor só.' : S.r ? 'Vermelho aceso. Agora some o verde.' : 'Verde aceso.')
        : !moving ? (S.f ? 'Fora de fase e parado, o LED ainda parece amarelo: as cores se revezam 60 vezes por segundo, rápido demais para o olho.' : 'Vermelho e verde juntos, em fase: o olho vê amarelo. Chacoalhe a caixinha.')
        : S.f ? 'No balanço, fora de fase, o rastro se abre em verde e vermelho alternados.' : 'No balanço, em fase, o rastro continua amarelo. Agora inverta a fase.');
      $$('.patent__steps li', optic).forEach((li) => li.classList.toggle('is-done', done.has(li.dataset.step)));
    };
    const check = () => {
      if (S.r) done.add('r');
      if (S.r && S.g) done.add('g');
      if (S.r && S.g && (S.s || drag) && !S.f) done.add('s');
      if (S.r && S.g && (S.s || drag) && S.f) done.add('f');
      say();
    };
    const st = stage(optic, (c, now, dt) => {
      // balanço automático (chacoalhar) ou arraste com o dedo
      amp += ((S.s ? 1 : 0) - amp) * Math.min(1, dt * 4);
      phase += dt * 10 * (amp > 0.01 ? 1 : 0);
      if (!drag) x = Math.sin(phase) * 100 * amp;
      hist.push({ t: now, x }); while (hist.length && hist[0].t < now - 0.4) hist.shift();
      const cx = 200 + x;
      // cabo até a tomada
      c.strokeStyle = '#1d1d1f'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx + 70, 205);
      c.bezierCurveTo(cx + 120, 240, 330, 200, 392, 236); c.stroke();
      // caixinha
      const lit = S.r && S.g ? YEL : S.r ? RED : S.g ? GREEN : null;
      c.save(); c.translate(cx, 0); c.rotate(-x / 2400);
      c.fillStyle = '#9fa3a9'; rrect(c, -78, 132, 156, 84, 10); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.18)'; rrect(c, -78, 196, 156, 20, [0, 0, 10, 10]); c.fill();
      // três chaves alavanca no topo
      [[-40, S.g], [0, S.r], [40, S.f]].forEach(([kx, on]) => {
        c.fillStyle = '#2a2b2f'; c.beginPath(); c.arc(kx, 132, 7, Math.PI, 0); c.fill();
        c.strokeStyle = '#d8dde4'; c.lineWidth = 4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(kx, 130); c.lineTo(kx + (on ? 9 : -9), 108); c.stroke();
      });
      // LED bicolor na frente
      c.fillStyle = '#18181a'; c.beginPath(); c.arc(0, 168, 13, 0, 7); c.fill();
      c.fillStyle = lit || '#e8e8e8'; c.beginPath(); c.arc(0, 168, 9, 0, 7); c.fill();
      c.restore();
      // rastro de luz (persistência da visão), por cima da caixinha
      if ((S.r || S.g) && hist.length > 1) {
        c.globalCompositeOperation = 'lighter';
        let j = hist.length - 1;
        for (let s = now; s > now - 0.32; s -= 0.0005) {
          while (j > 0 && hist[j - 1].t > s) j--;
          const a = hist[Math.max(0, j - 1)], b = hist[j];
          const k = b.t === a.t ? 1 : Math.min(1, Math.max(0, (s - a.t) / (b.t - a.t)));
          const px = 200 + a.x + (b.x - a.x) * k;
          const half = Math.sin(s * Math.PI * 120) >= 0;
          const age = 1 - (now - s) / 0.32;
          c.globalAlpha = 0.16 * age;
          const dot = (col) => { c.fillStyle = col; c.beginPath(); c.arc(px, 168, 6, 0, 7); c.fill(); };
          if (S.r && (!S.f || !S.g || half)) dot(RED);
          if (S.g && (!S.f || !S.r || !half)) dot(GREEN);
        }
        c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      }
      if (lit) glowDot(c, cx, 168, 9, lit, 0.55);
    });
    $$('.key', optic).forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.k; S[k] = !S[k]; b.setAttribute('aria-pressed', String(S[k]));
      if (k === 's') b.textContent = t(S.s ? 'Parar' : 'Chacoalhar');
      check(); st.kick();
    }));
    const toX = (e) => { const r = st.cv.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 400 - 200; };
    st.cv.addEventListener('pointerdown', (e) => { drag = { off: x - toX(e) }; st.cv.setPointerCapture(e.pointerId); check(); });
    st.cv.addEventListener('pointermove', (e) => { if (drag) x = Math.max(-125, Math.min(125, toX(e) + drag.off)); });
    const up = () => { if (!drag) return; drag = null; phase = Math.asin(Math.max(-1, Math.min(1, x / 100))); amp = Math.min(1, Math.abs(x) / 100); check(); };
    st.cv.addEventListener('pointerup', up); st.cv.addEventListener('pointercancel', up);
    say();
  }

  if (cond) {
    // condutivímetro: só os íons conduzem. Com o aparelho ligado, cátions seguem para o eletrodo −,
    // ânions para o +, a corrente corre nos fios e um dos três LEDs acende conforme a quantidade de íons.
    const read = $('.patent__read', cond);
    const on = $('[data-a="on"]', cond);
    const parts = [];
    let power = false, note = '';
    const W = { x0: 236, x1: 372, y0: 104, y1: 214 }; // água
    const E = [262, 346]; // eletrodos − e +
    const add = (kind) => parts.push({ kind, x: W.x0 + 8 + Math.random() * (W.x1 - W.x0 - 16), y: W.y0 - 30, vy: 60 + Math.random() * 40, vx: 0, ty: W.y0 + 14 + Math.random() * (W.y1 - W.y0 - 24) });
    const ions = () => parts.filter((p) => p.kind !== 's').length;
    const level = () => { const n = ions(); return n < 8 ? 0 : n < 20 ? 1 : 2; };
    const say = () => {
      const n = ions();
      const base = !power ? 'Aparelho desligado. Ligue para medir.'
        : n === 0 ? 'Água destilada: sem íons, praticamente isolante. Nenhum LED acende.'
        : ['Verde: poucos íons, condutividade de água potável.', 'Amarelo: muitos íons dissolvidos, atenção.', 'Vermelho: condutividade alta, água imprópria para beber.'][level()];
      read.textContent = (note ? t(note) + ' ' : '') + t(base);
    };
    for (let i = 0; i < 4; i++) add(i % 2 ? 'a' : 'c'); parts.forEach((p) => { p.y = p.ty; p.ty = 0; });
    let flow = 0;
    const st = stage(cond, (c, now, dt) => {
      const n = ions();
      // copo, água e eletrodos
      c.fillStyle = 'rgba(159,220,255,0.14)'; c.fillRect(W.x0, W.y0, W.x1 - W.x0, W.y1 - W.y0);
      c.strokeStyle = 'rgba(243,234,216,0.35)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(W.x0 - 4, 78); c.lineTo(W.x0 - 4, W.y1 + 4); c.lineTo(W.x1 + 4, W.y1 + 4); c.lineTo(W.x1 + 4, 78); c.stroke();
      c.strokeStyle = 'rgba(159,220,255,0.5)'; c.beginPath(); c.moveTo(W.x0, W.y0); c.lineTo(W.x1, W.y0); c.stroke();
      E.forEach((ex, i) => {
        c.fillStyle = '#d08040'; c.fillRect(ex - 3, 70, 6, 120);
        c.fillStyle = 'rgba(243,234,216,0.7)'; c.font = '600 13px Inter, sans-serif'; c.textAlign = 'center'; c.fillText(i ? '+' : '−', ex, 62);
      });
      // partículas: íons com deriva elétrica; açúcar só agitação térmica
      parts.forEach((p) => {
        if (p.ty) { p.y += p.vy * dt; if (p.y >= p.ty) { p.ty = 0; p.vy = 0; } return; } // ainda afundando na água
        const drift = power && p.kind !== 's' ? (p.kind === 'c' ? -1 : 1) * 26 : 0;
        p.vx += ((Math.random() - 0.5) * 140 + drift - p.vx) * Math.min(1, dt * 3);
        p.vy += ((Math.random() - 0.5) * 140 - p.vy) * Math.min(1, dt * 3);
        p.x += p.vx * dt * (p.kind === 's' ? 0.5 : 1); p.y += p.vy * dt * (p.kind === 's' ? 0.5 : 1);
        // ao tocar o eletrodo o íon troca a carga e volta para a solução (a corrente continua)
        if (power && p.kind !== 's' && ((p.kind === 'c' && p.x < E[0]) || (p.kind === 'a' && p.x > E[1]))) { p.x = p.kind === 'c' ? E[1] - 4 : E[0] + 4; p.y = W.y0 + 10 + Math.random() * (W.y1 - W.y0 - 20); }
        p.x = Math.max(W.x0 + 5, Math.min(W.x1 - 5, p.x)); p.y = Math.max(W.y0 + 6, Math.min(W.y1 - 5, p.y));
      });
      parts.forEach((p) => {
        if (p.kind === 's') {
          c.strokeStyle = 'rgba(243,234,216,0.75)'; c.lineWidth = 1.5; c.beginPath();
          for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; c[k ? 'lineTo' : 'moveTo'](p.x + Math.cos(a) * 6.5, p.y + Math.sin(a) * 6.5); }
          c.closePath(); c.stroke();
        } else {
          c.fillStyle = p.kind === 'c' ? '#f2a65a' : '#7fe7f2'; c.beginPath(); c.arc(p.x, p.y, p.kind === 'c' ? 3.6 : 4.6, 0, 7); c.fill();
        }
      });
      // fios com a corrente (pontos andando na proporção dos íons)
      const cur = power ? Math.min(1, n / 24) : 0;
      flow += dt * cur * 90;
      const wires = [[[176, 150], [230, 30], [E[0], 30], [E[0], 70]], [[176, 176], [250, 10], [E[1], 18], [E[1], 70]]];
      c.lineWidth = 3; c.strokeStyle = '#141416';
      wires.forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(...a); c.bezierCurveTo(...b, ...d, ...e); c.stroke(); });
      if (cur > 0) {
        c.fillStyle = '#ffd23c';
        wires.forEach(([a, b, d, e], wi) => {
          for (let k = 0; k < 6; k++) {
            let u = ((flow / 140 + k / 6) % 1); if (wi) u = 1 - u;
            const q = 1 - u, bx = q * q * q * a[0] + 3 * q * q * u * b[0] + 3 * q * u * u * d[0] + u * u * u * e[0];
            const by = q * q * q * a[1] + 3 * q * q * u * b[1] + 3 * q * u * u * d[1] + u * u * u * e[1];
            c.globalAlpha = 0.4 + cur * 0.6; c.beginPath(); c.arc(bx, by, 2.2, 0, 7); c.fill();
          }
        });
        c.globalAlpha = 1;
      }
      // corpo do aparelho com os três LEDs e a chave
      c.fillStyle = '#a7abb1'; rrect(c, 24, 118, 160, 92, 12); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.16)'; rrect(c, 24, 190, 160, 20, [0, 0, 12, 12]); c.fill();
      const lv = power && n > 0 ? level() : -1;
      ['#3ee07a', '#ffd23c', '#ff4a3d'].forEach((col, i) => {
        const lx = 56 + i * 34;
        c.fillStyle = '#2b2b2e'; c.beginPath(); c.arc(lx, 148, 11, 0, 7); c.fill();
        c.fillStyle = i === lv ? col : 'rgba(232,232,232,0.35)'; c.beginPath(); c.arc(lx, 148, 7.5, 0, 7); c.fill();
        if (i === lv) glowDot(c, lx, 148, 8, col, 0.6);
      });
      c.fillStyle = '#151517'; rrect(c, 140, 166, 26, 18, 3); c.fill();
      c.fillStyle = power ? '#3ee07a' : '#3a3a3e'; rrect(c, power ? 153 : 142, 168, 11, 14, 2); c.fill();
    });
    $$('.key', cond).forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.a; note = '';
      if (a === 'on') { power = !power; b.setAttribute('aria-pressed', String(power)); b.textContent = t(power ? 'Desligar' : 'Ligar'); }
      if (a === 'sal') { if (ions() < 40) for (let i = 0; i < 4; i++) add(i % 2 ? 'a' : 'c'); note = 'O sal se dissolve em íons de sódio (+) e cloreto (−).'; }
      if (a === 'acucar') { if (parts.length < 64) for (let i = 0; i < 3; i++) add('s'); note = 'O açúcar dissolve, mas não forma íons: a leitura não muda.'; }
      if (a === 'agua') { parts.length = 0; note = 'Água trocada.'; }
      say(); st.kick();
    }));
    say();
  }
}
