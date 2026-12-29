
async function startRemotePhone({update,status}){
 const params=new URLSearchParams(location.search)
 const room=params.get('room')
 if(!/^[A-Fa-f0-9]{8}$/.test(room))throw Error('Некорректная комната')
 const storageKey='fleet:'+room
 let player
 try{player=JSON.parse(sessionStorage.getItem(storageKey))}catch{}
 if(!player){
  const bytes=crypto.getRandomValues(new Uint8Array(32))
  player={id:crypto.randomUUID(),key:Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')}
  sessionStorage.setItem(storageKey,JSON.stringify(player))
 }
 const raw=Uint8Array.from(player.key.match(/../g),v=>parseInt(v,16))
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt'])
 const endpoint=params.get('relay')
 const local=['localhost','127.0.0.1'].includes(location.hostname)
 const client=new ARConnect.Client({
  gameId:'morskoy-boy.live',role:'player',room,clientId:player.id,storage:sessionStorage,
  ...(local&&endpoint?{url:endpoint}:{}),
  onState(message){if(message!=='Подключено')status(false)},
  onEvent(message){
   if(message.type==='joined'||message.type==='room_stats'&&message.hostOnline&&!client.hasHost){
    client.sendCommand('fleet.action',{op:'hello',key:player.key})
   }
   if(message.type==='room_stats'){
    client.hasHost=message.hostOnline
    if(!message.hostOnline)status(false)
   }
  },
  async onGameState({state}){
   try {
    const bytes=Uint8Array.from(atob(state.sealed),c=>c.charCodeAt(0))
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))
    status(true)
    update(JSON.parse(new TextDecoder().decode(plain)))
   } catch {}
  }
 })
 client.start()
 return action=>client.ready&&client.hasHost&&client.sendCommand('fleet.action',{...action,key:player.key})
}
