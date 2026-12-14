import {api} from "./api.js";
import {state,setSession,clearSession} from "./state.js";
import {DEFAULT_TILES,makeWall,drawHand,sortHand,canWin,getYaku} from "./mahjong.js";
const view=document.querySelector("#view"), nav=document.querySelector("#account-nav");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function renderNav(){nav.innerHTML=state.user?`<span>${esc(state.user.display_name||state.user.username)}</span>　<button id="logout">ログアウト</button>`:"ゲスト";}
function shell(){renderNav();document.querySelector("#logout")?.addEventListener("click",logout)}
async function logout(){try{await api("mahjong-auth",{action:"logout" },state.token)}catch{}clearSession();home()}
function setMessage(el,msg){el.textContent=msg;el.className="error"}
function authPage(mode="login"){
 shell(); const signup=mode==="signup";
 view.innerHTML=`<div class="grid"><section class="panel"><div class="eyebrow">WELCOME TO THE TABLE</div><h1>${signup?"アカウント作成":"ログイン"}</h1><p class="muted">ユーザーIDとパスワードでカスタム麻雀に参加。</p><form id="auth-form" class="form">
 <label>ユーザーID<input name="username" minlength="3" maxlength="20" pattern="[A-Za-z0-9_]+" required autocomplete="username" placeholder="mahjong_player"></label>
 ${signup?'<label>表示名<input name="display_name" maxlength="24" required placeholder="プレイヤー名"></label>':""}
 <label>パスワード<input name="password" type="password" minlength="8" required autocomplete="${signup?"new-password":"current-password"}"></label>
 <button class="primary">${signup?"登録する":"ログイン"}</button><div id="msg" aria-live="polite"></div></form>
 <div class="actions"><button id="switch">${signup?"ログインはこちら":"新規登録はこちら"}</button></div></section>
 <section class="panel"><div class="eyebrow">CUSTOM RULES</div><h2>自分だけの麻雀を。</h2><p class="muted">牌の文字・種類・枚数、CPU対戦、オンライン対戦、作品発表と芸術点。自分のルールで遊べる麻雀サービス。</p><div class="tile-row">${["一萬","二萬","三萬","東","白","發"].map(t=>`<span class="tile">${t}</span>`).join("")}</div></section></div>`;
 document.querySelector("#switch").onclick=()=>authPage(signup?"login":"signup");
 document.querySelector("#auth-form").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget),msg=document.querySelector("#msg");msg.textContent="処理中...";
 try{const result=await api("mahjong-auth",{action:signup?"register":"login",username:f.get("username"),password:f.get("password"),display_name:f.get("display_name")});setSession(result.token,result.user);home()}catch(err){setMessage(msg,err.message)}};
}
function home(){
 shell();
 if(!state.user){authPage();return}
 view.innerHTML=`<div class="stack"><section class="panel"><div class="eyebrow">CUSTOM MAHJONG / HOME</div><h1>こんにちは、${esc(state.user.display_name||state.user.username)} さん</h1><p class="muted">自分のルールを作って、CPUや友達と対局しよう。</p><div class="grid">
 <article class="panel"><h2>CPU対戦</h2><p class="muted">ローカル対局の準備。CPU対戦エンジンは次段階で接続。</p><button class="primary" id="cpu">CPU対戦を準備</button></article>
 <article class="panel"><h2>オンライン対戦</h2><p class="muted">4人ルームの作成・参加・メンバー確認。</p><button class="primary" id="create-room">オンラインロビー</button></article>
 <article class="panel"><h2>牌エディター</h2><p class="muted">牌の表示文字と枚数を編集。</p><button id="tiles">牌をカスタマイズ</button></article>
 <article class="panel"><h2>プロフィール</h2><p class="muted">公開プロフィールを編集。</p><button id="profile">プロフィール</button></article>
 </div></section><div id="subview"></div></div>`;
 document.querySelector("#cpu").onclick=()=>{location.href="./game.html"};
 document.querySelector("#tiles").onclick=()=>tileEditor();
 document.querySelector("#profile").onclick=()=>profileEditor();
 document.querySelector("#create-room").onclick=()=>createRoom();
}
function tileEditor(){
 const sub=document.querySelector("#subview");
 let tiles=DEFAULT_TILES.map(t=>({...t}));
 const MAX_TYPES=64, MAX_PER_TYPE=4, MAX_TOTAL=200;
 const render=()=>{
  sub.innerHTML=`<section class="panel"><div class="row between"><div><h2>カスタム牌エディター</h2><p class="muted">牌の種類ごとに表示文字と枚数を自由に設定できます。既存の牌も1種類ずつ編集できます。</p></div><span class="tag">最大${MAX_TYPES}種類</span></div>
  <div class="notice">上限：1種類につき最大${MAX_PER_TYPE}枚・牌セット全体で最大${MAX_TOTAL}枚。0枚にも設定できます。</div>
  <div class="row between rule"><strong>牌の種類：<span id="type-count">${tiles.length}</span> / ${MAX_TYPES}</strong><strong>合計枚数：<span id="total-count">${tiles.reduce((n,t)=>n+Number(t.count||0),0)}</span> / ${MAX_TOTAL}</strong></div>
  <div id="tile-list" class="stack rule">${tiles.map((t,i)=>`<div class="panel" style="padding:12px" data-tile-row="${i}"><div class="row between"><strong>牌 ${i+1}</strong><button type="button" class="danger" data-remove="${i}">削除</button></div><div class="grid"><label>牌の表示文字<input data-display="${i}" value="${esc(t.display)}" maxlength="8" placeholder="例：一萬 / ★ / A"></label><label>この牌の個数（0〜${MAX_PER_TYPE}）<input data-count="${i}" type="number" min="0" max="${MAX_PER_TYPE}" step="1" value="${t.count}"></label></div></div>`).join("")}</div>
  <div class="actions"><button type="button" id="add-tile" ${tiles.length>=MAX_TYPES?'disabled':''}>＋ 牌の種類を追加</button></div>
  <div class="rule form"><label>牌セット名<input id="tile-name" value="マイ牌セット" maxlength="40"></label><div class="actions"><button class="primary" id="save-tiles">保存</button></div><div id="tile-msg" aria-live="polite"></div></div></section>`;
  sub.querySelectorAll('[data-display]').forEach(el=>el.addEventListener('input',()=>{tiles[Number(el.dataset.display)].display=el.value}));
  sub.querySelectorAll('[data-count]').forEach(el=>el.addEventListener('input',()=>{tiles[Number(el.dataset.count)].count=el.value;updateTotals()}));
  sub.querySelectorAll('[data-remove]').forEach(el=>el.addEventListener('click',()=>{tiles.splice(Number(el.dataset.remove),1);render()}));
  sub.querySelector('#add-tile').onclick=()=>{if(tiles.length>=MAX_TYPES)return;tiles.push({id:`custom_${crypto.randomUUID()}`,name:'追加牌',display:'新牌',count:1});render()};
  sub.querySelector('#save-tiles').onclick=save;
 };
 const updateTotals=()=>{const total=tiles.reduce((n,t)=>n+(Number(t.count)||0),0);sub.querySelector('#total-count').textContent=total};
 const save=async()=>{
  // Read the latest DOM values before validating and saving.
  tiles=tiles.map((t,i)=>({...t,display:sub.querySelector(`[data-display="${i}"]`)?.value??t.display,count:Number(sub.querySelector(`[data-count="${i}"]`)?.value??t.count)}));
  const total=tiles.reduce((n,t)=>n+t.count,0), msg=sub.querySelector('#tile-msg');
  if(!tiles.length){msg.textContent='牌を1種類以上登録してください。';return}
  if(tiles.length>MAX_TYPES){msg.textContent=`牌の種類は${MAX_TYPES}種類までです。`;return}
  if(tiles.some(t=>!String(t.display).trim()||String(t.display).length>8||!Number.isInteger(t.count)||t.count<0||t.count>MAX_PER_TYPE)){msg.textContent=`表示文字は1〜8文字、個数は0〜${MAX_PER_TYPE}の整数にしてください。`;return}
  if(total>MAX_TOTAL){msg.textContent=`合計枚数は${MAX_TOTAL}枚以下にしてください。`;return}
  if(total<1){msg.textContent='牌の合計枚数を1枚以上にしてください。';return}
  try{await api('mahjong-api',{action:'save_tiles',name:sub.querySelector('#tile-name').value,tiles},state.token);localStorage.setItem('cm_tiles',JSON.stringify(tiles));msg.className='notice';msg.textContent=`保存しました（${tiles.length}種類・合計${total}枚）。対局画面にも反映されます。`}catch(e){msg.className='error';msg.textContent=e.message}
 };
 render();
}
function profileEditor(){
 const sub=document.querySelector("#subview");
 sub.innerHTML=`<section class="panel"><h2>プロフィール</h2><form id="profile-form" class="form"><label>表示名<input name="display_name" maxlength="24" value="${esc(state.user.display_name)}" required></label><label>自己紹介<textarea name="bio" maxlength="240"></textarea></label><button class="primary">保存</button><div id="profile-msg"></div></form></section>`;
 document.querySelector("#profile-form").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);try{const r=await api("mahjong-api",{action:"update_profile",display_name:f.get("display_name"),bio:f.get("bio")},state.token);state.user.display_name=r.user.display_name;localStorage.setItem("cm_user",JSON.stringify(state.user));renderNav();document.querySelector("#profile-msg").textContent="保存しました。"}catch(err){document.querySelector("#profile-msg").textContent=err.message}};
}
async function createRoom(){
 const sub=document.querySelector("#subview");
 sub.innerHTML=`<section class="panel"><h2>オンラインロビー</h2><div class="grid"><div><h3>ルームを作成</h3><p class="muted">あなたがホストとして参加します。</p><button class="primary" id="make-room">ルーム作成</button></div><form id="join-room" class="form"><h3>ルームに参加</h3><label>6桁のルームコード<input name="room_code" maxlength="6" minlength="6" pattern="[A-Fa-f0-9]{6}" required placeholder="A1B2C3"></label><button>参加する</button></form></div><div id="room-msg" aria-live="polite"></div></section>`;
 sub.querySelector('#make-room').onclick=async()=>{const msg=sub.querySelector('#room-msg');msg.textContent='作成中...';try{const r=await api('mahjong-api',{action:'create_room'},state.token);await showRoom(r.room_code);}catch(e){msg.textContent=e.message;}};
 sub.querySelector('#join-room').onsubmit=async e=>{e.preventDefault();const code=new FormData(e.currentTarget).get('room_code');const msg=sub.querySelector('#room-msg');msg.textContent='参加中...';try{await api('mahjong-api',{action:'join_room',room_code:code},state.token);await showRoom(code.toUpperCase());}catch(err){msg.textContent=err.message;}};
}
async function showRoom(code){
 const sub=document.querySelector('#subview');
 const refresh=async()=>{const r=await api('mahjong-api',{action:'room_status',room_code:code},state.token);sub.innerHTML=`<section class="panel"><div class="eyebrow">ONLINE WAITING ROOM</div><h2>ルーム ${esc(code)}</h2><p class="muted">参加者 ${r.members.length}/4 ・ あなたの席：${r.seat+1}</p><div class="room-code">${esc(code)}</div><div class="stack">${[0,1,2,3].map(i=>{const m=r.members.find(x=>x.seat===i);return `<div class="row between panel"><strong>${i+1}席</strong><span>${m?esc(m.user?.display_name||m.user?.username||'参加者'):'参加待ち'}</span></div>`}).join('')}</div><div class="notice">4人そろったらホストが対局を開始できます。対局中は自分の手牌だけが表示され、手番はサーバー側で管理されます。</div><div class="actions"><button id="refresh-room">更新</button>${r.status==='waiting'&&r.host&&r.members.length===4?'<button id="start-online" class="primary">対局開始</button>':''}${r.status==='playing'?'<button id="open-online" class="primary">対局画面を開く</button>':''}<button id="leave-room" class="danger">ルームを退出</button></div></section>`;
 sub.querySelector('#refresh-room').onclick=()=>showRoom(code);sub.querySelector('#start-online')?.addEventListener('click',async()=>{try{await api('mahjong-api',{action:'start_game',room_code:code},state.token);location.href=`./online.html?room=${encodeURIComponent(code)}`;}catch(e){sub.querySelector('.notice').textContent=e.message;}});sub.querySelector('#open-online')?.addEventListener('click',()=>location.href=`./online.html?room=${encodeURIComponent(code)}`);
 sub.querySelector('#leave-room').onclick=async()=>{try{await api('mahjong-api',{action:'leave_room',room_code:code},state.token);createRoom();}catch(e){sub.querySelector('.notice').textContent=e.message;}};
 };
 try{await refresh();}catch(e){sub.innerHTML=`<section class="panel error">${esc(e.message)}</section>`;}
}

function cpuSetup(){
 const sub=document.querySelector("#subview");
 const game={wall:makeWall(),hand:[],discards:[[],[],[],[]],turn:0,draws:0,ended:false,score:25000,logs:[]};
 game.hand=drawHand(game.wall);
 const say=t=>{game.logs.unshift(t);game.logs=game.logs.slice(0,8)};
 const tileHTML=(t,i)=>`<button class="hand-tile" data-hand="${i}" title="${esc(t.name)}を捨てる"><span>${esc(t.display)}</span></button>`;
 const render=()=>{
  const sorted=sortHand(game.hand);game.hand=sorted;
  sub.innerHTML=`<section class="panel game-panel"><div class="row between"><div><div class="eyebrow">CPU MATCH / EAST ROUND</div><h2>CPU対戦</h2></div><div class="tag">残り山牌 ${game.wall.length}枚</div></div>
  <div class="table-area"><div class="cpu-seat">CPU 3　<span>手牌 ${game.ended?"公開":"13枚"}</span><div class="mini-discard">${game.discards[2].slice(-8).map(t=>`<i>${esc(t.display)}</i>`).join("")}</div></div>
  <div class="side-seats"><div class="cpu-seat">CPU 2<div class="mini-discard">${game.discards[1].slice(-6).map(t=>`<i>${esc(t.display)}</i>`).join("")}</div></div><div class="cpu-seat">CPU 4<div class="mini-discard">${game.discards[3].slice(-6).map(t=>`<i>${esc(t.display)}</i>`).join("")}</div></div></div>
  <div class="center-info">${game.ended?"対局終了":game.turn===0?"あなたの番":"CPUの番"}<div class="discard-grid">${game.discards[0].map(t=>`<i>${esc(t.display)}</i>`).join("")}</div></div>
  <div class="player-seat"><strong>あなた</strong><div class="hand-row">${game.hand.map(tileHTML).join("")}</div><div class="actions"><button class="primary" id="tsumo" ${!canWin(game.hand)||game.ended?"disabled":""}>ツモ</button><button id="sort-hand">手牌を整列</button><button id="restart">最初から</button><button id="exit-game">閉じる</button></div></div></div>
  <div class="game-bottom"><div><strong>あなたの捨て牌</strong><div class="tile-row">${game.discards[0].map(t=>`<span class="tile small-tile">${esc(t.display)}</span>`).join("")||'<span class="muted">まだありません</span>'}</div></div><div><strong>対局ログ</strong><div class="log-list">${game.logs.map(x=>`<div>${esc(x)}</div>`).join("")}</div></div></div></section>`;
  sub.querySelectorAll("[data-hand]").forEach(b=>b.onclick=()=>discard(Number(b.dataset.hand)));
  sub.querySelector("#tsumo").onclick=()=>finish("ツモ！",game.hand);
  sub.querySelector("#sort-hand").onclick=()=>{game.hand=sortHand(game.hand);render()};
  sub.querySelector("#restart").onclick=()=>cpuSetup();sub.querySelector("#exit-game").onclick=()=>sub.innerHTML="";
 };
 const discard=i=>{if(game.ended||game.turn!==0)return;const t=game.hand.splice(i,1)[0];game.discards[0].push(t);say(`あなた：${t.display}を捨てました`);game.turn=1;render();setTimeout(cpuTurn,450)};
 const finish=(title,hand)=>{game.ended=true;say(`${title} ${getYaku(hand).join("・")}`);render();const info=document.createElement("div");info.className="notice result-notice";info.innerHTML=`<strong>${title}</strong><br>成立役：${esc(getYaku(hand).join("・"))}<br><button id="again">もう一局</button>`;sub.querySelector(".game-panel").append(info);info.querySelector("#again").onclick=()=>cpuSetup()};
 const cpuTurn=()=>{if(game.ended)return;if(!game.wall.length){game.ended=true;say("山牌がなくなりました。流局です。");render();return}
  for(let seat=1;seat<4;seat++){const t=game.wall.pop();if(!t)break;const fake=[...drawHand([])]; // keep CPU hands hidden; use a compact private hand for each turn
   game.discards[seat].push(t);say(`CPU ${seat+1} が牌を捨てました`);if(!game.wall.length)break}
  const drawn=game.wall.pop();if(!drawn){game.ended=true;render();return}game.hand.push(drawn);game.turn=0;say("あなたのツモ番です");render();
 };
 say("対局開始。あなたが東家です。");const first=game.wall.pop();if(first)game.hand.push(first);render();
}
async function boot(){if(state.token){try{const r=await api("mahjong-auth",{action:"me"},state.token);state.user=r.user;localStorage.setItem("cm_user",JSON.stringify(state.user));home();return}catch{clearSession()}}home()}
boot();
