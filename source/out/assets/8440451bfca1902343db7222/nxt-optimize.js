// Specialize generated port dispatch only when preceding assignments prove the values.
// Unknown branches are joined conservatively; loop-written values are never assumed constant.
export function specializePorts(program){
 const unknown=Symbol('unknown');
 function value(x,env,depth=0){
  if(depth>60)return unknown;if(typeof x==='number')return Number.isFinite(x)?x:unknown;
  if(!x||typeof x!=='object')return unknown;if(x.var)return env.has(x.var)?env.get(x.var):unknown;
  if(!x.op)return unknown;const l=value(x.left,env,depth+1),r=value(x.right,env,depth+1);if(l===unknown||r===unknown)return unknown;
  const ops={add:()=>l+r,sub:()=>l-r,mul:()=>l*r,div:()=>r?l/r:NaN,eq:()=>+(l===r),neq:()=>+(l!==r),lt:()=>+(l<r),lte:()=>+(l<=r),gt:()=>+(l>r),gte:()=>+(l>=r),and:()=>+(!!l&&!!r),or:()=>+(!!l||!!r)};
  const result=ops[x.op]?.();return Number.isFinite(result)?Math.fround(result):unknown;
 }
 function writes(list,names=new Set(),depth=0){if(depth>30)throw Error('ブロックの入れ子が深すぎます。');for(const s of list??[]){if(s.type==='set')names.add(s.name);if(s.body)writes(s.body,names,depth+1);if(s.otherwise)writes(s.otherwise,names,depth+1);for(const b of s.branches??[])writes(b.body,names,depth+1);}return names;}
 function walk(list,env,depth=0){if(depth>30)throw Error('ブロックの入れ子が深すぎます。');const out=[];
  for(const s of list){
   if(s.type==='set'){const v=value(s.value,env);if(v===unknown)env.delete(s.name);else env.set(s.name,v);out.push(s);continue;}
   if(s.type==='if'){
    let selected=null,known=!!s.runtimePorts;
    if(known){for(const b of s.branches){const v=value(b.condition,env);if(v===unknown){known=false;break;}if(v){selected=b.body;break;}}}
    if(known){out.push(...walk(selected??s.otherwise??[],env,depth+1));continue;}
    const exits=[];const branches=s.branches.map(b=>{const e=new Map(env);const body=walk(b.body,e,depth+1);exits.push(e);return {...b,body};});
    const fallback=new Map(env),otherwise=walk(s.otherwise??[],fallback,depth+1);exits.push(fallback);
    env.clear();for(const [k,v] of exits[0])if(exits.every(e=>e.has(k)&&e.get(k)===v))env.set(k,v);
    out.push({...s,branches,otherwise});continue;
   }
   if(s.body){const changed=writes(s.body);for(const k of changed)env.delete(k);const body=walk(s.body,new Map(env),depth+1);for(const k of changed)env.delete(k);out.push({...s,body});continue;}
   out.push(s);
  }return out;
 }
 return {...program,main:walk(program.main,new Map())};
}
