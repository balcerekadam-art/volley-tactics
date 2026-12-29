const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
let output;
const ctx = {self:{postMessage: value => output=value}};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('ink-lab-002/recogniser-0022.js','utf8'),ctx);
const variants = [
 [[[.13,.25],[.13,.7]],[[.22,.25],[.43,.25],[.32,.42],[.43,.46],[.44,.58],[.38,.69],[.24,.7]],[[.42,.48],[.66,.48]],[[.54,.35],[.54,.63]]],
 [[[.11,.34],[.23,.22],[.2,.74]],[[.19,.25],[.36,.22],[.38,.33],[.27,.45],[.39,.49],[.43,.6],[.35,.72],[.24,.69]],[[.37,.48],[.6,.48]],[[.49,.34],[.48,.67]]],
 [[[.17,.23],[.17,.73]],[[.25,.25],[.42,.22],[.45,.32],[.36,.44],[.45,.51],[.48,.65],[.38,.75],[.24,.72]],[[.53,.39],[.53,.8]],[[.46,.57],[.66,.56]]]
];
for(const strokes of variants){
 for(const wrong of ['6+','9+']){
  ctx.strokes=strokes;
  const feature=vm.runInContext('Ink.feature(strokes)',ctx);
  const templates={['code:'+wrong]:[feature]};
  ctx.self.onmessage({data:{id:'test',job:1,strokes,templates,roster:['6','9','13']}});
  assert.equal(output.result.code,'13+');
  assert.equal(output.result.auto,false);
 }
}
for(const [code,grade] of [['1+S','+'],['10=S','='],['10-S','-'],['13-set','-'],['10A=s','=']]){
 const result=vm.runInContext('Ink.parse('+JSON.stringify(code)+')',ctx);
 assert.equal(result.skill,'A');
 assert.equal(result.grade,grade);
 assert.equal(result.poorSet,true);
}
assert.equal(vm.runInContext('Ink.parse("1S+").skill',ctx),'S');
assert.equal(vm.runInContext('Ink.parse("10R=S")',ctx),null);
