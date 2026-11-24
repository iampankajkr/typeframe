import test from 'node:test';
import assert from 'node:assert/strict';
import {canvasGeometry} from '../src/canvas.js';
test('fit scales the complete fixed desktop page without changing its layout width',()=>{
 const g=canvasGeometry({width:760,height:600,pageWidth:1120,pageHeight:1200,zoom:'fit'});
 assert.equal(g.scale,.5);assert.equal(g.width,560);assert.equal(g.height,600);
});
test('manual zoom retains logical width and permits scrolling beyond the stage',()=>{
 const g=canvasGeometry({width:300,height:500,pageWidth:1120,pageHeight:1200,zoom:'100'});
 assert.equal(g.scale,1);assert.equal(g.width,1120);
 assert.equal(canvasGeometry({width:0,height:0,pageWidth:390,pageHeight:900,zoom:'fit'}).scale>0,true);
});
