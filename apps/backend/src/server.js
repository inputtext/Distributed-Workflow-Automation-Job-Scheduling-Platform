import {fileURLToPath} from 'node:url';
import {createEngine,startWorker} from './engine.js';
import express from 'express';
import {createRemoteJWKSet,jwtVerify} from 'jose';
import {createClient} from '@supabase/supabase-js';
import {validateWorkflow} from './validation.js';
const url=process.env.SUPABASE_URL||process.env.VITE_SUPABASE_URL;
const key=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const issuer=process.env.CLERK_ISSUER||'https://trusted-redfish-5996.clerk.accounts.dev';
const origins=(process.env.FRONTEND_ORIGINS||process.env.RENDER_EXTERNAL_URL||'http://localhost:5173,http://127.0.0.1:5173').split(',').map(x=>x.trim());
if(!url||!key)throw Error('Configure Supabase URL and publishable key');
const jwks=createRemoteJWKSet(new URL('/.well-known/jwks.json',issuer));
const engine=process.env.REDIS_URL?createEngine():null;
const app=express();app.disable('x-powered-by');
app.use(express.json({limit:'2mb'}));
app.get('/api/health',(_req,res)=>res.json({status:'ok',execution:engine?'configured':'offline'}));
app.use('/api',async(req,res,next)=>{
 const token=/^Bearer (\S+)$/.exec(req.get('authorization')||'')?.[1];
 if(!token)return res.status(401).json({message:'Sign in required'});
 try{
  const {payload}=await jwtVerify(token,jwks,{issuer,algorithms:['RS256'],requiredClaims:['sub','exp','iat','sid']});
  if(!origins.includes(payload.azp)||payload.role!=='authenticated'||typeof payload.sub!=='string')throw Error('Invalid session');
  req.owner=payload.sub;req.db=createClient(url,key,{accessToken:async()=>token});next();
 }catch{return res.status(401).json({message:'Invalid or expired session'})}
});
const fields='id,name,nodes,edges';
function result(res,r,status=200){if(r.error){if(r.error.code==='PGRST116')return res.status(404).json({message:'Workflow not found'});console.error('Database operation failed',r.error.code);return res.status(502).json({message:'Database operation failed'})}return res.status(status).json(r.data)}
app.get('/api/workflows',async(req,res)=>result(res,await req.db.from('workflows').select(fields).eq('owner_id',req.owner).order('created_at',{ascending:false})));
app.post('/api/workflows',async(req,res)=>result(res,await req.db.from('workflows').insert(validateWorkflow(req.body)).select(fields).single(),201));
app.post('/api/workflows/import',async(req,res)=>{
 if(!Array.isArray(req.body)||!req.body.length||req.body.length>100)return res.status(400).json({message:'Import requires 1–100 workflows'});
 return result(res,await req.db.from('workflows').insert(req.body.map(validateWorkflow)).select(fields),201);
});
app.param('id',(req,res,next,id)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)?next():res.status(400).json({message:'Invalid workflow ID'}));
app.get('/api/workflows/:id',async(req,res)=>result(res,await req.db.from('workflows').select(fields).eq('owner_id',req.owner).eq('id',req.params.id).single()));
app.put('/api/workflows/:id',async(req,res)=>result(res,await req.db.from('workflows').update(validateWorkflow(req.body)).eq('owner_id',req.owner).eq('id',req.params.id).select(fields).single()));
app.delete('/api/workflows/:id',async(req,res)=>result(res,await req.db.from('workflows').delete().eq('owner_id',req.owner).eq('id',req.params.id).select('id').single()));
app.post('/api/workflows/:id/run',async(req,res)=>{if(!engine)return res.status(503).json({message:'Redis not configured'});const r=await req.db.from('workflows').select(fields).eq('owner_id',req.owner).eq('id',req.params.id).single();if(r.error)return result(res,r);const workflow=validateWorkflow(r.data);if(workflow.nodes.some(n=>!['Log Message','Delay','Simulated Computation'].includes(n.data.kind)))return res.status(400).json({message:'HTTP and Conditional tasks are not executable yet'});const id=await engine.submit(req.owner,workflow);res.status(202).json({id,status:'waiting'})});
app.get('/api/executions',async(req,res)=>{if(!engine)return res.status(503).json({message:'Redis not configured'});res.json(await engine.list(req.owner))});
app.use('/api',(_req,res)=>res.status(404).json({message:'Route not found'}));
if(process.env.NODE_ENV==='production'){
 const dist=fileURLToPath(new URL('../../frontend/dist/',import.meta.url));
 app.use(express.static(dist));
 app.get('/{*path}',(_req,res)=>res.sendFile('index.html',{root:dist}));
}
app.use((_req,res)=>res.status(404).json({message:'Route not found'}));
app.use((err,_req,res,_next)=>{const status=[400,413].includes(err.status)?err.status:500;res.status(status).json({message:status===500?'Internal server error':status===413?'Request too large':err.type==='entity.parse.failed'?'Invalid JSON':err.message})});
if(process.env.RUN_WORKER==='true'&&!engine)throw Error('Configure REDIS_URL');
const embedded=process.env.RUN_WORKER==='true'?startWorker():null;
if(embedded){await embedded.worker.waitUntilReady();console.log('Flowstate worker ready')}
const server=app.listen(Number(process.env.PORT||3001),process.env.HOST||'127.0.0.1',()=>console.log('Flowstate API ready'));
for(const signal of ['SIGTERM','SIGINT'])process.once(signal,async()=>{
 server.close();
 try{if(embedded){await embedded.worker.close();await embedded.redis.quit()}if(engine){await engine.queue.close();await engine.redis.quit()}}finally{process.exit(0)}
});
