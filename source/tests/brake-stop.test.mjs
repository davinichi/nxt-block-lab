import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from './extras-vm.mjs';
import {NXTConnection} from '../dist/nxt-connection.js';
// Firmware IDLE always selects COAST. A brake needs MOTORON|BRAKE,
// zero power, RUNNING, regulation disabled (NXC OffEx contract).
for(const ratio of [-100,100,-50,50])for(const mode of ['brake','coast'])test(`turn finish uses effective ${mode}, ratio ${ratio}`,()=>{
 const r=run([{type:'stopMode',ports:6,mode},{type:'motorSync',action:'angle',ports:6,speed:50,degrees:180,turnRatio:ratio,speedRegulated:true},{type:'wait',seconds:1}]);
 for(const port of [1,2]){const stops=r.events.filter(e=>e.port===port&&!e.run&&e.tick>0&&e.tick<r.tick-900);assert(stops.length);const last=stops.at(-1);assert.equal(last.braked,mode==='brake');assert.equal(last.runState,mode==='brake'?32:0);assert.equal(last.speed,0);assert.equal(last.reg,0);}
 assert.equal(r.halted,'FINCLUMP');
});
test('speed change does not restart a braked motor',()=>{
 const r=run([{type:'motorTimed',ports:2,speed:30,seconds:.1},{type:'motorSpeedSet',ports:2,speed:60},{type:'wait',seconds:1}]);assert.equal(r.motors[1].distance,30);assert(!r.events.some(e=>e.speed===60));
});
test('direct stop sends braking state on all three ports',async()=>{
 const c=new NXTConnection(),calls=[];c.command=async(op,args=[])=>{calls.push([op,args]);return [];};await c.stop();assert.equal(calls[0][0],1);assert.deepEqual(calls.slice(1),[0,1,2].map(p=>[4,[p,0,3,0,0,32,0,0,0,0]]));
});
