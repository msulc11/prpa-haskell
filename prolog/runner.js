// Spouštění Prologu přes Tau Prolog. Funguje v prohlížeči (globální pl) i v Node (testy).
(function (root) {
  function makeRunner(pl) {
    const LIMIT = 5000000;

    // Spustí program a cíl, vrátí { answers: [string], output, error }
    function run(program, goal, opts = {}) {
      const max = opts.max || 50;
      const session = pl.create(LIMIT);
      let output = '';
      session.streams.user_output.stream = {
        put(text) { output += text; return true; },
        flush() { return true; },
      };
      let buf = opts.input || '';
      session.streams.user_input.stream = {
        get(length) {
          if (!buf.length) return 'end_of_stream';
          const t = buf.substr(0, length); buf = buf.substr(length); return t;
        },
        eof() { return buf.length === 0; },
      };
      const res = { answers: [], output: '', error: null, more: false };
      const fmt = (x) => { try { return pl.format_answer(x, session); } catch (e) { return String(x); } };
      return new Promise((resolve) => {
        const finish = () => { res.output = output; resolve(res); };
        session.consult(':- use_module(library(lists)).\n' + program, {
          success() {
            let goalText = goal.trim();
            if (!goalText.endsWith('.')) goalText += '.';
            session.query(goalText, {
              success() {
                const next = () => {
                  if (res.answers.length >= max) { res.more = true; return finish(); }
                  session.answer({
                    success(ans) { res.answers.push({ text: fmt(ans), ans }); next(); },
                    fail() { finish(); },
                    error(err) { res.error = fmt(err); finish(); },
                    limit() { res.error = 'Výpočet trvá moc dlouho (limit kroků). Nekonečná rekurze?'; finish(); },
                  });
                };
                next();
              },
              error(err) { res.error = 'Chyba v dotazu: ' + fmt(err); finish(); },
            });
          },
          error(err) { res.error = 'Chyba v programu: ' + fmt(err); finish(); },
        });
      });
    }

    // Vrátí text hodnoty proměnné L z první odpovědi (pro findall)
    function valueOf(answer, name) {
      const t = answer.ans.lookup(name);
      return t ? t.toString({ quoted: true }) : null;
    }

    // Seznam řešení cíle pro dané proměnné jako text "[[..],..]"
    async function collect(program, goal, vars, opts) {
      const g = goal.trim().replace(/^\?-\s*/, '').replace(/\.\s*$/, '');
      const r = await run(program, `findall([${vars.join(',')}], (${g}), L__)`, opts);
      if (r.error) return { error: r.error, output: r.output };
      if (!r.answers.length) return { error: r.error || 'Dotaz selhal.', output: r.output };
      return { list: valueOf(r.answers[0], 'L__'), output: r.output };
    }

    return { run, collect };
  }

  if (typeof module !== 'undefined') module.exports = makeRunner;
  else root.PrologRunner = makeRunner(root.pl);
})(this);
