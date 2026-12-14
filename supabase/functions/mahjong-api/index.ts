import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json"}});
const enc=new TextEncoder();
async function digest(v:string){return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(v)))))}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 try{
  const url=Deno.env.get("SUPABASE_URL")!,key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const db=createClient(url,key,{auth:{persistSession:false}});
  const token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/,"");
  const {data:s}=await db.from("mahjong_sessions").select("account_id,expires_at").eq("token_hash",await digest(token)).maybeSingle();
  if(!s||new Date(s.expires_at)<new Date())return json({error:"ログインしてください"},401);
  const userId=s.account_id;
  const body=await req.json();
  if(body.action==="save_tiles"){
   const tiles=body.tiles;
   if(!Array.isArray(tiles)||tiles.length<1||tiles.length>64)return json({error:"牌は1〜64種類にしてください"},400);
   let total=0;
   for(const tile of tiles){
    if(!tile||typeof tile.display!=="string"||!tile.display.trim()||tile.display.length>8)return json({error:"牌の表示文字は1〜8文字にしてください"},400);
    if(!Number.isInteger(tile.count)||tile.count<0||tile.count>4)return json({error:"1種類あたりの個数は0〜4枚にしてください"},400);
    total+=tile.count;
   }
   if(total<1||total>200)return json({error:"牌セット全体の合計は1〜200枚にしてください"},400);
   const {data,error}=await db.from("mahjong_tiles").insert({owner_id:userId,name:String(body.name||"マイ牌セット").slice(0,40),tiles,is_public:false}).select("id").single();
   if(error)throw error;return json({id:data.id,total,types:tiles.length});
  }
  if(body.action==="update_profile"){
   const display_name=String(body.display_name||"").trim().slice(0,24);
   if(!display_name)return json({error:"表示名を入力してください"},400);
   const {data,error}=await db.from("mahjong_accounts").update({display_name,bio:String(body.bio||"").slice(0,240)}).eq("id",userId).select("id,username,display_name,bio").single();
   if(error)throw error;return json({user:data});
  }
  if(body.action==="create_room"){
   const code=crypto.randomUUID().replaceAll("-","").slice(0,6).toUpperCase();
   const {data,error}=await db.from("mahjong_rooms").insert({room_code:code,host_id:userId,status:"waiting"}).select("room_code,id").single();
   if(error)throw error;return json(data);
  }
  return json({error:"Unknown action"},400);
 }catch(e){console.error(e);return json({error:"処理に失敗しました"},500)}
});

