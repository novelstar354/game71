// Custom ID/password authentication using PBKDF2 and opaque server sessions.
// Deploy with Supabase CLI. Required secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json"}});
const enc=new TextEncoder();
const b64=(b:ArrayBuffer)=>btoa(String.fromCharCode(...new Uint8Array(b)));
async function hashPassword(password:string,salt?:Uint8Array){
 const s=salt||crypto.getRandomValues(new Uint8Array(16));
 const key=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);
 const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:s,iterations:310000,hash:"SHA-256"},key,256);
 return {salt:b64(s.buffer),hash:b64(bits)};
}
async function digest(value:string){const b=await crypto.subtle.digest("SHA-256",enc.encode(value));return b64(b)}
const validName=(s:string)=>/^[A-Za-z0-9_]{3,20}$/.test(s);
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"POST only"},405);
 try{
  const {action,username,password,display_name}=await req.json();
  const url=Deno.env.get("SUPABASE_URL")!,key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const db=createClient(url,key,{auth:{persistSession:false}});
  if(action==="register"){
   if(!validName(username||""))return json({error:"IDは英数字と_の3〜20文字にしてください"},400);
   if(typeof password!=="string"||password.length<8||password.length>128)return json({error:"パスワードは8〜128文字にしてください"},400);
   const {data:exists}=await db.from("mahjong_accounts").select("id").eq("username",username.toLowerCase()).maybeSingle();
   if(exists)return json({error:"このIDは使用されています"},409);
   const hp=await hashPassword(password);
   const {data:account,error}=await db.from("mahjong_accounts").insert({username:username.toLowerCase(),display_name:(display_name||username).slice(0,24),password_hash:hp.hash,password_salt:hp.salt}).select("id,username,display_name").single();
   if(error)throw error;
   const token=crypto.randomUUID()+crypto.randomUUID();
   await db.from("mahjong_sessions").insert({account_id:account.id,token_hash:await digest(token),expires_at:new Date(Date.now()+30*86400000).toISOString()});
   return json({token,user:account});
  }
  if(action==="login"){
   if(!validName(username||"")||typeof password!=="string")return json({error:"IDまたはパスワードが違います"},401);
   const {data:account}=await db.from("mahjong_accounts").select("*").eq("username",username.toLowerCase()).maybeSingle();
   if(!account)return json({error:"IDまたはパスワードが違います"},401);
   const salt=Uint8Array.from(atob(account.password_salt),c=>c.charCodeAt(0));
   const hp=await hashPassword(password,salt);
   if(hp.hash!==account.password_hash)return json({error:"IDまたはパスワードが違います"},401);
   const token=crypto.randomUUID()+crypto.randomUUID();
   await db.from("mahjong_sessions").insert({account_id:account.id,token_hash:await digest(token),expires_at:new Date(Date.now()+30*86400000).toISOString()});
   return json({token,user:{id:account.id,username:account.username,display_name:account.display_name}});
  }
  const auth=req.headers.get("Authorization")||"";
  const token=auth.startsWith("Bearer ")?auth.slice(7):"";
  if(action==="me"){
   const {data:s}=await db.from("mahjong_sessions").select("account_id,expires_at").eq("token_hash",await digest(token)).maybeSingle();
   if(!s||new Date(s.expires_at)<new Date())return json({error:"セッションが無効です"},401);
   const {data:u}=await db.from("mahjong_accounts").select("id,username,display_name").eq("id",s.account_id).single();
   return json({user:u});
  }
  if(action==="logout"){
   if(token)await db.from("mahjong_sessions").delete().eq("token_hash",await digest(token));
   return json({ok:true});
  }
  return json({error:"Unknown action"},400);
 }catch(e){console.error(e);return json({error:"サーバー内部エラー"},500)}
});
