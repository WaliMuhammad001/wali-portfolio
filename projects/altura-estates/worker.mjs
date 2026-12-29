import config from './schedule.json' with { type: 'json' }
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const error=(message,code=400)=>json({message},code)
const localDay=(offset=0)=>new Date(Date.parse(new Date().toLocaleDateString('sv-SE',{timeZone:config.zone}))+offset*86400000).toISOString().slice(0,10)
const initial=config.restaurant?'Confirmed':'Requested'
async function api(req,env,path){
 const db=env.DB
 // The portable server supplies this object internally. Hosted Sites supplies a trusted identity header.
 const external=req.headers.get('oai-authenticated-user-id')
 const account=env.portable?env.account:external?{id:external,staff:true,name:'Portfolio owner',email:''}:null
 const scope=env.portable?'main':external
 const staff=!!account?.staff
 if(path==='/api/me')return json({account,portable:!!env.portable})
 if(!scope)return error('Please sign in.',401)
 const statement=(q,...args)=>db.prepare(q).bind(...args)
 async function catalog(){
 const rows=(await statement('SELECT item,price,description,available,version FROM catalog WHERE scope=?',scope).all()).results
 return config.items.map((base,item)=>({...base,available:1,version:0,item,...rows.find(v=>v.item===item)}))
 }
 if(path==='/api/catalog'&&req.method==='GET')return json(await catalog())
 if(!account)return error('Please sign in.',401)
 const customer=account.id
 if(path==='/api/schedule'&&req.method==='GET'){
 const params=new URL(req.url).searchParams
 const all=params.has('desk')
 const history=params.has('history')
 if(all&&!staff)return error('Staff access required.',403)
 const {results}=await statement('SELECT id,day,time,resource,guests,status,customer,contact,note,selection,log FROM appointments WHERE owner=? AND day>=? ORDER BY day,time,resource',scope,history?'0000-01-01':localDay()).all()
 return json(results.flatMap(({customer:who,...entry})=>all||who===customer||(!who&&!env.portable)?[entry]:history||entry.status==='Cancelled'?[]:[{day:entry.day,time:entry.time,resource:entry.resource,status:'Unavailable'}]))
 }
 if(req.method!=='POST'||req.headers.get('content-type')!=='application/json'||req.headers.get('x-schedule')!=='1')return error('Invalid request',403)
 const body=await req.json().catch(()=>null)
 if(!body)return error('Invalid data')
 if(path==='/api/catalog'){
 if(!staff)return error('Staff access required.',403)
 const {item,price,description,available,version}=body
 if(!Number.isInteger(item)||!config.items[item]||!Number.isSafeInteger(price)||price<=0||price>1000000000||typeof description!=='string'||!description.trim()||description.length>500||![0,1].includes(available)||!Number.isSafeInteger(version)||version<0)return error('Check price, description and availability.')
 const result=await (version===0?statement('INSERT INTO catalog(scope,item,price,description,available,version) VALUES(?,?,?,?,?,1) ON CONFLICT DO NOTHING',scope,item,price,description.trim(),available):statement('UPDATE catalog SET price=?,description=?,available=?,version=version+1 WHERE scope=? AND item=? AND version=?',price,description.trim(),available,scope,item,version)).run()
 return result.meta.changes?json({version:version+1}):error('Another edit was saved. Reload before editing again.',409)
 }
 if(path!=='/api/schedule')return error('Not found',404)
 const {day,time,resource,guests,id,action}=body
 const stamp=new Date().toISOString()
 const actor=staff?'Staff':'Customer'
 if(['create','move'].includes(action)){
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<=localDay()||day>localDay(90))return error('Choose a date within the next 90 days, starting tomorrow.')
 const d=new Date(day+'T12:00Z')
 if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==day||config.restaurant&&[0,1].includes(d.getUTCDay()))return error('Choose an open date.')
 if(!config.slots.includes(time)||!Number.isInteger(resource)||!(resource in config.resources)||!Number.isInteger(guests)||guests<1||guests>config.capacity[resource])return error('Choose a valid slot and party size.')
 const items=await catalog()
 if(!config.restaurant&&!items[resource].available)return error('Viewings are paused for this property.',409)
 const line=stamp+' · '+actor+' · '+(action==='move'?'Moved':'Created')+' · '+day+' '+time+' · '+initial
 if(action==='move'){
 if(typeof id!=='string')return error('Missing reference')
 const moved=await statement("UPDATE OR IGNORE appointments SET day=?,time=?,status=?,log=coalesce(log,'')||? WHERE id=? AND owner=? AND day>=? AND resource=? AND guests=? AND status IN ('Confirmed','Requested') AND (day<>? OR time<>?) AND (customer=? OR ?=1)",day,time,initial,'\n'+line,id,scope,localDay(),resource,guests,day,time,customer,+staff).run()
 return moved.meta.changes?json({id}):error('Unavailable or unchanged. Refresh the schedule.',409)
 }
 const {note='',plan=[]}=body
 if(typeof note!=='string'||note.length>350||!Array.isArray(plan)||plan.length>items.length||plan.some(n=>!Number.isInteger(n)||n<0||n>12))return error('Please check your selection or note.')
 const chosen=config.restaurant?items.filter((v,i)=>plan[i]>0):[items[resource]]
 if(chosen.some(v=>!v.available))return error('A selected dish is unavailable. Please update your menu.',409)
 const selection=chosen.map(v=>({name:v.name,quantity:config.restaurant?plan[v.item]:1,price:v.price}))
 const key=crypto.randomUUID()
 const contact=[account.name,account.email].filter(Boolean).join(' · ')
 const result=await statement('INSERT INTO appointments(id,owner,day,time,resource,guests,status,created,customer,contact,note,selection,log) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING',key,scope,day,time,resource,guests,initial,Date.now(),customer,contact,note.trim(),JSON.stringify(selection),line).run()
 return result.meta.changes?json({id:key},201):error('That slot has been taken. Choose another.',409)
 }
 const states={confirm:['Requested','Confirmed'],cancel:['Requested','Cancelled'],complete:['Confirmed','Completed'],decline:['Requested','Cancelled']}
 if(typeof id!=='string'||!Object.hasOwn(states,action))return error('Invalid action')
 if(action!=='cancel'&&!staff)return error('Staff access required.',403)
 const [before,after]=states[action]
 const result=await statement("UPDATE appointments SET status=?,log=coalesce(log,'')||? WHERE id=? AND owner=? AND day>=? AND (status=? OR (status='Confirmed' AND ?='cancel')) AND (customer=? OR ?=1)",after,'\n'+stamp+' · '+actor+' · '+(action==='decline'?'Declined':after),id,scope,localDay(),before,action,customer,+staff).run()
 return result.meta.changes?json({id}):error('Schedule changed. Refresh and try again.',409)
}
export default {async fetch(req,env){
 const p=new URL(req.url).pathname
 if(p.startsWith('/api/')){
 try{return await api(req,env,p)}catch{return error('Service unavailable. Refresh before retrying.',503)}
 }
 if(!['GET','HEAD'].includes(req.method))return new Response('Method not allowed',{status:405})
 const path=p==='/'?'/index.html':/^\/(desk|project|account|manage)\/?$/.test(p)?p.replace(/\/$/,'')+'.html':p
 if(env.portable&&['/desk.html','/manage.html'].includes(path)&&!env.account?.staff)return new Response(null,{status:303,headers:{Location:'/account?staff=1'}})
 const file=Object.hasOwn(assets,path)?assets[path]:null
 if(!file)return new Response('Not found',{status:404})
 return new Response(req.method==='HEAD'?null:Uint8Array.from(atob(file[1]),ch=>ch.charCodeAt(0)),{headers:{'Content-Type':file[0],'Cache-Control':path.startsWith('/_next/static/')?'public,max-age=31536000,immutable':'no-cache'}})
}}
