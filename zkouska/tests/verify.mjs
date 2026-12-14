// node zkouska/tests/verify.mjs — ověří zkouškové otázky: Haskell proti GHC i enginu, Prolog proti SWI i Tau
import { createRequire } from 'module'
import { execFileSync } from 'child_process'
import fs from 'fs'; import os from 'os'; import path from 'path'
const require = createRequire(import.meta.url)
const pl = require('../../prolog/vendor/core.js'); require('../../prolog/vendor/lists.js')(pl)
const R = require('../../prolog/runner.js')(pl)
const check = require('../../prolog/check.js').makeChecker(R)
const V = require('../data.js')
const { Session } = await import('../../js/hs/index.js')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'zk-'))
let fail = 0
const bad = (...a) => { fail++; console.log('FAIL', ...a) }
const ghc = (src, expr) => {
  const f = path.join(tmp, 'M.hs'); fs.writeFileSync(f, src || 'module M where')
  return execFileSync('ghc', ['-v0', '-e', expr, f], { encoding: 'utf8' }).trim()
}
const swi = (prog, goal) => {
  const f = path.join(tmp, 'p.pl'); fs.writeFileSync(f, prog)
  return execFileSync('swipl', ['-q', '-g', goal, '-t', 'halt', f], { encoding: 'utf8' }).trim()
}
for (const v of V) for (const [i, o] of v.otazky.entries()) {
  const id = `${v.nazev} #${i + 1}`
  if (o.druh === 'hodnota') for (const p of o.polozky) {
    const g = ghc(o.def, p.expr); const s = new Session(); if (o.def) s.load(o.def); const e = s.eval(p.expr)
    if (g !== p.expected || !e.ok || e.output !== p.expected) bad(id, p.expr, 'ghc', g, 'engine', e.output ?? e.error?.message)
  }
  if (o.druh === 'hfunkce') { const s = new Session(); const l = s.load(o.reseni); if (!l.ok) bad(id, 'load', l.error.message)
    for (const t of o.testy) { const g = ghc(o.reseni, t.expr); const e = s.eval(t.expr)
      if (g !== t.expected || e.output !== t.expected) bad(id, t.expr, 'ghc', g, 'engine', e.output ?? e.error?.message) } }
  if (o.druh === 'pcislo') { const r = await check({ typ: 'dotaz', db: o.db, reseni: o.reseni, vars: o.vars }, o.reseni); if (!r.every(x => x.ok)) bad(id, r)
    const n = swi(o.db, `findall([${o.vars}],(${o.reseni.replace(/\.$/, '')}),L),length(L,N),write(N)`); console.log(id, 'pcislo swi', n) }
  if (o.druh === 'pprogram') { const r = await check({ typ: 'program', db: '', reseni: o.reseni, testy: o.testy }, o.reseni); if (!r.every(x => x.ok)) bad(id, r)
    for (const t of o.testy) console.log(id, t.goal, '→', r.find(x => x.name.startsWith(t.goal))?.msg, '| swi', swi(o.reseni, `(${t.goal} -> write(${t.vars[0] || 'yes'}) ; write(no))`)) }
  if (o.druh === 'pvysledek') { const s = swi(o.db, `${o.q.replace(/\.$/, '')}, print(${o.var})`); const t = (await R.collect(o.db, o.q, [o.var])).list
    if (s.replace(/\s/g, '') !== o.expected || t !== `[[${o.expected}]]`) bad(id, 'swi', s, 'tau', t) }
  if (o.druh === 'pkolik') { const s = swi(o.db, `findall(x,(${o.q.replace(/\.$/, '')}),L),length(L,N),write(N)`); const t = await R.run(o.db, o.q)
    if (+s !== o.pocet || t.answers.length !== o.pocet) bad(id, 'swi', s, 'tau', t.answers.length) }
  if (o.druh === 'pdotazy') for (const [q, a] of o.dotazy) {
    const s = swi('', `G = (${q.replace(/\.$/, '')}), term_variables(G, _), (catch(G,_,fail) -> true ; write(false))`)
    const t = await R.run('', q); const tt = t.answers.length ? t.answers[0].text : 'false'
    console.log(id, q, '| čekám', a, '| tau', tt, s ? '| swi ' + s : '')
  }
}
console.log(fail ? `CHYB: ${fail}` : 'VŠE OK')
