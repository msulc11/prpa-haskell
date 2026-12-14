(function () {
  const $view = document.getElementById('view');
  const $title = document.getElementById('title');
  const $back = document.getElementById('back');
  const $nav = document.querySelector('.nav');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem('zk:' + k)) ?? d; } catch (e) { return d; } },
    set: (k, v) => localStorage.setItem('zk:' + k, JSON.stringify(v)),
  };
  const BARVA = { h: '#5b47b8', p: '#2a9a57' };
  const jeHaskell = (o) => ['hodnota', 'chyba', 'hfunkce'].includes(o.druh);
  let hs = null;
  const engine = async () => (hs = hs || (await import('../js/hs/index.js')));
  const norm = (s) => String(s).toLowerCase().replace(/\s+/g, '').replace(/\.$/, '').replace(/^yes$/, 'true').replace(/^no$/, 'false');

  function header(title, back) {
    $title.textContent = title;
    $back.hidden = !back;
    $nav.classList.toggle('sub', !!back);
    $back.onclick = back || null;
    window.scrollTo(0, 0);
  }

  const hotovo = (vi) => store.get('ok:' + vi, {});
  function oznac(vi, qi, ok) { const d = hotovo(vi); d[qi] = ok; store.set('ok:' + vi, d); }

  function renderSeznam() {
    header('Zkouška');
    location.hash = '';
    let html = `<p class="lead">5 otázek z Haskellu a 5 z Prologu, jako na papíře</p>
      <nav class="seg" aria-label="Část"><a href="../">Haskell</a><a href="../prolog/">Prolog</a><a class="on" href="./">Zkouška</a></nav>
      <div class="head">Varianty</div><div class="group">`;
    ZKOUSKA.forEach((v, i) => {
      const n = Object.values(hotovo(i)).filter(Boolean).length;
      html += `<button class="row" data-v="${i}"><span class="ico" style="background:${i % 2 ? BARVA.p : BARVA.h}">${i + 1}</span><span class="t">${esc(v.nazev)}<span class="s">Výrazy, chyba, funkce · dotazy, rekurze, řez</span></span><span class="s">${n}/10</span><span class="chev">›</span></button>`;
    });
    html += `</div><p class="foot">Haskell se spouští ve stejném interpretu jako část Haskell, Prolog v Tau Prologu. Otázky „najdi chybu“ a „výsledek dotazů“ si porovnáš s řešením sám.</p>`;
    $view.innerHTML = html;
    $view.querySelectorAll('[data-v]').forEach((r) => (r.onclick = () => { location.hash = 'v' + r.dataset.v; }));
  }

  function renderVarianta(vi) {
    const v = ZKOUSKA[vi];
    header(v.nazev, () => { location.hash = ''; });
    const ok = hotovo(vi);
    let html = `<p class="sum">Hotovo ${Object.values(ok).filter(Boolean).length} z 10</p>`;
    v.otazky.forEach((o, qi) => {
      const h = jeHaskell(o), c = h ? BARVA.h : BARVA.p;
      html += `<section class="q" style="--c:${c}"><div class="card"><div class="qh"><span class="ico">${qi + 1}</span><small>${h ? 'Haskell' : 'Prolog'}</small>${ok[qi] ? '<span class="done" style="margin-left:auto">✓</span>' : ''}</div><p>${esc(o.text)}</p>${telo(o, vi, qi)}
        <div class="btns">${o.druh === 'chyba' || o.druh === 'pdotazy' ? '' : '<button class="btn main" data-act="check">Zkontrolovat</button>'}<button class="btn" data-act="sol">Řešení</button></div>
        <div class="fb"></div><div class="solbox"></div></div></section>`;
    });
    $view.innerHTML = html;
    $view.querySelectorAll('.q').forEach((sec, qi) => {
      const o = v.otazky[qi];
      sec.querySelectorAll('textarea, input').forEach((el) => {
        el.oninput = () => store.set(`in:${vi}:${qi}:${el.dataset.k}`, el.value);
      });
      const chk = sec.querySelector('[data-act=check]');
      if (chk) chk.onclick = async () => {
        const fb = sec.querySelector('.fb');
        fb.innerHTML = '<p class="foot">Počítám…</p>';
        const res = await zkontroluj(o, sec);
        const vse = res.length && res.every((r) => r.ok);
        oznac(vi, qi, vse);
        fb.innerHTML = res.map((r) => `<div class="res ${r.ok ? 'ok' : 'bad'}"><b class="mono">${esc(r.name)}</b><span class="m">${esc(r.msg)}</span></div>`).join('');
        sec.querySelector('.qh').querySelector('.done')?.remove();
        if (vse) sec.querySelector('.qh').insertAdjacentHTML('beforeend', '<span class="done" style="margin-left:auto">✓</span>');
        $view.querySelector('.sum').textContent = `Hotovo ${Object.values(hotovo(vi)).filter(Boolean).length} z 10`;
      };
      sec.querySelector('[data-act=sol]').onclick = async () => {
        const box = sec.querySelector('.solbox');
        box.innerHTML = `<div class="sol">${await reseni(o)}${o.druh === 'chyba' || o.druh === 'pdotazy' ? '<div class="btns"><button class="btn" data-act="mam">Měl jsem to dobře</button></div>' : ''}</div>`;
        const mam = box.querySelector('[data-act=mam]');
        if (mam) mam.onclick = () => { oznac(vi, qi, true); renderVarianta(vi); };
      };
    });
  }

  const val = (vi, qi, k) => esc(store.get(`in:${vi}:${qi}:${k}`, ''));
  const ta = (vi, qi, ph) => `<textarea class="mono" data-k="code" spellcheck="false" autocapitalize="off" autocorrect="off" placeholder="${esc(ph)}">${val(vi, qi, 'code')}</textarea>`;
  const inp = (vi, qi, k, ph) => `<input data-k="${k}" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" placeholder="${esc(ph)}" value="${val(vi, qi, k)}">`;

  function telo(o, vi, qi) {
    switch (o.druh) {
      case 'hodnota':
        return (o.def ? `<pre>${esc(o.def)}</pre>` : '') +
          o.polozky.map((p, i) => `<div class="pol"><code>${esc(p.expr)}</code>${inp(vi, qi, 'p' + i, 'výsledek')}<span class="st" data-st="${i}"></span></div>`).join('');
      case 'chyba': return `<pre>${esc(o.kod)}</pre>${ta(vi, qi, 'Kde je chyba a proč')}`;
      case 'hfunkce': return ta(vi, qi, 'Haskell, třeba i s typovou signaturou');
      case 'pdotazy': return o.dotazy.map(([q], i) => `<div class="pol"><code>?- ${esc(q)}</code>${inp(vi, qi, 'd' + i, 'odpověď')}<span class="st" data-st="${i}"></span></div>`).join('');
      case 'pcislo': return `<details><summary>Databáze</summary><pre>${esc(o.db)}</pre></details>${ta(vi, qi, 'cislo(X), …')}`;
      case 'pvysledek': return `<pre>${esc(o.db)}</pre><div class="pol"><code>?- ${esc(o.q)}</code></div><div class="pol"><code>${o.var} =</code>${inp(vi, qi, 'v', 'hodnota')}</div>`;
      case 'pkolik': return `<pre>${esc(o.db)}</pre><div class="pol"><code>?- ${esc(o.q)}</code></div><div class="pol"><code>Počet výsledků</code>${inp(vi, qi, 'n', '0')}</div>`;
      case 'pprogram': return ta(vi, qi, 'predikát(…) :- …');
    }
    return '';
  }

  async function zkontroluj(o, sec) {
    const v = (k) => (sec.querySelector(`[data-k="${k}"]`) || {}).value || '';
    if (o.druh === 'hodnota') {
      return o.polozky.map((p, i) => {
        const ok = norm(v('p' + i)) === norm(p.expected);
        sec.querySelector(`[data-st="${i}"]`).innerHTML = ok ? '<span class="st ok">✓</span>' : '<span class="st bad">✗</span>';
        return { ok, name: p.expr, msg: ok ? 'Správně.' : v('p' + i) ? 'Není to ono, zkus to znovu nebo se podívej na řešení.' : 'Nic jsi nevyplnil.' };
      });
    }
    if (o.druh === 'hfunkce') {
      const code = v('code');
      if (!code.trim()) return [{ ok: false, name: 'Řešení', msg: 'Nic jsi nenapsal.' }];
      const { Session } = await engine();
      const s = new Session();
      const l = s.load(code);
      if (!l.ok) return [{ ok: false, name: 'Načtení', msg: l.error.message + (l.error.hint ? '\n' + l.error.hint : '') }];
      return o.testy.map((t) => {
        const r = s.eval(t.expr);
        if (!r.ok) return { ok: false, name: t.expr, msg: r.error.message + (r.error.hint ? '\n' + r.error.hint : '') };
        return r.output === t.expected ? { ok: true, name: t.expr, msg: r.output } : { ok: false, name: t.expr, msg: `Čekáno ${t.expected}, máš ${r.output}` };
      });
    }
    if (o.druh === 'pcislo') return check({ typ: 'dotaz', db: o.db, reseni: o.reseni, vars: o.vars }, v('code'));
    if (o.druh === 'pprogram') return check({ typ: 'program', db: '', reseni: o.reseni, testy: o.testy }, v('code'));
    if (o.druh === 'pvysledek') {
      const ok = norm(v('v').replace(new RegExp('^\\s*' + o.var + '\\s*=', 'i'), '')) === norm(o.expected);
      return [{ ok, name: o.q, msg: ok ? 'Správně.' : 'Není to ono.' }];
    }
    if (o.druh === 'pkolik') {
      const ok = v('n').trim() !== '' && Number(v('n')) === o.pocet;
      return [{ ok, name: o.q, msg: ok ? 'Správně.' : 'Počet nesedí.' }];
    }
    return [];
  }

  async function reseni(o) {
    const pre = (s) => `<pre>${esc(s)}</pre>`;
    const p = (s) => (s ? `<p>${esc(s)}</p>` : '');
    switch (o.druh) {
      case 'hodnota': return o.polozky.map((x) => pre(`${x.expr}\n${x.expected}`)).join('') + p(o.proc);
      case 'chyba': return p(o.reseni);
      case 'hfunkce': case 'pcislo': case 'pprogram': return pre(o.reseni) + p(o.proc);
      case 'pdotazy': return pre(o.dotazy.map(([q, a]) => `?- ${q}\n${a}.`).join('\n\n')) + p(o.proc);
      case 'pvysledek': return pre(`${o.var} = ${o.expected}.`) + p(o.proc);
      case 'pkolik': {
        const r = await PrologRunner.run(o.db, o.q);
        return pre(`${o.pocet} ${o.pocet === 1 ? 'výsledek' : o.pocet >= 2 && o.pocet <= 4 ? 'výsledky' : 'výsledků'}\n` + (r.answers.map((a) => a.text).join('\n') || 'false.')) + p(o.proc);
      }
    }
    return '';
  }

  const route = () => {
    const m = location.hash.match(/^#v(\d)$/);
    if (m && ZKOUSKA[m[1]]) renderVarianta(+m[1]); else renderSeznam();
  };
  window.addEventListener('hashchange', route);
  route();
})();
