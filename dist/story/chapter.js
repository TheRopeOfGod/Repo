const expand=document.getElementById('expand')
expand.hidden=!document.fullscreenEnabled
expand.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})
const goButton=document.getElementById('go')
addEventListener('keydown',e=>{
 if(e.key==='Enter'&&document.querySelector('#title.on')&&!goButton.disabled&&document.activeElement===document.body){e.preventDefault();goButton.click()}
})
document.querySelector('canvas').addEventListener('webglcontextlost',e=>{
 e.preventDefault()
 document.getElementById('title').classList.add('on')
 document.getElementById('note').textContent='The graphics device stopped responding. Return to the main menu and choose Low in Settings.'
 goButton.disabled=true
})
if(window.BASE==='k/data/'){
 let chapter=new URLSearchParams(location.search).get('chapter')
 if(chapter==='resume')try{chapter=JSON.parse(localStorage.getItem('mukhtar-kufa')).stage}catch{}
 const names={market:['The Market','Find Ibrahim ibn al-Ashtar before the city falls dark.'],fires:['The Signal Fires','Cross the rooftops and light the three signal fires.'],gate:['The Palace Gate','Join Ibrahim and his men at the palace gate.']}
 if(Object.hasOwn(names,chapter)){
   document.querySelector('#title h1').textContent=names[chapter][0]
   document.querySelector('#title .ep').textContent=names[chapter][1]
   document.querySelector('#title').style.setProperty('--shot','url(../'+chapter+'.jpg)')
 }
}
