// Kontrola řešení proti referenčnímu řešení. Sdílené mezi prohlížečem a Node testy.
(function (root) {
  // Rozdělí "[a,[b,c],'x,y']" na prvky nejvyšší úrovně
  function splitTop(s) {
    s = s.trim();
    if (s === '[]') return [];
    s = s.slice(1, -1);
    const out = []; let depth = 0, cur = '', q = false;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { cur += c; if (c === "'") q = false; continue; }
      if (c === "'") { q = true; cur += c; continue; }
      if (c === '[' || c === '(') depth++;
      if (c === ']' || c === ')') depth--;
      if (c === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
      cur += c;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  const showTuple = (vars, el) => {
    if (!vars.length) return 'true';
    const vals = splitTop(el);
    return vars.map((v, i) => `${v} = ${vals[i]}`).join(', ');
  };

  function makeChecker(R) {
    async function checkDotaz(t, code) {
      const ref = await R.collect(t.db, t.reseni, t.vars);
      const usr = await R.collect(t.db, code, t.vars);
      if (usr.error) return [{ ok: false, name: 'Dotaz', msg: usr.error }];
      const refL = JSON.parse(ref.list), usrL = JSON.parse(usr.list);
      const key = (a) => a.join(',');
      const sorted = (l) => [...new Set(l.map(key))].sort();
      const eq = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
      const nondec = refL.filter((a) => a.every((x, i) => i === 0 || a[i - 1] <= x));
      const inc = refL.filter((a) => a.every((x, i) => i === 0 || a[i - 1] < x));
      const usrSet = sorted(usrL);
      const sample = (l) => l.slice(0, 6).map((a) => '(' + a.join(', ') + ')').join(' ') + (l.length > 6 ? ' …' : '');
      if (eq(usrL, refL)) return [{ ok: true, name: 'Dotaz', msg: `Našel jsi všech ${refL.length} trojic (i v různém pořadí).` }];
      if (eq(usrL, nondec)) return [{ ok: true, name: 'Dotaz', msg: `${usrSet.length} trojic, každou jen jednou (X =< Y =< Z). Taky správně.` }];
      if (eq(usrL, inc)) return [{ ok: true, name: 'Dotaz', msg: `${usrSet.length} trojic s X < Y < Z. Taky správně.` }];
      const chybi = refL.filter((a) => !usrSet.includes(key(a)));
      const navic = usrL.filter((a) => !refL.some((b) => key(b) === key(a)));
      let msg = `Tvůj dotaz vrátil ${usrL.length} řešení, správně je ${refL.length} (všechna pořadí) nebo ${nondec.length} (každá trojice jednou).`;
      if (navic.length) msg += `\nNavíc (špatně): ${sample(navic)}`;
      else if (chybi.length) msg += `\nChybí třeba: ${sample(chybi)}`;
      return [{ ok: false, name: 'Dotaz', msg }];
    }

    function lastNumber(s) {
      const m = s.match(/-?\d+(\.\d+)?/g);
      return m ? m[m.length - 1] : null;
    }

    async function checkVstup(t, code) {
      return Promise.all(t.testy.map(async (tc) => {
        const name = `najdi, zadáno ${tc.input}`;
        const ref = await R.run(t.db + '\n' + t.reseni, 'najdi', { input: tc.input + '\n', max: 1 });
        const usr = await R.run(t.db + '\n' + code, 'najdi', { input: tc.input + '\n', max: 1 });
        const want = lastNumber(ref.output);
        if (usr.error) return { ok: false, name, msg: usr.error };
        if (!usr.answers.length) return { ok: false, name, msg: `najdi selhal (false). Výstup: ${usr.output || '(nic)'}` };
        const re = new RegExp('(^|[^0-9-])' + want.replace('-', '\\-') + '(?![0-9])');
        if (re.test(usr.output)) return { ok: true, name, msg: `Vypsáno: ${usr.output.trim()}` };
        return { ok: false, name, msg: `Čekáno ${want}, vypsáno: ${usr.output.trim() || '(nic)'}` };
      }));
    }

    async function checkProgram(t, code) {
      return Promise.all(t.testy.map(async (tc) => {
        const name = tc.goal + '.';
        const ref = await R.collect(t.db + '\n' + t.reseni, tc.goal, tc.vars);
        const usr = await R.collect(t.db + '\n' + code, tc.goal, tc.vars);
        if (usr.error) return { ok: false, name, msg: usr.error };
        const refL = splitTop(ref.list), usrL = splitTop(usr.list);
        if (tc.mnozina) {
          const s = (l) => [...new Set(l)].sort();
          const a = s(refL), b = s(usrL);
          if (JSON.stringify(a) === JSON.stringify(b)) return { ok: true, name, msg: `Všech ${a.length} dvojic sedí.` };
          const fmt = (l) => l.map((e) => e.replace(/^\[|\]$/g, '').replace(',', '–')).join(', ');
          const navic = b.filter((x) => !a.includes(x)), chybi = a.filter((x) => !b.includes(x));
          let msg = '';
          if (navic.length) msg += `Navíc (špatně): ${fmt(navic)}\n`;
          if (chybi.length) msg += `Chybí: ${fmt(chybi)}`;
          return { ok: false, name, msg: msg.trim() };
        }
        if (!refL.length) {
          return usrL.length ? { ok: false, name, msg: 'Čekáno false, ale tvůj predikát uspěl.' }
                             : { ok: true, name, msg: 'false, správně.' };
        }
        const want = refL[0];
        if (!usrL.length) return { ok: false, name, msg: `Čekáno ${showTuple(tc.vars, want)}, tvůj predikát selhal (false).` };
        if (usrL[0] !== want) return { ok: false, name, msg: `Čekáno ${showTuple(tc.vars, want)}, máš ${showTuple(tc.vars, usrL[0])}` };
        const spatne = usrL.filter((e) => e !== want);
        if (spatne.length) return { ok: false, name, msg: `První výsledek sedí, ale po středníku (;) vrací i ${showTuple(tc.vars, spatne[0])}. Chybí řez nebo podmínka.` };
        return { ok: true, name, msg: showTuple(tc.vars, want) };
      }));
    }

    return async function check(t, code) {
      if (!code.trim()) return [{ ok: false, name: 'Řešení', msg: 'Nic jsi nenapsal.' }];
      if (t.typ === 'dotaz') return checkDotaz(t, code);
      if (t.typ === 'vstup') return checkVstup(t, code);
      return checkProgram(t, code);
    };
  }

  if (typeof module !== 'undefined') module.exports = { makeChecker, splitTop };
  else root.check = makeChecker(root.PrologRunner);
})(this);
