import { getStore } from '@netlify/blobs';
import { randomUUID } from 'node:crypto';
const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const allowed=new Set(['business','locations','services','serviceDetails','team','workflow','billing','systems','growth']);
function safe(v,depth=0){if(depth>5)return false;if(typeof v==='string')return v.length<=4000;if(typeof v==='number')return Number.isFinite(v);if(typeof v==='boolean'||v===null)return true;if(Array.isArray(v))return v.length<=60&&v.every(x=>safe(x,depth+1));if(typeof v==='object'&&v){const entries=Object.entries(v);return entries.length<=60&&entries.every(([k,x])=>/^[a-zA-Z0-9_]{1,60}$/.test(k)&&!['__proto__','constructor','prototype'].includes(k)&&safe(x,depth+1));}return false;}
export default async(req)=>{
 if(req.method!=='POST')return reply(405,{error:'Method not allowed'});
 const origin=req.headers.get('origin');if(origin&&origin!==new URL(req.url).origin)return reply(403,{error:'Origin not allowed'});
 if(!(req.headers.get('content-type')||'').includes('application/json'))return reply(415,{error:'JSON required'});
 const raw=await req.text();if(raw.length>32000)return reply(413,{error:'Submission too large'});
 let b;try{b=JSON.parse(raw)}catch{return reply(400,{error:'Invalid JSON'})}
 const c=b?.configuration;if(b?.schema_version!==1||b?.brand!=='Wraptors'||!c||Array.isArray(c)||typeof c!=='object'||!Object.keys(c).every(k=>allowed.has(k))||!safe(c)||!c.business||typeof c.business.location!=='string'||!c.business.location.trim())return reply(400,{error:'Invalid configuration'});
 const id=randomUUID();const reference=String(b.referral||'direct').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,60)||'direct';
 try{await getStore('wraptors-onboarding').setJSON(id,{id,submitted_at:new Date().toISOString(),schema_version:1,brand:'Wraptors',referral:reference,configuration:c});}
 catch{return reply(503,{error:'Unable to save. Please retry.'})}
 return reply(201,{ok:true,id});
};
export const config={path:'/api/wraptors-onboarding'};
