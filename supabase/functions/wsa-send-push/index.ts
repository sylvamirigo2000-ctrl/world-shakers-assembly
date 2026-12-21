import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async(req)=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 try{
  const auth=req.headers.get('Authorization')||'';if(!auth.startsWith('Bearer '))return json({error:'Sign in required'},401);
  const url=Deno.env.get('SUPABASE_URL')!,anon=Deno.env.get('SUPABASE_ANON_KEY')!,service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const caller=createClient(url,anon,{global:{headers:{Authorization:auth}}});
  const admin=createClient(url,service);
  const token=auth.slice(7);const {data:{user},error:authErr}=await caller.auth.getUser(token);if(authErr||!user)return json({error:'Invalid session'},401);
  const {data:member}=await admin.from('members').select('id,role,leadership_role,branch_id').eq('id',user.id).maybeSingle();if(!member)return json({error:'Member profile not found'},403);
  const {title,message,action_url,audience_type,audience_id}=await req.json();
  if(typeof title!=='string'||!title.trim()||title.length>80||typeof message!=='string'||!message.trim()||message.length>240)return json({error:'Enter a title (max 80 characters) and message (max 240 characters).'},400);
  if(!['all','branch','group','individual'].includes(audience_type))return json({error:'Invalid audience'},400);
  if(audience_type!=='all'&&!audience_id)return json({error:'Audience ID is required'},400);
  const {data:multi}=await admin.from('member_leadership_roles').select('id').eq('member_id',user.id).eq('leadership_role','general_overseer').eq('is_active',true).limit(1);
  const isAdmin=member.role==='admin'||member.leadership_role==='general_overseer'||!!multi?.length;
  if(!isAdmin){
    let grantQuery=admin.from('wsa_notification_sender_grants').select('id').eq('member_id',user.id).eq('audience_type',audience_type).eq('is_active',true);
    grantQuery=audience_type==='all'?grantQuery.is('scope_id',null):grantQuery.eq('scope_id',audience_id);
    const {data:grant,error:grantErr}=await grantQuery.limit(1);
    if(grantErr)throw grantErr;
    if(!grant?.length)return json({error:'An administrator has not granted you permission for this audience.'},403);
  }
  let recipients:any[]=[];
  if(audience_type==='all'){
   const {data,error}=await admin.from('members').select('id,branch_id');if(error)throw error;recipients=data||[];
  }else if(audience_type==='branch'){
   const {data,error}=await admin.from('members').select('id,branch_id').eq('branch_id',audience_id);if(error)throw error;recipients=data||[];
  }else if(audience_type==='group'){
   const {data,error}=await admin.from('wsa_notification_group_members').select('member_id').eq('group_id',audience_id);if(error)throw error;recipients=(data||[]).map(x=>({id:x.member_id}));
  }else{recipients=[{id:audience_id}];}
  const ids=[...new Set(recipients.map(x=>x.id))];if(!ids.length)return json({error:'No members matched this audience.'},400);
  const rows=ids.map(id=>({recipient_id:id,notification_type:'announcement',title:title.trim(),message:message.trim(),entity_type:'push_campaign',entity_id:null,action_url:action_url||null,target_segment:audience_type,branch_id:audience_type==='branch'?audience_id:null}));
  // Preserve in-app notifications; insert in batches to avoid request size limits.
  for(let i=0;i<rows.length;i+=500){const {error}=await admin.from('notifications').insert(rows.slice(i,i+500));if(error)throw error;}
  const {data:subs,error:subErr}=await admin.from('wsa_push_subscriptions').select('id,member_id,endpoint,subscription').in('member_id',ids);if(subErr)throw subErr;
  const pub=Deno.env.get('VAPID_PUBLIC_KEY')!,priv=Deno.env.get('VAPID_PRIVATE_KEY')!,contact=Deno.env.get('VAPID_SUBJECT')||'mailto:admin@world-shakers-assembly.org';
  webpush.setVapidDetails(contact,pub,priv);
  let sent=0,failed=0;const dead:string[]=[];
  await Promise.all((subs||[]).map(async(s:any)=>{try{await webpush.sendNotification(s.subscription,JSON.stringify({title:title.trim(),body:message.trim(),url:action_url||'./dashboard.html',tag:'wsa-'+Date.now()}));sent++;}catch(e:any){failed++;if(e?.statusCode===404||e?.statusCode===410)dead.push(s.id);}}));
  if(dead.length)await admin.from('wsa_push_subscriptions').delete().in('id',dead);
  const {data:campaign,error:campErr}=await admin.from('wsa_push_campaigns').insert({sender_id:user.id,title:title.trim(),message:message.trim(),action_url:action_url||null,audience_type,audience_id:audience_id||null,recipient_count:ids.length,sent_count:sent,failed_count:failed}).select('id').single();if(campErr)throw campErr;
  return json({ok:true,campaign_id:campaign.id,recipient_count:ids.length,device_count:subs?.length||0,sent_count:sent,failed_count:failed});
 }catch(e){console.error(e);return json({error:e instanceof Error?e.message:'Unexpected error'},500);}
});
