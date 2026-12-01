import assert from'node:assert/strict';import{didLocal}from'./did-local.mjs';
const env={DID_API_KEY:'test-placeholder-not-real'},origin='http://localhost:4173',original=globalThis.fetch;let count=0;
const req=(path,body,from=origin)=>new Request(origin+'/api/adult-test/avatar/'+path,{method:body?'POST':'GET',headers:{Origin:from,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
try{
assert.equal((await didLocal(req('status'),env,false)).status,404);count++;
assert.equal((await didLocal(req('create',{text:'Сәлем'},'https://other.example'),env,true)).status,403);count++;
assert.equal((await didLocal(req('status'),{},true)).status,503);count++;
let createCalls=0;globalThis.fetch=async(url)=>{if(url.endsWith('/talks'))createCalls++;return new Response(JSON.stringify({remaining:0,total:0}))};
const zero=await didLocal(req('create',{text:'Сәлем'}),env,true);assert.equal(zero.status,402);assert.equal(createCalls,0);assert.match((await zero.json()).error,/кредиті: 0/);count++;
let script;globalThis.fetch=async(url,opt)=>{if(url.endsWith('/credits'))return Response.json({remaining:5});if(url.endsWith('/talks')){script=JSON.parse(opt.body);return Response.json({id:'remote-test'})}return Response.json({status:'done',result_url:'https://result.d-id.com/test.mp4'})};
const made=await didLocal(req('create',{text:'Сәлем',voice:'male',slow:true}),env,true);assert.equal(made.status,200);const job=await made.json();assert.equal(script.script.provider.voice_id,'kk-KZ-DauletNeural');assert.equal(script.script.input,'Сәлем');assert.ok(!JSON.stringify(job).includes(env.DID_API_KEY));count++;
const result=await didLocal(req('poll?id='+job.id),env,true);assert.equal((await result.json()).status,'done');count++;
globalThis.fetch=async()=>Response.json({status:'done',result_url:'https://attacker.example/file'});assert.equal((await didLocal(req('poll?id='+job.id),env,true)).status,503);count++;
assert.equal((await didLocal(req('poll?id=unknown'),env,true)).status,404);count++;
assert.equal((await didLocal(req('create',{text:'x'.repeat(301)}),env,true)).status,400);count++;
globalThis.fetch=async()=>Response.json({error:'private detail'},{status:401});const bad=await didLocal(req('status'),env,true);assert.equal(bad.status,503);assert.doesNotMatch(JSON.stringify(await bad.json()),/private detail|test-placeholder/);count++;
console.log(count+' D-ID checks passed (mock provider; no charged generation)');
}finally{globalThis.fetch=original}
