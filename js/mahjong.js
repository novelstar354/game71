// Lightweight playable foundation: tile identity is independent from its display text.
export const DEFAULT_TILES = [
  ...["m","p","s"].flatMap(s=>Array.from({length:9},(_,i)=>({id:`${s}${i+1}`,name:`${i+1}${s==="m"?"萬":s==="p"?"筒":"索"}`,display:`${i+1}${s==="m"?"萬":s==="p"?"筒":"索"}`,count:4}))),
  ...["東","南","西","北","白","發","中"].map((n,i)=>({id:`z${i+1}`,name:n,display:n,count:4}))
];
export function makeWall(tileDefs=DEFAULT_TILES){
  const wall=[]; for(const t of tileDefs){for(let i=0;i<Math.max(0,Math.min(4,Number(t.count)||0));i++) wall.push({...t,copy:i})}
  for(let i=wall.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[wall[i],wall[j]]=[wall[j],wall[i]]}
  return wall;
}
export function groupByDisplay(hand){return hand.map(t=>t.display)}
export function drawHand(wall){return Array.from({length:13},()=>wall.pop()).filter(Boolean)}
