import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

test('static distribution retains the complete application license',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'typeframe-build-test-'));
 try{
  const license=await readFile(new URL('../LICENSE',import.meta.url),'utf8');
  await mkdir(join(directory,'src'));await mkdir(join(directory,'public'));
  await writeFile(join(directory,'src/index.html'),'<title>Typeframe</title>');
  await writeFile(join(directory,'LICENSE'),license);
  execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/build.mjs',import.meta.url))],{cwd:directory});
  assert.equal(await readFile(join(directory,'dist/LICENSE'),'utf8'),license);
 }finally{await rm(directory,{recursive:true,force:true})}
});
