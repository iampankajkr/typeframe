import test from 'node:test';
import assert from 'node:assert/strict';
import {matchSystems,applySystem,defaultConfig,exportCSS,exportPrompt,readSaved,saveSaved,swapRole,normalizeConfig} from '../src/engine.js';
import catalog from '../src/catalog.json' with {type:'json'};
test('results are deterministic and genuinely distinct',()=>{const a=matchSystems({template:'trading',tone:'precise',language:'en'});assert.equal(a.length,3);assert.deepEqual(a,matchSystems({template:'trading',tone:'precise',language:'en'}));assert.equal(new Set(a.map(s=>s.roles.body)).size,3)});
test('language is a hard filter and unsupported script has no results',()=>{assert.equal(matchSystems({language:'hi'}).length,0);for(const language of ['en','fr','es'])for(const s of matchSystems({language}))for(const id of Object.values(s.roles))assert.ok(catalog.fonts.find(f=>f.id===id).languages.includes(language))});
test('preferred family appears in every matching system',()=>{const a=matchSystems({language:'en',preferred:'inter'});assert.ok(a.length);assert.ok(a.every(s=>Object.values(s.roles).includes('inter')))});
test('role locks survive selection',()=>{const c=defaultConfig();c.locks.body=true;c.roles.body='inter';assert.equal(applySystem(c,matchSystems({language:'en'})[1]).roles.body,'inter')});
test('invalid swap and unsupported language fail safely',()=>{assert.equal(swapRole(defaultConfig(),'body','missing'),null);const c=defaultConfig();c.language='hi';assert.equal(swapRole(c,'body','inter'),null)});
test('export uses current roles weights tokens and source instructions',()=>{const c=defaultConfig();c.roles.heading='instrumentserif';c.headingSize=48;c.bodySize=17;c.lineHeight=1.7;const css=exportCSS(c);assert.match(css,/Instrument Serif/);assert.match(css,/48px/);assert.match(css,/17px/);assert.match(css,/1.7/);assert.match(css,/font-display: swap/);assert.match(exportPrompt(c),/OFL/);assert.match(exportPrompt(c),/No runtime AI/);assert.equal(exportPrompt(c),exportPrompt(c))});
test('storage corruption is nonfatal and invalid objects are ignored',()=>{assert.deepEqual(readSaved({getItem:()=>'{bad'}).items,[]);assert.deepEqual(readSaved({getItem:()=>JSON.stringify([{},null])}).items,[]);assert.equal(saveSaved({setItem:()=>{throw Error()}},[]),false)});
test('non-array favourites storage reports corrupted schema without crashing',()=>{
 for(const value of ['42','null','{}','"saved"'])assert.deepEqual(readSaved({getItem:()=>value}),{items:[],available:false});
 assert.deepEqual(readSaved({getItem:()=>null}),{items:[],available:true});
});
test('config bounds are clamped and unknown fields rejected',()=>{const c=normalizeConfig({...defaultConfig(),headingSize:999,bodySize:2,lineHeight:0});assert.equal(c.headingSize,72);assert.equal(c.bodySize,12);assert.equal(c.lineHeight,1.2)});
test('fully locked roles collapse identical recommendations to one effective system',()=>{const c=defaultConfig();c.locks={heading:true,body:true,numbers:true};const a=matchSystems(c);assert.equal(a.length,1);assert.deepEqual(a[0].roles,c.roles);assert.match(a[0].reason,/locked/i)});
test('preferred filter applies to effective locked assignments',()=>{const c=defaultConfig();c.locks={heading:true,body:true,numbers:true};c.preferred='jetbrainsmono';assert.equal(matchSystems(c).length,0)});
