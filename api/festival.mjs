import {createHmac,timingSafeEqual,createHash} from 'node:crypto';
import {voters,categories,optionsFor,validateBallot,tally,teamScoring} from './_config.mjs';
const env=()=>process.env;
const hash=x=>createHash('sha256').update(String(x)).digest();
const equal=(a,b)=>timingSafeEqual(hash(a),hash(b));
export function codeFor(v){return createHmac('sha256',env().VOTER_CODE_SECRET).update('festival-2026:'+v.id).digest('hex').slice(0,16).toUpperCase().match(/.{4}/g).join('-');}
function findVoter(code){const clean=String(code??'').replace(/[\s-]/g,'').toUpperCase();if(!/^[A-F0-9]{16}$/.test(clean))return null;return voters.find(v=>equal(codeFor(v).replace(/-/g,''),clean));}
async function db(path,method='GET',body){
 const e=env(); const key=e.SUPABASE_SERVICE_ROLE_KEY;
 const res=await fetch(`${e.SUPABASE_URL.replace(/\/$/,'')}/rest/v1/${path}`,{method,headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json',Prefer:'return=representation'},...(body===undefined?{}:{body:JSON.stringify(body)})});
 if(!res.ok){console.error('Database request failed',res.status,await res.text());throw new Error('Database unavailable. Check the setup and try again.');}
 return res.status===204?null:res.json();
}
const state=async()=>{const rows=await db('festival_state?id=eq.1&select=is_open');if(!rows.length)throw new Error('Festival state missing. Run the SQL setup.');return rows[0].is_open;};
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request){
 try{
  const e=env();if(!e.SUPABASE_URL||!e.SUPABASE_SERVICE_ROLE_KEY||!e.ADMIN_PASSWORD||!e.VOTER_CODE_SECRET||e.VOTER_CODE_SECRET.length<32||e.ADMIN_PASSWORD.length<16)return json({error:'Server setup incomplete. Check environment variables.'},503);
  let body;try{body=await request.json();}catch{return json({error:'Invalid request.'},400);}
  if(!body||typeof body!=='object'||Array.isArray(body))return json({error:'Invalid request.'},400);
  const {action}=body;
  if(['admin','open','close'].includes(action)){
   if(typeof body.password!=='string'||!equal(body.password,e.ADMIN_PASSWORD))return json({error:'Incorrect admin password.'},401);
   if(action!=='admin')await db('festival_state?id=eq.1','PATCH',{is_open:action==='open'});
   const isOpen=await state();
   const ballots=await db('festival_ballots?select=voter_id,votes');
   return json({isOpen,total:voters.length,submitted:ballots.length,participants:voters.map(v=>({...v,code:codeFor(v),submitted:ballots.some(b=>b.voter_id===v.id)})),results:tally(ballots),teamScoring});
  }
  if(!['identify','submit'].includes(action))return json({error:'Unknown action.'},400);
  const voter=findVoter(body.code);if(!voter)return json({error:'Invalid voting code. Ask the organiser for your personal code.'},401);
  if(action==='identify'){
   const [isOpen,existing]=await Promise.all([state(),db(`festival_ballots?voter_id=eq.${voter.id}&select=voter_id`)]);
   return json({voter,isOpen,submitted:existing.length>0,categories:categories.map(c=>({...c,options:optionsFor(c.id,voter)}))});
  }
  if(!validateBallot(voter,body.votes))return json({error:'Invalid ballot. Complete all five categories using eligible nominees.'},400);
  const result=await db('rpc/cast_festival_ballot','POST',{p_voter_id:voter.id,p_votes:body.votes});
  if(result==='duplicate')return json({error:'You have already voted. Your original ballot is saved.',submitted:true},409);
  if(result==='closed')return json({error:'Voting is closed. Contact the organiser.'},409);
  if(result!=='accepted')throw new Error('Unexpected database response.');
  return json({submitted:true});
 }catch(err){console.error(err.message);return json({error:'The server could not complete your request. Try again or contact the organiser.'},503);}
}
