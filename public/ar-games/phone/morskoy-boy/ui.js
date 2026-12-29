const $=s=>document.querySelector(s),phone=!window.bridge,guest=!phone&&location.hash==='#guest',host=!phone&&!guest
const remotePhone=phone&&new URLSearchParams(location.search).has('room')
let relayAction
const modes=['Классический','Гадание на первенца','Морской пой','Морской танец'],abc='АБВГДЕЖЗИКЛМ',bg=['sea','baby','song','dance']
const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(a,t,on=false,d=false)=>'<button data-a="'+a+'" class="'+(on?'on':'')+'" '+(d?'disabled':'')+'>'+t+'</button>'
const row=(a,b)=>'<div class="row">'+a+'<span>'+b+'</span></div>',nav=(...a)=>'<nav>'+a.join('')+'</nav>'
const opts=(a,v)=>a.map((t,i)=>'<option value="'+i+'" '+(v===i?'selected':'')+'>'+escape(t)+'</option>').join('')
let g,n,names,tab=0,edit=0,sel=-1,aim=-1,own=false,stats=false,first=0,index=0,draft,src,online=true,oldShot='',volume=.8
const coord=k=>abc[k%n]+(1+Math.floor(k/n)),left=t=>g.teams[t].total-g.teams[t].dead.length
const layers='<div class="layer"></div>', homeLayers='<div class="layer home-backdrop"></div><div class="home-water"></div><div class="home-light"></div>'
const logo='<img src="logo.png" class="word">',home='<div class="hero"><img src="logo.png"></div>'
const action=async(op,data={})=>{
 let a={op,rev:g?.rev,...data}
 try{let ok=remotePhone?relayAction?.(a):phone?await (await fetch('/act'+src,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(a)})).json():await bridge.do(a)
 if(ok===false)notice(op==='move'?'Корабли не должны касаться или выходить за поле':'Действие недоступно. Проверьте ход.')
 return ok}catch{notice('Не удалось выполнить действие. Проверьте подключение и файл.')}
}
function notice(x){tip.textContent=x;tip.hidden=false;clearTimeout(notice.timer);notice.timer=setTimeout(()=>tip.hidden=true,2500)}
function fit(){
 if(phone)return
 if(host){let h=Math.min(60,innerHeight*.085),z=Math.min(innerWidth/1352,(innerHeight-h)/638);shell.style.cssText='width:1352px;height:638px;transform:scale('+z+');left:'+((innerWidth-1352*z)/2)+'px;top:'+(h+(innerHeight-h-638*z)/2)+'px';document.body.style.setProperty('--top',h+'px');return}
 let z=phone?Math.min(innerWidth/360,innerHeight/640):guest?Math.min(innerWidth/1600,innerHeight/900):Math.min(innerWidth/1352,innerHeight/686)
 let w=phone?360:guest?1600:1352,h=phone?Math.min(800,innerHeight/z):guest?900:686
 shell.style.cssText='width:'+w+'px;height:'+h+'px;transform:scale('+z+');left:'+((innerWidth-w*z)/2)+'px;top:'+((innerHeight-h*z)/2)+'px;--height:'+h+'px'
}
function grid(t,reveal){
 let d=g.teams[t],ships=reveal?d.ships:d.dead,water=FleetWater.waterAround(n,d.dead),h='<div class="grid" data-team="'+t+'" style="--cells:'+(n+1)+'">'
 for(let y=-1;y<n;y++)for(let x=-1;x<n;x++){
 let k=y*n+x
 if(y<0||x<0){h+='<u class="'+(x<0?'num':'')+'">'+(x<0?y<0?'':y+1:abc[x])+'</u>';continue}
 let type=d.dead.some(s=>s.includes(k))?'sunk':d.hits.includes(k)?'hit':d.shots.includes(k)?'miss':water.has(k)?'water':aim===k&&t===1-g.turn?'aim':''
 h+='<i data-k="'+k+'" class="'+type+(g.last?.k===k&&g.last.t!==t?' last':'')+'"></i>'
 }
 let unit=100/(n+1)
 ships.forEach((s,j)=>{if(!s.length)return;
 let k=s[0],x=k%n+1,y=Math.floor(k/n)+1,v=s[1]===k+n,l=s.length,w=d.dead.some(a=>a[0]===k)
 h+='<div class="vessel b'+l+(w?' wreck':'')+(sel===j&&edit===t&&g.phase==='setup'?' selected':'')+'" style="left:'+((x+(v?(1-l)/2:0))*unit)+'%;top:'+((y+(v?(l-1)/2:0))*unit)+'%;width:'+l*unit+'%;height:'+unit+'%;transform:rotate('+(v?-90:0)+'deg)"><img src="boat'+l+'.png">'+(g.m&&!w?'<strong>'+['',t?'♥':'★','♫','◆'][g.m]+'</strong>':'')+'</div>'
 })
 return h+'</div>'
}
function stat(){
 let a=g.teams.slice().reverse()
 const headings=phone?'<div class="score score-heading"><b>'+names[0]+'</b><em>'+names[1]+'</em></div>':'<div class="score score-heading"><b class="'+(names[0].length>12?'long-name':'')+'">'+names[0]+'</b><em class="'+(names[1].length>12?'long-name':'')+'">'+names[1]+'</em></div>'
 return headings+['Выстрелы','Попадания','Точность','Потоплено'].map((l,i)=>{
 let r=a.map(d=>[d.shots.length,d.hits.length,Math.round(100*d.hits.length/(d.shots.length||1))+'%',d.dead.length][i])
 return '<div class="score"><b>'+r[0]+'</b>'+l+'<em>'+r[1]+'</em></div>'}).join('')
}
function winner(){return '<img class="prize" src="'+(g.m===1?g.turn?'girl':'boy':'cup')+'.png">'}
function status(){return g.phase==='setup'?'Расстановка':g.phase==='paused'?'Пауза':g.phase==='end'?'Победа · '+names[g.turn]:g.phase==='task'?names[1-g.turn]+(g.m===2?' поёт':' танцует'):'Ход · '+names[g.turn]}
const rules=[['Расставьте флот','Корабли не касаются даже углами.'],['Стреляйте по очереди','Попадание даёт ещё выстрел. При промахе ход переходит.'],['Потопите весь флот','Побеждает тот, кто первым потопит флот соперника.']]
function pages(item){return (item?.text||'').match(/(?:[^\n]{1,34}\n?|\n)/gu)?.reduce((a,s,i)=>{if(i%6===0)a.push('');a[a.length-1]+=s.trimEnd()+'\n';return a},[])||['']}
function media(it,p=0){
 const tag=it?.mode===2?'audio':'video'
 const preview=it===draft
 const player=it?.url?'<'+tag+' playsinline '+(host?'':'muted')+' style="object-fit:'+(it.cover?'cover':'contain')+'" src="'+escape(it.url)+'"></'+tag+'>':''
 const words=it?.text?'<div class="lyrics">'+escape(pages(it)[p]||'')+'</div>':''
 return '<div class="media">'+player+words+(!player&&!words&&preview?'<small>Загрузите медиа или добавьте текст песни</small>':'')+'</div>'
}
function scene(){
 if(g.scene==='home')return home
 if(g.scene==='qr')return '<div class="splash stage-connect"><img class="stage-qr" alt="QR-код подключения" src="'+g.code+'"><span>'+(g.qrKind==='wifi'?'Подключитесь к сети':'Сканируйте QR-код')+'</span></div>'
 if(g.scene==='rules')return '<div class="rule-cards">'+rules.map(([title,copy],i)=>'<div class="rule-card"><img src="rule-'+(i+1)+(i===2?'-clean':'')+'.png" alt=""><h2>'+title+'</h2><p>'+copy+'</p></div>').join('')+'</div>'
 if(g.scene==='stats'||g.phase==='end')return '<div class="splash final nautical-final">'+(g.phase==='end'?winner():'<img class="prize" src="cup.png">')+'<div><h2>'+(g.phase==='end'?status():'Статистика')+'</h2>'+stat()+'</div></div>'
 if(g.phase==='task')return '<div class="banner">'+status()+'</div>'+(g.item?media(g.item,g.page):'<div class="splash">Задание ведущего</div>')
 if(g.phase==='setup'&&guest)return home
 let setup=g.phase==='setup'
 if(setup)return setupScene()
 return '<div class="banner">'+(g.phase==='paused'?'Ход · '+names[g.turn]:status())+'</div><div class="scene">'+g.teams.map((d,t)=>'<div><h2>'+names[t]+'</h2>'+grid(t,setup&&edit===t)+'<label>'+(setup?g.ready[t]?'Готово':edit===t?'Расставьте корабли':'Флот скрыт':'В строю '+left(t)+' из '+d.total)+'</label></div>').join('')+'</div><div class="mid"><img src="icon.png">'+(setup?'Флот<br>'+names[edit]:aim>=0?'Прицел<big>'+coord(aim)+'</big>':g.last?'<big>'+coord(g.last.k)+'</big>'+g.last.result:'Первый ход')+'</div>'+(g.phase==='paused'?'<div class="pause-veil" role="status">Пауза</div>':'')
}
function phoneLoading(text){
 return '<div class="phone-loading">'+logo+'<div class="phone-loader" aria-hidden="true"></div><p>'+escape(text)+'</p></div>'
}
function mobile(){
 const t=g.me,d=g.teams[t]
 const mast='<div class="phone-mast">'+logo+'<span class="phone-link '+(online?'':'offline')+'">'+(online?'В сети':'Нет связи')+'</span></div>'
 const frame=(title,body,kind='')=>mast+'<section class="phone-play '+kind+'"><h2>'+title+'</h2>'+body+'</section>'
 const back=btn('field','Вернуться к бою')
 if(!d)return '<div class="phone-welcome">'+logo+'</div><div class="phone-bottom"><h2>Выберите команду</h2>'+nav(...names.map((l,i)=>btn('join'+i,l+' · '+g.count[i],i===0)))+'</div>'
 if(g.phase==='setup')return mast+phoneSetup(t)
 if(stats||g.phase==='end')return frame(g.phase==='end'?status():'Статистика','<div class="phone-results">'+(g.phase==='end'?winner():'<img class="prize" src="cup.png" alt="Кубок">')+stat()+'</div>'+(g.phase==='end'?'':back),'phone-summary')
 if(own)return frame('Свой флот','<p>В строю '+left(t)+' из '+d.total+' · Потоплено '+d.dead.length+'</p>'+grid(t,true)+back)
 const turn=g.phase==='battle'&&t===g.turn?'Ваш ход':status()
 const detail=aim>=0?coord(aim):g.last?coord(g.last.k)+' · '+g.last.result:g.phase==='battle'&&t===g.turn?'Коснитесь клетки':''
 return frame('Флот противника','<p>'+turn+(detail?' · '+detail:'')+'</p>'+grid(1-t,false)+
 nav(btn('own','Свой флот'),btn('stats','Статистика'))+
 btn('shoot','Выстрелить',true,!online||t!==g.turn||aim<0||g.phase!=='battle'))
}

let studioPage=0
let wifi=''
function controls(){
 let setup=g.phase==='setup',battle=g.phase==='battle',task=g.phase==='task',locked=!setup
 if(tab===1)return editor()
 if(tab===2)return settings()
 if(linkMode)return connection()
 return row('<h3>'+status()+'</h3>',btn('qr','Телефоны · '+(g.count[0]+g.count[1])))+
 '<fieldset>'+row('Режим','<select id="mode" '+(locked?'disabled':'')+'>'+opts(modes,g.m)+'</select>')+row('Размер поля','<select id="size" '+(locked?'disabled':'')+'>'+opts([6,8,10,12].map(i=>i+' × '+i),[6,8,10,12].indexOf(n))+'</select>')+row('Флот на команду',Array.from({length:4},(_,j)=>(counts[n][j]||0)+' × '+(j+1)).join('　 '))+'</fieldset>'+
 (setup?'<div class="team-controls">'+names.map((l,i)=>'<div>'+btn('team'+i,'<span class="team-caption'+(l.length>12?' team-name-long':'')+'"><span>'+l+' · '+g.count[i]+'</span>'+(g.ready[i]?'<span class="team-ready-tag">Флот готов</span>':'')+'</span>',edit===i)+btn('rename'+i,'<svg aria-label="Переименовать команду" viewBox="0 0 24 24"><path d="m4 20 4-.8L20 7l-4-4L4 15zM13 6l4 4"/></svg>')+'</div>').join('')+'</div>'+
 nav(btn('clear','Всё в док',false,g.ready[edit]),btn('shuffle','Случайно',false,g.ready[edit]),btn('ready',g.ready[edit]?'Изменить':'Готово',false,incomplete(edit)))+
 '<small>Тяните за любую палубу. Клик — поворот. «Всё в док» очищает поле.</small>'+row('Первый ход','<select id="first">'+opts(g.teamNames||(g.m===1?['Мальчик','Девочка']:['Шторм','Риф']),first)+'</select>')+btn('start','Начать бой',true,!canStart()):
 '<fieldset>'+row(names[0]+' · '+left(0),names[1]+' · '+left(1))+(g.last?names[g.last.t]+' · '+coord(g.last.k)+' · '+g.last.result:'Стреляйте по полю соперника')+'</fieldset>'+
 (task?'<b>'+escape(g.item?.name||'Задание ведущего')+'</b>'+nav(btn('prev','Назад',false,!g.page),btn('page','Далее',false,g.page+1>=pages(g.item).length),btn('replay','Повтор',false,!g.item?.url),btn('next',g.won?'Итоги':'Продолжить',true)):nav(btn('undo','Отменить выстрел',false,!g.undo),btn('pass','Передать ход',false,!battle))))+
 connectButtons()
}
function editor(){
 return row('<h3>Медиастудия</h3>',btn('add','Добавить',true))+
 '<small>Задания идут по порядку, затем повторяются. Файлы остаются на диске.</small>'+
 g.lib.slice(index,index+5).map((it,j)=>row(escape(it.name.slice(0,32))+' · '+(it.mode===2?'Песня':'Танец'),nav(btn('item'+(index+j),'Изменить'),btn('remove'+(index+j),'Удалить')))).join('')+
 nav(btn('back','Назад',false,!index),btn('more','Далее',false,index+5>=g.lib.length))
}
function sound(it,scope=document){
 let v=scope.querySelector('video,audio')
 if(!v||!it)return; if(scope===box)v.controls=true
 v.volume=levels.media/100
 v.onerror=()=>notice('Не удалось открыть медиа')
 v.onloadedmetadata=()=>{v.currentTime=Math.min(it.start||0,v.duration||0);if(scope!==box)v.play().catch(()=>{})}
 const startInput=scope===box?$('#start'):null,stopInput=scope===box?$('#stop'):null
 const bounds=()=>[startInput?+startInput.value:it.start||0,stopInput?+stopInput.value:it.stop||0]
 v.onplay=()=>{const [start,stop]=bounds();if(v.currentTime<start||stop&&v.currentTime>=stop)v.currentTime=start}
 v.ontimeupdate=()=>{const [start,stop]=bounds();if(stop&&v.currentTime>=stop){if(it.loop)v.currentTime=start;else v.pause()}}
 v.onended=()=>{if(it.loop){v.currentTime=bounds()[0];v.play().catch(()=>{})}}
}
function modal(h){
 box.classList.toggle('full',h.includes('class="studio"'));box.innerHTML=h
 if(box.classList.contains('full')){
  if(!box.open)box.show()
  shell.inert=true
  $('#shell video,#shell audio')?.pause()
  fitStudio()
 }else if(!box.open)box.showModal()
}
function studio(){
 let d=draft
 modal('<div class="studio"><div><h3>На экране гостей</h3><section>'+media(d,studioPage)+'</section>'+nav(btn('studioPrev','Предыдущая',false,studioPage===0),btn('studioNext','Следующая',false,studioPage>=pages(d).length-1))+nav(btn('cancel','Назад'),btn('save','Применить',true))+'</div><div><select id="kind">'+opts(['Морской пой','Морской танец'],d.mode-2)+'</select><input id="title" placeholder="Название" maxlength="70" value="'+escape(d.name)+'">'+nav(btn('file','Загрузить медиа'),btn('text','Текст TXT'))+'<textarea id="words" maxlength="32000" placeholder="Текст песни">'+escape(d.text)+'</textarea>'+btn('cover',d.cover?'Заполнить':'Вписать',d.cover,d.mode!==3||!d.url)+row('Обрезать, сек','<input type="number" id="start" aria-label="Начало фрагмента, секунды" min="0" step="0.1" value="'+d.start+'"> — <input type="number" id="stop" aria-label="Конец фрагмента, секунды" min="0" step="0.1" value="'+d.stop+'">')+nav(btn('loop',d.loop?'Повтор медиа · вкл.':'Повтор медиа · выкл.',d.loop,!d.url),btn('reset','Сбросить'))+'</div></div>')
 sound(d,box)
 $('#words').oninput=()=>{
  const textPages=pages({text:$('#words').value});studioPage=Math.min(studioPage,textPages.length-1)
  const container=$('.studio .media')
  container.querySelector('small')?.remove()
  const lyrics=container.querySelector('.lyrics')||container.appendChild(Object.assign(document.createElement('div'),{className:'lyrics'}))
  lyrics.textContent=textPages[studioPage]||'';lyrics.hidden=!lyrics.textContent
  $('[data-a=studioPrev]').disabled=studioPage===0
  $('[data-a=studioNext]').disabled=studioPage>=textPages.length-1
 }
}
function readDraft(){
 if(!$('#kind'))return
 Object.assign(draft,{name:$('#title').value,mode:2+Number($('#kind').value),start:Math.max(0,+$('#start').value),stop:Math.max(0,+$('#stop').value),text:$('#words').value})
}
function render(){
 n=g.n;const rawNames=g.teamNames||(g.m===1?['Мальчик','Девочка']:['Шторм','Риф']);names=rawNames.map(escape)
 if(phone){edit=g.me;shell.innerHTML='<article class="mobile-screen">'+mobile()+'</article>';return}
 if(host&&!$('main'))shell.insertAdjacentHTML('beforeend','<main><aside><div id="info"></div><section></section><div id="commands"></div></aside><aside id="panel"></aside></main>')
 if(guest&&!$('section'))shell.innerHTML='<section></section>'
 let st=$('#shell section')
 st.style.setProperty('--bg','url('+bg[g.m]+'.png)')
 st.style.setProperty('--source',['86% 20%','32% 16%','50% 45%','50% 12%'][g.m])
 st.dataset.mode=g.m
 let key=g.scene+'-'+g.m+'-'+JSON.stringify(g.teamNames)+'-'+g.phase+'-'+g.round+'-'+JSON.stringify(g.item)+'-'+g.replay+'-'+g.introAt
 const showingHome=g.scene==='home'||guest&&g.phase==='setup'&&g.scene==='game'
 if(st.dataset.key===key&&g.phase==='task'&&g.scene==='game'&&st.querySelector('video,audio')){
 let l=st.querySelector('.lyrics');if(l)l.textContent=pages(g.item)[g.page]
 }else if(!showingHome||st.dataset.key!==key){
 st.innerHTML=(showingHome?homeLayers:layers)+scene();st.dataset.key=key;sound(g.item,st)
 }
 syncSceneAudio(st)
 if(host){
 info.innerHTML=row(modes[g.m]+' · '+n+' × '+n,'Подключены '+g.count.join(' + '))
 commands.innerHTML=nav(btn('home',icons[3],g.scene==='home'),btn('rules','Правила',g.scene==='rules'),btn('setup','Расстановка',g.scene==='game'&&g.phase==='setup',g.phase!=='setup'),g.phase==='setup'?btn('start-preview','Бой',canStart(),!canStart()):btn('game','Бой',g.scene==='game'),btn('pause',g.phase==='paused'?'▶':icons[4],false,!['battle','paused'].includes(g.phase)),btn('stats',icons[5],g.scene==='stats'),btn('new','Новая игра'))
 if(!document.activeElement?.matches("#ssid,#pass,input[type=range],select"))panel.innerHTML=nav(...['Игра','Редактор','Настройки'].map((l,i)=>btn('tab'+i,l,i===tab)))+controls()
 }
}
let sceneTrack, backgroundAudio, introFinished=0
function syncSceneAudio(stage){
 const activeIntro=g.scene==='home'&&g.introAt&&introFinished!==g.introAt
 const kind=activeIntro?'intro':!host?'':g.scene==='stats'||g.scene==='game'&&g.phase==='end'?'cup':
  g.phase==='task'&&g.scene==='game'||g.scene==='home'&&!g.introAt?'':'background'
 const id=kind==='intro'?'intro:'+g.introAt:kind
 const paused=tab===1||g.phase==='paused'
 if(sceneTrack?.id!==id){
  if(sceneTrack){
   sceneTrack.audio.pause()
   if(sceneTrack.kind!=='background'){sceneTrack.audio.removeAttribute('src');sceneTrack.audio.load()}
   sceneTrack=null
  }
  if(!kind)return
  const player=kind==='background'?(backgroundAudio??=new Audio('background.mp3')):new Audio(kind+'.mp3')
  sceneTrack={kind,id,audio:player}
  player.preload='metadata'
  player.loop=kind==='background'
  player.volume=levels[kind==='cup'?'effects':kind]/100
  if(kind==='intro'){
   const startedAt=g.introAt
   const complete=()=>{
    if(sceneTrack?.audio!==player)return
    introFinished=startedAt;syncSceneAudio(stage)
   }
   player.addEventListener('ended',complete,{once:true})
   player.addEventListener('error',complete,{once:true})
   player.addEventListener('loadedmetadata',()=>{
    if(sceneTrack?.audio!==player)return
    const elapsed=Math.max(0,(Date.now()-startedAt)/1000)
    if(elapsed>=player.duration){complete();return}
    const hero=stage.querySelector('.hero')
    hero?.style.setProperty('--intro-time',player.duration+'s')
    hero?.style.setProperty('--intro-offset',-elapsed+'s')
    hero?.classList.add('intro-playing')
    player.currentTime=elapsed
    if(host)player.play().catch(complete)
   },{once:true})
   return
  }
 }
 if(!sceneTrack||kind==='intro'||!host)return
 if(paused)sceneTrack.audio.pause()
 else if(sceneTrack.audio.paused&&!sceneTrack.audio.ended)sceneTrack.audio.play().catch(()=>{})
}
let battleSounds, effectRun=0
function effect(result){
 if(!levels.effects)return
 battleSounds??=Object.fromEntries(['shot','hit','miss'].map(kind=>[kind,new Audio('effect-'+kind+'.wav')]))
 const run=++effectRun
 for(const player of Object.values(battleSounds)){
  player.pause()
  player.currentTime=0
  player.volume=levels.effects/100
 }
 const impact=battleSounds[result==='Мимо'?'miss':'hit']
 const shot=battleSounds.shot
 const playImpact=()=>{if(run===effectRun&&levels.effects){impact.volume=levels.effects/100;impact.play().catch(()=>{})}}
 shot.onended=playImpact
 shot.play().catch(playImpact)
}
function update(x){
 if(host&&x)windowButtons(x.expanded);if(drag&&x?.phase==='setup'){deferred=x;return}if(drag){drag=deferred=null;cleanDrag()}
 if(!x||g&&x.rev<g.rev)return
 if(x.phase==='setup'&&sel>=x.teams[edit]?.ships.length)sel=-1; if(g?.phase!==x.phase||g?.turn!==x.turn||g?.n!==x.n||g?.m!==x.m||x.last?.k!==g?.last?.k){aim=sel=-1;if(g?.phase==='setup'||g?.n!==x.n||g?.m!==x.m||g?.me!==x.me)stats=own=false}
 let shot=x.last?x.teams.reduce((v,t)=>v+t.shots.length,0):0
 g=x;render()
 if(shot&&shot>oldShot&&!phone){if(host)effect(g.last.result);
 let el=$('.last');if(el)el.animate([{boxShadow:'inset 0 0 20px white',scale:1.55},{boxShadow:'inset 0 0 0 transparent',scale:1}],{duration:650})
 }
 oldShot=shot
}
async function cell(el,right=false){
 let t=+el.parentNode.dataset.team,k=+el.dataset.k,d=g.teams[t]
 if(g.phase==='setup'){
 if(right&&t===edit&&!g.ready[t]){let j=d.ships.findIndex(s=>s.includes(k));if(j>=0)return turnBoat(j,k);return}
 if(t!==edit||g.ready[t])return
 let j=d.ships.findIndex(s=>s.includes(k))
 if(j>=0){sel=j;if(right)return rotate();render()}
 else if(sel>=0){let s=d.ships[sel];await action('move',{t,k,j:sel,v:s[1]===s[0]+n})}
 }else if(g.phase==='battle'&&t===1-g.turn&&(!phone||g.turn===g.me)&&!d.shots.includes(k)&&!FleetWater.waterAround(n,d.dead).has(k)){
 aim=k
 if(phone)render()
 else if(right){render();modal('<h3>'+coord(k)+'</h3>'+btn('shoot','Выстрелить',true)+btn('mark','Оставить прицел')+btn('cancel','Назад'))}
 else await action('fire',{t:g.turn,k})
 }
}
function rotate(){
 let s=g.teams[edit]?.ships[sel]
 if(s)return action('move',{t:edit,j:sel,k:s[0],v:s[1]!==s[0]+n})
}
let pending
function ask(title,f){pending=f;modal('<h3>'+title+'</h3>'+nav(btn('cancel','Назад'),btn('confirm','Подтвердить',true)))}
async function run(a){
 let i=Number(a.slice(-1))
 if(a==='cancel'||a==='mark'){box.close();return}
 if(await extraCommand(a))return
 if(a==='confirm'){box.close();return pending()}
 if(a.startsWith('join'))return action('join',{t:i})
 if(a.startsWith('rename')&&host){
  modal('<form id="team-name-form"><h3>Название команды</h3><input id="team-name" aria-label="Название команды" maxlength="20" value="'+names[i]+'">'+nav(btn('cancel','Отмена'),'<button class="on" type="submit">Сохранить</button>')+'</form>')
  const field=$('#team-name');field.focus();field.select()
  $('#team-name-form').onsubmit=async e=>{e.preventDefault();if(await action('rename',{t:i,name:field.value}))box.close()}
  box.querySelector('[data-a=cancel]').type='button';return
 }
 if(a.startsWith('team')){edit=i;sel=-1;return action('scene',{name:'game'})}
 if(a.startsWith('tab')){tab=i;return closeConnect()}
 if(a==='new')return ask('Начать новую игру?',()=>{linkMode='';tab=0;sel=-1;return action('new',{m:g.m,n})})
 if(a==='start'||a==='start-preview'){
 if(!canStart())return
 let f=()=>action('start',{t:first})
 return g.ready.every(Boolean)?f():ask('Использовать текущие расстановки обеих команд?',f)
 }
 if(a==='shuffle'||a==='ready'){sel=-1;await action(a,{t:edit});if(host&&g.scene!=='game')await action('scene',{name:'game'});return}
 if(a==='rotate')return rotate()
 if(a==='shoot'){box.close();return action('fire',{t:g.turn,k:aim})}
 if(phone&&a==='own'){own=true;stats=false;render();return}
 if(phone&&a==='field'){own=stats=false;render();return}
 if(phone&&a==='stats'){stats=!stats;render();return}
 if(a==='home')return action('home')
 if(['rules','setup','game','stats'].includes(a))return action('scene',{name:a==='setup'?'game':a})
 if(a==='page'||a==='prev')return action('page',{page:g.page+(a==='page'?1:-1)})
 if(a==='more'||a==='back'){index+=a==='more'?5:-5;render();return}
 if(a.startsWith('remove'))return ask('Удалить задание из списка?',()=>{let lib=g.lib.slice();lib.splice(+a.slice(6),1);index=0;action('library',{lib})})
 if(a==='add'||a.startsWith('item')){
 let id=a==='add'?g.lib.length:+a.slice(4)
 studioPage=0
 draft={mode:g.m===3?3:2,loop:false,start:0,stop:0,...g.lib[id],id};return studio()
 }
 if(a==='studioPrev'||a==='studioNext'){readDraft();studioPage+=a==='studioNext'?1:-1;return studio()}
 if(['file','text','cover','loop','reset','save'].includes(a)){
 readDraft()
 if(a==='file'||a==='text'){
 const editing=draft
 let v=await action('pick',{mode:draft.mode,text:a==='text'})
 if(v===undefined||draft!==editing||!box.open)return
 if(a==='file'){Object.assign(draft,v,{start:0,stop:0});if(!draft.name)draft.name=v.name}else draft.text=v
 }else if(a==='reset')Object.assign(draft,{cover:false,loop:false,start:0,stop:0})
 else if(a==='save'){
 const duration=box.querySelector('audio,video')?.duration
 if(!draft.url&&(!draft.text.trim()||draft.mode===3)||draft.stop&&draft.stop<=draft.start||Number.isFinite(duration)&&(draft.start>=duration||draft.stop>duration))return notice('Проверьте медиа и интервал')
 let lib=g.lib.slice();draft.name=draft.name.trim()||'Задание '+(draft.id+1);lib[draft.id]=draft;if(await action('library',{lib}))box.close();return
 }else draft[a]=!draft[a]
 return studio()
 }
 return action(a)
}
document.onclick=e=>{
 if(guest)return
 let b=e.target.closest('button'),c=e.target.closest('i[data-k]')
 if(b?.dataset.a&&!b.disabled)run(b.dataset.a)
 else if(c)cell(c)
}
document.oncontextmenu=e=>{e.preventDefault();let c=e.target.closest('i[data-k]');if(host&&c)cell(c,true)}
document.onchange=e=>{
 let a=e.target
 if(a.id==='adapter'){adapter=+a.value;hideCode();render()}
 if(a.id==='mode'||a.id==='size'){
 let m=+$('#mode').value,size=[6,8,10,12][$('#size').value]
 let f=()=>action('new',{m,n:size})
 if(g.ready.some(Boolean)||g.scene==='game'){render();ask('Заменить расстановку?',f)}else f()
 }
 if(a.id==='first')first=+a.value
 
 if(a.id==='start'){const preview=box.querySelector('audio,video');if(preview&&Number.isFinite(preview.duration))preview.currentTime=Math.min(+a.value,preview.duration)}
 if(a.id==='kind'){const before=draft.mode;readDraft();if(draft.mode!==before&&draft.url){delete draft.url;Object.assign(draft,{start:0,stop:0})}studio()}
}
const counts={6:[3,2,1],8:[3,3,2],10:[4,3,2,1],12:[5,4,3,2]}
const lengths=()=>counts[n].flatMap((q,i)=>Array(q).fill(i+1)).reverse()
const incomplete=t=>g.teams[t].ships.some(s=>!s.length)
const canStart=()=>g.phase==='setup'&&!incomplete(0)&&!incomplete(1)
let drag=null,deferred=null,vertical=false,linkMode='',adapter=0,netInfo={},networkName='',password='',returnScene='game'
const levels={intro:35,background:15,effects:35,media:70}
if(host)try{const old=JSON.parse(localStorage.levels||'{}');for(const key of Object.keys(levels)){const value=old[key]??({effects:old.cup,media:old.music})[key];if(Number.isFinite(value))levels[key]=Math.max(0,Math.min(100,value))}}catch{}
function windowButtons(max){
 let bar=$('header div')
 if(!bar||bar.dataset.max===String(max))return
 bar.dataset.max=max
 bar.innerHTML=[icons[0],max?'<svg viewBox="0 0 24 24"><path d="M8 8V4H20V16H16M4 8H16V20H4Z"/></svg>':icons[1],icons[2]].map((svg,i)=>'<button aria-label="'+['Свернуть',max?'Восстановить':'Развернуть','Закрыть'][i]+'">'+svg+'</button>').join('')
 ;[...bar.children].forEach((el,i)=>el.onclick=e=>{e.stopPropagation();action(['min','max','close'][i])})
}
function fitStudio(){
 if(!box.open||!box.classList.contains('full'))return
 let h=parseFloat(document.body.style.getPropertyValue('--top'))
 box.style.setProperty('--studioScale',Math.min((innerWidth-16)/1320,(innerHeight-h-12)/594))
}
addEventListener('keydown',e=>{if(e.key==='Escape'&&box.open&&box.classList.contains('full'))box.close()})
box.addEventListener('close',()=>{if(box.open)return;shell.inert=false;box.innerHTML='';if(g?.phase==='task'&&g.scene==='game')$('#shell video,#shell audio')?.play().catch(()=>{});draft=null;box.classList.remove('full')})
function connectButtons(){
 return '<footer class="connect">'+['internet','wifi','qr'].map((a,i)=>btn(a,icons[6+i]+'<span>'+['Через интернет','Wi-Fi настроить сеть','Игроки по Wi-Fi'][i]+'</span>',a===linkMode)).join('')+'</footer>'
}
function currentCode(){return linkMode==='wifi'?wifi:linkMode==='qr'?g.links.filter(link=>link.address!=='127.0.0.1')[adapter]?.qr:netInfo.qr}
function lanDetails(){
 const links=g.links.filter(link=>link.address!=='127.0.0.1')
 if(!links.length)return '<small>Подключите компьютер к сети Wi-Fi и откройте этот раздел снова.</small>'
 const select=links.length>1?row('Сетевой адаптер','<select id="adapter" aria-label="Сетевой адаптер">'+opts(links.map(link=>link.label||link.address),adapter)+'</select>'):''
 return select+'<small>Подключите телефоны к той же сети Wi-Fi и отсканируйте QR-код.</small>'
}
function connection(){
 let q=currentCode()
 return row('<h3>Подключение</h3>',btn('backgame','Назад'))+connectButtons()+
 (linkMode==='wifi'?'<div class="credentials"><input id="ssid" placeholder="Название сети" value="'+escape(networkName)+'"><input id="pass" type="password" placeholder="Пароль" value="'+escape(password)+'"></div>'+nav(btn('readssid','Обновить данные'),btn('make','Создать QR')):
 linkMode==='qr'?lanDetails():
 '<small>'+(escape(netInfo.error)|| (netInfo.qr?'Подключение из разных сетей':'Подключение…'))+'</small>'+(netInfo.error?btn('retry','Повторить'):''))+
 (q?'<div class="qrmini"><img alt="QR-код подключения" id="qrcode" src="'+q+'"><span>'+(linkMode==='wifi'?'QR для входа в сеть':'Подключены · '+(g.count[0]+g.count[1]))+'</span></div>'+btn('showqr',g.scene==='qr'?'Скрыть QR на экранах':'Показать QR на экране гостей',true):'')
}
async function hideCode(){if(g.scene==='qr')await action('scene',{name:g.phase==='end'?'game':returnScene})}
async function closeConnect(){linkMode='';await hideCode();render()}
const monitorIcon='<svg viewBox="0 0 42 36" aria-hidden="true"><rect x="3" y="3" width="36" height="24" rx="4"/><path d="M21 27v6m-9 0h18"/></svg>'
function screenCard(role,status){
 return monitorIcon+'<span><strong>'+role+'</strong><b>'+escape(status)+'</b></span>'
}
const soundNames={intro:'Заставка',background:'Фон игры',effects:'Эффекты и кубок',media:'Медиа'}
function settings(){
 let me=g.displays.find(d=>d.local),ds=g.displays.filter(d=>!d.local),d=ds.find(x=>x.id===g.selected)||ds[0]
 const guestStatus=!d?'Второй экран не подключён':g.selected==='all'&&ds.length>1?'Все гостевые':d.name+' · '+d.size
 return '<h3>Экраны</h3><div class="screens"><div>'+screenCard('Экран управления',me?.size||'Определение экрана')+'</div>'+
 btn('picker',screenCard('Экран гостей',guestStatus),false,!d)+'</div>'+
 btn('project',g.shown?'Закрыть экран гостей':'Включить экран гостей',!!g.shown,!d)+
 (g.displayMessage?'<small>'+escape(g.displayMessage)+'</small>':'')+'<h3>Звук</h3>'+
 '<div class="sound-settings">'+Object.keys(soundNames).map(key=>'<label class="volume"><span>'+soundNames[key]+'</span><output>'+levels[key]+'%</output><input type="range" min="0" max="100" data-level="'+key+'" value="'+levels[key]+'" style="--pct:'+levels[key]+'%"></label>').join('')+'</div>' 
}
document.addEventListener('input',e=>{
 let el=e.target,k=el.dataset.level
 if(k){
 levels[k]=+el.value;localStorage.levels=JSON.stringify(levels)
 el.style.setProperty('--pct',el.value+'%');el.previousElementSibling.textContent=el.value+'%'
 if(sceneTrack&&(sceneTrack.kind==='cup'?'effects':sceneTrack.kind)===k)sceneTrack.audio.volume=levels[k]/100
 if(k==='media')document.querySelectorAll('#shell .media video,#shell .media audio,.studio video,.studio audio').forEach(v=>v.volume=levels.media/100)
 }
 if(el.id==='ssid'||el.id==='pass'){
 if(el.id==='ssid')networkName=el.value;else password=el.value
 wifi='';hideCode();$('.qrmini')?.remove();$('[data-a="showqr"]')?.remove()
 }
})
async function extraCommand(a){
 if(['internet','wifi','qr','retry'].includes(a)){
 if(!linkMode||g.scene!=='qr')returnScene=g.scene
 await hideCode()
 linkMode=a==='retry'?'internet':a
 if(linkMode==='internet'){
 const pending=netInfo={};render();const result=await action('internet');
 if(netInfo!==pending||linkMode!=='internet')return
 netInfo=result||{error:'Не удалось подготовить подключение.'}
 }
 render()
 }else if(a==='backgame')await closeConnect()
 else if(a==='readssid'){let name=await action('ssid');if(name){networkName=name;password=wifi='';await hideCode();render()}else notice('Введите название сети вручную')}
 else if(a==='make'){if(!networkName.trim())notice('Введите название сети');else{await hideCode();wifi=await action('wifi',{name:networkName,pass:password});render()}}
 else if(a==='showqr'){
 if(g.scene==='qr')await hideCode()
 else if(currentCode()){
  await action('scene',{name:'qr',kind:linkMode,code:currentCode()})
  const ds=g.displays.filter(d=>!d.local)
  if(!g.shown&&(g.selected!==null||ds.length===1))await action('display',{id:g.selected??ds[0].id})
 }
}
 else if(a==='picker'||a==='project'){
 let ds=g.displays.filter(d=>!d.local)
 if(a==='project'&&g.shown)await action('display',{id:null})
 else if(!ds.length)notice('Отдельный монитор отсутствует')
 else if(ds.length===1){if(a==='project')await action('display',{id:ds[0].id});else notice('Экран гостей · '+ds[0].size)}
 else if(a==='project'&&g.selected!==null)await action('display',{id:g.selected})
 else modal('<h3>Экран гостей</h3>'+ds.map(d=>btn('monitor'+d.id,d.name+' · '+d.size,g.selected===d.id)).join('')+btn('monitorall','Все гостевые дисплеи',g.selected==='all')+btn('cancel','Отмена'))
 }else if(a.startsWith('monitor')){let id=a==='monitorall'?'all':+a.slice(7);box.close();await action('choose',{id})}
 else if(a==='clear'){sel=-1;await action('clear',{t:edit});if(host&&g.scene!=='game')await action('scene',{name:'game'})}
 else if(a==='direction'){vertical=!vertical;render()}
 else return false
 return true
}
function dock(t){
 let f=g.teams[t].ships
 return '<div class="dock">'+counts[n].map((total,i)=>{
 let l=i+1,j=lengths().findIndex((len,j)=>len===l&&!f[j].length),qty=lengths().filter((len,j)=>len===l&&!f[j].length).length
 return '<button data-boat="'+j+'" class="'+(j>=0&&sel===j?'on':'')+'" '+(j<0||g.ready[t]?'disabled':'')+'><span class="sample" style="aspect-ratio:'+l+'"><img src="boat'+l+'.png"></span><span>× '+qty+'</span></button>'
 }).join('')+'</div>'
}
function setupScene(){
 let t=edit,f=g.teams[t].ships
 return '<div class="yard"><div><h2>'+names[t]+'</h2>'+grid(t,true)+'</div><div class="berth"><h2>Док · '+f.filter(s=>s.length).length+' из '+f.length+'</h2>'+dock(t)+btn('direction',vertical?'Вертикально':'Горизонтально',vertical,g.ready[t])+'<small>'+(g.ready[t]?'Флот готов':incomplete(t)?'Перетащите корабль на поле':'Перетащите корабль сюда, чтобы снять с поля')+'</small></div></div>'
}
function phoneSetup(t){
 return grid(t,true)+dock(t)+'<div class="phone-bottom"><h3>Расстановка · '+names[t]+'</h3>'+nav(btn('direction',vertical?'Вдоль ↓':'Вдоль →',vertical),btn('clear','В док',false,g.ready[t]),btn('shuffle','Случайно',false,g.ready[t]))+btn('ready',g.ready[t]?'Изменить':'Готово',true,incomplete(t))+'</div>'
}
function candidate(j,k,v,offset){
 let len=lengths()[j],x=k%n-(v?0:offset),y=Math.floor(k/n)-(v?offset:0)
 if(x<0||y<0||x+(v?1:len)>n||y+(v?len:1)>n)return null
 let cells=Array.from({length:len},(_,i)=>y*n+x+i*(v?n:1))
 let other=g.teams[edit].ships.filter((_,idx)=>idx!==j).flat()
 let valid=!cells.some(a=>other.some(b=>Math.abs(a%n-b%n)<=1&&Math.abs(Math.floor(a/n)-Math.floor(b/n))<=1))
 return {cells,valid}
}
function turnBoat(j,k){
 let ship=g.teams[edit].ships[j],v=ship[1]!==ship[0]+n
 if(ship.length===1)return
 for(let offset of [ship.indexOf(k),...ship.map((_,i)=>i)]){
 let p=candidate(j,k,v,offset)
 if(p?.valid)return action('move',{t:edit,j,k:p.cells[0],v})
 }
 notice('Для поворота нужно свободное место')
}
function cleanDrag(){
 document.querySelectorAll('.okDrop,.badDrop,.lifting').forEach(el=>el.classList.remove('okDrop','badDrop','lifting'))
 $('#floatBoat')?.remove()
}
document.addEventListener('pointerdown',e=>{
 if(!g||guest||g.phase!=='setup'||g.ready[edit]||e.button!==0||!e.isPrimary)return
 let slot=e.target.closest('[data-boat]'),cell=e.target.closest('[data-k]')
 if(!slot&&!cell||slot?.disabled)return
 let board=$('[data-team="'+edit+'"]')
 if(!board||cell&&!board.contains(cell))return
 let k=cell?+cell.dataset.k:-1,j=slot?+slot.dataset.boat:g.teams[edit].ships.findIndex(s=>s.includes(k))
 if(j<0&&sel<0)return
 let empty=j<0;if(empty)j=sel
 let s=g.teams[edit].ships[j],v=s.length?s[1]===s[0]+n:vertical
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,board,j,k,v,slot,empty,offset:Math.max(0,s.indexOf(k))}
 e.target.setPointerCapture(e.pointerId);e.preventDefault()
})
document.addEventListener('pointermove',e=>{
 let d=drag;if(!d||e.pointerId!==d.id)return
 if(!d.moved&&Math.hypot(d.x-e.clientX,d.y-e.clientY)<4)return
 d.moved=true
 let size=d.board.getBoundingClientRect().width/(n+1),len=lengths()[d.j]
 if(!$('#floatBoat')){
 let el=document.createElement('div');el.id='floatBoat';el.className='vessel b'+len;el.innerHTML='<img src="boat'+len+'.png">';document.body.append(el)
 }
 let ghost=$('#floatBoat'),center=(len/2-d.offset-.5)*size
 ghost.style.cssText='position:fixed;z-index:99;width:'+size*len+'px;height:'+size+'px;left:'+(e.clientX-size*len/2+(d.v?0:center))+'px;top:'+(e.clientY-size/2+(d.v?center:0))+'px;transform:rotate('+(d.v?-90:0)+'deg);opacity:.85;pointer-events:none'
 d.board.querySelectorAll('.okDrop,.badDrop').forEach(el=>el.classList.remove('okDrop','badDrop'))
 let over=document.elementFromPoint(e.clientX,e.clientY),c=over?.closest('[data-k]')
 d.toDock=!!over?.closest('.berth,.dock')
 d.p=c&&d.board.contains(c)?candidate(d.j,+c.dataset.k,d.v,d.offset):null
 if(d.p)for(let k of d.p.cells)d.board.querySelector('[data-k="'+k+'"]').classList.add(d.p.valid?'okDrop':'badDrop')
 ghost.style.filter=d.p?.valid||d.toDock?'drop-shadow(0 0 5px #4fc)':'drop-shadow(0 0 5px red)'
})
function finishDrag(e){
 let d=drag;if(!d||d.id!==e.pointerId)return
 drag=null;cleanDrag()
 if(deferred){let x=deferred;deferred=null;let changed=JSON.stringify(g.teams[edit].ships)!==JSON.stringify(x.teams[edit].ships)||x.ready[edit]!==g.ready[edit];update(x);if(changed)return}
 if(e.type==='pointercancel')return
 sel=-1
 if(!d.moved&&!d.empty){
 if(d.slot){sel=d.j;render()}else turnBoat(d.j,d.k)
 }else if(d.toDock&&!d.slot)action('dock',{j:d.j,t:edit})
 else{
 let p=d.moved?d.p:candidate(d.j,d.k,d.v,0)
 if(p?.valid)action('move',{j:d.j,t:edit,k:p.cells[0],v:d.v})
 else if(!d.toDock)notice('Оставьте одну свободную клетку между кораблями')
 }
}
addEventListener('pointerup',finishDrag)
addEventListener('pointercancel',finishDrag)
document.addEventListener('click',e=>{if(g?.phase==='setup'&&e.target.closest('[data-k],[data-boat]'))e.stopImmediatePropagation()},true)

onresize=()=>{fit();fitStudio()};fit()
if(phone){
 document.body.className='phone';shell.innerHTML=phoneLoading('Подключение…')
 for(let ev of ['gesturestart','gesturechange','gestureend','dragstart'])document.addEventListener(ev,e=>e.preventDefault())
 addEventListener('touchstart',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false})
 if(remotePhone){startRemotePhone({update,status(value){const changed=online!==value;online=value;if(g){if(changed)render()}else shell.innerHTML=phoneLoading(value?'Ожидание ведущего…':'Подключение к ведущему…')}}).then(send=>{relayAction=send}).catch(()=>notice('Не удалось открыть интернет-пульт'))}
 else {
 let id=sessionStorage.fleetId||(sessionStorage.fleetId=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'))
 src=location.search+'&id='+id
 let es=new EventSource('/events'+src)
 es.onmessage=e=>{online=true;update(JSON.parse(e.data))}
 es.onerror=()=>{online=false;if(g)render();notice('Переподключение…')}
 }
}else{
 document.body.className=guest?'guest':'host'
 if(guest)shell.innerHTML=''
 else {document.body.prepend($('header'));windowButtons(false)}
 bridge.listen(update);action('init').then(update)
}


