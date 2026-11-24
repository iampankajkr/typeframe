import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultConfig,roles,applySystem,systems} from '../src/engine.js';
import {cleanConfig,recommendations,startWithFont,changeSetting,alternatives,fontLabel,sameFonts} from '../src/workbench.js';

test('legacy preferred filters are cleared without losing actual saved assignments',()=>{
 const c={...defaultConfig(),preferred:'lora',roles:{heading:'manrope',body:'publicsans',numbers:'publicsans'},locks:{heading:true,body:false,numbers:false}};
 const result=cleanConfig(c);assert.equal(result.preferred,'');assert.deepEqual(result.roles,c.roles);assert.deepEqual(result.locks,c.locks);
 assert.deepEqual(recommendations(c),recommendations({...c,preferred:''}));
});
test('start with a font assigns and keeps the explicit role while respecting other kept roles',()=>{
 const c=defaultConfig();c.locks.numbers=true;c.roles.numbers='ibmplexmono';
 const result=startWithFont(c,'heading','manrope');assert.equal(result.roles.heading,'manrope');assert.equal(result.locks.heading,true);
 assert.equal(result.roles.numbers,'ibmplexmono');assert.equal(result.locks.numbers,true);
 for(const choice of recommendations(result)){const next=applySystem(result,choice);assert.equal(next.roles.heading,'manrope');assert.equal(next.roles.numbers,'ibmplexmono')}
});
test('invalid explicit font assignments preserve the current configuration',()=>{
 assert.equal(startWithFont(defaultConfig(),'heading','missing'),null);assert.equal(startWithFont(defaultConfig(),'unknown','inter'),null);
});
test('style and specimen changes rank suggestions without silently replacing fonts or copy',()=>{
 const c=startWithFont(defaultConfig(),'heading','lora');
 for(const [key,value] of [['tone','expressive'],['template','marketing'],['language','fr']]){
  const next=changeSetting(c,key,value);assert.deepEqual(next.roles,c.roles);assert.deepEqual(next.locks,c.locks);assert.equal(next.headingCopy,c.headingCopy);assert.equal(next.headingSize,c.headingSize);
 }
});
test('comparison candidates retain kept fonts and apply exactly the previewed roles',()=>{
 const c=startWithFont(defaultConfig(),'heading','manrope');
 for(const alternative of alternatives(c)){
  assert.equal(alternative.roles.heading,'manrope');assert.ok(!sameFonts(c,alternative));
  assert.deepEqual(applySystem(c,alternative).roles,alternative.roles);
 }
 c.locks={heading:true,body:true,numbers:true};assert.deepEqual(alternatives(c),[]);
});
test('font labels disclose actual role assignments rather than branded system names',()=>{
 const label=fontLabel({roles:{heading:'ibmplexsans',body:'ibmplexsans',numbers:'ibmplexmono'}});
 assert.match(label,/IBM Plex Sans/);assert.match(label,/Numbers: IBM Plex Mono/);assert.ok(!label.includes('Human / machine'));
});
test('comparison can find a curated Plex alternative regardless of current specimen filter',()=>{
 const c=changeSetting(startWithFont(defaultConfig(),'heading','manrope'),'template','marketing');
 const plex=alternatives(c).find(value=>value.roles.body==='ibmplexsans'&&value.roles.numbers==='ibmplexmono');
 assert.ok(plex);assert.equal(plex.roles.heading,'manrope');
});

// Gallery architecture uses separate immutable sources and session drafts.
import {createWorkbench,transition} from '../src/workbench.js';
import {presetConfig} from '../src/pairings.js';
test('gallery is initial and exact preset selection ignores another draft pins',()=>{let state=createWorkbench([]);assert.equal(state.view,'gallery');assert.equal(state.collection,'marketing');state=transition(state,{type:'open-preset',presetId:'chapter',draftId:'a'});assert.deepEqual(state.activeDraft.config.roles,presetConfig('chapter').roles);state=transition(state,{type:'edit-config',config:{...state.activeDraft.config,roles:{...state.activeDraft.config.roles,heading:'manrope'},locks:{heading:true,body:false,numbers:false}}});state=transition(state,{type:'show-gallery',goal:'trading'});state=transition(state,{type:'open-preset',presetId:'terminal',draftId:'b'});assert.deepEqual(state.activeDraft.config,presetConfig('terminal'));state=transition(state,{type:'resume-draft',draftId:'a'});assert.equal(state.activeDraft.config.roles.heading,'manrope');assert.equal(state.activeDraft.config.locks.heading,true);assert.equal(state.drafts.size,2)});
test('saved edits remain isolated until an explicit save action',()=>{const item={id:'saved',name:'My type',sourcePresetId:'chapter',goal:'marketing',config:presetConfig('chapter')};let state=transition(createWorkbench([item]),{type:'open-saved',savedId:'saved',draftId:'d'});state=transition(state,{type:'edit-config',config:{...state.activeDraft.config,bodySize:20}});assert.equal(item.config.bodySize,14);assert.equal(state.savedItems[0].config.bodySize,14);assert.equal(state.activeDraft.config.bodySize,20);assert.equal(state.activeDraft.dirty,true)});
import {nextShuffle,restartShuffle} from '../src/workbench.js';
test('shuffle is goal-aware repeatable and preserves non-pair settings',()=>{for(const goal of ['marketing','trading'])for(const language of ['en','fr','es']){let state=transition(createWorkbench([]),{type:'open-preset',presetId:goal==='marketing'?'chapter':'terminal',draftId:'d'});const d={...state.activeDraft,config:{...state.activeDraft.config,language,bodySize:20,lineHeight:1.8,headingCopy:'Custom'}};const history={buckets:{}};const a=nextShuffle(d,history),b=nextShuffle(d,history);assert.deepEqual(a,b);assert.equal(a.status,'changed');assert.ok(systems.some(p=>p.template===goal&&p.roles.heading===a.draft.config.roles.heading&&p.roles.body===a.draft.config.roles.body));for(const key of ['numbers'])assert.equal(a.draft.config.roles[key],d.config.roles[key]);for(const key of ['language','bodySize','lineHeight','headingCopy','template','density'])assert.equal(a.draft.config[key],d.config[key]);assert.equal(a.draft.dirty,true);assert.equal(a.draft.id,d.id)}});
test('effective pinned shuffle deduplicates avoids repeats and exposes exhaustion',()=>{let d=transition(createWorkbench([]),{type:'open-preset',presetId:'chapter',draftId:'d'}).activeDraft;d.config.locks.heading=true;const seen=new Set([d.config.roles.heading+'/'+d.config.roles.body]);let history={buckets:{}},last;for(let i=0;i<7;i++){const r=nextShuffle(d,history);last=r;if(r.status!=='changed')break;const key=r.draft.config.roles.heading+'/'+r.draft.config.roles.body;assert.equal(seen.has(key),false);seen.add(key);assert.equal(r.draft.config.roles.heading,'newsreader');d=r.draft;history=r.history}assert.equal(last.status,'exhausted');assert.equal(nextShuffle(d,restartShuffle(history)).status,'changed');d.config.locks.body=true;assert.equal(nextShuffle(d,history).status,'all-pinned')});
test('shuffle undo restores prior complete draft but keeps visits',()=>{let s=transition(createWorkbench([]),{type:'open-preset',presetId:'chapter',draftId:'d'});const before=structuredClone(s.activeDraft),r=nextShuffle(before,s.shuffleHistory);s=transition(s,{type:'shuffle-result',draft:r.draft,history:r.history});assert.notDeepEqual(s.activeDraft.config.roles,before.config.roles);s=transition(s,{type:'undo'});assert.deepEqual(s.activeDraft,before);assert.deepEqual(s.shuffleHistory,r.history)});
import {resolveComparison,comparisonLayout} from '../src/workbench.js';
import {exportCSS} from '../src/engine.js';
test('comparison resolves independent exact roles with shared content and restores editor',()=>{const record={id:'other',name:'Trading custom',sourcePresetId:'terminal',goal:'trading',config:{...presetConfig('terminal'),bodySize:20,headingSize:60}};let s=transition(createWorkbench([record]),{type:'open-preset',presetId:'chapter',draftId:'d'});s=transition(s,{type:'edit-config',config:{...s.activeDraft.config,headingCopy:'Bonjour',bodyCopy:'Texte français',language:'fr',roles:{...s.activeDraft.config.roles,heading:'manrope'},locks:{heading:true}}});const entry=structuredClone(s.activeDraft),css=exportCSS(entry.config);s=transition(s,{type:'open-compare',returnContext:{focusId:'compare-button',scrollTop:137,mobile:false}});s=transition(s,{type:'set-compare',side:'left',ref:{kind:'preset',id:'signal'}});s=transition(s,{type:'set-compare',side:'right',ref:{kind:'saved',id:'other'}});const r=resolveComparison(s);assert.deepEqual(r.left.roles,presetConfig('signal').roles);assert.deepEqual(r.right.roles,record.config.roles);assert.equal(r.left.headingCopy,r.right.headingCopy);assert.equal(r.left.headingCopy,'Bonjour');assert.equal(r.left.language,'fr');assert.equal(r.right.template,'marketing');assert.equal(r.right.bodySize,20);assert.equal(r.right.headingSize,60);assert.equal(record.config.template,'trading');const previous=s.comparison.right;s=transition(s,{type:'set-compare',side:'right',ref:{kind:'saved',id:'missing'}});assert.deepEqual(s.comparison.right,previous);s=transition(s,{type:'expand-compare',expanded:true});assert.equal(s.comparison.expanded,true);s=transition(s,{type:'close-compare'});assert.equal(s.view,'editor');assert.deepEqual(s.activeDraft,entry);assert.equal(exportCSS(s.activeDraft.config),css)});
test('comparison canvas geometry fits two genuine equal columns at 1280 and A/B on narrow',()=>{assert.deepEqual(comparisonLayout(1232,false),{width:604,sideBySide:true});assert.equal(comparisonLayout(342,false).sideBySide,false);assert.equal(comparisonLayout(1232,true).width,390)});

test('save completion targets its captured draft and preserves edits made while waiting',()=>{let s=transition(createWorkbench([]),{type:'open-preset',presetId:'chapter',draftId:'a'}),captured=structuredClone(s.activeDraft);s=transition(s,{type:'edit-config',config:{...captured.config,bodySize:20}});s=transition(s,{type:'saved',draftId:'a',items:[],savedId:'record',name:'Saved',savedConfig:captured.config});assert.equal(s.activeDraft.dirty,true);assert.equal(s.activeDraft.config.bodySize,20);s=transition(s,{type:'open-preset',presetId:'studio',draftId:'b'});s=transition(s,{type:'saved',draftId:'a',items:[],savedId:'record',name:'Saved',savedConfig:captured.config});assert.equal(s.activeDraft.id,'b');assert.equal(s.activeDraft.savedId,null);assert.equal(s.drafts.get('a').savedId,'record')});
