// Sample Data Maker masking: blanks stay blank, NULL / N/A / - stay as written, and the same original always gets the
// same fake value (every row, case and spacing aside, across columns and tables; linked ID columns share one set).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/sample-data-maker.html'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(800);
  const r = await p.evaluate(() => {
    const T = s => SDM.fromText(s, true);
    const names = ['Ann Lee', '', 'NULL', 'Ann Lee', 'N/A', 'Bob Ray', ' ann lee ', '-', null, '(blank)', 'Ann Lee', 'none', 'Bob Ray', 'Ann Lee', 'Ann Lee', 'Ann Lee', 'Ann Lee', 'Ann Lee', 'Ann Lee'];
    const ids = names.map((v, i) => T(i % 4 === 1 ? 'null' : 'C-00' + (i % 3)));
    const orders = { id: 'o', headers: ['Customer Name', 'Cust ID', 'City', 'Amount'], rows: names.map((v, i) => [T(v), ids[i], T(i % 2 ? '' : i % 3 ? 'Leeds' : 'N/A'), T(i % 5 ? String(10 + i) : '')]) };
    const custs = { id: 'c', headers: ['Cust ID', 'Account Manager'], rows: [['C-000', 'Bob Ray'], ['C-001', 'Ann Lee'], ['C-002', '']].map(x => x.map(T)) };
    const res = SDM.run([orders, custs], { seed: 7, treats: { o: ['person', 'id', 'city', 'scale'], c: ['id', 'person'] }, links: [{ a: ['o', 1], b: ['c', 0] }], names: 'chars' });
    const o = res.tables[0].rows.map(x => x.map(SDM.show)), c = res.tables[1].rows.map(x => x.map(SDM.show));
    const ann = o.filter((x, i) => names[i] && names[i].trim().toLowerCase() === 'ann lee').map(x => x[0]);
    const kept = names.map((v, i) => [v, o[i][0]]).filter(([v]) => v === null || v === '' || SDM.isNil(T(v)));
    return {
      blanks: kept.every(([v, out]) => out === (v === null || v === '' ? '' : v)), keptList: kept.map(x => JSON.stringify(x[1])).join(' '),
      ann: ann.length, annSame: new Set(ann).size === 1, annFake: ann[0] !== 'Ann Lee',
      idNull: o.every((x, i) => i % 4 !== 1 || x[1] === 'null'), idSame: o.every((x, i) => i % 4 === 1 || x[1] === c[i % 3][0]),
      cross: c[1][1] === ann[0] && c[0][1] === o[5][0], blankMgr: c[2][1] === '',
      city: (() => { const leeds = o.filter((x, i) => !(i % 2) && i % 3).map(x => x[2]); return new Set(leeds).size === 1 && leeds[0] !== 'Leeds' && o.every((x, i) => i % 2 ? x[2] === '' : i % 3 ? true : x[2] === 'N/A'); })(),
      amount: o.every((x, i) => (i % 5 ? x[3] !== '' : x[3] === '')),
      treatNull: SDM.detect({ headers: ['Customer Name'], rows: ['Ann Lee', 'NULL', 'NULL', 'NULL', 'Bob Ray', 'Cy Doe'].map(v => [T(v)]) }, 0),
    };
  });
  console.log('blanks and NULL-like kept', r.blanks, '(expect true) |', r.keptList);
  console.log('Ann Lee x' + r.ann, 'one fake', r.annSame, '| faked', r.annFake, '(expect true true)');
  console.log('null IDs kept', r.idNull, '| linked IDs match', r.idSame, '| same person across tables', r.cross, '| blank manager', r.blankMgr, '(expect all true)');
  console.log('cities', r.city, '| blank amounts stay blank', r.amount, '| column of mostly NULL still a', r.treatNull, '(expect true true person)');
  console.log('errors', errs); await b.close();
})();
