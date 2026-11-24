import {readyFontAPI} from './font-qa.mjs';
// Actual DOM/handler regressions. Rendering and mobile geometry need browser QA.
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {JSDOM}=createRequire('/tmp/typeframe-qa/package.json')('jsdom');
const dom=new JSDOM(await readFile('src/index.html','utf8'),{url:'https://typeframe.test/'});
const {window}=dom;
for(const key of ['window','document','HTMLElement','Event','MouseEvent'])globalThis[key]=window[key];
Object.defineProperty(globalThis,'navigator',{value:window.navigator,configurable:true});
window.document.fonts={load:async()=>[{}]};readyFontAPI(window);
for(const d of document.querySelectorAll('dialog')){d.showModal=()=>d.setAttribute('open','');d.close=()=>d.removeAttribute('open')}
const el=id=>document.getElementById(id),failures=[];
const check=(name,fn)=>{try{fn();console.log('PASS:',name)}catch(error){failures.push(name+': '+error.message)}};
await import('../src/app.js');
document.querySelector('[data-preset=chapter]').click();
check('ranges have explicit stable names and spoken values',()=>{
 for(const [id,label] of [['heading-size','Heading (desktop)'],['body-size','Body'],['line-height','Line height']]){
  assert.equal(el(id).labels.length,1,id);assert.equal(el(id).labels[0].textContent.trim(),label);
  assert.ok(el(id).getAttribute('aria-valuetext'),id+' value');
 }
 el('heading-size').value=50;el('heading-size').dispatchEvent(new Event('input',{bubbles:true}));
 assert.equal(el('heading-size').getAttribute('aria-valuetext'),'50 pixels');
});
check('symbol buttons retain descriptive names independent of hidden labels',()=>{
 for(const [id,name] of [['saved-button','My pairings'],['desktop-button','Desktop canvas'],['mobile-button','Mobile canvas']])assert.equal(el(id).getAttribute('aria-label'),name);
});
el('export-button').click();
check('export feedback is inside the active dialog live region',()=>{
 assert.equal(el('export-status')?.closest('dialog')?.id,'export-dialog');
 assert.equal(el('export-status').getAttribute('role'),'status');
});
Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{}},configurable:true});
el('copy-export').click();await new Promise(resolve=>setTimeout(resolve,0));
check('successful copy remains visible inside the modal',()=>{
 assert.match(el('export-status')?.textContent||'',/Copied/);assert.ok(el('export-dialog').hasAttribute('open'));
});
Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('blocked')}},configurable:true});
el('copy-export').click();await new Promise(resolve=>setTimeout(resolve,0));
check('clipboard failure gives visible modal recovery instructions',()=>{
 assert.match(el('export-status')?.textContent||'',/Clipboard access is unavailable/);
 assert.equal(window.getSelection().toString(),el('export-code').textContent);
});
globalThis.fetch=async()=>({ok:false});
el('download-kit').click();await new Promise(resolve=>setTimeout(resolve,0));
check('missing export asset gives modal feedback and restores retry',()=>{
 assert.match(el('export-status')?.textContent||'',/Could not assemble/);assert.equal(el('download-kit').disabled,false);
});
if(failures.length){console.error(failures.join('\n'));process.exit(1)}
console.log('Accessibility DOM regressions pass; browser names, pixels and reflow remain separate checks.');
process.exit(0);
