// LUX WEAR automatic social follower sync.
// Configure secrets in Supabase; never expose tokens in the dashboard/browser.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const META_PAGE_ID = Deno.env.get("META_PAGE_ID") || "";
const META_PAGE_ACCESS_TOKEN = Deno.env.get("META_PAGE_ACCESS_TOKEN") || "";
const INSTAGRAM_USER_ID = Deno.env.get("INSTAGRAM_USER_ID") || "";
const INSTAGRAM_ACCESS_TOKEN = Deno.env.get("INSTAGRAM_ACCESS_TOKEN") || META_PAGE_ACCESS_TOKEN;
const TIKTOK_ACCESS_TOKEN = Deno.env.get("TIKTOK_ACCESS_TOKEN") || "";

const db = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };

async function getCount(platform:string, url:string, token:string, field:string) {
  if (!url || !token) return { platform, status:"not_configured", count:null, detail:"Missing account ID or access token" };
  try {
    const res=await fetch(url,{headers:{Authorization:"Bearer "+token}});
    const data=await res.json();
    if(!res.ok) return {platform,status:"error",count:null,detail:data?.error?.message||data?.error_description||"API request failed"};
    const count=Number(data?.[field] ?? data?.data?.[field] ?? data?.data?.user?.[field]);
    if(!Number.isFinite(count)||count<0) return {platform,status:"error",count:null,detail:"Follower count field not returned; verify API permissions/response"};
    return {platform,status:"ok",count:Math.trunc(count),detail:""};
  }catch(e){return {platform,status:"error",count:null,detail:String(e)};}
}

Deno.serve(async req=>{
  if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
  if(req.method!=="POST") return new Response(JSON.stringify({error:"POST required"}),{status:405,headers:{...cors,"Content-Type":"application/json"}});
  const secret=Deno.env.get("FOLLOWERS_SYNC_SECRET");
  if(!secret || req.headers.get("x-sync-secret")!==secret) return new Response(JSON.stringify({error:"Unauthorized"}),{status:401,headers:{...cors,"Content-Type":"application/json"}});
  const results=[];
  // Facebook Page metrics
  results.push(await getCount("facebook",META_PAGE_ID? "https://graph.facebook.com/v21.0/"+encodeURIComponent(META_PAGE_ID)+"?fields=followers_count":"",META_PAGE_ACCESS_TOKEN,"followers_count"));
  // Instagram professional account connected to a Meta Page
  results.push(await getCount("instagram",INSTAGRAM_USER_ID? "https://graph.facebook.com/v21.0/"+encodeURIComponent(INSTAGRAM_USER_ID)+"?fields=followers_count":"",INSTAGRAM_ACCESS_TOKEN,"followers_count"));
  // TikTok API requires approved OAuth access with user.info.stats scope.
  results.push(await getCount("tiktok",TIKTOK_ACCESS_TOKEN? "https://open.tiktokapis.com/v2/user/info/?fields=follower_count":"",TIKTOK_ACCESS_TOKEN,"follower_count"));
  // WhatsApp Channels: currently not included; public API access to channel follower totals is not reliably available.
  results.push({platform:"whatsapp",status:"unsupported",count:null,detail:"No generally available official endpoint confirmed for WhatsApp Channel follower totals."});

  const saved=[];
  for(const r of results){
    if(r.status!=="ok"||r.count===null)continue;
    const {data:previous,error:prevErr}=await db.from("followers_auto_snapshots").select("follower_count").eq("platform",r.platform).order("captured_at",{ascending:false}).limit(1).maybeSingle();
    if(prevErr){r.status="database_error";r.detail=prevErr.message;continue;}
    const delta=previous? r.count-Number(previous.follower_count):null;
    const {error}=await db.from("followers_auto_snapshots").insert({platform:r.platform,follower_count:r.count,delta,captured_at:new Date().toISOString()});
    if(error){r.status="database_error";r.detail=error.message;continue;}
    saved.push({platform:r.platform,count:r.count,delta});
  }
  return new Response(JSON.stringify({results,saved,captured_at:new Date().toISOString()},null,2),{headers:{...cors,"Content-Type":"application/json"}});
});
