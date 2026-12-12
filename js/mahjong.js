// Riichi mahjong tile and hand helpers. Tile identity is independent of display text.
export const DEFAULT_TILES = [
  ...["m","p","s"].flatMap(s=>Array.from({length:9},(_,i)=>({id:`${s}${i+1}`,name:`${i+1}${s==="m"?"萬":s==="p"?"筒":"索"}`,display:`${i+1}${s==="m"?"萬":s==="p"?"筒":"索"}`,count:4,suit:s,rank:i+1}))),
  ...["東","南","西","北","白","發","中"].map((n,i)=>({id:`z${i+1}`,name:n,display:n,count:4,suit:"z",rank:i+1}))
];
export function makeWall(tileDefs=DEFAULT_TILES){
 const wall=[];for(const t of tileDefs)for(let i=0;i<Math.max(0,Math.min(4,Number(t.count)||0));i++)wall.push({...t,copy:i});
 for(let i=wall.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[wall[i],wall[j]]=[wall[j],wall[i]]}return wall;
}
export function sortHand(hand){return [...hand].sort((a,b)=>{const order={m:0,p:1,s:2,z:3};return order[a.suit]-order[b.suit]||a.rank-b.rank})}
function countsOf(hand){const c=Array(34).fill(0);for(const t of hand){const i=t.suit==="m"?t.rank-1:t.suit==="p"?9+t.rank-1:t.suit==="s"?18+t.rank-1:27+t.rank-1;c[i]++}return c}
function meldable(c,need=4){let i=c.findIndex(n=>n);if(i<0)return need===0;if(need===0)return false;
 if(c[i]>=3){c[i]-=3;if(meldable(c,need-1))return true;c[i]+=3}
 if(i<27&&i%9<=6&&c[i+1]&&c[i+2]){c[i]--;c[i+1]--;c[i+2]--;if(meldable(c,need-1))return true;c[i]++;c[i+1]++;c[i+2]++}return false}
export function isCompleteHand(hand){if(hand.length!==14)return false;const c=countsOf(hand);for(let i=0;i<34;i++)if(c[i]>=2){c[i]-=2;if(meldable(c,4))return true;c[i]+=2}return c.filter(n=>n===2).length===7||c.filter(n=>n>0).length===13&&c.some(n=>n===2)&&c.filter(n=>n===1).length===12}
export function getYaku(hand){if(!isCompleteHand(hand))return[];const c=countsOf(hand),y=[];const allSimple=hand.every(t=>t.suit!=="z"&&t.rank>=2&&t.rank<=8);if(allSimple)y.push("断么九");if(hand.every(t=>t.suit==="z")&&new Set(hand.map(t=>t.id)).size===7)y.push("字一色");
 const pairs=c.filter(n=>n===2).length;if(pairs===7)y.push("七対子");
 // All triplets (four triplets and a pair).
 let triplets=0;for(let i=0;i<34;i++)if(c[i]===3)triplets++;if(triplets===4)y.push("対々和");
 for(let i=31;i<=33;i++)if(c[i]>=3)y.push(["白","發","中"][i-31]);
 if(!y.length)y.push("役なし");return [...new Set(y)]}
export function canWin(hand){return isCompleteHand(hand)&&getYaku(hand).some(y=>y!=="役なし")}
export function drawHand(wall){return Array.from({length:13},()=>wall.pop()).filter(Boolean)}
