import {DEFAULT_TILES,makeWall,drawHand,sortHand,canWin,getYaku} from './mahjong.js';
const root=document.querySelector('#game');
const user=(()=>{try{return JSON.parse(localStorage.getItem('cm_user')||'null')}catch{return null}})();
if(!user){location.replace('./index.html');throw new Error('login required')}
document.querySelector('#player-name').textContent=user.display_name||user.username;
document.querySelector('#leave').onclick=()=>location.href='./index.html';
let g;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function start(){const wall=makeWall();g={wall,hands:Array.from({length:4},()=>drawHand(wall)),discards:[[],[],[],[]],turn:0,drawn:false,ended:false,logs:[],round:1};g.hands[0].push(wall.pop());g.drawn=true;log('対局開始。あなたが東家です。');render()}
function log(s){g.logs.unshift(s);g.logs=g.logs.slice(0,12)}
function label(i){return ['あなた','CPU・南家','CPU・西家','CPU・北家'][i]}
function tile(t){return `<span class="discard">${esc(t.display)}</span>`}
function render(){const h=sortHand(g.hands[0]);g.hands[0]=h;root.innerHTML=`<div class="layout"><div class="status">${g.ended?'対局終了':g.turn===0?'あなたの番です':'CPUが考えています'}　/　山牌 ${g.wall.length}枚</div><section class="table"><div class="seat"><h3>CPU・西家　${g.ended?'手牌公開':'手牌 '+g.hands[2].length+'枚'}</h3><div class="backtiles">${g.hands[2].map(()=>'<i class="back"></i>').join('')}</div><div class="discards">${g.discards[2].map(tile).join('')}</div></div><div class="middle"><div class="seat"><h3>CPU・南家</h3><div class="backtiles">${g.hands[1].map(()=>'<i class="back"></i>').join('')}</div><div class="discards">${g.discards[1].map(tile).join('')}</div></div><div class="center"><strong>${g.ended?'対局終了':label(g.turn)}</strong><span>東一局　一本場なし</span><p>残り ${g.wall.length} 牌</p></div><div class="seat"><h3>CPU・北家</h3><div class="backtiles">${g.hands[3].map(()=>'<i class="back"></i>').join('')}</div><div class="discards">${g.discards[3].map(tile).join('')}</div></div></div><div class="seat player"><h3>あなた　${g.hands[0].length}枚</h3><div class="hand">${h.map((t,i)=>`<button class="handtile" data-i="${i}" ${g.turn!==0||g.ended?'disabled':''}>${esc(t.display)}</button>`).join('')}</div><div class="discards">${g.discards[0].map(tile).join('')}</div><div class="actions"><button id="tsumo" class="primary" ${!canWin(h)||g.turn!==0||g.ended?'disabled':''}>ツモ</button><button id="new">最初から</button><button id="back">ロビーへ戻る</button></div></div></section><div class="log">${g.logs.map(esc).join('<br>')}</div>${g.ended?`<div class="result"><h2>${esc(g.result||'流局')}</h2><p>${esc(g.resultDetail||'')}</p><button class="primary" id="again">もう一局</button></div>`:''}</div>`;
 root.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>discard(Number(b.dataset.i)));root.querySelector('#tsumo').onclick=()=>win(0,'ツモ');root.querySelector('#new').onclick=start;root.querySelector('#back').onclick=()=>location.href='./index.html';root.querySelector('#again')?.addEventListener('click',start)}
function discard(i){if(g.turn!==0||g.ended)return;const t=g.hands[0].splice(i,1)[0];g.discards[0].push(t);log(`あなた：${t.display}を捨てました`);nextTurn()}
function nextTurn(){g.turn=(g.turn+1)%4;if(g.turn===0){if(!g.wall.length){endDraw();return}g.hands[0].push(g.wall.pop());log('あなたがツモ');render();return}render();setTimeout(cpuMove,450)}
function cpuMove(){if(g.ended)return;const p=g.turn;if(!g.wall.length){endDraw();return}const hand=g.hands[p];hand.push(g.wall.pop());if(canWin(hand)){win(p,'CPUのツモ');return}const idx=Math.floor(Math.random()*hand.length),t=hand.splice(idx,1)[0];g.discards[p].push(t);log(`${label(p)}が打牌`);nextTurn()}
function win(p,kind){g.ended=true;g.result=`${label(p)}の${kind}`;g.resultDetail=p===0?`成立役：${getYaku(g.hands[0]).join('・')}`:'CPUが和了しました。';log(g.result);render()}
function endDraw(){g.ended=true;g.result='流局';g.resultDetail='山牌がなくなりました。';log('流局');render()}
start();
