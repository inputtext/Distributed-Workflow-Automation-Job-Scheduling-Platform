export function validateWorkflow(value){
 const fail=message=>{throw Object.assign(new Error(message),{status:400})};
 if(!value||typeof value!=='object'||Array.isArray(value))fail('Expected workflow object');
 const {name,nodes,edges}=value;
 if(typeof name!=='string'||!name.trim()||name.trim().length>200)fail('Name must contain 1–200 characters');
 if(!Array.isArray(nodes)||!nodes.length||nodes.length>500||!Array.isArray(edges)||edges.length>5000)fail('Expected 1–500 tasks and at most 5000 edges');
 const ids=new Set(), degree=new Map(), outgoing=new Map(), edgeIds=new Set(), pairs=new Set();
 for(const n of nodes){
  if(!n||typeof n.id!=='string'||!n.id||ids.has(n.id)||!Number.isFinite(n.position?.x)||!Number.isFinite(n.position?.y))fail('Invalid or duplicate task');
  if(!['Log Message','HTTP Request','Delay','Conditional','Simulated Computation'].includes(n.data?.kind)||typeof n.data.label!=='string')fail('Invalid task type or label');
  try{if(typeof n.data.config!=='string')throw Error();JSON.parse(n.data.config)}catch{fail('Task configuration must be valid JSON')}
  ids.add(n.id);degree.set(n.id,0);outgoing.set(n.id,[]);
 }
 for(const e of edges){
  if(!e||typeof e.id!=='string'||!e.id||edgeIds.has(e.id)||!ids.has(e.source)||!ids.has(e.target)||e.source===e.target)fail('Invalid dependency');
  const pair=JSON.stringify([e.source,e.target]);if(pairs.has(pair))fail('Duplicate dependency');pairs.add(pair);edgeIds.add(e.id);
  degree.set(e.target,degree.get(e.target)+1);outgoing.get(e.source).push(e.target);
 }
 const q=[...ids].filter(id=>degree.get(id)===0);for(let i=0;i<q.length;i++)for(const target of outgoing.get(q[i])){degree.set(target,degree.get(target)-1);if(degree.get(target)===0)q.push(target)}
 if(q.length!==ids.size)fail('Circular dependency detected');
 return {name:name.trim(),nodes,edges};
}
