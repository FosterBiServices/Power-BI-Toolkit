
/* ---------- example data ---------- */
const EX_NAME = 'Sales';
const EX_QUERY = [
 'let',
 '    Source = Excel.Workbook(File.Contents("C:\\Users\\jsmith\\Documents\\Sales\\Sales 2025.xlsx"), null, true),',
 '    Orders_Sheet = Source{[Item="Orders",Kind="Sheet"]}[Data],',
 '    #"Promoted Headers" = Table.PromoteHeaders(Orders_Sheet, [PromoteAllScalars=true]),',
 '    #"Changed Type" = Table.TransformColumnTypes(#"Promoted Headers",{{"Order ID", type text}, {"Order Date", type date}, {"Customer", type text}, {"Region", type text}, {"Quantity", Int64.Type}, {"Unit Price", type number}, {"Discount", type number}, {"Notes", type text}}),',
 '    #"Filtered Rows" = Table.SelectRows(#"Changed Type", each [Order Date] <> null),',
 '    #"Removed Columns" = Table.RemoveColumns(#"Filtered Rows",{"Notes"}),',
 '    #"Added Custom" = Table.AddColumn(#"Removed Columns", "Net Amount", each [Quantity] * [Unit Price] * (1 - [Discount])),',
 '    #"Changed Type1" = Table.TransformColumnTypes(#"Added Custom",{{"Net Amount", type number}}),',
 '    #"Sorted Rows" = Table.Sort(#"Changed Type1",{{"Order Date", Order.Descending}}),',
 '    #"Filtered Rows1" = Table.SelectRows(#"Sorted Rows", each [Region] <> "Test"),',
 '    #"Duplicated Column" = Table.DuplicateColumn(#"Filtered Rows1", "Region", "Region - Copy"),',
 '    #"Renamed Columns" = Table.RenameColumns(#"Filtered Rows1",{{"Customer", "Customer Name"}})',
 'in',
 '    #"Renamed Columns"'].join('\n');
const EX_EXPLAIN = '```\n@@@ SUMMARY @@@\nLoads order lines from the Orders sheet of the Sales 2025 workbook. It sets column types, drops undated and test orders, removes the Notes column and adds Net Amount after discount. One row is one order line.\n@@@ END @@@\n'
 + [['Source', 'Opens the Sales 2025 workbook from a personal Documents folder.', 'The path only works on this computer; a parameter or shared location is safer.'],
    ['Orders_Sheet', 'Picks the Orders sheet from the workbook.', ''],
    ['Promoted Headers', 'Uses the first row as column names.', ''],
    ['Changed Type', 'Sets the type of each column: dates, whole numbers, decimals and text.', ''],
    ['Filtered Rows', 'Keeps only rows that have an Order Date.', ''],
    ['Removed Columns', 'Removes the Notes column.', ''],
    ['Added Custom', 'Adds Net Amount as Quantity times Unit Price, less the Discount.', ''],
    ['Changed Type1', 'Sets Net Amount to a decimal number.', 'Could be set directly in the Added Custom step instead.'],
    ['Sorted Rows', 'Sorts orders by Order Date, newest first.', 'The model doesn\'t keep row order, so this sort has no effect on reports.'],
    ['Filtered Rows1', 'Removes rows where Region is "Test".', ''],
    ['Duplicated Column', 'Copies Region into a new Region - Copy column.', 'Nothing uses this step, so the copy never reaches the result.'],
    ['Renamed Columns', 'Renames Customer to Customer Name.', '']]
   .map(([n, c, x]) => '@@@ STEP @@@\nNAME: ' + n + '\nCOMMENT: ' + c + (x ? '\nNOTE: ' + x : '') + '\n@@@ END @@@').join('\n') + '\n```';
const EX_CLEAN = '```\n@@@ CODE @@@\n' + [
 'let',
 '    Source = Excel.Workbook(File.Contents(SalesFilePath), null, true),',
 '    OrdersSheet = Source{[Item="Orders",Kind="Sheet"]}[Data],',
 '    #"Used First Row As Headers" = Table.PromoteHeaders(OrdersSheet, [PromoteAllScalars=true]),',
 '    #"Set Column Types" = Table.TransformColumnTypes(#"Used First Row As Headers",{{"Order ID", type text}, {"Order Date", type date}, {"Customer", type text}, {"Region", type text}, {"Quantity", Int64.Type}, {"Unit Price", type number}, {"Discount", type number}, {"Notes", type text}}),',
 '    #"Kept Dated Non-Test Orders" = Table.SelectRows(#"Set Column Types", each [Order Date] <> null and [Region] <> "Test"),',
 '    #"Dropped Notes" = Table.RemoveColumns(#"Kept Dated Non-Test Orders",{"Notes"}),',
 '    #"Added Net Amount" = Table.AddColumn(#"Dropped Notes", "Net Amount", each [Quantity] * [Unit Price] * (1 - [Discount]), type number),',
 '    #"Renamed Customer" = Table.RenameColumns(#"Added Net Amount",{{"Customer", "Customer Name"}})',
 'in',
 '    #"Renamed Customer"'].join('\n')
 + '\n@@@ END @@@\n@@@ PARAMETER @@@\nNAME: SalesFilePath\nTYPE: Text\nVALUE: C:\\Users\\jsmith\\Documents\\Sales\\Sales 2025.xlsx\n@@@ END @@@\n'
 + '@@@ CHANGES @@@\n- Replaced the file path with the SalesFilePath parameter.\n- Renamed default steps to say what they do.\n- Combined the two row filters into one step.\n- Set the Net Amount type inside Table.AddColumn and removed the second type step.\n- Removed the unused Duplicated Column step and the sort, which doesn\'t affect the loaded table.\n- Suggestion (not applied): Table.SelectColumns would keep an explicit column list instead of removing Notes by name.\n@@@ END @@@\n```';

const EX_MODEL_QUERIES = [
 { name: 'Customers', loaded: true, code: ['let',
 '    Source = Sql.Database("sql01", "Retail"),',
 '    dbo_Customer = Source{[Schema="dbo",Item="Customer"]}[Data],',
 '    #"Removed Other Columns" = Table.SelectColumns(dbo_Customer,{"CustomerKey", "Name", "RegionKey", "Segment"}),',
 '    #"Merged Queries" = Table.NestedJoin(#"Removed Other Columns", {"RegionKey"}, Regions, {"RegionKey"}, "Regions", JoinKind.LeftOuter),',
 '    #"Expanded Regions" = Table.ExpandTableColumn(#"Merged Queries", "Regions", {"Region"}, {"Region"}),',
 '    #"Cleaned Names" = Table.TransformColumns(#"Expanded Regions", {{"Name", fnCleanText, type text}})',
 'in',
 '    #"Cleaned Names"'].join('\n') },
 { name: 'Returns', loaded: true, code: ['let',
 '    Source = Excel.Workbook(File.Contents("C:\\Users\\jsmith\\Documents\\Sales\\Sales 2025.xlsx"), null, true),',
 '    Returns_Sheet = Source{[Item="Returns",Kind="Sheet"]}[Data],',
 '    #"Promoted Headers" = Table.PromoteHeaders(Returns_Sheet, [PromoteAllScalars=true]),',
 '    #"Changed Type" = Table.TransformColumnTypes(#"Promoted Headers",{{"Order ID", type text}, {"Return Date", type date}, {"Quantity", Int64.Type}, {"Reason", type text}}),',
 '    #"Filtered Rows" = Table.SelectRows(#"Changed Type", each [Return Date] >= ReportStartDate)',
 'in',
 '    #"Filtered Rows"'].join('\n') },
 { name: 'Sales', loaded: true, code: EX_QUERY },
 { name: 'Regions', loaded: false, code: ['let',
 '    Source = Sql.Database("sql01", "Retail"),',
 '    dbo_Region = Source{[Schema="dbo",Item="Region"]}[Data]',
 'in',
 '    dbo_Region'].join('\n') },
 { name: 'Sales Old Extract', loaded: false, code: ['let',
 '    Source = Csv.Document(File.Contents("C:\\Users\\jsmith\\Downloads\\sales_old.csv"),[Delimiter=",", Encoding=65001]),',
 '    #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true])',
 'in',
 '    #"Promoted Headers"'].join('\n') },
 { name: 'fnCleanText', loaded: false, code: ['(txt as nullable text) as nullable text =>',
 'let',
 '    Trimmed = if txt = null then null else Text.Trim(txt),',
 '    Proper = if Trimmed = null then null else Text.Proper(Trimmed)',
 'in',
 '    Proper'].join('\n') },
 { name: 'ReportStartDate', loaded: false, code: '#date(2024, 2, 1) meta [IsParameterQuery=true, Type="Date", IsParameterQueryRequired=true]' }
];
const EX_MODEL_EXPORT = 'Kind\tName\tCode\n' + EX_MODEL_QUERIES.map(x => [x.loaded ? 'Table' : 'Query', x.name, x.code.split('\n').join('\u21B5')].join('\t')).join('\n');
const EX_MODEL_REPLY = '```\n'
 + '@@@ SUMMARY @@@\nQUERY: Customers\nTEXT: Loads customers from the Retail database, keeps four columns, adds each customer\'s region name from the Regions query, and tidies the names. One row is one customer.\n@@@ END @@@\n'
 + [['Customers', 'Source', 'Connects to the Retail database on server sql01.', ''],
    ['Customers', 'dbo_Customer', 'Picks the dbo.Customer table.', ''],
    ['Customers', 'Removed Other Columns', 'Keeps only CustomerKey, Name, RegionKey and Segment.', ''],
    ['Customers', 'Merged Queries', 'Looks up each customer\'s region in the Regions query by RegionKey.', ''],
    ['Customers', 'Expanded Regions', 'Adds the Region name from the lookup.', ''],
    ['Customers', 'Cleaned Names', 'Trims customer names and capitalizes each word using fnCleanText.', '']]
   .map(([q, n, c, x]) => '@@@ STEP @@@\nQUERY: ' + q + '\nNAME: ' + n + '\nCOMMENT: ' + c + (x ? '\nNOTE: ' + x : '') + '\n@@@ END @@@').join('\n')
 + '\n@@@ SUMMARY @@@\nQUERY: Returns\nTEXT: Loads returned order lines from the Returns sheet of the Sales 2025 workbook and keeps returns from the report start date on. One row is one returned order line.\n@@@ END @@@\n'
 + [['Returns', 'Source', 'Opens the Sales 2025 workbook from a personal Documents folder.', 'The same path is typed into the Sales query; a shared parameter is safer.'],
    ['Returns', 'Returns_Sheet', 'Picks the Returns sheet.', ''],
    ['Returns', 'Promoted Headers', 'Uses the first row as column names.', ''],
    ['Returns', 'Changed Type', 'Sets Order ID and Reason to text, Return Date to date and Quantity to whole number.', ''],
    ['Returns', 'Filtered Rows', 'Keeps returns on or after the ReportStartDate parameter.', '']]
   .map(([q, n, c, x]) => '@@@ STEP @@@\nQUERY: ' + q + '\nNAME: ' + n + '\nCOMMENT: ' + c + (x ? '\nNOTE: ' + x : '') + '\n@@@ END @@@').join('\n') + '\n```';

const EX_BIZ_TITLE = 'Sales model';
const EX_BIZ_REPLY = '```\n'
 + '@@@ TABLE @@@\nTABLE: Customers\nPURPOSE: The list of customers, used to show sales by customer, segment and region.\nSOURCE: The Customer table in the Retail database.\nROW: One customer.\nSTEPS:\n- Keeps only the customer number, name, region and segment.\n- Looks up each customer\'s region name from the Regions list.\n- Tidies customer names: extra spaces removed, each word starting with a capital.\nCHECK: Customers without a region show a blank region.\n@@@ END @@@\n'
 + '@@@ TABLE @@@\nTABLE: Returns\nPURPOSE: Returned order lines, used to report returns and return reasons.\nSOURCE: The Returns sheet of the Sales 2025 Excel workbook, kept in a personal folder.\nROW: One returned order line.\nSTEPS:\n- Keeps only returns made on or after the report start date (1 February 2024).\nCHECK: Returns before the report start date are left out of every report.\n@@@ END @@@\n'
 + '@@@ TABLE @@@\nTABLE: Sales\nPURPOSE: Order lines, the basis of every sales figure in the reports.\nSOURCE: The Orders sheet of the Sales 2025 Excel workbook, kept in a personal folder.\nROW: One order line.\nSTEPS:\n- Leaves out lines without an order date.\n- Leaves out orders from the region named "Test".\n- Leaves out the Notes column.\n- Works out Net Amount as quantity times unit price, less the discount.\n- Renames Customer to Customer Name.\nCHECK: Confirm that the "Test" region only holds test orders.\n@@@ END @@@\n```';

/* ---------- state + UI ---------- */
const $ = id => document.getElementById(id);
const PREFIX = 'kpq.';
const store = {
  get(k){ try { return localStorage.getItem(PREFIX + k); } catch (e) { return null; } },
  set(k, v){ try { localStorage.setItem(PREFIX + k, v); } catch (e) {} }
};
const DEFAULT_OPTS = () => ({ rename: true, merge: true, unused: true, params: true, comments: false });
const state = {
  example: false, tab: 'ex', audience: 'mixed', opts: DEFAULT_OPTS(), exNotes: true, exSummary: true,
  exReply: '', clReply: '', q: null, checks: [],
  mode: 'one', m: null, mDone: {}, mAsked: {}, mPick: {}, mLastBatch: [], mLastBiz: [], mBatch: '3', mNotes: true, mSummary: true, mBoth: true, size: 'std',
  bDone: {}, bAsked: {}, bLast: [], bBatch: '3', bTitle: '', bBehind: true, bSteps: false, pbip: null, doc: null,
  out: { exPrompt: '', exFollow: '', commented: '', clPrompt: '', clean: '', mExport: '', mPrompt: '', mAll: '', mTmdl: '', bPrompt: '' }
};
const LONG_PROMPT = 14000;
// prompt size: standard (pastes into Copilot's chat), large (send it as a file), or one prompt for everything ticked
const SIZES = { std: LONG_PROMPT, large: 40000, all: Infinity };
const promptLimit = () => SIZES[state.size] || LONG_PROMPT;
const batchMax = v => state.size === 'all' || v === 'All' ? Infinity : (+v || 3);

function esc(s){ return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
const M_KW = new Set(['let', 'in', 'each', 'if', 'then', 'else', 'and', 'or', 'not', 'type', 'meta', 'true', 'false', 'null', 'try', 'otherwise', 'as', 'is', 'error', 'section', 'shared']);
function hlM(code){
  const tk = mTokenize(code);
  if (tk.error) return esc(code);
  return tk.toks.map(t => {
    const h = esc(t.v);
    if (t.t === 'comment') return '<span class="tok-com">' + h + '</span>';
    if (t.t === 'str') return '<span class="tok-str">' + h + '</span>';
    if (t.t === 'qid') return '<span class="tok-qid">' + h + '</span>';
    if (t.t === 'id' && M_KW.has(t.v)) return '<span class="tok-kw">' + h + '</span>';
    return h;
  }).join('');
}
function copyText(text, btn){
  const done = () => { const o = btn.dataset.label || btn.textContent; btn.dataset.label = o; btn.textContent = 'Copied'; btn.classList.add('done'); setTimeout(() => { btn.textContent = o; btn.classList.remove('done'); }, 1600); };
  const fallback = () => {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    if (ok) done(); else { btn.textContent = 'Select and copy manually'; setTimeout(() => { btn.textContent = btn.dataset.label || 'Copy'; }, 2200); }
  };
  try { navigator.clipboard.writeText(text).then(done, fallback); } catch (e) { fallback(); }
}
function msg(level, html){ return '<div class="msg ' + level + '">' + html + '</div>'; }
function setExample(on){ state.example = on; $('exampleBanner').hidden = !on; }
function leaveExample(){ if (state.example) { setExample(false); persist(); } }
function persist(){
  if (state.example) return;
  store.set('query', $('qInput').value);
  store.set('model', $('mInput').value);
  store.set('state', JSON.stringify({ name: $('qName').value, tab: state.tab, audience: state.audience, opts: state.opts, exNotes: state.exNotes, exSummary: state.exSummary, exReply: state.exReply, clReply: state.clReply,
    mode: state.mode, mDone: state.mDone, mAsked: state.mAsked, mPick: state.mPick, mLastBatch: state.mLastBatch, mLastBiz: state.mLastBiz, mBatch: state.mBatch, mNotes: state.mNotes, mSummary: state.mSummary, mBoth: state.mBoth, size: state.size,
    bDone: state.bDone, bAsked: state.bAsked, bLast: state.bLast, bBatch: state.bBatch, bTitle: state.bTitle, bBehind: state.bBehind, bSteps: state.bSteps }));
}
function src(){ return $('qInput').value; }
function optName(){ return $('qName').value.trim(); }

/* ---------- step 1 + 2 ---------- */
function renderQuery(){
  const text = src();
  state.q = null; state.checks = [];
  const has = !!text.trim();
  let m = '';
  if (has) {
    const q = parseM(text);
    if (q.error) m = msg('err', '<b>This query can&rsquo;t be read.</b> ' + esc(q.error));
    else if (!q.steps.length) m = msg('err', 'No steps were found between <code>let</code> and <code>in</code>.');
    else { state.q = q; state.checks = healthChecks(q); }
    if (state.q && functionReason(text, optName(), '')) m = msg('info', 'This query is a function. Its steps are explained as usual; the Step 2 findings are written for queries that load data, so some may not apply.');
  }
  $('qMsg').innerHTML = m;
  const ok = !!state.q;
  $('mapStep').hidden = !ok; $('tabs').hidden = !ok;
  $('paneEx').hidden = !ok || state.tab !== 'ex'; $('paneCl').hidden = !ok || state.tab !== 'cl';
  if (!ok) return;
  const q = state.q, checks = state.checks;
  const si = sourceInfo(q);
  const warns = checks.filter(c => c.level === 'warn').length, infos = checks.length - warns;
  $('qStats').innerHTML = '<span class="stat"><b>' + q.steps.length + '</b> steps</span>'
    + (si.fn ? '<span class="stat">Source <b>' + esc(si.fn) + '</b></span>' : '')
    + (si.kind === 'database' ? '<span class="stat remote">Database: query folding matters</span>' : '')
    + '<span class="stat' + (warns ? ' limited' : '') + '"><b>' + warns + '</b> to fix</span>'
    + '<span class="stat"><b>' + infos + '</b> to consider</span>';
  const byStep = {};
  checks.forEach(c => { (c.step ? c.step.split(', ') : []).forEach(s => { (byStep[s] = byStep[s] || []).push(c); }); });
  $('mapBody').innerHTML = q.steps.map((s, i) => {
    const f = byStep[s.name] || [];
    return '<tr' + (f.some(c => c.level === 'warn') ? ' class="flagged"' : '') + '><td class="n">' + (i + 1) + '</td><td class="nm">' + esc(s.name) + '</td><td class="fmt">' + esc(s.fn || '') + '</td><td class="uses">' + (s.refs.length ? s.refs.map(esc).join(', ') : '<span class="muted">&ndash;</span>') + '</td><td>'
      + f.map(c => '<span class="pill ' + (c.level === 'warn' ? 'warn' : 'replace') + '">' + esc(c.title) + '</span>').join(' ') + '</td></tr>';
  }).join('');
  $('findings').innerHTML = checks.length
    ? '<h3>Findings</h3><ul class="flist">' + checks.map(c => '<li class="' + c.level + '"><span class="pill ' + (c.level === 'warn' ? 'warn' : 'replace') + '">' + (c.level === 'warn' ? 'Fix' : 'Consider') + '</span><div><b>' + esc(c.title) + '</b>' + (c.step ? ' <span class="mono muted">' + esc(c.step) + '</span>' : '') + '<p>' + esc(c.detail) + '</p></div></li>').join('') + '</ul>'
    : msg('ok', 'No findings. The steps are named, used and in a sensible order.');
}

/* ---------- explain ---------- */
function followUpPrompt(text, q, missing, audience, name){
  const L = explainPrompt(text, q, { audience, name }).split('\n');
  const i = L.indexOf('## CONTEXT: the steps');
  const head = L.slice(0, i).filter(l => !/^- SUMMARY:/.test(l)).join('\n')
    .replace(/Write a short comment for every step listed under CONTEXT, and a summary of the whole query\./, 'Some steps are still missing comments. Write a comment for ONLY the steps listed under CONTEXT.')
    .replace(/@@@ SUMMARY @@@\nTwo to four sentences\.\n@@@ END @@@\n/, '')
    .replace('One STEP block per step, in the order listed', 'One STEP block for each listed step');
  return head + '\n## CONTEXT: the steps\n' + missing.map((n, k) => (k + 1) + '. ' + n).join('\n') + '\n\n## STARTING POINT: the query\n' + text.trim() + '\n\n=== END OF PROMPT ===';
}
function lenNote(p){ return p.length > LONG_PROMPT ? msg('warn', 'This prompt is long (' + p.length.toLocaleString() + ' characters). If Copilot cuts it off or stops early, the follow-up in Step 4 picks up the missing steps.') : ''; }
function renderExplain(){
  if (!state.q) return;
  const text = src(), q = state.q;
  state.out.exPrompt = explainPrompt(text, q, { audience: state.audience, name: optName() });
  $('exPromptView').textContent = state.out.exPrompt;
  $('exCount').textContent = state.out.exPrompt.length.toLocaleString() + ' characters';
  $('exLong').innerHTML = lenNote(state.out.exPrompt);
  const ex = parseExplain(state.exReply);
  const has = !!state.exReply.trim();
  $('exOut').hidden = true; $('exMore').hidden = true;
  if (!has) { $('exMsg').innerHTML = ''; return; }
  if (ex.error) { $('exMsg').innerHTML = msg('err', esc(ex.error)); return; }
  const cc = commentedCode(text, q, ex, { notes: state.exNotes, summary: state.exSummary });
  state.out.commented = cc.code;
  const m = [];
  if (!cc.missing.length) m.push(msg('ok', 'Every step has a comment (' + cc.total + ' of ' + cc.total + ').'));
  else m.push(msg('warn', cc.matched + ' of ' + cc.total + ' steps have a comment. Missing: ' + cc.missing.map(n => '<code>' + esc(n) + '</code>').join(', ') + '. Use the follow-up prompt below.'));
  if (cc.unknown.length) m.push(msg('info', 'Ignored comments for steps that aren&rsquo;t in this query: ' + cc.unknown.map(n => '<code>' + esc(n) + '</code>').join(', ') + '. If you changed the query after asking Copilot, copy the prompt again.'));
  $('exMsg').innerHTML = m.join('');
  if (cc.missing.length) {
    state.out.exFollow = followUpPrompt(text, q, cc.missing, state.audience, optName());
    $('exFollowView').textContent = state.out.exFollow; $('exMore').hidden = false;
  }
  $('exOut').hidden = false;
  $('commentedView').innerHTML = hlM(cc.code);
  $('exSumBox').innerHTML = ex.summary ? '<div class="tip"><b>Summary.</b> ' + esc(ex.summary) + '</div>' : '';
  const byName = new Map(ex.steps.map(s => [lc(s.name), s]));
  $('exBody').innerHTML = q.steps.map(s => {
    const e = byName.get(lc(s.name));
    return '<tr><td class="nm">' + esc(s.name) + '</td><td>' + (e ? esc(e.comment) + (e.note ? '<div class="snote"><b>Note:</b> ' + esc(e.note) + '</div>' : '') : '<span class="pill skip">No comment yet</span>') + '</td></tr>';
  }).join('');
}

/* ---------- clean up ---------- */
function renderClean(){
  if (!state.q) return;
  const text = src(), q = state.q;
  state.out.clPrompt = cleanupPrompt(text, q, state.checks, Object.assign({ name: optName() }, state.opts));
  $('clPromptView').textContent = state.out.clPrompt;
  $('clCount').textContent = state.out.clPrompt.length.toLocaleString() + ' characters';
  $('clLong').innerHTML = state.out.clPrompt.length > LONG_PROMPT ? msg('warn', 'This prompt is long (' + state.out.clPrompt.length.toLocaleString() + ' characters). If Copilot&rsquo;s cleaned query stops partway, the check in Step 4 will say so; try again with fewer options ticked.') : '';
  $('clOut').hidden = true;
  if (!state.clReply.trim()) { $('clMsg').innerHTML = ''; return; }
  const pc = parseCleanup(state.clReply);
  if (pc.error) { $('clMsg').innerHTML = msg('err', esc(pc.error)); return; }
  $('clMsg').innerHTML = '';
  const cq = parseM(pc.code);
  state.out.clean = pc.code;
  const notes = checkCleanup(q, cq, pc.params);
  if (!cq.error) notes.unshift({ level: 'info', text: q.steps.length + ' steps before, ' + cq.steps.length + ' after.' });
  const order = { err: 0, warn: 1, ok: 2, info: 3 };
  $('clChecks').innerHTML = notes.slice().sort((a, b) => order[a.level] - order[b.level]).map(n => msg(n.level, esc(n.text))).join('')
    + (notes.some(n => n.level === 'err') ? msg('err', '<b>Don&rsquo;t paste this version yet.</b> Paste the problems above back into Copilot and ask it to fix them, then paste its new reply here.') : '');
  const used = pc.params.filter(p => new RegExp('(^|[^A-Za-z0-9_.])' + p.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^A-Za-z0-9_.]|$)').test(pc.code) || pc.code.includes('#"' + p.name + '"'));
  state.out.params = {};
  $('clParams').innerHTML = used.length ? '<div class="params"><h3>Create ' + (used.length > 1 ? 'these parameters' : 'this parameter') + ' first</h3><p class="note">In Power Query, select <b>Home &gt; New Source &gt; Blank Query</b>, open its <b>Advanced Editor</b>, paste the code, then rename the query to the name shown. Or use <b>Home &gt; Manage Parameters &gt; New Parameter</b> with the same name, type and value.</p>'
    + used.map((p, i) => { const code = paramQuery(p); state.out['param' + i] = code; return '<div class="codebox"><div class="codebox-bar"><span class="t">' + esc(p.name) + ' <span class="muted">' + esc(p.type) + '</span></span><span class="r"><button class="btn" type="button" data-copy="param' + i + '">Copy</button></span></div><pre>' + hlM(code) + '</pre></div>'; }).join('') + '</div>' : '';
  $('applyParams').hidden = !used.length;
  $('cleanView').innerHTML = hlM(pc.code);
  const d = lineDiff(text.trim(), pc.code.trim());
  if (d) {
    const adds = d.filter(x => x.t === '+').length, dels = d.filter(x => x.t === '-').length;
    $('diffStat').textContent = '(' + dels + ' line' + (dels === 1 ? '' : 's') + ' removed, ' + adds + ' added)';
    $('diffView').innerHTML = d.map(x => '<span class="dl ' + (x.t === '+' ? 'add' : x.t === '-' ? 'del' : 'same') + '"><span class="dm">' + (x.t === ' ' ? ' ' : x.t) + '</span>' + esc(x.v) + '</span>').join('');
    $('diffBox').hidden = false;
  } else $('diffBox').hidden = true;
  $('clChanges').innerHTML = pc.changes.length ? '<h3>What Copilot changed</h3><ul class="changes">' + pc.changes.map(c => '<li>' + esc(c) + '</li>').join('') + '</ul>' : '';
  $('clOut').hidden = false;
}

function setTab(t){
  state.tab = t;
  $('tabEx').setAttribute('aria-selected', t === 'ex'); $('tabCl').setAttribute('aria-selected', t === 'cl');
  if (state.q) { $('paneEx').hidden = t !== 'ex'; $('paneCl').hidden = t !== 'cl'; }
}
/* ---------- whole model ---------- */
function codeHash(s){ let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
function mPickable(i){ return !!(i.q && i.q.steps.length); }
function mPicked(i){ const p = state.mPick[i.name]; return mPickable(i) && (typeof p === 'boolean' ? p : i.type !== 'function'); }
function mDoneFor(i){
  const d = state.mDone[i.name];
  return d && d.h === codeHash(i.code) ? d : null;
}
function mStatus(i){
  const d = mDoneFor(i) || { summary: '', steps: {} };
  const missing = i.q ? i.q.steps.filter(s => !d.steps[lc(s.name)]).map(s => s.name) : [];
  const needSummary = !d.summary;
  const complete = !missing.length && !needSummary;
  const gaveUp = !complete && (state.mAsked[i.name] || 0) >= 2;
  return { d, missing, needSummary, complete, gaveUp, started: !!(d.summary || Object.keys(d.steps).length) };
}
function mBatchList(){
  if (!state.m) return [];
  const byName = new Map(state.m.items.map(i => [i.name, i]));
  const queue = state.m.items.filter(i => mPicked(i)).filter(i => { const s = mStatus(i); return (!s.complete && !s.gaveUp) || bNeeds(i); });
  const max = batchMax(state.mBatch), lim = promptLimit(), out = [];
  for (const i of queue) {
    const s = mStatus(i), done = s.complete || s.gaveUp;
    const b = { name: i.name, type: i.type, code: i.code, q: i.q, steps: done ? [] : s.missing, summary: !done && s.needSummary, biz: bNeeds(i) ? bInfo(i, byName) : null };
    if (out.length && out.length >= max) break;
    if (out.length && modelExplainPrompt(out.concat(b), { audience: state.audience, title: state.bTitle }).length > lim) { out.cut = max; break; }
    out.push(b);
  }
  return out;
}
const FN_WHY = { model: 'Power BI says so', code: 'from its code', name: 'from its name' };
function renderModel(){
  const text = $('mInput').value;
  const ex = parseMExport(text);
  state.m = null;
  const sk = ex.skipped || [], one = sk.length === 1;
  const skipped = sk.length ? msg('info', 'Left out ' + (one ? 'a measures table' : sk.length + ' measures tables') + ': ' + sk.map(n => '<code>' + esc(n) + '</code>').join(', ') + '. ' + (one ? 'It only holds measures, so its query has' : 'They only hold measures, so their queries have') + ' nothing to explain.') : '';
  $('mMsg').innerHTML = (ex.error ? msg('err', esc(ex.error)) : '') + skipped;
  if (!ex.error && ex.queries.length) state.m = analyzeModel(ex.queries);
  const ok = !!state.m;
  $('mStep2').hidden = !ok; $('mCheck').hidden = !ok; $('mStep3').hidden = !ok; $('mStep4').hidden = !ok; $('mStep5').hidden = !ok;
  if (!ok) return;
  const m = state.m, it = m.items;
  const cnt = t => it.filter(i => i.type === t).length;
  const warns = m.findings.filter(f => f.level !== 'info').length + it.reduce((n, i) => n + i.checks.filter(c => c.level === 'warn').length, 0);
  $('mStats').innerHTML = '<span class="stat"><b>' + cnt('table') + '</b> loaded tables</span><span class="stat"><b>' + cnt('query') + '</b> not loaded</span>'
    + (cnt('function') ? '<span class="stat"><b>' + cnt('function') + '</b> function' + (cnt('function') > 1 ? 's' : '') + '</span>' : '')
    + (cnt('parameter') ? '<span class="stat"><b>' + cnt('parameter') + '</b> parameter' + (cnt('parameter') > 1 ? 's' : '') + '</span>' : '')
    + '<span class="stat' + (warns ? ' limited' : '') + '"><b>' + warns + '</b> to fix</span>';
  const lvl = f => f.level === 'err' ? 'err' : f.level === 'warn' ? 'warn' : 'replace';
  const lbl = f => f.level === 'err' ? 'Error' : f.level === 'warn' ? 'Fix' : 'Consider';
  $('mFindings').innerHTML = m.findings.length
    ? '<h3>Across the model</h3><ul class="flist">' + m.findings.map(f => '<li><span class="pill ' + lvl(f) + '">' + lbl(f) + '</span><div><b>' + esc(f.title) + '</b><p>' + esc(f.detail) + '</p></div></li>').join('') + '</ul>'
    : msg('ok', 'No model-wide findings: no repeated hard-coded sources and no unused queries.');
  const fns = it.filter(i => i.type === 'function').length;
  $('mFnNote').innerHTML = fns ? '<p class="note">' + (fns === 1 ? '1 function is' : fns + ' functions are') + ' left out of the explanations automatically. Tick one to include it.</p>' : '';
  $('mBody').innerHTML = it.map((i, k) => {
    const w = i.checks.filter(c => c.level === 'warn').length, n = i.checks.length - w;
    const find = i.error ? '<span class="pill err">Can&rsquo;t read</span>' : (w ? '<span class="pill warn">' + w + ' to fix</span> ' : '') + (n ? '<span class="pill replace">' + n + ' to consider</span>' : '') + (!w && !n && i.q ? '<span class="muted">&ndash;</span>' : '');
    const st = mPickable(i) ? mStatus(i) : null;
    return '<tr data-k="' + k + '"><td class="ck">' + (mPickable(i) ? '<input type="checkbox" data-act="pick" aria-label="Explain ' + esc(i.name) + '"' + (mPicked(i) ? ' checked' : '') + '>' : '') + '</td>'
      + '<td class="nm">' + esc(i.name) + (st && st.complete ? ' <span class="mdesc">commented</span>' : '') + '</td><td class="fmt">' + TYPE_LABEL[i.type] + (i.fnWhy ? '<span class="why">' + FN_WHY[i.fnWhy] + '</span>' : '') + '</td>'
      + '<td class="num">' + (i.q ? i.q.steps.length : '<span class="muted">&ndash;</span>') + '</td>'
      + '<td class="uses">' + (i.deps.length ? i.deps.map(esc).join(', ') : '<span class="muted">&ndash;</span>') + '</td>'
      + '<td class="uses">' + (i.usedBy.length ? i.usedBy.map(esc).join(', ') : '<span class="muted">&ndash;</span>') + '</td>'
      + '<td>' + find + '</td>'
      + '<td class="act">' + (i.type !== 'parameter' ? '<button type="button" class="btn" data-act="open">Open</button>' : '') + '</td></tr>';
  }).join('');
  renderMQueue(); renderMResults(); renderBiz();
}
function renderMQueue(){
  if (!state.m) return;
  const picked = state.m.items.filter(mPicked);
  const done = picked.filter(i => mStatus(i).complete).length;
  const pct = picked.length ? Math.round(done / picked.length * 100) : 0;
  $('mProgress').innerHTML = '<div class="cov-head"><span class="cov-num">' + done + ' of ' + picked.length + '</span><span class="cov-label">ticked queries fully commented</span></div><div class="cov-bar"><span style="width:' + pct + '%"></span></div>';
  const batch = mBatchList();
  state.mLastBatch = batch.filter(b => b.steps.length || b.summary).map(b => b.name);
  state.mLastBiz = batch.filter(b => b.biz).map(b => b.name);
  const gaveUp = picked.filter(i => mStatus(i).gaveUp);
  const notes = [];
  if (gaveUp.length) notes.push(msg('warn', 'Copilot was asked twice and still left steps without a comment in ' + gaveUp.map(i => '<code>' + esc(i.name) + '</code>').join(', ') + '. They&rsquo;re out of the queue; use <b>Ask again</b> in Step 4 to retry.'));
  if (!batch.length) {
    state.out.mPrompt = '';
    $('mPromptBox').hidden = true;
    notes.push(picked.length ? msg('ok', 'Every ticked query has comments. Copy them from Step 4.') : msg('info', 'Tick at least one query in Step 2.'));
  } else {
    state.out.mPrompt = modelExplainPrompt(batch, { audience: state.audience, title: state.bTitle, fileReply: state.size === 'all' });
    $('mPromptBox').hidden = false;
    $('mPromptTitle').textContent = 'Prompt for ' + (batch.length > 6 ? batch.length + ' queries' : batch.map(b => b.name).join(', ')) + (state.mLastBiz.length ? ' (with the business explanation)' : '');
    $('mPromptView').textContent = state.out.mPrompt;
    $('mCount').textContent = state.out.mPrompt.length.toLocaleString() + ' characters';
    if (state.out.mPrompt.length > LONG_PROMPT) notes.push(msg(batch.length > 1 ? 'info' : 'warn', (batch.length > 1 ? 'This is a long prompt. If it&rsquo;s too long to paste, select <b>Download file</b> and attach it in Copilot.' : 'This query alone makes a long prompt.') + ' If Copilot stops early, paste what it wrote; what&rsquo;s missing comes back in the next prompt.'));
  }
  if (batch.cut) notes.push(msg('info', 'This prompt has ' + batch.length + ' ' + (batch.cut === Infinity ? 'queries' : 'of the ' + batch.cut + ' queries per prompt you chose') + ', to stay under about ' + promptLimit().toLocaleString() + ' characters. The rest come in the next prompts' + (state.size === 'std' ? ', or choose a larger prompt size' : '') + '.'));
  $('mSizeMsg').innerHTML = state.size === 'all' ? msg('info', '<b>One prompt for everything:</b> select <b>Download file</b> under the prompt, attach the file in a new Copilot chat, and ask for the reply as a file. Then select <b>Open a reply file</b> in Step 4. Copilot may still stop partway; what it leaves out comes back as a smaller prompt.')
    : state.size === 'large' ? msg('info', 'Large prompts are usually too long to paste: select <b>Download file</b> under the prompt and attach it in Copilot.') : '';
  $('mQueueMsg').innerHTML = notes.join('');
}
function addMReply(text){
  const r = parseModelExplain(text);
  if (r.error) { $('mReplyMsg').innerHTML = msg('err', esc(r.error)); return false; }
  const byName = new Map(state.m.items.map(i => [lc(i.name), i]));
  const lone = state.mLastBatch.length === 1 ? state.mLastBatch[0] : '';
  const unknownQ = new Set(); let added = 0; const touched = new Set();
  const slot = i => { let d = mDoneFor(i); if (!d) { d = { h: codeHash(i.code), summary: '', steps: {} }; state.mDone[i.name] = d; } return d; };
  const find = q => byName.get(lc(q || lone));
  r.summaries.forEach(s => { const i = find(s.query); if (!i || !i.q) { unknownQ.add(s.query || '(no query name)'); return; } slot(i).summary = s.text; touched.add(i.name); });
  r.steps.forEach(s => {
    const i = find(s.query); if (!i || !i.q) { unknownQ.add(s.query || '(no query name)'); return; }
    const st = i.q.steps.find(x => lc(x.name) === lc(s.name)); if (!st || !s.comment) return;
    slot(i).steps[lc(st.name)] = { name: st.name, comment: s.comment, note: s.note }; added++; touched.add(i.name);
  });
  state.mLastBatch.forEach(n => { state.mAsked[n] = (state.mAsked[n] || 0) + 1; });
  const m = [];
  if (added || touched.size) m.push(msg('ok', 'Added ' + added + ' step comment' + (added === 1 ? '' : 's') + ' across ' + touched.size + ' quer' + (touched.size === 1 ? 'y' : 'ies') + '.'));
  else m.push(msg('warn', 'Nothing in this reply matched the queries in this model.'));
  if (unknownQ.size) m.push(msg('info', 'Skipped blocks for queries that aren&rsquo;t in this model: ' + [...unknownQ].map(n => '<code>' + esc(n) + '</code>').join(', ') + '.'));
  $('mReplyMsg').innerHTML = m.join('');
  return true;
}
function renderMResults(){
  if (!state.m) return;
  const list = state.m.items.filter(i => i.q && mStatus(i).started);
  $('mResults').hidden = !list.length;
  const all = [];
  $('mList').innerHTML = list.map(i => {
    const s = mStatus(i), k = state.m.items.indexOf(i);
    const ex = { summary: s.d.summary, steps: Object.values(s.d.steps) };
    const cc = commentedCode(i.code, i.q, ex, { notes: state.mNotes, summary: state.mSummary });
    state.out['mq' + k] = cc.code;
    all.push('// ===== ' + i.name + ' (' + TYPE_LABEL[i.type].toLowerCase() + ') =====\n' + cc.code.trim());
    const pill = s.complete ? '<span class="pill ok">All ' + cc.total + ' steps</span>'
      : s.gaveUp ? '<span class="pill warn">' + cc.matched + ' of ' + cc.total + ' steps</span>'
      : '<span class="pill replace">' + cc.matched + ' of ' + cc.total + ' steps' + (s.needSummary ? ', no summary yet' : '') + '</span>';
    return '<details class="extra mq" data-k="' + k + '"><summary><span class="mqn">' + esc(i.name) + '</span> ' + pill + '</summary><div class="extra-body">'
      + (s.d.summary ? '<p class="note"><b>Summary.</b> ' + esc(s.d.summary) + '</p>' : '')
      + (s.missing.length ? '<p class="note">No comment yet: ' + s.missing.map(n => '<code>' + esc(n) + '</code>').join(', ') + '</p>' : '')
      + '<div class="codebox"><div class="codebox-bar"><span class="t">Commented query</span><span class="r"><button type="button" class="linkbtn" data-act="again">Ask again</button><button type="button" class="btn" data-act="open">Open</button><button type="button" class="btn primary" data-copy="mq' + k + '">Copy query</button></span></div><pre class="tall">' + hlM(cc.code) + '</pre></div>'
      + '</div></details>';
  }).join('');
  state.out.mAll = all.join('\n\n');
  // TMDL script: only for queries read from TMDL, where the rest of each partition or expression is known
  const forScript = list.map(i => ({ item: i, code: state.out['mq' + state.m.items.indexOf(i)] }));
  const ok = forScript.filter(x => x.item.tmdl), left = forScript.filter(x => !x.item.tmdl);
  state.out.mTmdl = ok.length ? tmdlScript(ok) : '';
  $('mTmdlBox').hidden = !ok.length;
  if (ok.length) {
    $('mTmdlTitle').textContent = 'TMDL script (' + ok.length + ' quer' + (ok.length === 1 ? 'y' : 'ies') + ')';
    $('mTmdlView').textContent = state.out.mTmdl;
    $('mTmdlMsg').innerHTML = left.length ? msg('info', 'Not in the script: ' + left.map(x => '<code>' + esc(x.item.name) + '</code>').join(', ') + '. Paste those in the Advanced Editor.') : '';
  }
}
/* ---------- whole model: business-friendly document ---------- */
// the business document covers the tables ticked in Step 2 (a table with no steps can't be ticked, so it always counts)
function bTables(){ return state.m ? state.m.items.filter(i => i.type === 'table' && (!mPickable(i) || mPicked(i))) : []; }
function bDoneFor(i){ const d = state.bDone[i.name]; return d && d.h === codeHash(i.code) ? d : null; }
function bUses(i, byName){
  return i.deps.map(d => {
    const y = byName.get(d); if (!y) return d;
    if (y.type === 'parameter') return d + ' (a setting, now ' + paramDisplay(y) + ')';
    if (y.type === 'function') return d + ' (a reusable rule)';
    if (y.type === 'table') return d + ' (another table in the model)';
    const s = querySources(y, byName).map(x => x.label + (x.where ? ' on ' + x.where : '')).join('; ');
    return d + ' (not loaded' + (s ? '; reads ' + s : '') + ')';
  });
}
// with "the business explanation in the same prompt", Step 3's prompts also ask for it for each ticked table that still needs one
function bNeeds(i){ return state.mBoth && i.type === 'table' && mPickable(i) && mPicked(i) && !bDoneFor(i) && (state.bAsked[i.name] || 0) < 2; }
function bInfo(i, byName){ return { sources: tableSources(i, byName).map(s => s.label + (s.where ? ' (' + s.where + ')' : '') + (s.via ? ', through ' + s.via : '')), uses: bUses(i, byName) }; }
function bBatchList(){
  const byName = new Map(state.m.items.map(i => [i.name, i]));
  // tables Step 3's prompts cover (with the business explanation in the same prompt) aren't asked for here too
  const queue = bTables().filter(i => !bDoneFor(i) && (state.bAsked[i.name] || 0) < 2 && !(state.mBoth && mPickable(i)));
  const max = batchMax(state.bBatch), lim = promptLimit(), out = [];
  for (const i of queue) {
    const b = Object.assign({ name: i.name, code: i.code }, bInfo(i, byName));
    if (out.length && out.length >= max) break;
    if (out.length && businessPrompt(out.concat(b), { title: state.bTitle }).length > lim) { out.cut = max; break; }
    out.push(b);
  }
  return out;
}
function bDocBlocks(){
  const biz = {}, comments = state.bSteps ? {} : null;
  bTables().forEach(i => {
    const d = bDoneFor(i); if (d) biz[i.name] = d;
    if (comments && i.q) { const md = mDoneFor(i); if (md) comments[i.name] = i.q.steps.map(s => md.steps[lc(s.name)]).filter(Boolean); }
  });
  let date = ''; try { date = 'Written ' + new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) {}
  return businessDoc(state.m, { title: state.bTitle, date, biz, comments, behind: state.bBehind, only: bTables().length < state.m.items.filter(i => i.type === 'table').length ? bTables().map(i => i.name) : null });
}
function renderBiz(){
  if (!state.m) return;
  const all = bTables(), done = all.filter(bDoneFor);
  const pct = all.length ? Math.round(done.length / all.length * 100) : 0;
  $('bProgress').innerHTML = '<div class="cov-head"><span class="cov-num">' + done.length + ' of ' + all.length + '</span><span class="cov-label">ticked tables explained in plain words</span></div><div class="cov-bar"><span style="width:' + pct + '%"></span></div>';
  const batch = bBatchList();
  state.bLast = batch.map(b => b.name);
  const gaveUp = all.filter(i => !bDoneFor(i) && (state.bAsked[i.name] || 0) >= 2);
  const notes = [];
  if (gaveUp.length) notes.push(msg('warn', 'Copilot was asked twice and still didn&rsquo;t explain ' + gaveUp.map(i => '<code>' + esc(i.name) + '</code>').join(', ') + '. <button type="button" class="linkbtn" id="bRetry">Ask again</button>'));
  if (!batch.length) {
    state.out.bPrompt = ''; $('bPromptBox').hidden = true;
    const anyTable = state.m.items.some(i => i.type === 'table');
    const viaM = all.filter(i => !bDoneFor(i) && bNeeds(i)).length;
    notes.push(viaM ? msg('info', 'The prompts in Step 3 ask for the business explanation too (' + viaM + ' table' + (viaM === 1 ? '' : 's') + ' to go). Paste their replies in Step 4 and they fill this step.') : all.length && all.every(bDoneFor) ? msg('ok', 'Every ticked table has a plain-language explanation. Download the document below.') : all.length ? msg('info', 'Nothing left to ask Copilot here.') : anyTable ? msg('info', 'Tick at least one table in Step 2.') : msg('info', 'No loaded tables were found, so there is nothing to explain to report users.'));
  } else {
    state.out.bPrompt = businessPrompt(batch, { title: state.bTitle, fileReply: state.size === 'all' });
    $('bPromptBox').hidden = false;
    $('bPromptTitle').textContent = 'Prompt for ' + (batch.length > 6 ? batch.length + ' tables' : batch.map(b => b.name).join(', '));
    $('bPromptView').textContent = state.out.bPrompt;
    $('bCount').textContent = state.out.bPrompt.length.toLocaleString() + ' characters';
  }
  if (batch.cut) notes.push(msg('info', 'This prompt has ' + batch.length + ' ' + (batch.cut === Infinity ? 'tables' : 'of the ' + batch.cut + ' tables per prompt you chose') + ', to stay under about ' + promptLimit().toLocaleString() + ' characters. The rest come in the next prompts' + (state.size === 'std' ? ', or choose a larger prompt size' : '') + '.'));
  $('bQueueMsg').innerHTML = notes.join('');
  state.doc = bDocBlocks();
  $('bDocMsg').innerHTML = done.length < all.length ? msg('info', (done.length ? 'Tables without Copilot&rsquo;s explanation yet' : 'Until you add Copilot&rsquo;s replies, the tables') + ' are described from the code only. Add the replies above for a better read.') : '';
  if ($('bPreviewBox').open) $('bPreview').srcdoc = docHtml(state.doc);
}
function addBReply(text, asked){
  asked = asked || state.bLast;
  const r = parseBusiness(text);
  if (r.error) { $('bReplyMsg').innerHTML = msg('err', esc(r.error)); return false; }
  const byName = new Map(bTables().map(i => [lc(i.name), i]));
  const lone = asked.length === 1 ? asked[0] : '';
  const added = [], unknown = [];
  r.tables.forEach(t => {
    const i = byName.get(lc(t.table || lone));
    if (!i) { unknown.push(t.table || '(no table name)'); return; }
    state.bDone[i.name] = Object.assign({ h: codeHash(i.code) }, t); added.push(i.name);
  });
  asked.forEach(n => { state.bAsked[n] = (state.bAsked[n] || 0) + 1; });
  const m = [];
  m.push(added.length ? msg('ok', 'Added the explanation for ' + added.map(n => '<code>' + esc(n) + '</code>').join(', ') + '.') : msg('warn', 'Nothing in this reply matched the tables in this model.'));
  if (unknown.length) m.push(msg('info', 'Skipped blocks for tables that aren&rsquo;t in this model: ' + unknown.map(n => '<code>' + esc(n) + '</code>').join(', ') + '.'));
  $('bReplyMsg').innerHTML = m.join('');
  return true;
}
function docFileName(ext){
  const t = (state.bTitle.trim() || 'Data guide').replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
  return t + ' - how the data is prepared.' + ext;
}
function saveBlob(blob, name){
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/* ---------- whole model: read a PBIP folder ---------- */
const PBIP_SKIP = new Set(['.git', 'node_modules', '.pbi', '.vs', 'StaticResources', 'RegisteredResources']);
const pbipSkip = n => PBIP_SKIP.has(n) || /\.Report$/i.test(n);
const pbipWanted = n => /\.tmdl$/i.test(n) || /^model\.bim$/i.test(n);
async function pbipDecode(file){
  const buf = await file.arrayBuffer();
  let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { t = new TextDecoder('windows-1252').decode(buf); }
  return t.replace(/^﻿/, '');
}
async function pbipWalkHandle(dir, prefix, out){
  for await (const [name, h] of dir.entries()) {
    if (h.kind === 'directory') { if (!pbipSkip(name)) await pbipWalkHandle(h, prefix + '/' + name, out); }
    else if (pbipWanted(name)) out.push({ path: prefix + '/' + name, file: await h.getFile() });
  }
}
function pbipWalkEntry(entry, prefix, out){
  return new Promise(resolve => {
    if (entry.isFile) { if (pbipWanted(entry.name)) entry.file(f => { out.push({ path: prefix + '/' + entry.name, file: f }); resolve(); }, () => resolve()); else resolve(); return; }
    if (pbipSkip(entry.name)) { resolve(); return; }
    const reader = entry.createReader(); const all = [];
    const next = () => reader.readEntries(batch => { if (!batch.length) { Promise.all(all.map(e => pbipWalkEntry(e, prefix + '/' + entry.name, out))).then(resolve); return; } all.push(...batch); next(); }, () => resolve());
    next();
  });
}
async function loadPbip(root, list){
  $('pbipMsg').innerHTML = msg('info', 'Reading &ldquo;' + esc(root) + '&rdquo;&hellip;');
  const files = new Map();
  for (const { path, file } of list) {
    if (file.size > 60 * 1024 * 1024) continue;
    // drop the chosen folder's own name, so a chosen .SemanticModel folder reads like one inside a project
    let rel = path.replace(/^\/+/, '').split('/').slice(1).join('/');
    if (/^definition$/i.test(root)) rel = 'definition/' + rel;
    try { files.set(/\.(SemanticModel|Dataset)$/i.test(root) ? root + '/' + rel : rel, await pbipDecode(file)); } catch (e) {}
  }
  const models = readPbip(files).filter(x => x.queries.length || x.error);
  if (!models.length) {
    $('pbipMsg').innerHTML = msg('warn', 'No Power Query code was found in &ldquo;' + esc(root) + '&rdquo;. Choose the folder of a report saved as a Power BI Project, or its <b>.SemanticModel</b> folder.');
    $('pbipPickWrap').hidden = true; state.pbip = null; return;
  }
  state.pbip = { root, models };
  $('pbipPick').innerHTML = models.map((x, k) => '<option value="' + k + '">' + esc(x.name) + '</option>').join('');
  $('pbipPickWrap').hidden = models.length < 2;
  usePbipModel(0);
}
function usePbipModel(k){
  const x = state.pbip.models[k]; if (!x) return;
  if (x.error) { $('pbipMsg').innerHTML = msg('err', esc(x.error)); return; }
  dropExample();
  $('mInput').value = queriesToExport(x.queries);
  if (!state.bTitle.trim()) { state.bTitle = x.name; $('bTitle').value = x.name; }
  try { localStorage.removeItem(PREFIX + 'blank'); } catch (e) {}
  $('mReplyMsg').innerHTML = ''; $('bReplyMsg').innerHTML = '';
  const qs = x.queries.filter(q => !q.measuresTable), t = qs.filter(q => q.loaded).length;
  $('pbipMsg').innerHTML = msg('ok', 'Read ' + qs.length + ' quer' + (qs.length === 1 ? 'y' : 'ies') + ' from &ldquo;' + esc(x.name) + '&rdquo; (' + x.format + '): ' + t + ' loaded table' + (t === 1 ? '' : 's') + ' and ' + (qs.length - t) + ' other' + (qs.length - t === 1 ? '' : 's') + '.');
  renderModel(); persist();
}

function openInOne(i){
  leaveExample();
  $('qInput').value = i.code; $('qName').value = i.name;
  state.exReply = ''; state.clReply = ''; $('exAdd').value = '';
  syncControls(); setMode('one'); renderAll(); persist();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function setMode(m){
  state.mode = m;
  $('modeOneBtn').setAttribute('aria-selected', m === 'one'); $('modeModelBtn').setAttribute('aria-selected', m === 'model');
  $('modeOne').hidden = m !== 'one'; $('modeModel').hidden = m !== 'model';
}

function renderAll(){ renderQuery(); renderExplain(); renderClean(); }
function syncControls(){
  document.querySelectorAll('input[name=aud], input[name=maud]').forEach(r => { r.checked = r.value === state.audience; });
  document.querySelectorAll('#clOpts [data-opt]').forEach(c => { c.checked = !!state.opts[c.dataset.opt]; });
  $('exNotes').checked = state.exNotes; $('exSummary').checked = state.exSummary;
  $('mNotes').checked = state.mNotes; $('mSummary').checked = state.mSummary; $('mBatch').value = state.mBatch; $('mBoth').checked = state.mBoth;
  $('mSize').value = state.size; $('bSize').value = state.size;
  $('exReply').value = state.exReply; $('clReply').value = state.clReply;
  $('bBatch').value = state.bBatch; $('bTitle').value = state.bTitle; $('bBehind').checked = state.bBehind; $('bSteps').checked = state.bSteps;
}
function loadExample(){
  $('qInput').value = EX_QUERY; $('qName').value = EX_NAME;
  state.exReply = EX_EXPLAIN; state.clReply = EX_CLEAN;
  $('mInput').value = EX_MODEL_EXPORT;
  state.m = analyzeModel(parseMExport(EX_MODEL_EXPORT).queries);
  state.mLastBatch = ['Customers', 'Returns'];
  addMReply(EX_MODEL_REPLY); $('mReplyMsg').innerHTML = '';
  state.bTitle = EX_BIZ_TITLE; state.bLast = ['Customers', 'Returns', 'Sales'];
  addBReply(EX_BIZ_REPLY); state.bAsked = {}; $('bReplyMsg').innerHTML = '';
  setExample(true);
}
// Drop every sample value except the one the person just typed into
// the Query rows of the toolkit's model export (Kind, Table, Name, Type, Expression...), or null when it isn't one
function sharedQueries(text){
  const lines = (text || '').replace(/\r/g, '').split('\n'); let map = null; const out = [], seen = new Set();
  for (const line of lines) {
    if (!line.trim()) continue;
    const c = line.split('\t');
    if (!map) { const h = c.map(x => lc(mUnquoteCell(x.trim())).replace(/^.*\[|\]$/g, '')); if (h.includes('kind') && h.includes('table') && h.includes('expression')) { map = {}; h.forEach((k, j) => { map[k] = j; }); continue; } return null; }
    const g = k => map[k] === undefined ? '' : mUnquoteCell((c[map[k]] || '').trim());
    if (lc(g('kind')) !== 'query') continue;
    const name = g('name'), code = g('expression').split(NL_MARK).join('\n'), table = g('table');
    if (!name || !code.trim() || seen.has(lc(name))) continue; seen.add(lc(name));
    out.push({ name, loaded: !!table, table, resultType: g('type') || (table ? 'Table' : ''), code, measuresTable: !!table && looksMeasuresTable(name, code) });
  }
  return map ? out : null;
}
function dropExample(keep){
  if (!state.example) return;
  const ex = { qInput: EX_QUERY, qName: EX_NAME }, v = keep ? SF_SUITE.ownText($(keep).value, ex[keep]) : '';
  if ($('qInput').value === EX_QUERY || keep === 'qInput') $('qInput').value = '';
  if ($('qName').value === EX_NAME || keep === 'qName') $('qName').value = '';
  if (keep) $(keep).value = v;
  if ($('mInput').value === EX_MODEL_EXPORT) $('mInput').value = '';
  Object.assign(state, { exReply: '', clReply: '', mDone: {}, mAsked: {}, mPick: {}, mLastBatch: [], mLastBiz: [], bDone: {}, bAsked: {}, bLast: [] });
  if (state.bTitle === EX_BIZ_TITLE) state.bTitle = '';
  $('mReplyMsg').innerHTML = ''; $('bReplyMsg').innerHTML = '';
  setExample(false); syncControls();
}
function resetAll(){
  Object.assign(state, { tab: 'ex', audience: 'mixed', opts: DEFAULT_OPTS(), exNotes: true, exSummary: true, exReply: '', clReply: '',
    mDone: {}, mAsked: {}, mPick: {}, mLastBatch: [], mLastBiz: [], mBatch: '3', mNotes: true, mSummary: true, mBoth: true, size: 'std',
    bDone: {}, bAsked: {}, bLast: [], bBatch: '3', bTitle: '', bBehind: true, bSteps: false, pbip: null });
  ['qInput', 'qName', 'exAdd', 'mInput', 'mReply', 'bReply'].forEach(id => { $(id).value = ''; });
  $('mReplyMsg').innerHTML = ''; $('bReplyMsg').innerHTML = ''; $('pbipMsg').innerHTML = ''; $('pbipPickWrap').hidden = true;
  setExample(false); syncControls(); setTab('ex'); renderAll(); renderModel();
}

function init(){
  $('mExportView').textContent = M_EXPORT_QUERY;
  state.out.mExport = M_EXPORT_QUERY;
  const saved = store.get('query'), savedModel = store.get('model');
  let st = null; try { st = JSON.parse(store.get('state') || 'null'); } catch (e) {}
  if ((saved && saved.trim()) || (savedModel && savedModel.trim())) {
    $('qInput').value = saved || ''; $('mInput').value = savedModel || '';
    if (st) {
      $('qName').value = st.name || '';
      ['tab', 'audience', 'exReply', 'clReply', 'mode', 'mBatch', 'bBatch', 'bTitle'].forEach(k => { if (typeof st[k] === 'string') state[k] = st[k]; });
      if (SIZES[st.size]) state.size = st.size;
      if (Array.isArray(st.mLastBiz)) state.mLastBiz = st.mLastBiz;
      ['mDone', 'mAsked', 'mPick', 'bDone', 'bAsked'].forEach(k => { if (st[k] && typeof st[k] === 'object') state[k] = st[k]; });
      if (Array.isArray(st.mLastBatch)) state.mLastBatch = st.mLastBatch;
      if (Array.isArray(st.bLast)) state.bLast = st.bLast;
      if (st.opts) state.opts = Object.assign(DEFAULT_OPTS(), st.opts);
      ['exNotes', 'exSummary', 'mNotes', 'mSummary', 'mBoth', 'bBehind', 'bSteps'].forEach(k => { if (typeof st[k] === 'boolean') state[k] = st[k]; });
    }
    // never carry the sample replies into real work
    if ((saved || '').trim() !== EX_QUERY) { if (state.exReply === EX_EXPLAIN) state.exReply = ''; if (state.clReply === EX_CLEAN) state.clReply = ''; }
    if (savedModel !== EX_MODEL_EXPORT) {
      EX_MODEL_QUERIES.forEach(x => { ['mDone', 'bDone'].forEach(k => { const d = state[k][x.name]; if (d && d.h === codeHash(x.code)) delete state[k][x.name]; }); });
      if (state.bTitle === EX_BIZ_TITLE) state.bTitle = '';
    }
  } else if (store.get('blank') !== '1') loadExample();
  syncControls(); setTab(state.tab); setMode(state.mode); renderAll(); renderModel();

  const unblank = () => { try { localStorage.removeItem(PREFIX + 'blank'); } catch (e) {} };
  $('qInput').addEventListener('input', () => {
    dropExample('qInput');
    if (state.exReply === EX_EXPLAIN) state.exReply = '';
    if (state.clReply === EX_CLEAN) state.clReply = '';
    syncControls(); unblank(); renderAll(); persist();
  });
  $('qName').addEventListener('input', () => {
    if (state.example) { dropExample('qName'); state.exReply = ''; state.clReply = ''; syncControls(); renderAll(); }
    renderExplain(); renderClean(); persist();
  });
  $('tabEx').addEventListener('click', () => { setTab('ex'); persist(); });
  $('tabCl').addEventListener('click', () => { setTab('cl'); persist(); });
  $('tabs').addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const t = state.tab === 'ex' ? 'cl' : 'ex'; setTab(t); $(t === 'ex' ? 'tabEx' : 'tabCl').focus(); persist();
  });
  $('modeOneBtn').addEventListener('click', () => { setMode('one'); persist(); });
  $('modeModelBtn').addEventListener('click', () => { setMode('model'); persist(); });
  document.querySelector('.modebar').addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const m = state.mode === 'one' ? 'model' : 'one'; setMode(m); $(m === 'one' ? 'modeOneBtn' : 'modeModelBtn').focus(); persist();
  });
  document.querySelectorAll('input[name=aud], input[name=maud]').forEach(r => r.addEventListener('change', () => { state.audience = r.value; leaveExample(); syncControls(); renderExplain(); renderMQueue(); persist(); }));
  document.querySelectorAll('#clOpts [data-opt]').forEach(c => c.addEventListener('change', () => { state.opts[c.dataset.opt] = c.checked; leaveExample(); renderClean(); persist(); }));
  $('exNotes').addEventListener('change', () => { state.exNotes = $('exNotes').checked; renderExplain(); persist(); });
  $('exSummary').addEventListener('change', () => { state.exSummary = $('exSummary').checked; renderExplain(); persist(); });
  $('exReply').addEventListener('input', () => { leaveExample(); state.exReply = $('exReply').value; renderExplain(); persist(); });
  $('clReply').addEventListener('input', () => { leaveExample(); state.clReply = $('clReply').value; renderClean(); persist(); });
  const addFollow = () => {
    const t = $('exAdd').value; if (!t.trim()) return;
    const p = parseExplain(t); if (p.error || !p.steps.length) { return; }
    leaveExample();
    state.exReply = state.exReply.replace(/\s+$/, '') + '\n\n' + t.trim();
    $('exReply').value = state.exReply; $('exAdd').value = '';
    renderExplain(); persist();
  };
  $('exAdd').addEventListener('paste', () => setTimeout(addFollow, 0));
  $('exAdd').addEventListener('change', addFollow);

  // whole model
  $('mInput').addEventListener('input', () => {
    // the toolkit's model export (with its Power Query rows) reads as this page's own list of queries
    const qs = sharedQueries($('mInput').value); if (qs && qs.length) $('mInput').value = queriesToExport(qs);
    dropExample(); unblank(); $('mReplyMsg').innerHTML = ''; renderModel(); persist();
  });
  // the model saved on the home page (or read from a PBIP folder in any tool) carries every query: one click uses it
  const savedQ = () => { const v = window.SF_SUITE && SF_SUITE.get ? SF_SUITE.get() : null; return v ? { v, qs: sharedQueries(v.text) || [] } : null; };
  const renderSavedQ = () => {
    const s = savedQ(), n = s ? s.qs.filter(q => !q.measuresTable).length : 0;
    $('savedQBox').hidden = !n;
    if (n) $('savedQNote').innerHTML = 'The model saved in the toolkit' + (s.v.name ? ' (<b>' + esc(s.v.name) + '</b>)' : '') + ' has ' + n + ' quer' + (n === 1 ? 'y' : 'ies') + ', so you don&rsquo;t need to export them again.';
  };
  $('useSavedQ').addEventListener('click', () => {
    const s = savedQ(); if (!s || !s.qs.length) return;
    dropExample(); unblank(); $('mInput').value = queriesToExport(s.qs);
    if (!state.bTitle.trim() && s.v.name) { state.bTitle = s.v.name; $('bTitle').value = s.v.name; }
    $('mReplyMsg').innerHTML = ''; $('bReplyMsg').innerHTML = '';
    $('pbipMsg').innerHTML = msg('ok', 'Using the ' + s.qs.filter(q => !q.measuresTable).length + ' queries from your saved model.');
    renderModel(); persist();
  });
  setTimeout(renderSavedQ, 0); window.addEventListener('storage', renderSavedQ); window.addEventListener('sfpbi-cleared', renderSavedQ);
  $('mBody').addEventListener('change', e => {
    const cb = e.target.closest('[data-act=pick]'); if (!cb) return;
    const i = state.m.items[+cb.closest('tr').dataset.k];
    leaveExample(); state.mPick[i.name] = cb.checked; renderMQueue(); renderBiz(); persist();
  });
  const itemFrom = el => state.m.items[+el.closest('[data-k]').dataset.k];
  $('mBody').addEventListener('click', e => { const b = e.target.closest('[data-act=open]'); if (b) openInOne(itemFrom(b)); });
  $('mList').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const i = itemFrom(b);
    if (b.dataset.act === 'open') openInOne(i);
    if (b.dataset.act === 'again') { leaveExample(); delete state.mDone[i.name]; state.mAsked[i.name] = 0; state.mPick[i.name] = true; renderModel(); persist(); }
  });
  const pickAll = on => { leaveExample(); state.m.items.filter(i => mPickable(i) && i.type !== 'function').forEach(i => { state.mPick[i.name] = on; }); renderModel(); persist(); };
  $('mAllOn').addEventListener('click', () => pickAll(true));
  $('mAllOff').addEventListener('click', () => pickAll(false));
  $('mBatch').addEventListener('change', () => { state.mBatch = $('mBatch').value; renderMQueue(); persist(); });
  $('mBoth').addEventListener('change', () => { state.mBoth = $('mBoth').checked; renderMQueue(); renderBiz(); persist(); });
  ['mSize', 'bSize'].forEach(id => $(id).addEventListener('change', () => { state.size = $(id).value; syncControls(); renderMQueue(); renderBiz(); persist(); }));
  $('mNotes').addEventListener('change', () => { state.mNotes = $('mNotes').checked; renderMResults(); persist(); });
  $('mSummary').addEventListener('change', () => { state.mSummary = $('mSummary').checked; renderMResults(); persist(); });
  // Step 4 and Step 5 replies can go in either box (or all in one paste): each kind of block goes to its own step
  const addReplies = (t, own) => {
    const hasM = !parseModelExplain(t).error, hasB = !parseBusiness(t).error;
    const m = own === 'm' ? hasM || !hasB : hasM, bz = own === 'b' ? hasB || !hasM : hasB;
    let ok = false;
    if (m) ok = addMReply(t) || ok;
    if (bz) ok = addBReply(t, own === 'm' && state.mLastBiz.length ? state.mLastBiz : null) || ok;
    else if (own === 'm' && m && state.mLastBiz.length) state.mLastBiz.forEach(n => { state.bAsked[n] = (state.bAsked[n] || 0) + 1; });
    const note = own === 'm' ? (bz ? 'The table explanations in it were added to Step 5.' : '') : (m ? 'The step comments in it were added to Step 4.' : '');
    const box = own === 'm' ? $('mReplyMsg') : $('bReplyMsg');
    if (own === 'm' && !m) box.innerHTML = msg('info', 'This reply is the business explanation, so it was added in Step 5.');
    else if (own === 'b' && !bz) box.innerHTML = msg('info', 'This reply has step comments, so they were added in Step 4.');
    else if (note) box.innerHTML += msg('info', note);
    return ok;
  };
  const submitM = () => {
    const t = $('mReply').value; if (!t.trim() || !state.m) return;
    leaveExample();
    if (addReplies(t, 'm')) $('mReply').value = '';
    renderModel(); persist();
  };
  $('mAdd').addEventListener('click', submitM);
  $('mReply').addEventListener('paste', () => setTimeout(submitM, 0));
  $('mReply').addEventListener('change', submitM);


  // business document
  $('bTitle').addEventListener('input', () => { leaveExample(); state.bTitle = $('bTitle').value; renderBiz(); persist(); });
  $('bBatch').addEventListener('change', () => { state.bBatch = $('bBatch').value; renderBiz(); persist(); });
  $('bBehind').addEventListener('change', () => { state.bBehind = $('bBehind').checked; renderBiz(); persist(); });
  $('bSteps').addEventListener('change', () => { state.bSteps = $('bSteps').checked; renderBiz(); persist(); });
  const submitB = () => {
    const t = $('bReply').value; if (!t.trim() || !state.m) return;
    leaveExample();
    if (addReplies(t, 'b')) $('bReply').value = '';
    renderModel(); persist();
  };
  $('bAdd').addEventListener('click', submitB);
  $('bReply').addEventListener('paste', () => setTimeout(submitB, 0));
  $('bReply').addEventListener('change', submitB);
  $('bQueueMsg').addEventListener('click', e => { if (e.target.id !== 'bRetry') return; leaveExample(); bTables().forEach(i => { if (!bDoneFor(i)) state.bAsked[i.name] = 0; }); renderBiz(); persist(); });
  $('bPreviewBox').addEventListener('toggle', () => { if ($('bPreviewBox').open && state.doc) $('bPreview').srcdoc = docHtml(state.doc); });
  $('bDocx').addEventListener('click', () => { if (state.doc) saveBlob(docxBlob(state.doc), docFileName('docx')); });
  $('bHtml').addEventListener('click', () => { if (state.doc) saveBlob(new Blob([docHtml(state.doc)], { type: 'text/html;charset=utf-8' }), docFileName('html')); });

  // PBIP folder
  $('pickPbip').addEventListener('click', async () => {
    if (window.showDirectoryPicker) {
      let dir; try { dir = await window.showDirectoryPicker({ id: 'sf-pq-explainer', mode: 'read' }); } catch (e) { if (e && e.name === 'AbortError') return; $('pbipInput').click(); return; }
      const list = []; try { await pbipWalkHandle(dir, dir.name, list); await loadPbip(dir.name, list); } catch (e) { $('pbipMsg').innerHTML = msg('err', 'The folder couldn&rsquo;t be read: ' + esc(e.message || e)); }
    } else $('pbipInput').click();
  });
  $('pbipInput').addEventListener('change', async e => {
    const fl = [...e.target.files]; if (!fl.length) return;
    const root = (fl[0].webkitRelativePath || fl[0].name).split('/')[0];
    const list = fl.filter(f => pbipWanted(f.name) && !(f.webkitRelativePath || '').split('/').slice(0, -1).some(pbipSkip)).map(f => ({ path: f.webkitRelativePath || (root + '/' + f.name), file: f }));
    try { await loadPbip(root, list); } catch (err) { $('pbipMsg').innerHTML = msg('err', 'The folder couldn&rsquo;t be read: ' + esc(err.message || err)); }
    e.target.value = '';
  });
  const drop = $('pbipDrop');
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, () => drop.classList.remove('over')));
  drop.addEventListener('drop', async e => {
    e.preventDefault();
    const item = [...(e.dataTransfer.items || [])].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).find(Boolean);
    if (!item || !item.isDirectory) { $('pbipMsg').innerHTML = msg('warn', 'Drop the project <b>folder</b>, not a file inside it.'); return; }
    const list = []; await pbipWalkEntry(item, '', list);
    try { await loadPbip(item.name, list); } catch (err) { $('pbipMsg').innerHTML = msg('err', 'The folder couldn&rsquo;t be read: ' + esc(err.message || err)); }
  });
  $('pbipPick').addEventListener('change', () => usePbipModel(+$('pbipPick').value));

  $('clearAll').addEventListener('click', () => { resetAll(); try { localStorage.setItem(PREFIX + 'blank', '1'); } catch (e) {} persist(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const v = state.out[b.dataset.copy]; if (v) copyText(v, b);
  });
}
init();

/* ---------- Clear entries ---------- */
(function(){
  const btn = $('clearEntries'), box = $('clearConfirm'), done = $('clearDone');
  const show = on => { box.hidden = !on; btn.setAttribute('aria-expanded', on); if (on) { done.hidden = true; $('clearNo').focus(); } };
  btn.addEventListener('click', () => show(box.hidden));
  $('clearNo').addEventListener('click', () => { show(false); btn.focus(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) { show(false); btn.focus(); } });
  $('clearYes').addEventListener('click', () => {
    try { Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    resetAll();
    try { localStorage.setItem(PREFIX + 'blank', '1'); } catch (e) {}
    persist();
    show(false); done.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => { done.hidden = true; }, 6000);
  });
})();
