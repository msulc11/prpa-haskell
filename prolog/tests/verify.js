// node tests/verify.js — reference řešení v Tau vs SWI-Prolog + sanity špatných řešení
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const pl = require('../vendor/core.js'); require('../vendor/lists.js')(pl);
const R = require('../runner.js')(pl);
const { makeChecker, splitTop } = require('../check.js');
const check = makeChecker(R);
const { ULOHY } = require('../data.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'plv-'));
const swi = (prog, goal, input = '') => {
  const f = path.join(tmp, 'p.pl'); fs.writeFileSync(f, prog);
  return execFileSync('swipl', ['-q', '-g', goal, '-t', 'halt', f], { input, encoding: 'utf8' });
};
let fail = 0;
(async () => {
const norm = (s) => s.replace(/\s/g, '');
for (const t of ULOHY) {
  const res = await check(t, t.reseni);
  const bad = res.filter((r) => !r.ok);
  if (bad.length) { fail++; console.log('SELF FAIL', t.id, bad); }
  if (t.typ === 'dotaz') {
    const g = t.reseni.replace(/\.\s*$/, '');
    const s = swi(t.db, `findall([${t.vars}],(${g}),L),length(L,N),write(N)`);
    const tau = JSON.parse((await R.collect(t.db, t.reseni, t.vars)).list).length;
    console.log(t.id, 'tau', tau, 'swi', s);
    if (String(tau) !== s.trim()) fail++;
  } else if (t.typ === 'vstup') {
    for (const tc of t.testy) {
      const s = swi(t.db + '\n' + t.reseni, 'najdi', tc.input + '\n');
      const tau = (await R.run(t.db + '\n' + t.reseni, 'najdi', { input: tc.input + '\n' })).output;
      const n = (x) => (x.match(/-?\d+/g) || []).pop();
      console.log(t.id, tc.input, 'tau', n(tau), 'swi', n(s));
      if (n(tau) !== n(s)) fail++;
    }
  } else {
    for (const tc of t.testy) {
      const prog = t.db + '\n' + t.reseni;
      let s = swi(prog, `findall([${tc.vars}],(${tc.goal}),L),${tc.mnozina ? 'sort(L,L2)' : 'L2=L'},print(L2)`);
      let tau = (await R.collect(prog, tc.goal, tc.vars)).list;
      if (tc.mnozina) tau = '[' + [...new Set(splitTop(tau))].sort().join(',') + ']';
      const ok = norm(s) === norm(tau);
      console.log(ok ? 'ok ' : 'DIFF', t.id, tc.goal, norm(tau), ok ? '' : norm(s));
      if (!ok) fail++;
    }
  }
}
// špatná řešení musí neprojít
const wrong = {
  'u3-bratr': 'bratr(A,B) :- muz(A), rodice(O,M,A), rodice(O,M,B).',
  'u4-nahrad': 'nahrad([],_,_,[]).\nnahrad([P1|T],P1,P2,[P2|T2]) :- nahrad(T,P1,P2,T2).\nnahrad([H|T],P1,P2,[H|T2]) :- nahrad(T,P1,P2,T2).',
  'u4-zdvojnasob': 'zdvojnasob([],[]).\nzdvojnasob([H|T],[2*H|T2]) :- zdvojnasob(T,T2).',
  'u1-soucet20': 'cislo(X), cislo(Y), cislo(Z), X+Y+Z = 20.',
  'u2-dochazka': "najdi :- read(J), dochazka(J,P,O), H is O-P, write(H).",
};
for (const [id, code] of Object.entries(wrong)) {
  const r = await check(ULOHY.find((t) => t.id === id), code);
  const passed = r.every((x) => x.ok);
  console.log(passed ? 'WRONG PASSED' : 'wrong ok', id, r.filter((x) => !x.ok)[0]?.msg.split('\n')[0]);
  if (passed) fail++;
}
// alternativní správná řešení musí projít
const alt = {
  'u1-soucet20': 'cislo(X), cislo(Y), cislo(Z), X =< Y, Y =< Z, 20 =:= X+Y+Z.',
  'u4-nahrad': 'nahrad([],_,_,[]).\nnahrad([P1|T],P1,P2,[P2|T2]) :- nahrad(T,P1,P2,T2).\nnahrad([H|T],P1,P2,[H|T2]) :- H \\= P1, nahrad(T,P1,P2,T2).',
};
for (const [id, code] of Object.entries(alt)) {
  const r = await check(ULOHY.find((t) => t.id === id), code);
  console.log(r.every((x) => x.ok) ? 'alt ok' : 'ALT FAIL', id, r.map((x) => x.msg).join(' | '));
  if (!r.every((x) => x.ok)) fail++;
}
console.log(fail ? `CHYB: ${fail}` : 'VŠE OK');
process.exit(fail ? 1 : 0);
})();
