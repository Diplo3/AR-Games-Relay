;(function(root){
 function waterAround(size,ships){
  const hull=new Set(ships.flat()), water=new Set()
  for(const cell of hull){
   const x=cell%size,y=Math.floor(cell/size)
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const nx=x+dx,ny=y+dy,k=ny*size+nx
    if(nx>=0&&nx<size&&ny>=0&&ny<size&&!hull.has(k))water.add(k)
   }
  }
  return water
 }
 if(typeof module==='object')module.exports={waterAround}
 else root.FleetWater={waterAround}
})(globalThis)
