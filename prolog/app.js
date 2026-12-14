(function () {
  const $view = document.getElementById('view');
  const $title = document.getElementById('title');
  const $back = document.getElementById('back');
  const $nav = document.querySelector('.nav');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem('prolog:' + k)) ?? d; } catch (e) { return d; } },
    set: (k, v) => localStorage.setItem('prolog:' + k, JSON.stringify(v)),
  };

  const NAZVY = {
    'u1-soucet20': 'Trojice se součtem 20', 'u1-trojuhelnik': 'Strany trojúhelníka', 'u1-soucin100': 'Trojice se součinem 100',
    'u1-dvojnasobek': 'Dvojnásobek a součet', 'u1-pythagoras': 'X² + Y² = Z²', 'u1-rozmezi': 'X < Y < Z, 2X + 3Y = Z²',
    'u2-student': 'Body studenta', 'u2-dochazka': 'Odpracované hodiny', 'u2-teplota': 'Rozdíl teplot', 'u2-mistnost': 'Plocha místnosti',
    'u3-bratr': 'bratr(A, B)', 'u3-sestra': 'sestra(A, B)', 'u3-vnucka': 'vnucka(A, B)', 'u3-vnuk': 'vnuk(A, B)',
    'u4-zdvoj': 'zdvoj(S, S2)', 'u4-zdvojnasob': 'zdvojnasob(S, S2)', 'u4-nahrad': 'nahrad(S1, P1, P2, S2)',
    'u4-vypust': 'vypust(S, M1, M2, S2)', 'u4-pouze': 'pouze(Sez, X)', 'u4-secti-suda': 'secti_suda(Sez, V)',
  };
  const SKUPINY = {
    1: { nazev: 'Dotaz nad databází', body: 2, barva: '#5b47b8' },
    2: { nazev: 'Nulární predikát s read', body: 2, barva: '#d6453b' },
    3: { nazev: 'Rodinné vztahy', body: 3, barva: '#2f7fd8' },
    4: { nazev: 'Seznamy', body: 3, barva: '#2a9a57' },
  };
  const POPISY = {
    'u1-soucet20': 'Součet tří čísel', 'u1-trojuhelnik': 'Trojúhelníková nerovnost', 'u1-soucin100': 'Součin tří čísel',
    'u1-dvojnasobek': 'Y = 2X, Z = X + Y', 'u1-pythagoras': 'Pythagorejské trojice 1..20', 'u1-rozmezi': 'Čísla 20..1000',
    'u2-student': 'Součet bodů ze dvou písemek', 'u2-dochazka': 'Součet přes víc záznamů', 'u2-teplota': 'Den minus noc', 'u2-mistnost': 'Délka krát šířka',
    'u3-bratr': 'A je bratrem B', 'u3-sestra': 'A je sestrou B', 'u3-vnucka': 'A je vnučkou B', 'u3-vnuk': 'A je vnukem B',
    'u4-zdvoj': 'Každý prvek dvakrát', 'u4-zdvojnasob': 'Každý prvek krát 2', 'u4-nahrad': 'Nahrazení prvku',
    'u4-vypust': 'Vypuštění intervalu', 'u4-pouze': 'Seznam jen z prvků X', 'u4-secti-suda': 'Součet sudých čísel',
  };
  const TEMATA = [
    { od: 0, nazev: 'Unifikace a výpočty', barva: '#5b47b8' },
    { od: 8, nazev: 'Rekurze', barva: '#2a9a57' },
    { od: 10, nazev: 'Řez a backtracking', barva: '#d6453b' },
    { od: 13, nazev: 'Základy', barva: '#2f7fd8' },
  ];

  let tab = 'ulohy';
  function header(title, back, small) {
    $title.textContent = title;
    $back.hidden = !back;
    $nav.classList.toggle('sub', !!back || !!small);
    $back.onclick = back || null;
    window.scrollTo(0, 0);
  }

  // ---------- Úlohy ----------
  function renderUlohy() {
    header('Prolog');
    const done = store.get('done', {});
    let html = '<p class="lead">Druhá písemka z PRPA, 4 úlohy za 10 bodů</p><nav class="seg" aria-label="Jazyk"><a href="../">Haskell</a><a class="on" href="./">Prolog</a><a href="../zkouska/">Zkouška</a></nav>';
    html += `<button class="hero" id="hero"><strong>Dotazy</strong><span>Co Prolog odpoví na =, is, ==, =:=, řez a rekurzi. Odpověď si odkryješ, nebo dotaz spustíš.</span><span class="b">Procvičit dotazy</span></button>`;
    for (const c of [1, 2, 3, 4]) {
      const g = SKUPINY[c];
      const list = ULOHY.filter((u) => u.cislo === c);
      html += `<div class="head">Úloha ${c} · ${g.nazev}<span>${g.body} body · ${list.filter((t) => done[t.id]).length}/${list.length}</span></div><div class="group">`;
      for (const t of list) {
        html += `<button class="row" data-id="${t.id}"><span class="ico" style="background:${g.barva}">${c}</span><span class="t">${esc(NAZVY[t.id])}<span class="s">${esc(POPISY[t.id])}</span></span>${done[t.id] ? '<span class="done">✓</span>' : ''}<span class="chev">›</span></button>`;
      }
      html += '</div>';
    }
    $view.innerHTML = html;
    document.getElementById('hero').onclick = () => document.querySelector('[data-tab=dotazy]').click();
    $view.querySelectorAll('.row').forEach((r) => (r.onclick = () => renderUloha(ULOHY.find((t) => t.id === r.dataset.id))));
  }

  const POPIS_TYPU = {
    dotaz: 'Napiš dotaz (bez ?-). Proměnné pojmenuj X, Y, Z.',
    vstup: 'Napiš predikát najdi. Trenažér za tebe při read/1 „napíše“ jméno s tečkou a hlídá, co vypíšeš.',
    program: 'Napiš predikát. Kontrola projde dotazy níže a hlídá i výsledky po středníku.',
  };

  function renderUloha(t) {
    header(NAZVY[t.id], renderUlohy);
    const code = store.get('code:' + t.id, '');
    let html = `<div class="head" style="color:${SKUPINY[t.cislo].barva}">Úloha ${t.cislo} · ${SKUPINY[t.cislo].nazev}</div><div class="card" style="border-left:4px solid ${SKUPINY[t.cislo].barva}"><p>${esc(t.zadani)}</p>`;
    if (t.db) html += `<details><summary>Databáze v trenažéru</summary><pre>${esc(t.db)}</pre></details>`;
    html += `</div><div class="head">Tvoje řešení</div>
      <textarea id="code" spellcheck="false" autocapitalize="off" autocorrect="off" placeholder="${t.typ === 'dotaz' ? 'cislo(X), …' : ''}">${esc(code)}</textarea>
      <p class="foot">${POPIS_TYPU[t.typ]}</p>
      <div class="btns"><button class="btn main" id="run">Zkontrolovat</button><button class="btn" id="hint">Nápověda</button><button class="btn" id="sol">Řešení</button></div>
      <div id="extra"></div><div id="out"></div>`;
    $view.innerHTML = html;
    const $code = document.getElementById('code');
    const $out = document.getElementById('out');
    const $extra = document.getElementById('extra');
    $code.oninput = () => store.set('code:' + t.id, $code.value);
    document.getElementById('hint').onclick = () => { $extra.innerHTML = `<div class="head">Nápověda</div><div class="card"><p>${esc(t.napoveda)}</p></div>`; };
    document.getElementById('sol').onclick = () => { $extra.innerHTML = `<div class="head">Vzorové řešení</div><div class="card"><pre style="margin:0">${esc(t.reseni)}</pre></div>`; };
    document.getElementById('run').onclick = async () => {
      $out.innerHTML = '<p class="foot">Počítám…</p>';
      let res;
      try { res = await check(t, $code.value); } catch (e) { res = [{ ok: false, name: 'Chyba', msg: String(e.message || e) }]; }
      const ok = res.every((r) => r.ok);
      if (ok) { const d = store.get('done', {}); d[t.id] = true; store.set('done', d); }
      $out.innerHTML = `<p class="score ${ok ? 'ok' : ''}">${ok ? 'Správně' : `Prošlo ${res.filter((r) => r.ok).length} z ${res.length}`}</p>
        <div class="group" style="margin-top:6px">${res.map((r) => `<div class="res ${r.ok ? 'ok' : 'bad'}"><b class="mono">${esc(r.name)}</b><span class="m">${esc(r.msg)}</span></div>`).join('')}</div>`;
    };
  }

  // ---------- Dotazy (teorie) ----------
  function renderDotazy() {
    header('Dotazy');
    let html = '<p class="lead">Co Prolog odpoví? Zkus si to nejdřív sám, pak odkryj odpověď. Odpovědi jsou ve formátu SWI-Prologu.</p>';
    DOTAZY.forEach((d, i) => {
      const tema = TEMATA.filter((x) => x.od <= i).pop();
      if (tema.od === i) html += `<div class="head" style="color:${tema.barva}">${tema.nazev}</div>`;
      else html += '<div style="height:12px"></div>';
      html += `<div class="card" style="border-left:4px solid ${tema.barva}">`;
      if (d.db) html += `<pre style="margin-top:0">${esc(d.db)}</pre>`;
      html += `<pre class="mono">?- ${esc(d.q)}</pre>
        <div class="btns"><button class="btn" data-a="${i}">Odpověď</button><button class="btn" data-r="${i}">Spustit</button></div>
        <div class="ans" id="a${i}"></div></div>`;
    });
    $view.innerHTML = html;
    $view.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => {
      const d = DOTAZY[b.dataset.a];
      document.getElementById('a' + b.dataset.a).innerHTML = `<pre>${esc(d.a)}</pre><p style="margin:8px 0 0">${esc(d.proc)}</p>`;
    }));
    $view.querySelectorAll('[data-r]').forEach((b) => (b.onclick = async () => {
      const d = DOTAZY[b.dataset.r];
      const r = await PrologRunner.run(d.db, d.q, { max: 20 });
      document.getElementById('a' + b.dataset.r).innerHTML = `<pre>${esc(formatRun(r))}</pre>`;
    }));
  }

  function formatRun(r) {
    let s = r.output ? r.output + (r.output.endsWith('\n') ? '' : '\n') : '';
    s += r.answers.map((a) => a.text).join(' ;\n');
    if (r.error) {
      const m = r.error.match(/existence_error\(procedure,\s*([^)]+)\)/);
      s += (r.answers.length ? '\n' : '') + (m ? `Neznámý predikát ${m[1]}. Není v programu?` : 'Chyba: ' + r.error);
    }
    else if (!r.answers.length) s += 'false.';
    else if (r.more) s += ' ;\n…';
    else s += r.answers[r.answers.length - 1].text === 'true' ? '.' : ' ;\nfalse.';
    return s;
  }

  // ---------- Tahák ----------
  const TAHAK = [
    { nazev: 'Porovnání a výpočty', bloky: [
      ['X = 1+2', 'unifikace, X je term 1+2'],
      ['X is 1+2', 'výpočet, X = 3'],
      ['1+2 =:= 3', 'čísla se rovnají'],
      ['1+2 =\\= 4', 'čísla se nerovnají'],
      ['X == Y', 'stejné termy, nic neváže'],
      ['X \\= Y', 'nejdou unifikovat'],
      ['A =< B', 'menší nebo rovno (ne <=)'],
      ['X mod 2 =:= 0', 'sudé číslo'],
    ] },
    { nazev: 'Dotaz nad databází', bloky: [
      ['cislo(X), cislo(Y), cislo(Z),\nX+Y+Z =:= 20.', 'nejdřív generuj, pak testuj'],
      ['..., X =< Y, Y =< Z, ...', 'každá trojice jen jednou'],
    ] },
    { nazev: 'read a write', bloky: [
      ["najdi :- write('Jmeno: '), read(J),\n        student(J, A, B),\n        S is A + B,\n        write(S), nl.", 'uživatel píše jana. s tečkou'],
      ['findall(H, (dochazka(J, P, O), H is O-P), L),\nsum_list(L, S)', 'součet přes víc záznamů'],
    ] },
    { nazev: 'Rodinné vztahy', bloky: [
      ['rodic(R, D) :- rodice(R, _, D).\nrodic(R, D) :- rodice(_, R, D).', 'otec nebo matka'],
      ['bratr(A, B) :- muz(A),\n  rodice(O, M, A), rodice(O, M, B),\n  A \\= B.', 'sestra stejně se zena(A)'],
      ['vnuk(A, B) :- muz(A),\n  rodic(X, A), rodic(B, X).', 'vnučka se zena(A)'],
    ] },
    { nazev: 'Seznamy', bloky: [
      ['[H|T] = [1,2,3]', 'H = 1, T = [2,3]'],
      ['delka([], 0).\ndelka([_|T], N) :- delka(T, N1), N is N1+1.', 'délka'],
      ['soucet([], 0).\nsoucet([H|T], S) :- soucet(T, S1), S is S1+H.', 'součet'],
      ['dvakrat([], []).\ndvakrat([H|T], [H2|T2]) :- H2 is 2*H, dvakrat(T, T2).', 'změna každého prvku'],
      ['bez([], _, []).\nbez([X|T], X, R) :- !, bez(T, X, R).\nbez([H|T], X, [H|R]) :- bez(T, X, R).', 'vynechání prvků'],
      ['pouze([], _).\npouze([X|T], X) :- pouze(T, X).', 'test všech prvků'],
    ] },
    { nazev: 'Řez a backtracking', bloky: [
      ['a(X, Y), b(Y), !, c(X).', 'za řezem se už nevrací: když c(X) selže, selže celý dotaz'],
      ['max(X, Y, X) :- X >= Y, !.\nmax(_, Y, Y).', 'řez místo podmínky v druhé klauzuli'],
      ['\\+ member(3, [1,2])', 'negace: uspěje, když cíl selže'],
      ['findall(X, member(X, [1,2,3]), L)', 'všechna řešení do seznamu'],
    ] },
  ];

  function renderTahak() {
    header('Tahák', null, true);
    $view.innerHTML = `<p class="lead" style="margin-top:6px">Vzory na písemku. Ťukni na příklad a pustí se v konzoli.</p><div class="group" style="margin-top:12px">${
      TAHAK.map((t, i) => `<button class="row" data-i="${i}"><span class="t">${esc(t.nazev)}</span><span class="chev">›</span></button>`).join('')}</div>`;
    $view.querySelectorAll('.row').forEach((r) => (r.onclick = () => renderTema(TAHAK[r.dataset.i])));
  }

  function renderTema(t) {
    header(t.nazev, renderTahak);
    $view.innerHTML = t.bloky.map(([kod, popis], i) => `<div class="ex"><pre data-i="${i}">${esc(kod)}</pre><p>${esc(popis)}</p></div>`).join('');
    $view.querySelectorAll('pre').forEach((p) => (p.onclick = () => {
      const kod = t.bloky[p.dataset.i][0];
      const jeProgram = /:-/.test(kod) || /\.\n/.test(kod);
      if (jeProgram) { store.set('kprog2', kod); store.set('kmode', 'program'); }
      else { pendingQuery = kod.replace(/\.\s*$/, ''); store.set('kmode', 'dotaz'); }
      document.querySelector('[data-tab=konzole]').click();
    }));
  }

  // ---------- Konzole ----------
  const KPROG = `% Program, který konzole zná. Klidně ho přepiš.
cislo(1). cislo(2). cislo(3). cislo(4). cislo(5).

muz(jan). muz(petr). muz(adam).
zena(marie). zena(eva). zena(jana).
rodice(jan, marie, petr).
rodice(jan, marie, eva).
rodice(jan, marie, jana).
rodice(petr, eva, adam).

bratr(A, B) :- muz(A), rodice(O, M, A), rodice(O, M, B), A \\= B.

delka([], 0).
delka([_|T], N) :- delka(T, N1), N is N1 + 1.

soucet([], 0).
soucet([H|T], S) :- soucet(T, S1), S is S1 + H.`;
  const CHIPS = ['X is 2 + 3 * 4', 'X = 2 + 3 * 4', 'bratr(X, eva)', 'delka([a,b,c], N)', 'soucet([1,2,3], S)', 'cislo(X), X > 3', '[H|T] = [1,2,3]', 'member(X, [a,b])'];
  let pendingQuery = null;
  let history = [];

  function renderKonzole() {
    header('Konzole', null, true);
    const mode = store.get('kmode', 'dotaz');
    $view.innerHTML = `<nav class="seg"><a href="#" data-m="dotaz" class="${mode === 'dotaz' ? 'on' : ''}">?- Dotazy</a><a href="#" data-m="program" class="${mode === 'program' ? 'on' : ''}">Program</a></nav><div id="kbody"></div>`;
    $view.querySelectorAll('[data-m]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); store.set('kmode', a.dataset.m); renderKonzole(); }));
    const $b = document.getElementById('kbody');
    if (mode === 'program') {
      $b.innerHTML = `<textarea id="prog" class="term" spellcheck="false" autocapitalize="off" autocorrect="off">${esc(store.get('kprog2', KPROG))}</textarea>
        <div class="btns"><button class="btn main" id="load">Načíst a zkoušet</button><button class="btn" id="reset">Výchozí program</button></div>
        <p class="foot">Po načtení se dotazy ptají na tenhle program.</p>`;
      const $p = document.getElementById('prog');
      $p.oninput = () => store.set('kprog2', $p.value);
      document.getElementById('reset').onclick = () => { $p.value = KPROG; store.set('kprog2', KPROG); };
      document.getElementById('load').onclick = () => { store.set('kmode', 'dotaz'); renderKonzole(); };
      return;
    }
    $b.innerHTML = `<div class="term" id="log"></div>
      <form class="qline" id="qf"><span>?-</span><input id="q" class="mono" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" placeholder="dotaz"><button class="linkbtn">Spustit</button></form>
      <div class="chips">${CHIPS.map((c) => `<button class="chip mono">${esc(c)}</button>`).join('')}</div>
      <p class="foot">Dotazy se ptají na program z druhé záložky. Když predikát čte read/1, napiš vstup za svislítko: <code>najdi | jana.</code></p>`;
    const $log = document.getElementById('log'), $q = document.getElementById('q');
    const draw = () => {
      $log.innerHTML = history.length
        ? history.map((h) => `<div class="q">?- ${esc(h.q)}.</div><div class="${h.err ? 'err' : 'a'}">${esc(h.a)}</div>`).join('')
        : '<div class="a">Načten program (' + (store.get('kprog2', KPROG).match(/^[a-z]\w*\(/gm) || []).length + ' klauzulí). Napiš dotaz nebo ťukni na příklad.</div>';
      $log.scrollTop = $log.scrollHeight;
    };
    const go = async (q) => {
      q = q.trim().replace(/^\?-\s*/, '').replace(/\.\s*$/, '');
      if (!q) return;
      let input = '';
      const bar = q.lastIndexOf(' | ');
      if (bar > 0) { input = q.slice(bar + 3) + '\n'; q = q.slice(0, bar); }
      const r = await PrologRunner.run(store.get('kprog2', KPROG), q, { max: 20, input });
      history.push({ q: input ? `${q}  (vstup ${input.trim()})` : q, a: formatRun(r), err: !!r.error });
      history = history.slice(-30);
      draw();
    };
    document.getElementById('qf').onsubmit = (e) => { e.preventDefault(); go($q.value); $q.value = ''; };
    $view.querySelectorAll('.chip').forEach((c) => (c.onclick = () => go(c.textContent)));
    draw();
    if (pendingQuery) { const q = pendingQuery; pendingQuery = null; go(q); }
  }

  const TABS = { ulohy: renderUlohy, dotazy: renderDotazy, tahak: renderTahak, konzole: renderKonzole };
  document.querySelectorAll('.tabbar button').forEach((b) => (b.onclick = () => {
    tab = b.dataset.tab;
    document.querySelectorAll('.tabbar button').forEach((x) => x.classList.toggle('on', x === b));
    TABS[tab]();
  }));
  renderUlohy();
})();
