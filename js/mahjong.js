// Custom Mahjong core: standard 34-tile riichi hand checks and house-rule helpers.
export const DEFAULT_TILES = [
  ...['m','p','s'].flatMap(s=>Array.from({length:9},(_,i)=>({id:`${s}${i+1}`,name:`${i+1}${s==='m'?'萬':s==='p'?'筒':'索'}`,display:`${i+1}${s==='m'?'萬':s==='p'?'筒':'索'}`,count:4,suit:s,rank:i+1}))),
  ...['東','南','西','北','白','發','中'].map((n,i)=>({id:`z${i+1}`,name:n,display:n,count:4,suit:'z',rank:i+1}))
];
export function makeWall(defs=DEFAULT_TILES){const w=[];for(const t of defs){const n=Math.max(0,Math.min(4,Number(t.count)||0));for(let copy=0;copy<n;copy++)w.push({...t,copy});}for(let i=w.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[w[i],w[j]]=[w[j],w[i]];}return w;}
export const sortHand=h=>[...h].sort((a,b)=>({m:0,p:1,s:2,z:3}[a.suit]??4)-({m:0,p:1,s:2,z:3}[b.suit]??4)||(a.rank??99)-(b.rank??99)||String(a.id).localeCompare(String(b.id)));
export const tileIndex=t=>t.suit==='m'?t.rank-1:t.suit==='p'?9+t.rank-1:t.suit==='s'?18+t.rank-1:t.suit==='z'?27+t.rank-1:-1;
export function countsOf(hand){const c=Array(34).fill(0);for(const t of hand){const i=tileIndex(t);if(i>=0)c[i]++;}return c;}
function meldable(c,need=4){const i=c.findIndex(n=>n);if(i<0)return need===0;if(!need)return false;if(c[i]>=3){c[i]-=3;if(meldable(c,need-1))return true;c[i]+=3;}if(i<27&&i%9<=6&&c[i+1]&&c[i+2]){c[i]--;c[i+1]--;c[i+2]--;if(meldable(c,need-1))return true;c[i]++;c[i+1]++;c[i+2]++;}return false;}
export function isCompleteHand(hand,openMelds=0){if(hand.length!==14-openMelds*3)return false;const c=countsOf(hand);if(hand.some(t=>tileIndex(t)<0))return false;for(let i=0;i<34;i++)if(c[i]>=2){c[i]-=2;if(meldable(c,4-openMelds))return true;c[i]+=2;}return c.filter(n=>n===2).length===7;}
export function getYaku(hand,{tsumo=false,riichi=false,closed=true,seatWind=1,roundWind=1,openMelds=[]}={}){if(!isCompleteHand(hand,openMelds.length))return[];const c=countsOf(hand),y=[];const allSimple=hand.every(t=>t.suit!=='z'&&t.rank>=2&&t.rank<=8);if(allSimple)y.push('断么九');if(hand.every(t=>t.suit==='z'))y.push('字一色');if(c.filter(n=>n===2).length===7)y.push('七対子');if(riichi&&closed)y.push('立直');if(tsumo&&closed)y.push('門前清自摸和');if(c[31]>=3)y.push('白');if(c[32]>=3)y.push('發');if(c[33]>=3)y.push('中');if(c[27+seatWind-1]>=3)y.push('自風');if(c[27+roundWind-1]>=3)y.push('場風');
 const suited=hand.filter(t=>t.suit!=='z');if(suited.length===hand.length&&new Set(suited.map(t=>t.suit)).size===1)y.push('清一色');else if(hand.every(t=>t.suit==='z'||t.rank===1||t.rank===9))y.push('混全帯么九');
 if(!y.length)y.push('役なし');return [...new Set(y)];}
export function canWin(hand,opts={}){return isCompleteHand(hand,opts.openMelds?.length||0)&&getYaku(hand,opts).some(x=>x!=='役なし');}
export function drawHand(wall){return Array.from({length:13},()=>wall.pop()).filter(Boolean);}
export function calculateBasicPoints(yaku,tsumo=false){const valid=yaku.filter(y=>y!=='役なし');if(!valid.length)return 0;const han=Math.max(1,valid.length);return Math.min(32000,Math.max(1000,Math.floor(1000*Math.pow(2,Math.min(5,han-1)))))*(tsumo?1:1);}
export function isStandardTileSet(defs){return defs.length===34&&defs.every(t=>tileIndex(t)>=0);}
