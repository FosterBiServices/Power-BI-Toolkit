// Power Query Explainer, whole model: Step 5's business document follows the queries ticked in Step 2,
// replies for Step 4 and Step 5 go to their own step whichever box they're pasted in,
// and a batch cut short by the prompt length says so (instead of looking like the chosen size went back to 3)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|fonts/.test(m.text())) errs.push(m.text()); });
  await p.goto('http://localhost:8765/power-query-explainer.html'); await p.evaluate(() => localStorage.clear()); await p.reload();
  await p.click('#modeModelBtn');
  // ten tables; T9 alone reads the FilePath parameter through the Staging query
  const exp = await p.evaluate(() => {
    const qs = Array.from({ length: 9 }, (_, k) => {
      const steps = ['Source = Excel.Workbook(File.Contents("C:\\\\Data\\\\Sales file number ' + k + '.xlsx"), null, true)', 'Sheet = Source{[Item="S' + k + '",Kind="Sheet"]}[Data]', 'Promoted = Table.PromoteHeaders(Sheet, [PromoteAllScalars=true])'];
      for (let s = 0; s < 10; s++) steps.push('Step' + s + ' = Table.TransformColumnTypes(' + steps[steps.length - 1].split(' =')[0] + ', {{"Column A ' + s + '", type text}, {"Column B ' + s + '", Int64.Type}, {"Column C ' + s + '", type number}})');
      return { name: 'T' + k, loaded: true, table: 'T' + k, resultType: 'Table', code: 'let\n    ' + steps.join(',\n    ') + '\nin\n    Step9' };
    });
    qs.push({ name: 'T9', loaded: true, table: 'T9', resultType: 'Table', code: 'let\n    Source = Staging,\n    Kept = Table.SelectRows(Source, each [Amount] > 0)\nin\n    Kept' });
    qs.push({ name: 'Staging', loaded: false, resultType: 'Table', code: 'let\n    Source = Csv.Document(File.Contents(FilePath)),\n    Promoted = Table.PromoteHeaders(Source)\nin\n    Promoted' });
    qs.push({ name: 'FilePath', loaded: false, resultType: 'Text', code: '"C:\\\\Data\\\\in.csv" meta [IsParameterQuery=true, Type="Text", IsParameterQueryRequired=true]' });
    return queriesToExport(qs);
  });
  await p.fill('#mInput', exp);
  const biz = async () => (await p.locator('#bProgress').innerText()).replace(/\s+/g, ' ');
  console.log('all ticked:', await biz(), '(expect 0 of 10)');
  await p.click('#mAllOff');
  for (const n of ['T0', 'T1', 'T2', 'T3']) await p.check('#mBody input[aria-label="Explain ' + n + '"]');
  console.log('4 ticked:', await biz(), '(expect 0 of 4) |', await p.locator('#bPromptTitle').innerText(), '(expect T0, T1, T2)');
  await p.click('#bPreviewBox summary');
  const fr = p.frameLocator('#bPreview'); await p.waitForTimeout(300);
  const h3 = (await fr.locator('h3').allInnerTexts()).join(', '), body = await fr.locator('body').innerText();
  console.log('doc tables:', h3, '(expect T0, T1, T2, T3) | in short:', /use 4 tables/.test(body), '| no FilePath or Staging:', !/FilePath|Staging/.test(body));
  await p.check('#mBody input[aria-label="Explain T9"]');
  await p.waitForTimeout(300);
  const body2 = await fr.locator('body').innerText();
  console.log('T9 ticked: settings and behind the scenes:', /FilePath/.test(body2), /Staging/.test(body2), '(expect true true) | used by:', (body2.match(/Staging: .*/) || [''])[0]);
  await p.click('#mAllOff');
  console.log('none ticked:', await biz(), '|', await p.locator('#bQueueMsg').innerText(), '(expect Tick at least one table)');
  // eight per prompt: the length limit cuts it, and the page says so
  await p.click('#mAllOn');
  await p.selectOption('#mBatch', '8');
  console.log('batch 8:', await p.locator('#mPromptTitle').innerText(), '|', await p.locator('#mQueueMsg').innerText());
  console.log('dropdown still 8 after a reply:', await (async () => {
    const names = await p.evaluate(() => state.mLastBatch);
    const reply = '```\n' + names.map(n => '@@@ SUMMARY @@@\nQUERY: ' + n + '\nTEXT: s\n@@@ END @@@\n' + ['Source', 'Sheet', 'Promoted'].concat([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(s => 'Step' + s)).map(s => '@@@ STEP @@@\nQUERY: ' + n + '\nNAME: ' + s + '\nCOMMENT: c\n@@@ END @@@').join('\n')).join('\n') + '\n```';
    await p.fill('#mReply', reply); await p.dispatchEvent('#mReply', 'change');
    return (await p.inputValue('#mBatch')) + ' | ' + (await p.locator('#mReplyMsg').innerText()) + ' (reply read on change, as Open a reply file sends it)';
  })());
  // everything pasted into Step 4 at once: two Copilot replies for Step 4 and one for Step 5, each in its own code block
  const all = await p.evaluate(() => {
    const mr = names => '```\n' + names.map(n => '@@@ SUMMARY @@@\nQUERY: ' + n + '\nTEXT: s\n@@@ END @@@\n' + state.m.items.find(i => i.name === n).q.steps.map(s => '@@@ STEP @@@\nQUERY: ' + n + '\nNAME: ' + s.name + '\nCOMMENT: c\n@@@ END @@@').join('\n')).join('\n') + '\n```';
    const br = '```\n' + ['T0', 'T1'].map(n => '@@@ TABLE @@@\nTABLE: ' + n + '\nPURPOSE: Sales for ' + n + '.\nSOURCE: A workbook.\nROW: One sale.\nSTEPS:\n- Keeps sales.\nCHECK: None.\n@@@ END @@@').join('\n') + '\n```';
    return 'Here is the first reply:\n' + mr(['T5', 'T6']) + '\n\nAnd the next:\n' + mr(['T7', 'T8']) + '\n\n' + br;
  });
  await p.fill('#mReply', all); await p.click('#mAdd');
  console.log('all in Step 4:', (await p.locator('#mProgress').innerText()).replace(/\s+/g, ' '), '(expect 9 of 11: Staging is ticked too) |', await biz(), '(expect 2 of 10) |', (await p.locator('#mReplyMsg').innerText()).replace(/\n/g, ' '));
  const t9 = await p.evaluate(() => '```\n@@@ SUMMARY @@@\nQUERY: T9\nTEXT: s\n@@@ END @@@\n' + state.m.items.find(i => i.name === 'T9').q.steps.map(s => '@@@ STEP @@@\nQUERY: T9\nNAME: ' + s.name + '\nCOMMENT: c\n@@@ END @@@').join('\n') + '\n```');
  await p.fill('#bReply', t9); await p.click('#bAdd');
  console.log('Step 4 reply in Step 5:', (await p.locator('#mProgress').innerText()).replace(/\s+/g, ' '), '(expect 10 of 11) |', await p.locator('#bReplyMsg').innerText());
  console.log('errors', errs); await b.close();
})();
