const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(require('path').join(__dirname, '..', 'static', 'index.html'), 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(x => x[1]);
const duplicates = ids.filter((x,i) => ids.indexOf(x)!==i);
if (duplicates.length) throw new Error('Duplicate IDs: '+duplicates.join(', '));
for (const id of ['source','analyze','findingsPanel','vaguePanel','briefPanel','checklistPanel','questionsPanel','exportPanel']) {
  if (!ids.includes(id)) throw new Error('Missing required UI element: '+id);
}
if (html.indexOf('id="providerConsent"') > html.indexOf('id="resultPanel"')) throw new Error('Provider privacy acknowledgement must be visible before optional AI actions.');
if (!html.includes('--cream:#f4eedf') || !html.includes('--yellow:#ffc72c') || !html.includes('--blue:#303bd5') || !html.includes('PROMPT') || !html.includes('BRIDGE')) throw new Error('PDF-inspired PromptBridge visual identity is incomplete.');
for (const id of ['topic','request','outputTypes','tone','audience','language','length','promptPreview','refinePrompt','generate','provider','apiKey','model','qualityPanel','semanticAnalyze','workspacePanel','requirementsEditor','clarificationEditor','acceptanceEditor','semanticFindings','saveWorkspace','exportWorkspace','importWorkspace','importWorkspaceFile','providerConsent']) if (!ids.includes(id)) throw new Error('Missing PromptBridge MVP control: '+id);
const caddy = fs.readFileSync(require('path').join(__dirname, '..', 'Caddyfile'), 'utf8');
if (/basic_auth/i.test(caddy)) throw new Error('Judge-facing Caddy configuration must not require login.');
const appJs = fs.readFileSync(require('path').join(__dirname, '..', 'static', 'app.js'), 'utf8');
new vm.Script(appJs);
if (!html.includes('data-type="website"') || !html.includes('WEBSITE / APP')) throw new Error('Dedicated Website / App mode is missing.');
if (!appJs.includes('REVIEWED PROJECT WORKSPACE') || !appJs.includes('providerConsent') || !html.includes('external provider')) throw new Error('PromptBridge workspace injection or privacy consent is missing.');
if (!appJs.includes('The portal must require login for every user.') || !appJs.includes('The portal must not require login for any user.')) throw new Error('Sample project must demonstrate a real contradictory requirement pair.');
if (!appJs.includes('Import this project') || !appJs.includes('promptbridge.workspace.v4_6')) throw new Error('Project JSON import or versioned workspace persistence is missing.');
if (!appJs.includes('IMPLEMENTATION CONTRACT') || !html.includes('qualityPanel') || !appJs.includes('/api/analyze-semantic') || !appJs.includes('promptbridge.workspace.v4')) throw new Error('Round 3 prompt engineering layer is incomplete.');
// Semantic analysis must always restore all analysis controls after completion/error.
const semanticStart = appJs.indexOf('async function semanticAnalyze()');
const semanticEnd = appJs.indexOf('\nasync function callModel', semanticStart);
const semanticCode = appJs.slice(semanticStart, semanticEnd);
if (!appJs.includes('function setSemanticBusy(busy)') || !semanticCode.includes('setSemanticBusy(true);') || !semanticCode.includes('setSemanticBusy(false);')) {
  throw new Error('Semantic analysis must disable controls while running and restore them in finally.');
}
if (!semanticCode.includes('finally {') || !semanticCode.includes('analysisInFlight = false;')) {
  throw new Error('Semantic analysis cleanup must run from finally.');
}
console.log('Semantic-analysis control recovery regression checks passed.');

console.log('UI checks passed: unique IDs, required workflow panels, preserved theme, valid JavaScript.');

// Regression: source changes must not inherit the built-in sample audience.
const buildStart = appJs.indexOf('function buildPrompt()');
const buildEnd = appJs.indexOf('\nfunction ', buildStart + 1);
const buildCode = appJs.slice(buildStart, buildEnd);
const fields = {topic:'Portal',source:'Build a portal for second-year CSE students.',request:'Write a brief',audience:'',tone:'Professional',language:'English',length:'Medium detail'};
const ctx = { $: id => ({value:fields[id] || ''}), selectedType:'custom', typeNames:{custom:'Custom task'}, getBriefEdits:()=>({}), report:null };
vm.createContext(ctx); vm.runInContext(buildCode,ctx);
let prompt = vm.runInContext('buildPrompt()',ctx);
if (!prompt.includes('second-year CSE students') || prompt.includes('First-year students and faculty coordinators')) throw new Error('Sample audience leaked into new source');
fields.audience='Project reviewers';
prompt=vm.runInContext('buildPrompt()',ctx);
if (!prompt.includes('Audience: Project reviewers')) throw new Error('Explicit audience override lost');
if (!appJs.includes('if (!promptIsCurrent()) return;')) throw new Error('Stale prompt guard missing');
console.log('Audience regression checks passed.');
