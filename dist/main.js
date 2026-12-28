const $=q=>document.querySelector(q),score=$('#score'),overlay=$('#overlay'),panel=$('#panel'),gallery=$('#gallery'),choices=$('#choices')
function read(k){try{return localStorage.getItem(k)}catch{return null}}
function write(k,v){try{localStorage.setItem(k,v)}catch{}}
let store={};try{store=JSON.parse(read('mukhtar-kufa')||'{}')||{}}catch{}
let sound=read('kufa-audio')!=='0',q=store.q||'auto',index=0,scene=0,active=false
let tracks=['market','fires','gate','farm','warrior','well'],names=['The market','The signal fires','The palace gate','The wounded guest','Mukhtar · Field armor','The stone well']
score.volume=.36
function audio(){
 score.muted=!sound
 $('#waves').setAttribute('d',sound?'M15 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m0-6-6 6')
 $('#sound').setAttribute('aria-pressed',sound)
 if(active&&sound)score.play().catch(()=>{})
}
function unlock(){if(!active){active=true;audio()}}
document.addEventListener('pointerdown',unlock,{once:true});audio()
function toggle(){sound=!sound;store.mute=!sound;write('mukhtar-kufa',JSON.stringify(store));write('kufa-audio',sound?'1':'0');audio()}
$('#sound').onclick=toggle
if(!document.fullscreenEnabled)$('#full').hidden=true
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})
function hide(){overlay.hidden=gallery.hidden=true;panel.innerHTML='';document.activeElement?.blur()}
function row(label,fn,detail=''){
 const e=document.createElement('button');e.className='row';e.innerHTML='<span>'+label+'</span><b>'+detail+'</b>';e.onclick=fn;panel.append(e);return e
}
function page(label,content=''){
 panel.innerHTML='<small>The Night of Kufa</small><h3>'+label+'</h3>'+content;overlay.hidden=false
}
function settings(){
 page('Settings')
 row('Picture quality',()=>{let options=['auto','high','medium','low'];q=options[(options.indexOf(q)+1)%4];if(q==='auto')delete store.q;else store.q=q;write('mukhtar-kufa',JSON.stringify(store));write('mukhtar-q',q);settings()},q)
 row('Sound',()=>{toggle();settings()},sound?'On':'Off')
 const hint=document.createElement('p');hint.textContent=({auto:'Adjusts resolution to keep motion smooth.',high:'Full shadows, detailed cloth, foliage and reflections. Best on a dedicated GPU.',medium:'Reduced shadows and foliage with reflections enabled.',low:'Simpler reflections, fewer people and lower resolution for smaller screens.'})[q];panel.append(hint)
 row('Back',hide)
}
function controls(){
 let lines=[['Move · run','W A S D · Shift'],['Look · zoom','Mouse · wheel'],['Ride · interact','E'],['Crouch','C'],['Climb · jump · roll','Space'],['Strike · heavy strike','Left click · F'],['Guard · parry','Right click'],['Dialogue choice','1 / 2 / 3'],['Hide HUD · pause','H · Esc']]
 page('Controls',lines.map(([k,v])=>'<div class="line">'+k+'<b>'+v+'</b></div>').join('')+'<p>Click the game to capture the mouse. If it stays visible, move it to either edge to keep turning. In the prologue, follow the timed prompts. On touchscreens, move on the left and look on the right.</p>')
 row('Back',hide)
}
function launch(stage){
 if(location.protocol==='file:'){page('Local play','<p>Run the included local server, then open the address in the readme. The game loads 3D assets over HTTP.</p>');row('Back',hide);return}
 let c=document.createElement('canvas'),gl=c.getContext('webgl2')
 if(!gl||!gl.getExtension('EXT_color_buffer_float')){
  page('Graphics unavailable','<p>This browser needs WebGL 2 and floating-point color support to run the game. Open the game link in Chrome or Edge with graphics acceleration enabled.</p>')
  row('Compare game scenes',()=>compare(stage==='resume'?0:tracks.indexOf(stage)));row('Back',hide);return
 }
 gl.getExtension('WEBGL_lose_context')?.loseContext()
 location.href=stage==='farm'?'story/farm.html':'story/index.html?chapter='+stage
}
function chapters(){
 page('Chapters')
 ;[3,0,1,2].forEach((i,j)=>{
 let b=row('',()=>launch(tracks[i]));b.className='scene';b.innerHTML='<small>'+['Prologue','Chapter I','Chapter II','Chapter III'][j]+'</small>'+names[i];b.style.backgroundImage='linear-gradient(90deg,#090706eb,transparent),url('+tracks[i]+'.jpg)'
 })
 row('Back',hide)
}
function compare(i){
 hide();scene=(i+tracks.length)%tracks.length;gallery.hidden=false
 $('#new').src=tracks[scene]+'.jpg';$('#old').src=tracks[scene]+'-before.jpg';$('.gallerybar strong').textContent=names[scene]
}
$('#prev').onclick=()=>compare(scene-1);$('#next').onclick=()=>compare(scene+1);$('#leave').onclick=hide
$('#compare input').oninput=e=>$('#compare').style.setProperty('--split',e.target.value+'%')
let mid=store.stage&&!store.done
let entries=[[mid?'Continue':'Begin story',()=>launch(mid?'resume':'market')],['Chapters',chapters],['Gallery',()=>compare(0)],['Settings',settings],['Controls',controls]]
function select(i){index=(i+entries.length)%entries.length;[...choices.children].forEach((b,j)=>b.classList.toggle('active',index===j))}
entries.forEach(([label,fn],i)=>{let b=document.createElement('button');b.textContent=label;b.onclick=fn;b.onpointerenter=()=>select(i);b.onfocus=()=>select(i);choices.append(b)});select(0)
overlay.onclick=e=>{if(e.target===overlay)hide()}
addEventListener('keydown',e=>{
 unlock()
 if(e.key==='Escape'){hide();return}
 if(!gallery.hidden){if(e.target.tagName!=='INPUT'){if(e.key==='ArrowLeft')compare(scene-1);if(e.key==='ArrowRight')compare(scene+1)}return}
 if(!overlay.hidden)return
 if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();document.activeElement?.blur();select(index+(e.key==='ArrowDown'?1:-1))}
 if(e.key==='Enter'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();entries[index][1]()}
})
const c=$('#ashes'),x=c.getContext('2d')
function resize(){c.width=innerWidth;c.height=innerHeight}
resize();addEventListener('resize',resize)
const sparks=Array.from({length:64},()=>[Math.random(),Math.random(),Math.random(),Math.random()])
function dust(ms){
 const t=ms*.001;x.clearRect(0,0,c.width,c.height)
 for(let [a,b,r,s] of sparks){
 let f=(b+t*(.026+r*.018))%1
 x.globalAlpha=Math.sin(f*Math.PI)*.8;x.fillStyle=s>.5?'#ff8b38':'#ffb74c'
 x.beginPath();x.ellipse(c.width*a+Math.sin(t*.7+s*22)*16+c.width*.04*f,c.height*(1-f*.68),.38+r*.64,.6+1.6*r,-.6,0,Math.PI*2);x.fill()
 }requestAnimationFrame(dust)
}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)dust(0)
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
