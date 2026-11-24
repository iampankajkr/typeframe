import test from 'node:test';
import assert from 'node:assert/strict';
import {stat,readFile} from 'node:fs/promises';
import {fonts,systems,getFont,roles,weightFor,faceFor} from '../src/engine.js';
import {renderPreview} from '../src/previews.js';
import {zipFiles} from '../src/zip.js';
import {defaultConfig} from '../src/engine.js';
import {createHash} from 'node:crypto';
test('packaged WOFF2 hashes verify distributed bytes separately from upstream TTF provenance',async()=>{
 for(const f of fonts)for(const face of f.faces){
  assert.match(face.upstreamTtfSha256||'',/^[a-f0-9]{64}$/);
  const actual=createHash('sha256').update(await readFile('public/'+face.file)).digest('hex');
  assert.equal(face.woff2Sha256,actual,face.file);
 }
});
test('22 families and 12 systems have verified licensed packaged files',async()=>{assert.equal(fonts.length,22);assert.equal(systems.length,12);for(const f of fonts){assert.equal(f.license,'OFL-1.1');assert.match(f.source,/github.com\/google\/fonts\/tree\/[a-f0-9]{40}/);assert.match(await readFile('public/'+f.licenseFile,'utf8'),/SIL OPEN FONT LICENSE/);for(const face of f.faces){assert.ok((await stat('public/'+face.file)).size>1000);assert.ok(face.upstreamTtfSha256.length===64)}}});
test('systems use shipped weights and known fonts',()=>{for(const s of systems)for(const role of roles){const font=getFont(s.roles[role]);assert.ok(font);assert.ok(font.languages.includes('en'));const w=weightFor(font.id,role==='heading'?600:role==='numbers'?500:400),face=faceFor(font.id,w);assert.ok(face.weights[0]<=w&&w<=face.weights[1])}});
test('both specimens escape hostile sample copy and include stress cases',()=>{for(const template of ['trading','marketing']){const html=renderPreview({...defaultConfig(),template,headingCopy:'<img src=x onerror=alert(1)>',bodyCopy:'<script>alert(1)</script>'});assert.ok(!html.includes('<img src=x'));assert.ok(!html.includes('<script>'));assert.match(html,/&lt;img/);assert.match(html,/₹1,11,111\.00/);assert.match(html,/−0\.08%/);assert.match(html,/1 \/ l \/ I/);assert.match(html,/Long-term international/)}});
test('font kit zip has correct archive directory and named content',async()=>{const b=new Uint8Array(await zipFiles([['typeframe.css','hello'],['licenses/OFL.txt','license']]).arrayBuffer());const v=new DataView(b.buffer);assert.equal(v.getUint32(0,true),0x04034b50);assert.equal(v.getUint32(b.length-22,true),0x06054b50);assert.equal(v.getUint16(b.length-12,true),2);assert.ok(new TextDecoder().decode(b).includes('typeframe.css'))});
