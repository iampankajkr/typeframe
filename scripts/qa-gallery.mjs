import {readyFontAPI} from './font-qa.mjs';
import {createRequire} from 'node:module';import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';
const {JSDOM}=createRequire('/tmp/typeframe-qa/package.json')('jsdom');
const {window}=new JSDOM(await readFile('src/index.html','utf8'),{url:'https://typeframe.test/'});
for(const k of ['window','document','HTMLElement','Event','MouseEvent','location'])globalThis[k]=window[k];
Object.defineProperty(globalThis,'navigator',{value:window.navigator,configurable:true});document.fonts={load:async()=>[{}]};readyFontAPI(window);Object.defineProperty(navigator,'locks',{value:{request:async(name,fn)=>fn()}});const settle=()=>new Promise(r=>setTimeout(r,0));
for(const d of document.querySelectorAll('dialog')){d.showModal=()=>d.setAttribute('open','');d.close=()=>{d.removeAttribute('open');d.dispatchEvent(new Event('close'))}}
const $=id=>document.getElementById(id);
await import('../src/app.js');
assert.equal($('gallery-view').hidden,false);assert.equal($('editor-view').hidden,true);assert.equal(document.querySelectorAll('[data-preset]').length,6);assert.equal($('advanced-settings').open,false);
document.querySelector('[data-preset="chapter"]').click();assert.equal($('gallery-view').hidden,true);assert.equal($('editor-view').hidden,false);assert.equal($('heading-font').dataset.font,'newsreader');assert.ok($('primary-preview').querySelector('.marketing'));
$('back-button').click();document.querySelector('[data-collection="trading"]').click();assert.equal(document.querySelectorAll('[data-preset]').length,6);document.querySelector('[data-preset="terminal"]').click();assert.equal($('heading-font').dataset.font,'ibmplexsans');assert.ok($('primary-preview').querySelector('.trading'));
$('back-button').click();document.querySelector('[data-collection="saved"]').click();assert.match($('gallery-grid').textContent,/Save a pairing/);
console.log('PASS: gallery goals, exact preset editor, Back and empty custom collection.');
// Actual replacement, pin, undo and named records.
document.querySelector('[data-collection="marketing"]').click();document.querySelector('[data-preset="chapter"]').click();
$('body-font').click();assert.equal($('font-dialog').open,true);assert.equal(document.activeElement.id,'font-search');
const beforeHeading=$('heading-font').dataset.font,beforeNumbers=$('role-numbers').value;
$('font-search').value='No Such Font';$('font-search').dispatchEvent(new Event('input',{bubbles:true}));assert.equal(document.querySelectorAll('[data-font-choice]').length,0);assert.match($('font-menu-status').textContent,/No fonts/);assert.equal($('body-font').dataset.font,'dmsans');
$('font-search').value='Public Sans';$('font-search').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-font-choice="publicsans"]').click();assert.equal($('font-dialog').open,false);assert.equal($('body-font').dataset.font,'publicsans');assert.equal($('heading-font').dataset.font,beforeHeading);assert.equal($('role-numbers').value,beforeNumbers);assert.equal(document.activeElement.id,'body-font');
$('body-font').click();$('pin-font').click();assert.equal($('pin-font').getAttribute('aria-pressed'),'true');document.querySelector('#font-dialog [data-close]').click();assert.ok($('body-font').classList.contains('pinned'));$('undo-button').click();assert.equal($('body-font').classList.contains('pinned'),false);
$('save-button').click();$('pairing-name').value='<img> My pairing';$('save-form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await settle();assert.equal($('save-dialog').open,false);let records=JSON.parse(window.localStorage.getItem('typeframe-pairings-v2')).items;assert.equal(records.length,1);assert.equal(records[0].name,'<img> My pairing');
$('back-button').click();document.querySelector('[data-collection="saved"]').click();assert.equal($('gallery-grid').querySelector('img'),null);assert.ok($('gallery-grid').textContent.includes('<img> My pairing'));document.querySelector('[data-saved]').click();
$('save-button').click();assert.equal($('confirm-save').textContent,'Save changes');$('pairing-name').value='Updated';$('save-form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await settle();assert.equal(JSON.parse(window.localStorage.getItem('typeframe-pairings-v2')).items.length,1);
$('save-button').click();$('pairing-name').value='Copy';$('save-as-new').click();await settle();assert.equal(JSON.parse(window.localStorage.getItem('typeframe-pairings-v2')).items.length,2);
$('save-button').click();$('pairing-name').value='Updated';$('save-as-new').click();await settle();assert.match($('save-status').textContent,/already/);document.querySelector('#save-dialog [data-close]').click();
console.log('PASS: single-role live replacement, search, pins/Undo, named update/copy, escaped names and duplicates.');
// A working draft must not overwrite a remote edit, even after refreshing My pairings.
records=JSON.parse(window.localStorage.getItem('typeframe-pairings-v2')).items;
const copy=records.find(r=>r.name==='Copy'),newer={...copy,name:'Newer from another tab',config:{...copy.config,bodySize:20}};
window.localStorage.setItem('typeframe-pairings-v2',JSON.stringify({version:2,items:records.map(r=>r.id===copy.id?newer:r)}));
$('body-size').value=21;$('body-size').dispatchEvent(new Event('input',{bubbles:true}));
$('back-button').click();document.querySelector('[data-collection="saved"]').click();assert.match($('gallery-grid').textContent,/Newer from another tab/);$('resume-button').click();
const protectedBytes=window.localStorage.getItem('typeframe-pairings-v2');$('save-button').click();$('save-form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await settle();assert.equal($('save-dialog').open,true);assert.match($('save-status').textContent,/another tab/);assert.equal(window.localStorage.getItem('typeframe-pairings-v2'),protectedBytes);assert.equal($('body-size').value,'21');
$('pairing-name').value='Recovered draft';$('save-as-new').click();await settle();assert.equal($('save-dialog').open,false);records=JSON.parse(window.localStorage.getItem('typeframe-pairings-v2')).items;assert.equal(records.length,3);assert.equal(records.find(r=>r.id===copy.id).name,newer.name);assert.equal(records.find(r=>r.name==='Recovered draft').config.bodySize,21);
console.log('PASS: actual save conflict keeps draft and newer bytes; refresh and Save as new recovery preserve all records.');
// Cold/slow/failing face and generation checks run in qa-font-loading.mjs.
const pairBefore=[$('heading-font').dataset.font,$('body-font').dataset.font],numbersBefore=$('role-numbers').value;
$('shuffle-button').click();assert.notDeepEqual([$('heading-font').dataset.font,$('body-font').dataset.font],pairBefore);assert.equal($('role-numbers').value,numbersBefore);$('undo-button').click();assert.deepEqual([$('heading-font').dataset.font,$('body-font').dataset.font],pairBefore);
for(const role of ['heading','body']){$(role+'-font').click();if($('pin-font').getAttribute('aria-pressed')!=='true')$('pin-font').click();document.querySelector('#font-dialog [data-close]').click()}
assert.equal($('shuffle-button').disabled,true);assert.match($('shuffle-note').textContent,/Unpin/);$('unpin-fonts').click();assert.equal($('shuffle-button').disabled,false);
console.log('PASS: Shuffle changes pair only; Undo and all-pinned recovery work through actual controls.');
const cssBefore=(()=>{$('export-button').click();const v=$('export-code').textContent;document.querySelector('#export-dialog [data-close]').click();return v})(),pairAtEntry=[$('heading-font').dataset.font,$('body-font').dataset.font];
$('canvas-scroll').scrollTop=137;$('compare-button').focus();$('compare-button').click();assert.equal($('comparison-view').hidden,false);assert.equal($('editor-view').hidden,true);
assert.equal($('compare-left').options.length,12);assert.ok($('compare-right').options.length>=3);
const rightSaved=[...$('compare-right').options].find(o=>JSON.parse(o.value).kind==='saved');$('compare-right').value=rightSaved.value;$('compare-right').dispatchEvent(new Event('change',{bubbles:true}));
assert.equal($('compare-left-preview').querySelector('.copy-heading').textContent,$('compare-right-preview').querySelector('.copy-heading').textContent);
$('expand-comparison').click();assert.equal($('comparison-view').classList.contains('expanded'),true);$('close-comparison').click();assert.equal($('editor-view').hidden,false);assert.equal(document.activeElement.id,'compare-button');assert.equal($('canvas-scroll').scrollTop,137);assert.deepEqual([$('heading-font').dataset.font,$('body-font').dataset.font],pairAtEntry);
$('export-button').click();assert.equal($('export-code').textContent,cssBefore);document.querySelector('#export-dialog [data-close]').click();
console.log('PASS: independent preset/custom comparison, identical content, expansion and exact editor/export restoration.');
process.exit(0);
