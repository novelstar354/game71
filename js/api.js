import { API_BASE, SUPABASE_PUBLISHABLE_KEY } from "./config.js";
export async function api(path, body={}, token=null){
  const res = await fetch(`${API_BASE}/${path}`,{
    method:"POST",
    headers:{
      "Content-Type":"application/json",
      "apikey":SUPABASE_PUBLISHABLE_KEY,
      "Authorization":`Bearer ${SUPABASE_PUBLISHABLE_KEY}` ,
      "x-session-token": token || ""
    },
    body:JSON.stringify(body)
  });
  const data=await res.json().catch(()=>({error:"サーバー応答を読み取れません"}));
  if(!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}
