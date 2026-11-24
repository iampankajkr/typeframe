import {readyFontAPI} from './font-qa.mjs';
// Non-browser DOM integration QA. Requires jsdom installed separately in /tmp/typeframe-qa.
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {renderPreview} from '../src/previews.js';
import {defaultConfig} from '../src/engine.js';
const {JSDOM}=createRequire('/tmp/typeframe-qa/package.json')('jsdom');
const html=await readFile('src/index.html','utf8');
const dom=new JSDOM(html,{url:'https://typeframe.test/'});
const {window}=dom;
const stylesheet=window.document.createElement('style');stylesheet.textContent=(await readFile('src/styles.css','utf8'))+'\n'+(await readFile('src/specimen.css','utf8'));window.document.head.append(stylesheet);
for(const k of ['window','document','HTMLElement','Event','MouseEvent'])globalThis[k]=window[k];
Object.defineProperty(globalThis,'navigator',{value:window.navigator,configurable:true});
window.document.fonts={load:async()=>[{}]};readyFontAPI(window);
for(const d of window.document.querySelectorAll('dialog')){d.showModal=()=>d.setAttribute('open','');d.close=()=>d.removeAttribute('open')}
for(const template of ['trading','marketing']){const d=new JSDOM(renderPreview({...defaultConfig(),template}));const style=d.window.document.querySelector('article').getAttribute('style');assert.ok(style.includes('--spec-nw:500'),'style attribute must preserve all CSS variables');assert.ok(style.includes('--spec-hs:36px'),'heading scale must survive HTML parsing')}
await import('../src/app.js');
const el=id=>document.getElementById(id);

assert.equal(document.querySelectorAll('[data-preset]').length,6);
document.querySelector('[data-preset=chapter]').click();
for(const template of ['trading','marketing']){
 const fixture=document.createElement('div');fixture.innerHTML=renderPreview({...defaultConfig(),template,bodySize:20});document.body.append(fixture);
 assert.equal(fixture.querySelector('article').style.getPropertyValue('--spec-bs'),'20px');
 assert.equal(window.getComputedStyle(fixture.querySelector('.spec-description')).fontSize,'1em');fixture.remove();
}
el('heading-size').value=50;el('heading-size').dispatchEvent(new Event('input',{bubbles:true}));assert.match(el('primary-preview').querySelector('article').getAttribute('style'),/--spec-hs:50px/);
el('heading-copy').value='<img src=x onerror=alert(1)>';el('heading-copy').dispatchEvent(new Event('input',{bubbles:true}));assert.equal(el('primary-preview').querySelectorAll('img').length,0);assert.equal(el('primary-preview').querySelector('.copy-heading').textContent,'<img src=x onerror=alert(1)>');
el('language').value='fr';el('language').dispatchEvent(new Event('change',{bubbles:true}));assert.equal(el('primary-preview').querySelector('.copy-heading').lang,'fr');
el('export-button').click();assert.ok(el('export-dialog').open);assert.match(el('export-code').textContent,/--heading-size: 50px/);el('prompt-tab').click();assert.ok(el('export-code').textContent.includes('No runtime AI'));assert.ok(el('export-code').textContent.includes('<img src=x onerror=alert(1)>'));document.querySelector('#export-dialog [data-close]').click();assert.equal(el('export-dialog').open,false);
console.log('DOM integration passed: gallery, style parsing, both specimens, scales, hostile copy, language and exact export. Pixel/layout QA remains separate.');
process.exit(0);
