// Local adult-only D-ID adapter. No secrets or generated videos are persisted.
const jobs=new Map();let creates=[];
const sample='Сәлем! Мен Қамқормын. Бірге асықпай үйренейік.';
const portrait='https://create-images-results.d-id.com/DefaultPresenters/Noelle_f/image.png';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
function key(raw){const k=String(raw||'').trim().replace(/^Basic\s+/i,'');return k.includes(':')?Buffer.from(k).toString('base64'):k}
export async function didLocal(req,env,enabled){
 if(!enabled)return json({error:'Бұл мүмкіндік тек ересектердің жергілікті сынағында қосылады.'},404);
 const url=new URL(req.url),path=url.pathname.split('/').at(-1);if(!env.DID_API_KEY)return json({error:'D-ID құпия кілті серверде оқылмады.'},503);
 if(req.method==='POST'&&req.headers.get('origin')!==url.origin)return json({error:'Сұрауға рұқсат жоқ.'},403);
 const call=async(route,options={})=>{const r=await fetch('https://api.d-id.com'+route,{...options,headers:{Authorization:'Basic '+key(env.DID_API_KEY),'Content-Type':'application/json'},signal:AbortSignal.timeout(25000)});let d;try{d=await r.json()}catch{throw Error('service')}if(!r.ok)throw Error(r.status===401?'auth':r.status===402?'credits':r.status===403?'access':r.status===429?'rate':'service');return d};
 try{
  for(const[id,j]of jobs)if(Date.now()-j.time>1800000)jobs.delete(id);
  if(path==='status'&&req.method==='GET'){const d=await call('/credits');return json({connected:true,remaining:Number(d.remaining)||0,total:Number(d.total)||0,voice:'kk-KZ-AigulNeural',kind:'Қысқа бейне сынағы'})}
  if(path==='create'&&req.method==='POST'){
   if(Number(req.headers.get('content-length'))>4000)return json({error:'Мәтін тым ұзақ.'},413);const raw=await req.text();if(raw.length>4000)return json({error:'Мәтін тым ұзақ.'},413);const b=JSON.parse(raw);const text=typeof b.text==='string'?b.text.trim():sample;if(!text||text.length>300)return json({error:'Сынақ мәтіні 1–300 таңба болуы керек.'},400);
   creates=creates.filter(t=>Date.now()-t<60000);if(creates.length>=3)return json({error:'Бір минутта ең көбі 3 бейне. Біраз күтіңіз.'},429);
   creates.push(Date.now());const credits=await call('/credits');if(!(Number(credits.remaining)>0))return json({error:'D-ID API кредиті: 0. Бейне жасалған жоқ. D-ID аккаунтындағы API тарифі мен кредитін тексеріңіз.'},402);
   const d=await call('/talks',{method:'POST',body:JSON.stringify({source_url:portrait,script:{type:'text',input:text,provider:{type:'microsoft',voice_id:b.voice==='male'?'kk-KZ-DauletNeural':'kk-KZ-AigulNeural',voice_config:{rate:b.slow?'0.8':'1'}}}})});
   if(!d.id)throw Error('service');if(jobs.size>=10)jobs.delete(jobs.keys().next().value);const id=crypto.randomUUID();jobs.set(id,{remote:d.id,time:Date.now(),result:null});return json({id,status:'created'})
  }
  const id=url.searchParams.get('id'),job=jobs.get(id);if(!job)return json({error:'Бұл сынақ табылмады немесе сессия аяқталған.'},404);
  if(path==='poll'&&req.method==='GET'){const d=await call('/talks/'+encodeURIComponent(job.remote));if(d.status==='done'){const result=new URL(d.result_url);if(result.protocol!=='https:'||!(result.hostname==='d-id.com'||result.hostname.endsWith('.d-id.com')))throw Error('service');job.result=result.href;return json({status:'done',video:'/api/adult-test/avatar/video?id='+encodeURIComponent(id)})}if(['error','rejected','failed'].includes(d.status))return json({error:'D-ID бейне жасай алмады. Қазақша дауыс пен тариф қолдауын тексеріңіз.'},502);return json({status:'processing'})}
  if(path==='video'&&req.method==='GET'&&job.result){const r=await fetch(job.result,{redirect:'error',signal:AbortSignal.timeout(30000)});if(!r.ok||Number(r.headers.get('content-length'))>30e6)throw Error('service');return new Response(r.body,{headers:{'Content-Type':'video/mp4','Cache-Control':'no-store'}})}
  return json({error:'Әрекет қолжетімсіз.'},405);
 }catch(e){const messages={auth:'D-ID кілті қабылданбады. Жаңа кілтті сақтап, серверді қайта іске қосыңыз.',credits:'D-ID API кредиті жеткіліксіз.',access:'Осы тарифте D-ID API қолжетімсіз немесе рұқсат жеткіліксіз.',rate:'D-ID сұрау шегі. Біраздан кейін қайта көріңіз.'};return json({error:messages[e.message]||'D-ID қызметімен байланыс орнамады. Қайта көріңіз.'},503)}
}
