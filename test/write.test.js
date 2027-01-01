// Checks the automatic marking of written answers, using the real data and code in index.html.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = html.indexOf(a); assert.ok(i >= 0, a); return html.slice(i, html.indexOf(b, i)); };
const ctx = vm.createContext({});
vm.runInContext(cut('const MC=', '\nconst MASTER='), ctx);
vm.runInContext(cut('const norm=', '/* ============ data assembly'), ctx);
const qs = vm.runInContext("Q2SETS.find(s=>s.id==='brz-write').qs", ctx);
const score = (n, text) => { ctx.a = [qs[n - 1], text]; return Math.round(vm.runInContext('gradeWrite(a[0],a[1]).score', ctx) * 100); };

test('all 30 questions have text and their model answer scores 100', () => {
  assert.equal(qs.length, 30);
  qs.forEach((q, i) => { assert.ok(q.q && q.ans && !/^Question|^Q\d/.test(q.ans), `Q${i + 1}`); assert.equal(score(i + 1, q.ans), 100, `Q${i + 1}: ${q.ans}`); });
});

test('student wording, spelling mistakes, partial and wrong answers', () => {
  for (const [n, text, want] of [
    [1, 'brazilia', 100], [1, 'Rio de Janeiro', 0], [1, 'It is not Rio, it is Brasilia', 100], [1, 'Rio is not the capital, Brasilia is', 100], [1, 'Not Brasilia, it is Rio', 0], [1, 'Brazil', 0],
    [2, 'Rio', 100], [2, 'Sao Paulo', 0], [3, 'they live near the cost', 100], [3, 'in the interior', 0], [3, 'on the coast, not in the interior', 100],
    [4, 'the amazon rainforrest', 100], [5, 'African and Portugese', 67], [5, 'native, african, portuguese', 100],
    [6, 'Napoleon attacked Portugal so the king moved to Brazil', 67], [7, 'dom pedro', 100], [7, 'King John', 0], [8, 'suger', 100], [8, 'coffee', 0],
    [9, 'hydroelectric power', 100], [10, 'sao paolo', 100], [11, 'Oscar Neimeyer', 100], [12, 'Spanish', 0], [12, 'portugese', 100],
    [13, 'iron, oil and timber', 100], [13, 'iron', 33], [13, 'diamonds', 0], [14, 'Spain and Portugal divided the land', 67],
    [15, 'grasslands used for farming', 100], [17, 'carnaval', 100], [19, "They didn't find gold", 100], [19, 'they missed home', 0],
    [21, 'They were enslaved and died of sickness', 100], [23, 'Germans, Italians and Japanese', 100], [24, 'they speak portuguese', 50],
    [28, 'it decreased', 0], [28, 'it increased to 86%', 100], [28, 'It increased to more than eighty-six percent', 100],
    [29, 'Brasilia is the political capital, Sao Paulo is the economic one and Rio is cultural', 100],
    [29, 'The economic capital is Sao Paulo, the cultural capital is Rio and the political capital is Brasilia', 100],
    [29, 'Brasilia is economic, Sao Paulo is cultural, Rio is political', 0],
    [30, 'poor areas with crime and drugs', 100], [30, 'big parks', 0],
  ]) assert.equal(score(n, text), want, `Q${n}: ${text}`);
  for (let n = 1; n <= 30; n++) for (const t of ["I don't know", 'asdf', '؟', '']) assert.equal(score(n, t), 0, `Q${n}: ${t}`);
});

test('class work: all 22 written questions score 100 for the model answer and 0 for no answer', () => {
  const cw = vm.runInContext("Q2SETS.filter(s=>s.lesson==='brz').flatMap(s=>s.id==='brz-write'?[]:s.qs.filter(q=>q.t==='write'))", ctx);
  assert.equal(cw.length, 22);
  const mark = (q, text) => { ctx.a = [q, text]; return Math.round(vm.runInContext('gradeWrite(a[0],a[1]).score', ctx) * 100); };
  for (const q of cw) { assert.equal(mark(q, q.ans), 100, q.q); assert.equal(vm.runInContext('gradeWrite(a[0],a[0].ans).hit.every(Boolean)', ctx) || /Choose TWO/.test(q.q), true, q.q); for (const no of ["I don't know", 'asdf', '']) assert.equal(mark(q, no), 0, q.q); }
  const by = w => cw.find(q => q.q.includes(w));
  assert.equal(mark(by('What are favelas'), 'Slums in Rio where there is poverty and crime'), 100);
  assert.equal(mark(by('What are favelas'), 'a kind of food'), 0);
  assert.equal(mark(by('Choose TWO'), 'Carnival and samba'), 0);
  assert.equal(mark(by('Choose TWO'), 'Carnival has costumes and floats. Sao Paulo is the economic heart.'), 100);
  assert.equal(mark(by('events in order'), 'Napoleon invaded, the king went to Brazil'), 50);
  assert.equal(mark(by('What language'), 'Spanish'), 0);
});

test('Climate and Vegetation: homework keys, and guided reading answers marked right and wrong', () => {
  const sets = vm.runInContext("Q2SETS.filter(s=>s.lesson==='clm')", ctx), [hw, gr] = sets;
  assert.deepEqual(Array.from(hw.qs, q => q.o[q.a]), ['They trap the moisture and keep the region warm', 'Everglades', 'Rockies', 'St. Lawrence', 'Cerrado', 'African', 'Because there are lots of different landforms and climates', 'Inca', 'Reggae', 'Atlantic - Pacific']);
  const mark = (q, text) => { ctx.a = [q, text]; return Math.round(vm.runInContext('gradeWrite(a[0],a[1]).score', ctx) * 100); };
  assert.equal(gr.qs.length, 12);
  for (const q of gr.qs) { assert.equal(mark(q, q.ans), 100, q.q); for (const no of ["I don't know", 'asdf', '']) assert.equal(mark(q, no), 0, q.q); }
  const by = w => gr.qs.find(q => q.q.includes(w));
  assert.equal(mark(by('Everglades'), 'a big swamp in florida'), 100);
  assert.equal(mark(by('growing seasons'), 'Mediterranean'), 50);
  assert.equal(mark(by('westerlies'), 'desert'), 0);
  assert.equal(mark(by('creates storms'), 'warm air meets cold air'), 100);
});
