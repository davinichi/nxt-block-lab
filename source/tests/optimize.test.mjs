import test from 'node:test';import assert from 'node:assert/strict';
import {specializePorts} from '../dist/nxt-optimize.js';
const set=(name,value)=>({type:'set',name,value});
const dispatch={type:'if',runtimePorts:true,branches:[1,2,4].map(p=>({condition:{op:'eq',left:{var:'port'},right:p},body:[{type:'motorRun',ports:p,speed:20}]})),otherwise:[{type:'end'}]};
test('proven port selects one motor without mutating the original IR',()=>{const original={main:[set('port',2),dispatch]},snapshot=JSON.stringify(original),p=specializePorts(original);assert.equal(p.main[1].ports,2);assert.equal(JSON.stringify(original),snapshot);});
test('different port assignments in unknown branches retain runtime dispatch',()=>{const p=specializePorts({main:[{type:'if',branches:[{condition:{sensor:{kind:'touch',port:1}},body:[set('port',1)]}],otherwise:[set('port',4)]},dispatch]});assert.equal(p.main[1].type,'if');});
test('loop carried port change never specializes using initial port',()=>{const p=specializePorts({main:[set('port',1),{type:'repeat',count:2,body:[dispatch,set('port',4)]},dispatch]});assert.equal(p.main[1].body[0].type,'if');assert.equal(p.main[2].type,'if');});
test('explicit setup inside loop can specialize following movement safely',()=>{const p=specializePorts({main:[{type:'repeat',count:2,body:[set('port',2),dispatch]}]});assert.equal(p.main[0].body[1].ports,2);});
