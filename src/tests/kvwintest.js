// KPI Visualizer: Card with highlighted months (cardwin). A date slicer on a disconnected date table picks months; the
// callout totals them, the trend highlights them, and the labels compare the latest month with the month before,
// the target or the KPI's comparison.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1250, height: 900 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/kpi-visualizer.html'); await p.evaluate(() => localStorage.clear()); await p.reload();
  const opt = p.locator('[data-opt="cardwin"]');
  console.log('offered for Sales:', await opt.count(), '(expect 1)');
  await opt.click();
  console.log('chosen:', await p.locator('#buildName').innerText(), '| kind:', await p.locator('#buildKind').innerText());
  const card = p.locator('.kv-opt.on .kv-win');
  console.log('preview rows:', (await card.locator('.kv-wr').allInnerTexts()).map(x => x.replace(/\s+/g, ' ')).join(' / '));
  console.log('preview subtitle:', await card.locator('.kv-wsub').innerText(), '| bars', await card.locator('svg rect').count(), '(expect 12)');
  const cmpOpts = async () => (await p.locator('#winCompare option').allInnerTexts()).join(', ');
  console.log('compare options (Sales):', await cmpOpts(), '| fields shown: date', await p.locator('#fnDate').isVisible(), 'trend', await p.locator('#trendCol').isVisible(), 'slicer table', await p.locator('#winTable').isVisible(), 'ref pos', await p.locator('#refPosWrap').isVisible(), '(expect true true true false)');
  let tm = await p.locator('#tmdlView').innerText();
  const has = (s, t) => (t || tm).includes(s);
  console.log('tmdl: slicer table', has("table 'Date Slicer'"), '| source', has("SELECTCOLUMNS ( VALUES ( 'Date'[Date] ), \"Date\", 'Date'[Date] )"), '| hidden helpers', (tm.match(/isHidden/g) || []).length, '(expect 2)',
    '| callout', has("measure 'Sales Selected Months'"), '| ISINSCOPE trend', has("ISINSCOPE ( 'Date'[Month Start] )"), '| prior EDATE', has('EDATE ( _AsOf, -1 )'), '| month label', has('"mmm-yyyy"'), '| broken', /undefined|NaN|null/.test(tm));
  console.log('measure count:', (tm.match(/\bmeasure '/g) || []).length, '(expect 12)');
  console.log(tm.slice(tm.indexOf("measure 'Sales As Of'")).split('\n').slice(0, 9).join('\n'));
  const tq = await p.locator('#testView').innerText();
  console.log('test query: defines table', has("TABLE 'Date Slicer' = SELECTCOLUMNS", tq), '| defines callout', has("MEASURE '_Measures'[Sales Selected Months]", tq));
  // target and comparison
  await p.selectOption('#winCompare', 'target'); tm = await p.locator('#tmdlView').innerText();
  console.log('target: Comparison uses target', has("CALCULATE ( [Sales Target], REMOVEFILTERS ( 'Date' ), DATESBETWEEN ( 'Date'[Date], EOMONTH ( _AsOf, -1 ) + 1, _AsOf ) )"), '| label', has('= "Target"'), '| var label', has('= "vs target"'), '| preview', (await p.locator('.kv-opt.on .kv-wr span').allInnerTexts()).join(' / '));
  await p.selectOption('#winCompare', 'compare'); tm = await p.locator('#tmdlView').innerText();
  console.log('compare: Comparison uses LY', has('[Sales LY]'), '| label', has('= "Last year"'), '| var label', has('= "vs last year"'), '| no EDATE', !has('EDATE'));
  const steps = await p.locator('#steps').innerText();
  const groups = await p.locator('#steps .kv-grp h4').allInnerTexts();
  console.log('steps:', groups.join(' / '), '| bar color step', steps.includes('Sales Window Bar Color'), '| label titles', steps.includes('Sales Comparison Label'), '| broken', /undefined|NaN|null/.test(steps));
  // a KPI with a number target and no comparison: the month before or the target
  await p.selectOption('#kpiPick', '2');
  if (await p.locator('[data-opt="cardwin"]').count()) await p.click('[data-opt="cardwin"]');
  console.log('Return Rate options:', await cmpOpts(), '(expect month before, target) | still compare? falls back:', await p.locator('#winCompare').inputValue());
  tm = await p.locator('#tmdlView').innerText();
  const chk = await p.locator('#checks').innerText();
  console.log('Return Rate: % warning', chk.includes('is a %'), '| lower is better', has('VAR _Score = -_Var'), '| fallback warning', chk.includes('compares with the month before'));
  await p.selectOption('#winCompare', 'target'); tm = await p.locator('#tmdlView').innerText();
  console.log('number target: no CALCULATE on 0.04', has('IF ( NOT ISBLANK ( _AsOf ), 0.04 )'));
  // checks: a date column that isn't Table[Column], a trend column from another table, a renamed slicer table
  await p.fill('#fnDate', 'Date'); console.log('bad date column error:', (await p.locator('#checks').innerText()).includes('Type the date column'));
  await p.fill('#fnDate', "'Calendar'[Date]"); await p.fill('#trendCol', "'Date'[Month Start]");
  console.log('trend from another table error:', (await p.locator('#checks').innerText()).includes('same table as the date column'));
  await p.fill('#trendCol', "'Calendar'[Month Start]"); await p.fill('#winTable', 'Card Dates'); tm = await p.locator('#tmdlView').innerText();
  console.log('renamed: table', has("table 'Card Dates'"), '| reads it', has("MAX ( 'Card Dates'[Date] )"), '| date table', has("REMOVEFILTERS ( 'Calendar' )"));
  await p.locator('.kv-opt.on').screenshot({ path: 'kv_cardwin.png' });
  // phone width: no sideways scroll
  await p.setViewportSize({ width: 390, height: 800 });
  console.log('390px: page wider than screen', await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), '(expect false)');
  await p.locator('.kv-opt.on').screenshot({ path: 'kv_cardwin_390.png' });
  console.log('errors', errs);
  await b.close();
})();
