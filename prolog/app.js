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
  function header(title, back) {
    $title.textContent = title;
    $back.hidden = !back;
    $nav.classList.toggle('sub', !!back);
    $back.onclick = back || null;
    window.scrollTo(0, 0);
  }

  // ---------- Úlohy ----------
  function renderUlohy() {
    header('Prolog');
    const done = store.get('done', {});
    let html = '<p class="lead">Druhá písemka z PRPA, 4 úlohy za 10 bodů</p><nav class="seg" aria-label="Jazyk"><a href="../">Haskell</a><a class="on" href="./">Prolog</a></nav>';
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
    if (r.error) s += (r.answers.length ? '\n' : '') + 'Chyba: ' + r.error;
    else if (!r.answers.length) s += 'false.';
    else if (r.more) s += ' ;\n…';
    else s += r.answers[r.answers.length - 1].text === 'true' ? '.' : ' ;\nfalse.';
    return s;
  }

  // ---------- Tahák ----------
  function renderTahak() {
    header('Tahák');
    $view.innerHTML = `<div class="tahak">
<div class="head">Porovnání a výpočty</div>
<div class="card"><table class="mono">
<tr><td>X = Y</td><td>unifikace, nic nepočítá (X = 1+2 → X je term 1+2)</td></tr>
<tr><td>X \\= Y</td><td>nejdou unifikovat</td></tr>
<tr><td>X is V</td><td>spočítá V a unifikuje s X (V musí být známé)</td></tr>
<tr><td>A =:= B</td><td>čísla se rovnají (obě strany spočítá)</td></tr>
<tr><td>A =\\= B</td><td>čísla se nerovnají</td></tr>
<tr><td>A &lt; B, A &gt; B</td><td>menší, větší</td></tr>
<tr><td>A =&lt; B, A &gt;= B</td><td>pozor: =&lt;, ne &lt;=</td></tr>
<tr><td>X == Y</td><td>identické termy bez unifikace (dvě volné proměnné → false)</td></tr>
<tr><td>X mod 2</td><td>zbytek, sudé: X mod 2 =:= 0</td></tr>
<tr><td>X // 2</td><td>celočíselné dělení</td></tr>
</table></div>

<div class="head">Úloha 1: dotaz nad databází</div>
<div class="card"><pre style="margin:0">cislo(X), cislo(Y), cislo(Z), X+Y+Z =:= 20.</pre>
<p style="margin-top:8px">Nejdřív vygenerovat, pak testovat. Každou trojici jen jednou: přidej X =&lt; Y, Y =&lt; Z.</p></div>

<div class="head">Úloha 2: nulární predikát s read</div>
<div class="card"><pre style="margin:0">najdi :- write('Zadej jmeno: '), read(J),
        student(J, A, B),
        S is A + B,
        write(S), nl.</pre>
<p style="margin-top:8px">Uživatel píše jméno s tečkou: jana. Když má jméno víc záznamů, sečti je:</p>
<pre>findall(H, (dochazka(J, P, O), H is O - P), L),
sum_list(L, S)</pre></div>

<div class="head">Úloha 3: rodina</div>
<div class="card"><pre style="margin:0">rodic(R, D) :- rodice(R, _, D).
rodic(R, D) :- rodice(_, R, D).

bratr(A, B)  :- muz(A), rodice(O, M, A), rodice(O, M, B), A \\= B.
sestra(A, B) :- zena(A), rodice(O, M, A), rodice(O, M, B), A \\= B.
vnuk(A, B)   :- muz(A),  rodic(X, A), rodic(B, X).
vnucka(A, B) :- zena(A), rodic(X, A), rodic(B, X).
deda(A, B)   :- muz(A),  rodic(A, X), rodic(X, B).</pre>
<p style="margin-top:8px">Sourozenci: A \\= B nezapomenout.</p></div>

<div class="head">Úloha 4: seznamy</div>
<div class="card"><pre style="margin:0">% každý prvek změnit
zdvojnasob([], []).
zdvojnasob([H|T], [H2|T2]) :- H2 is 2*H, zdvojnasob(T, T2).

% některé prvky vynechat (řez!)
vypust([], _, _, []).
vypust([H|T], A, B, S) :- H >= A, H =&lt; B, !, vypust(T, A, B, S).
vypust([H|T], A, B, [H|S]) :- vypust(T, A, B, S).

% sečíst
soucet([], 0).
soucet([H|T], S) :- soucet(T, S1), S is S1 + H.

% test, že platí pro všechny
pouze([], _).
pouze([X|T], X) :- pouze(T, X).

% délka, prvek, spojení
delka([], 0).
delka([_|T], N) :- delka(T, N1), N is N1 + 1.
prvek(X, [X|_]).
prvek(X, [_|T]) :- prvek(X, T).
spoj([], L, L).
spoj([H|T], L, [H|R]) :- spoj(T, L, R).</pre></div>

<div class="head">Řez a backtracking</div>
<div class="card"><p>Prolog zkouší klauzule shora dolů a cíle zleva doprava. Při neúspěchu se vrací k poslední volbě (backtracking).</p>
<p><code>!</code> zafixuje všechny volby udělané od začátku klauzule (i v dotazu nalevo od řezu). Když cíl za řezem selže, celý dotaz selže a jiné možnosti se nezkouší.</p>
<p style="margin:0"><code>\\+ cil</code> uspěje, když cil nejde splnit. <code>findall(X, cil, L)</code> posbírá všechna řešení do seznamu.</p></div>
</div>`;
  }

  // ---------- Konzole ----------
  function renderKonzole() {
    header('Konzole');
    $view.innerHTML = `<div class="head">Program</div>
      <textarea id="prog" spellcheck="false" autocapitalize="off" autocorrect="off">${esc(store.get('kprog', 'cislo(1). cislo(2). cislo(3).\n\ndelka([], 0).\ndelka([_|T], N) :- delka(T, N1), N is N1 + 1.'))}</textarea>
      <div class="head">Dotaz</div>
      <input class="q mono" id="q" spellcheck="false" autocapitalize="off" autocorrect="off" value="${esc(store.get('kq', 'cislo(X), X > 1.'))}">
      <div class="head">Vstup pro read/1 (nepovinné)</div>
      <input class="q mono" id="inp" spellcheck="false" autocapitalize="off" autocorrect="off" placeholder="jana.">
      <div class="btns"><button class="btn main" id="go">Spustit</button></div>
      <div class="head">Výsledek</div><div class="card"><pre id="res" style="margin:0" class="out">…</pre></div>`;
    const go = async () => {
      const prog = document.getElementById('prog').value, q = document.getElementById('q').value;
      store.set('kprog', prog); store.set('kq', q);
      const inp = document.getElementById('inp').value;
      const r = await PrologRunner.run(prog, q.replace(/^\s*\?-\s*/, ''), { max: 30, input: inp ? inp + '\n' : '' });
      document.getElementById('res').textContent = formatRun(r);
    };
    document.getElementById('go').onclick = go;
    document.getElementById('q').onkeydown = (e) => { if (e.key === 'Enter') go(); };
  }

  const TABS = { ulohy: renderUlohy, dotazy: renderDotazy, tahak: renderTahak, konzole: renderKonzole };
  document.querySelectorAll('.tabbar button').forEach((b) => (b.onclick = () => {
    tab = b.dataset.tab;
    document.querySelectorAll('.tabbar button').forEach((x) => x.classList.toggle('on', x === b));
    TABS[tab]();
  }));
  renderUlohy();
})();
