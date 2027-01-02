// Movimiento de las páginas de papel: lluvia de hojas, remolino a la carpeta al copiar, y Claude Code instalando la skill.
// Sin esto la página se lee y se usa igual, menos los botones de copiar.
document.documentElement.classList.add('js');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const azar = (a, b) => a + Math.random() * (b - a);
const duerme = ms => new Promise(r => setTimeout(r, ms));

// ── papeles que caen ──
const lluvia = document.querySelector('.lluvia');
const TIPOS = [['doc', 124, 156], ['tabla', 146, 116], ['sobre', 136, 92], ['lista', 121, 131]];
const CUANTAS = innerWidth < 960 ? 13 : 24;
const hojas = Array.from({ length: CUANTAS }, (_, i) => {
  const [tipo, w, h] = TIPOS[i % 4];
  const cae = document.createElement('div');
  cae.className = 'cae';
  const dura = azar(9, 17), ancho = w * azar(.68, .98);
  const e = { '--x': `${((i * 7) % CUANTAS) / CUANTAS * 108 - 8}%`, '--w': `${ancho}px`, '--a': `${w} / ${h}`, '--dura': `${dura}s`, '--tarda': `${-azar(0, dura)}s`, '--mece': `${azar(1.6, 3.2)}s`, '--lado': `${azar(-60, 60)}px`, '--g1': `${azar(-38, 0)}deg`, '--g2': `${azar(0, 38)}deg` };
  if (i % 6 === 1) e['--c'] = '#FFD3A8';
  for (const k in e) cae.style.setProperty(k, e[k]);
  cae.innerHTML = `<div><svg viewBox="0 0 ${w} ${h}"><use href="#${tipo}"/></svg></div>`;
  lluvia.append(cae);
  return cae;
});

/** Todas las hojas entran girando a la carpeta; luego vuelven a caer desde arriba. */
let girando = false;
async function remolino(carpeta) {
  if (quieto || girando || !Element.prototype.animate) return;
  girando = true;
  const frente = carpeta.querySelector('.frente'), c = frente.getBoundingClientRect();
  const [cx, cy] = [c.left + c.width / 2, c.top + 24];
  lluvia.classList.add('encima');
  await Promise.all(hojas.map((cae, i) => {
    cae.style.animationPlayState = 'paused';
    const r = cae.getBoundingClientRect();
    const [dx, dy] = [r.left + r.width / 2 - cx, r.top + r.height / 2 - cy];
    const cuadros = Array.from({ length: 13 }, (_, k) => {
      const q = k / 12, g = q * 3, m = 1 - q;
      return { transform: `translate(${m * (dx * Math.cos(g) - dy * Math.sin(g)) - dx}px, ${m * (dx * Math.sin(g) + dy * Math.cos(g)) - dy}px) rotate(${q * 300}deg) scale(${1 - .86 * q})`, opacity: k === 12 ? 0 : 1 };
    });
    return cae.firstChild.animate(cuadros, { duration: 760, delay: i * 14, easing: 'cubic-bezier(.45, 0, .85, .55)', fill: 'forwards' }).finished;
  }));
  lluvia.classList.remove('encima');
  const golpe = [{ transform: 'scale(1)' }, { transform: 'scale(1.05, .93)', offset: .25 }, { transform: 'scale(.985, 1.03)', offset: .6 }, { transform: 'scale(1)' }];
  for (const p of [frente, carpeta.querySelector('.frente-titulo')]) p.animate(golpe, { duration: 340, easing: 'ease-out' });
  for (const cae of hojas) {
    cae.style.animation = 'none';
    cae.firstChild.getAnimations().forEach(a => a.cancel());
    cae.style.setProperty('--tarda', `${azar(0, 3)}s`);
  }
  lluvia.offsetWidth; // para que la caída empiece otra vez
  for (const cae of hojas) { cae.style.animation = ''; cae.style.animationPlayState = ''; }
  girando = false;
}

// ── copiar ──
async function copia(origen) {
  try {
    await navigator.clipboard.writeText(origen.textContent);
    return true;
  } catch { // hay navegadores dentro de apps que no dan permiso de copiar
    getSelection().selectAllChildren(origen);
    const listo = document.execCommand('copy');
    if (listo) getSelection().removeAllRanges();
    return listo;
  }
}
document.querySelectorAll('[data-copia]').forEach(boton => {
  const antes = boton.textContent;
  let vuelta;
  boton.addEventListener('click', async () => {
    const listo = await copia(document.querySelector(`[data-texto="${boton.dataset.copia}"]`));
    boton.textContent = listo ? 'Copiado. Pégalo en tu chat' : 'Mantén presionado el texto para copiarlo';
    boton.classList.toggle('listo', listo);
    if (listo && 'traga' in boton.dataset) remolino(boton.closest('.carpeta'));
    clearTimeout(vuelta);
    vuelta = setTimeout(() => { boton.textContent = antes; boton.classList.remove('listo'); }, 4500);
  });
});

// ── cada hoja se azota al llegar a la pantalla ──
document.querySelectorAll('.pasos').forEach(p => [...p.children].forEach((li, i) => li.style.setProperty('--i', i)));
if ('IntersectionObserver' in window) {
  const llega = new IntersectionObserver(v => v.forEach(x => { if (x.isIntersecting) { x.target.classList.add('ya'); llega.unobserve(x.target); } }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('main > .hoja, .pegar').forEach((h, i) => { h.style.setProperty('--r', `${i % 2 ? 1.5 : -1.5}deg`); h.classList.add('azota'); llega.observe(h); });
}

// ── Claude Code ──
const terminal = document.querySelector('.terminal');
if (terminal && !quieto && 'IntersectionObserver' in window) {
  const l = Object.fromEntries([...terminal.querySelectorAll('[data-l]')].map(e => [e.dataset.l, e]));
  const textos = new Map([l.pide, l.usa].map(p => [p, p.querySelector('span').textContent]));
  const si = terminal.querySelector('.si'), vuela = terminal.querySelector('.vuela'), mini = terminal.querySelector('.mini');
  let seVe = false, avisa = () => {};
  new IntersectionObserver(v => { seVe = v[0].isIntersecting; if (seVe) avisa(); }, { threshold: .35 }).observe(terminal);
  const espera = async ms => { await duerme(ms); if (!seVe) await new Promise(r => { avisa = r; }); };
  const teclea = async (p, ms) => {
    const s = p.querySelector('span'), t = textos.get(p);
    // el texto que falta ocupa su lugar: la ventana no brinca
    p.classList.remove('falta');
    p.classList.add('teclea');
    for (let i = 1; i <= t.length; i++) { s.textContent = t.slice(0, i); await duerme(ms); }
    await espera(420);
    p.classList.remove('teclea');
  };
  const pantalla = terminal.querySelector('.pantalla');
  (async () => {
    for (;;) {
      pantalla.style.minHeight = '';
      pantalla.style.minHeight = `${pantalla.offsetHeight}px`;
      Object.values(l).forEach(e => e.classList.add('falta'));
      si.classList.remove('tocado');
      if (!seVe) await new Promise(r => { avisa = r; });
      await espera(500);
      // la frase se pega de un jalón, como cuando alguien la copia
      l.pide.classList.remove('falta');
      l.pide.classList.add('teclea');
      await espera(1100);
      l.pide.classList.remove('teclea');
      l.baja.classList.remove('falta');
      await espera(1200);
      l.permiso.classList.remove('falta');
      await espera(1300);
      si.classList.add('tocado');
      await espera(260);
      const p = pantalla.getBoundingClientRect(), v = vuela.getBoundingClientRect();
      await vuela.animate([
        { transform: `translate(${p.left - v.left + p.width * .3}px, ${p.top - v.top + 60}px) rotate(-18deg) scale(1.1)`, opacity: 0 },
        { transform: `translate(${p.left - v.left + p.width * .42}px, ${p.top - v.top + 10}px) rotate(-6deg) scale(1.25)`, opacity: 1, offset: .3 },
        { transform: 'translate(0, -46px) rotate(8deg) scale(1)', opacity: 1, offset: .8 },
        { transform: 'translate(0, 6px) rotate(4deg) scale(.8)', opacity: 1 },
      ], { duration: 950, easing: 'ease-in-out' }).finished;
      mini.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14, .86)', offset: .3 }, { transform: 'scale(.96, 1.05)', offset: .65 }, { transform: 'scale(1)' }], { duration: 320 });
      l.lista.classList.remove('falta');
      await espera(1100);
      await teclea(l.usa, 60);
      l.arranca.classList.remove('falta');
      await espera(6500);
    }
  })();
}
