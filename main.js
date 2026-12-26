'use strict';

const menu = document.querySelector('.menu');
const nav = document.querySelector('#navigation');
const linkList = [...nav.querySelectorAll('a')];
const sections = linkList.map(link => document.querySelector(link.hash));

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
}
menu.addEventListener('click', () => {
  const opening = !nav.classList.contains('open');
  setMenu(opening);
  if (opening) linkList[0].focus({preventScroll:true});
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target) && nav.classList.contains('open')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.topbar') && nav.classList.contains('open')) setMenu(false);
});
window.matchMedia('(max-width: 800px)').addEventListener('change', () => setMenu(false));

let lastActive = -1;
function highlightSection() {
  let index = 0;
  const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3;
  sections.forEach((section, i) => {
    if (bottom || section.getBoundingClientRect().top <= window.innerHeight * .35) index = i;
  });
  if (index === lastActive) return;
  linkList.forEach((link, i) => {
    if (index === i) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  lastActive = index;
}
window.addEventListener('scroll', highlightSection, {passive:true});
window.addEventListener('resize', highlightSection);
highlightSection();

const gallery = document.querySelector('.showcase');
const slides = [...gallery.querySelectorAll('figure')];
const dots = [...gallery.querySelectorAll('.dots button')];
const statusText = document.querySelector('#slide-status');
let current = 0;

function showSlide(target) {
  current = (target + slides.length) % slides.length;
  slides.forEach((slide, i) => {
    const active = i === current;
    slide.classList.toggle('active', active);
    slide.setAttribute('aria-hidden', String(!active));
    dots[i].setAttribute('aria-pressed', String(active));
  });
  statusText.textContent = 'Image ' + (current + 1) + ' sur ' + slides.length + '. ' + slides[current].querySelector('img').alt;
}
dots.forEach((dot,i) => dot.addEventListener('click', () => showSlide(i)));
gallery.querySelector('.previous').addEventListener('click', () => showSlide(current-1));
gallery.querySelector('.next').addEventListener('click', () => showSlide(current+1));
gallery.addEventListener('keydown', event => {
  if (!['ArrowRight','ArrowLeft'].includes(event.key)) return;
  event.preventDefault();
  showSlide(current + (event.key === 'ArrowRight' ? 1 : -1));
  if (dots.includes(event.target)) dots[current].focus();
});
let touchStart;
gallery.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 && !event.target.closest('button') ? event.touches[0] : null;
}, {passive:true});
gallery.addEventListener('touchend', event => {
  if (!touchStart) return;
  const dx = event.changedTouches[0].clientX - touchStart.clientX;
  const dy = event.changedTouches[0].clientY - touchStart.clientY;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)*1.6) showSlide(current + (dx < 0 ? 1 : -1));
  touchStart = null;
}, {passive:true});

const stations = [...document.querySelectorAll('.station')];
const photo = document.querySelector('#photo-poste');
stations.forEach(station => station.addEventListener('click', () => {
  if (station.getAttribute('aria-expanded') === 'true') return;
  stations.forEach(item => {
    const active = item === station;
    item.setAttribute('aria-expanded', String(active));
    document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
  });
  photo.src = 'assets/' + station.dataset.src + '.webp';
  photo.alt = station.dataset.alt;
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    photo.animate([{opacity:.55},{opacity:1}], {duration:270,easing:'ease-out'});
}));

const dialog = document.querySelector('#teaser');
const player = dialog.querySelector('video');
document.querySelector('#teaser-open').addEventListener('click', () => {
  dialog.showModal();
  player.play().catch(() => { /* Les commandes natives restent accessibles. */ });
});
dialog.querySelector('button').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => {
  player.pause();
  player.currentTime = 0;
});

// Les deux illustrations et les quatre vues du restaurant partagent la galerie.
const lightbox = document.querySelector('#gallery-view');
const largePhoto = lightbox.querySelector('.large-photo');
const photoTitle = lightbox.querySelector('#photo-title');
const photoCount = lightbox.querySelector('.count');
const images = [
  ...slides.slice(0, 2).map((slide, i) => ({
    src: slide.querySelector('img').src,
    alt: slide.querySelector('img').alt,
    title: dots[i].getAttribute('aria-label') + ' · Illustration'
  })),
  ...stations.map(station => ({
    src: 'assets/' + station.dataset.src + '.webp',
    alt: station.dataset.alt,
    title: station.querySelector('strong').textContent
  }))
];
let imageIndex = 0;
function viewImage(index) {
  imageIndex = (index + images.length) % images.length;
  const item = images[imageIndex];
  largePhoto.src = item.src;
  largePhoto.alt = item.alt;
  photoTitle.textContent = item.title;
  photoCount.textContent = (imageIndex + 1) + ' / ' + images.length;
  if (!lightbox.open) lightbox.showModal();
}
gallery.querySelector('.enlarge').addEventListener('click', () => viewImage(current));
gallery.querySelector('.slides').addEventListener('click', () => viewImage(current));
document.querySelector('.station-image').addEventListener('click', () => {
  viewImage(2 + stations.findIndex(item => item.getAttribute('aria-expanded') === 'true'));
});
document.querySelector('.lobby').addEventListener('click', () => viewImage(1));
lightbox.querySelector('.viewer-bar button').addEventListener('click', () => lightbox.close());
lightbox.querySelector('.previous').addEventListener('click', () => viewImage(imageIndex - 1));
lightbox.querySelector('.next').addEventListener('click', () => viewImage(imageIndex + 1));
lightbox.addEventListener('click', event => {
  if (event.target === lightbox) lightbox.close();
});
lightbox.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  viewImage(imageIndex + (event.key === 'ArrowRight' ? 1 : -1));
});

// Préférences locales, collection et informations de lancement
(() => {
  const $ = sel => document.querySelector(sel);
  const all = sel => [...document.querySelectorAll(sel)];
  const root = document.documentElement;
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem('ct:'+key)) ?? fallback; }
    catch { return fallback; }
  };
  const save = (key,value) => {
    try { localStorage.setItem('ct:'+key, JSON.stringify(value)); } catch {}
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const prefs = {season:'auto', sound:false, motion:!reduce.matches, companion:true, ...read('prefs',{})};
  const bag = $('#bag'), collection = $('#collection'), popup = $('#roblox');
  for(const d of all('.popup,#tour')){
    d.querySelector('.dismiss').addEventListener('click',()=>d.close());
    d.addEventListener('click',e=>{
      if(e.target!==d) return;
      const r=d.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
    });
  }

  let ctx;
  function pop(prize=false) {
    if(!prefs.sound) return;
    try {
      ctx ??= new (window.AudioContext||window.webkitAudioContext)();
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      const osc=ctx.createOscillator(), envelope=ctx.createGain(), t=ctx.currentTime;
      const end=t+(prize?.19:.075);
      osc.type='sine';
      osc.frequency.setValueAtTime(prize?410:330,t);
      osc.frequency.exponentialRampToValueAtTime(prize?1320:710,end);
      envelope.gain.setValueAtTime(.0001,t);
      envelope.gain.exponentialRampToValueAtTime(prize?.057:.028,t+.008);
      envelope.gain.exponentialRampToValueAtTime(.0001,end);
      osc.connect(envelope).connect(ctx.destination);osc.start(t);osc.stop(end);
    } catch {}
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('button:not(.find),summary,a.btn'))pop();
  },true);

  const first=slides[0].querySelector('img');
  const winter=first.getAttribute('src'), winterAlt=first.alt;
  const seasons={
    classic:['assets/cuisine-en-folie.webp','Illustration des chefs en plein service.','Classique'],
    hiver:[winter,winterAlt,'Noël'],
    ete:['assets/chefs-ete.webp','Illustration des chefs qui servent un burger en bord de mer.','Été'],
    halloween:['assets/chefs-halloween.webp','Illustration des chefs en cuisine le soir d’Halloween.','Halloween']
  };
  function theme() {
    const month=new Date().getMonth()+1;
    const auto=month===12||month===1?'hiver':month===10?'halloween':month>=6&&month<=8?'ete':'classic';
    const name=Object.hasOwn(seasons,prefs.season)?prefs.season:auto;
    root.dataset.season=name;
    const [src,alt,label]=seasons[name];
    first.src=src; first.alt=alt; player.poster=src;
    Object.assign(images[0],{src,alt});
    $('#pref-status').textContent='Thème actif · '+label+(reduce.matches?' · Mouvements réduits sur cet appareil.':'');
    const air=$('.kitchen-air');
    air.querySelectorAll('i').forEach(el=>el.remove());
    if(name!=='classic' && prefs.motion && !reduce.matches){
      for(let i=0;i<24;i++){
        const s=document.createElement('i');
        const size=1.6+Math.random()*2.2;
        s.style.cssText='width:'+size+'px;height:'+size+'px;left:'+Math.random()*98+'%;animation-delay:-'+Math.random()*19+'s;animation-duration:'+(11+Math.random()*16)+'s';
        air.append(s);
      }
    }
  }
  const motion=()=>prefs.motion&&!reduce.matches;
  function sync(){
    $('#season').value=prefs.season;
    $('#sound').checked=prefs.sound;
    $('#motion').checked=motion();$('#motion').disabled=reduce.matches;
    $('#companion').checked=prefs.companion&&motion();$('#companion').disabled=!motion();
    root.classList.toggle('still',!motion());
    if(!prefs.companion||!motion()) $('#buddy').classList.remove('following');
    theme();
  }
  $('#prefs-open').addEventListener('click',()=>$('#options').showModal());
  $('#options').addEventListener('change',e=>{
    const ctrl=e.target;
    prefs[ctrl.id]=ctrl.id==='season'?ctrl.value:ctrl.checked;
    save('prefs',prefs); sync(); pop();
    if(ctrl.id==='season')showSlide(0);
  });
  reduce.addEventListener('change',sync);sync();
  let until=0, nextVisit=0, active=false, x=0,y=0, targetX=0,targetY=0;
  const buddy=$('#buddy');
  function trail(t){
    if(t>until||!motion()||!prefs.companion||$('dialog[open]')||document.hidden){
      buddy.classList.remove('following');active=false;return;
    }
    x+=(targetX-x)*.12;y+=(targetY-y)*.12;
    buddy.style.transform='translate3d('+x+'px,'+(y+Math.sin(t*.009)*3)+'px,0) rotate('+Math.max(-18,Math.min(18,(targetX-x)*.38))+'deg)';
    requestAnimationFrame(trail);
  }
  document.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||!fine.matches||!motion()||!prefs.companion||e.buttons)return;
    targetX=e.clientX+(e.clientX>innerWidth-68?-48:16);
    targetY=e.clientY+(e.clientY>innerHeight-68?-52:18);
    const t=performance.now();
    if(!active&&t>nextVisit&&!$('dialog[open]')){
      x=targetX;y=targetY;until=t+3400;nextVisit=t+19000+Math.random()*12000;
      active=true;buddy.classList.add('following');requestAnimationFrame(trail);
    }
  },{passive:true});
  document.addEventListener('pointerleave',()=>{until=0});
  if(motion()&&'IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting){
        entry.target.classList.remove('waiting');observer.unobserve(entry.target);
      }
    },{rootMargin:'0px 0px 40px 0px'});
    for(const section of all('.section')){
      if(section.getBoundingClientRect().top<innerHeight) continue;
      section.classList.add('enter','waiting');observer.observe(section);
    }
  }

  const clues=[
    'Un gourmand se fait passer pour une icône dans le résumé du jeu.',
    'Un petit curieux surveille le service depuis le bas de la photo du resto.',
    'Un dumpling se réchauffe sur le bord gauche du lobby enneigé, dans la section Progression.',
    'Il adore les pizzas. Regarde tout en haut de la pizzeria.',
    'Un intrus lit le journal du resto. Cherche sur l’image de la chasse.',
    'Les deux fondateurs ont un invité en bas de leur portrait.',
    'Le dernier se cache tout en bas de la page, près des crédits.'
  ];
  const caught=new Set(),spots=all('[data-find]');
  const reward=$('#prize img');
  function restore(){
    caught.clear();
    const saved=read('bag',[]);
    if(Array.isArray(saved))saved.forEach(i=>{if(Number.isInteger(i)&&i>=1&&i<=7)caught.add(i)});
    updateBag();
  }
  function updateBag(){
    const n=caught.size, complete=n===7;
    $('#bag-count').textContent=n+'/7';
    bag.setAttribute('aria-label','Chasse aux dumplings, '+n+' sur 7');
    bag.classList.toggle('full',complete);
    spots.forEach(btn=>{btn.hidden=caught.has(Number(btn.dataset.find))});
    $('.caught-mark').hidden=!caught.has(1);
    $('#collection-title').textContent=complete?'Le dumpling royal !':'Ta collection · '+n+'/7';
    $('#col-state').textContent=complete?'Les sept sont réunis ! Ton fond d’écran est prêt.':'Sept petits raviolis se cachent sur cette page. Touche chacun d’eux pour découvrir la surprise.';
    $('#shelf').replaceChildren(...clues.map((_,i)=>{
      const img=new Image();
      img.src='assets/dumpling.webp';img.alt=(i+1)+(caught.has(i+1)?' trouvé':' à trouver');
      if(caught.has(i+1))img.className='got';return img;
    }));
    $('#pending').hidden=complete;$('#prize').hidden=!complete;
    $('#clue').hidden=true;
    if(complete&&!reward.hasAttribute('src')) reward.src='assets/dumpling-royal.jpg';
  }
  function showBag(){
    $('#clue').hidden=true;
    $('#reset-hunt').textContent='Rejouer';
    collection.showModal();
  }
  let toastTimer;
  for(const btn of spots)btn.addEventListener('click',e=>{
    e.stopPropagation();
    const item=Number(btn.dataset.find);
    if(caught.has(item))return;
    caught.add(item);save('bag',[...caught]);pop(true);
    const toast=$('#toast');clearTimeout(toastTimer);
    toast.classList.remove('visible');
    if(motion()){
      bag.animate([{scale:1},{scale:1.16},{scale:1}],{duration:380});
      const rect=btn.getBoundingClientRect(),to=bag.getBoundingClientRect();
      const token=new Image(48,48);token.src='assets/dumpling.webp';token.alt='';
      token.style.cssText='position:fixed;pointer-events:none;z-index:16;left:'+rect.left+'px;top:'+rect.top+'px';
      document.body.append(token);
      token.animate([{transform:'scale(1.3)'},{transform:'translate('+(to.x-rect.x)+'px,'+(to.y-rect.y)+'px) scale(.5)'}],{duration:580,easing:'ease-in-out'}).onfinish=()=>token.remove();
    }
    updateBag();
    if(caught.size===7){showBag();return}
    toast.textContent='Dumpling trouvé !   '+caught.size+' / 7';
    toast.classList.add('visible');
    toastTimer=setTimeout(()=>toast.classList.remove('visible'),2400);
  });
  restore();window.addEventListener('storage',e=>{if(e.key==='ct:bag')restore()});
  bag.addEventListener('click',showBag);$('[data-hunt]').addEventListener('click',showBag);
  $('#hint').onclick=()=>{
    $('#clue').textContent=clues.find((_,i)=>!caught.has(i+1));$('#clue').hidden=false;
  };
  $('#resume').onclick=()=>collection.close();
  $('#reset-hunt').onclick=e=>{
    if(e.target.textContent==='Rejouer'){e.target.textContent='Confirmer la remise à zéro';return}
    caught.clear();save('bag',[]);updateBag();$('#hint').focus();
  };
  $('[data-lobby]').onclick=()=>viewImage(1);

  const placeId=$('meta[name=roblox-place-id]').content.trim();
  const playable=/^[1-9]\d{0,18}$/.test(placeId);
  const play=$('.play-now'),launch=$('#launch-info');
  function showInfo(e){ e.preventDefault();popup.showModal();if(playable)refreshStats() }
  $('[data-roblox]').addEventListener('click',showInfo);
  if(!playable){
    play.setAttribute('aria-haspopup','dialog');play.addEventListener('click',showInfo);
  } else {
    play.querySelector('small').remove();
    play.href='https://www.roblox.com/games/start?placeId='+placeId;
    launch.href='https://www.roblox.com/games/'+placeId;
    launch.textContent='Fiche Roblox';
    $('#roblox-title').textContent='Cook Together!';
    $('#availability').textContent='Statistiques publiques de l’expérience sur Roblox.';
  }
  const statURL='https://raw.githubusercontent.com/nxaceonly-ctrl/cook-together-site/roblox-stats/stats.json';
  const notice=$('#freshness'), fields=all('[data-stat]');
  const format=new Intl.NumberFormat('fr-FR');
  let loading=false, lastCheck=0, lastDate=0, statTimer;
  async function refreshStats(){
    if(!playable||loading||document.hidden||Date.now()-lastCheck<30000)return;
    notice.hidden=false;
    loading=true;lastCheck=Date.now();
    if(!lastDate)notice.textContent='Lecture des compteurs…';
    try{
      const res=await fetch(statURL,{cache:'no-store',signal:AbortSignal.timeout(8500),credentials:'omit'});
      if(!res.ok)throw Error('Statistiques indisponibles');
      const data=await res.json(),time=Date.parse(data.updatedAt);
      if(data.placeId!==placeId||!Number.isFinite(time)||time>Date.now()+60000||time<lastDate)throw Error('Source incorrecte');
      if(!fields.every(el=>{
        const key=el.dataset.stat,v=data[key];
        return (key==='likes'&&v===null)||(Number.isSafeInteger(v)&&v>=0);
      }))throw Error('Données incorrectes');
      lastDate=time;
      for(const el of fields){
        const value=data[el.dataset.stat];
        el.textContent=value===null?'—':format.format(value);
      }
      notice.textContent=(Date.now()-time>1200000?'Dernier relevé disponible · ':'Mis à jour le ')+new Date(time).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'});
    }catch{
      notice.textContent=lastDate?'Dernier relevé disponible · '+new Date(lastDate).toLocaleString('fr-FR'):'Les compteurs Roblox sont momentanément indisponibles.';
    }finally{loading=false;}
  }
  popup.addEventListener('close',()=>clearInterval(statTimer));
  if(playable){
    popup.addEventListener('toggle',()=>{clearInterval(statTimer);if(popup.open)statTimer=setInterval(refreshStats,60000)});
    document.addEventListener('visibilitychange',()=>{if(popup.open)refreshStats()});
  }
})();

// Projection rectilinéaire du panorama équirectangulaire, même sans WebGL.
(() => {
  const panel=document.querySelector('#tour');
  const canvas=panel.querySelector('canvas'), ctx=canvas.getContext('2d',{alpha:false});
  const status=panel.querySelector('.tour-status');
  const rooms=[...panel.querySelectorAll('[data-room]')];
  const rad=Math.PI/180;
  const poses={cuisine:[-6,-13],salle:[0,-2]};
  let room='', data, sw=0, sh=0, yaw, pitch, zoom, timer, scheduled, loading=0;
  let step=0;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  function reset(){
    [yaw,pitch]=poses[room].map(angle=>angle*rad);
    zoom=1;
  }
  function draw(dragging=false){
    if(!panel.open||!data)return;
    const rect=canvas.getBoundingClientRect();
    const scale=Math.min(devicePixelRatio||1,Math.sqrt((dragging?190000:1850000)/(rect.width*rect.height)));
    const width=Math.max(2,Math.round(rect.width*scale)),height=Math.max(2,Math.round(rect.height*scale));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
    const frame=ctx.createImageData(width,height);
    const out=new Uint32Array(frame.data.buffer);
    const aspect=width/height;
    // Keep an appropriate field of view on narrow phones and wide displays.
    const half=Math.tan((room==='salle'?52:51)*rad)*Math.min(1,Math.max(.49,aspect/1.53))/zoom;
    step=2*half/rect.width;
    const c=Math.cos(pitch),s=Math.sin(pitch),unit=2*half/width;
    const k=sw/(Math.PI*2),offset=sw*(.5+yaw/(Math.PI*2));
    let idx=0;
    for(let j=0;j<height;j++){
      const v=(height*.5-j-.5)*unit;
      const z=c-v*s, y=s+v*c;
      for(let i=0;i<width;i++){
        const x=(i+.5-width*.5)*unit;
        const u=(Math.floor(offset+Math.atan2(x,z)*k)+sw)%sw;
        const row=Math.min(sh-1,Math.max(0,Math.floor(sh*.5-Math.atan2(y,Math.sqrt(x*x+z*z))*k)));
        out[idx++]=data[row*sw+u];
      }
    }
    ctx.putImageData(frame,0,0);
  }
  function render(){
    pitch=clamp(pitch,-85*rad,85*rad);
    yaw=(yaw+Math.PI*3)%(Math.PI*2)-Math.PI;
    zoom=clamp(zoom,.68,2.85);
    if(!scheduled)scheduled=requestAnimationFrame(()=>{ scheduled=0;draw(true); });
    clearTimeout(timer); timer=setTimeout(()=>draw(),145);
  }
  async function load(name){
    const token=++loading;
    room=name;reset();
    data=null;
    for(const button of rooms)button.setAttribute('aria-pressed',String(button.dataset.room===name));
    status.textContent='Chargement…';status.hidden=false;
    const image=new Image();
    image.src='assets/visite-'+name+'.webp';
    try{
      await image.decode();
      if(token!==loading||!panel.open)return;
      const buffer=document.createElement('canvas');
      sw=buffer.width=image.naturalWidth;sh=buffer.height=image.naturalHeight;
      const b=buffer.getContext('2d',{willReadFrequently:true});
      b.drawImage(image,0,0);
      data=new Uint32Array(b.getImageData(0,0,sw,sh).data.buffer);
      buffer.width=buffer.height=0;
      draw();status.hidden=true;
    } catch {
      if(token!==loading)return;
      status.textContent='Panorama indisponible. Retouche le nom de la pièce pour réessayer.';
    }
  }
  const fingers=new Map();
  const gap=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
  canvas.addEventListener('pointerdown',e=>{
    if(!data)return;
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,[e.clientX,e.clientY]);
  });
  canvas.addEventListener('pointermove',e=>{
    const point=fingers.get(e.pointerId);
    if(!point)return;
    const old=fingers.size===2?gap():0;
    fingers.set(e.pointerId,[e.clientX,e.clientY]);
    if(old>2)zoom*=gap()/old;
    else if(fingers.size===1){yaw-=(e.clientX-point[0])*step*.74;pitch+=(e.clientY-point[1])*step*.74}
    render();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>fingers.delete(e.pointerId));
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom*=Math.exp(-clamp(e.deltaY,-140,140)*.0017);render()},{passive:false});
  function move(action){
    if(action==='reset')reset();
    if(action==='left')yaw-=24*rad/zoom;
    if(action==='right')yaw+=24*rad/zoom;
    if(action==='up')pitch+=12*rad/zoom;
    if(action==='down')pitch-=12*rad/zoom;
    if(action==='in')zoom*=1.24;
    if(action==='out')zoom/=1.24;
    render();
  }
  panel.addEventListener('keydown',e=>{
    const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down','+':'in','=':'in','-':'out',Home:'reset'};
    if(Object.hasOwn(keys,e.key)){e.preventDefault();move(keys[e.key])}
  });
  for(const btn of panel.querySelectorAll('[data-view]'))btn.onclick=()=>move(btn.dataset.view);
  for(const btn of rooms)btn.onclick=()=>load(btn.dataset.room);
  for(const btn of document.querySelectorAll('[data-tour]'))btn.addEventListener('click',e=>{
    e.stopPropagation();
    panel.showModal();
    const current=btn.closest('.station-image')?document.querySelector('.station[aria-expanded=true]').dataset.src:'';
    load(current==='salle'?'salle':btn.dataset.tour);
  });
  window.addEventListener('resize',()=>{if(panel.open)render()});
  panel.addEventListener('close',()=>{
    loading++;fingers.clear();data=null;
    clearTimeout(timer);cancelAnimationFrame(scheduled);scheduled=0;canvas.width=1;
  });
})();
;(() => {
  'use strict';
  // Petites figurines en 3D. Maillages et rendu local, sans requête externe.
  const surfaces = document.querySelectorAll('canvas[data-chef]');
  if (!surfaces.length) return;
  const {sin, cos, PI, max, min, abs, sqrt} = Math;
  const tau = 2*PI;
  const add = (a,b) => a.map((v,i)=>v+b[i]);
  const sub = (a,b) => a.map((v,i)=>v-b[i]);
  const mul = (a,k) => a.map(v=>v*k);
  const unit = a => mul(a, 1/(Math.hypot(...a)||1));
  const cross = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a];
  const axes = [[1,0,0],[0,1,0],[0,0,1]], zero = [0,0,0];
  const dir = (R,v) => add(add(mul(R[0],v[0]),mul(R[1],v[1])),mul(R[2],v[2]));
  const rot = (z=0,y=0,x=0) => axes.map(([a,b,c])=>{
    const d = b*cos(x)-c*sin(x), e = b*sin(x)+c*cos(x);
    const f = a*cos(y)+e*sin(y);
    return [f*cos(z)-d*sin(z),f*sin(z)+d*cos(z),e*cos(y)-a*sin(y)];
  });
  const along = v => {
    const y = unit(v), x = unit(cross(y,abs(y[2])>.94 ? axes[1] : axes[2]));
    return [x,y,cross(x,y)];
  };

  function sculpt(serena) {
    const vertices=[], triangles=[];
    let origin=zero, frame=axes;
    function group(center,axesHere,draw) {
      const o=origin, f=frame;
      origin=add(o,dir(f,center));
      frame=axesHere.map(a=>dir(f,a));
      draw();
      origin=o; frame=f;
    }
    function vertex(p,n,c) {
      const pos=add(origin,dir(frame,p)), normal=dir(frame,n);
      vertices.push(...pos,...normal,c>>16,(c>>8)&255,c&255);
    }
    function surface(count,rows,wrap,generate) {
      const first=vertices.length/9;
      for(let j=0;j<=rows;j++) {
        for(let i=0;i<count;i++) {
          generate(i,j);
          if(!j || (!wrap && !i)) continue;
          const b=first+j*count+i, a=i ? b-1 : b+count-1;
          triangles.push(a-count,b-count,a,b-count,b,a);
        }
      }
    }
    // Profil tourné autour de l'axe vertical.
    function spin(center,profile,color,count=20) {
      const last=profile.length-1;
      surface(count,last,true,(i,j)=>{
        const t=tau*i/count,[r,h]=profile[j], [r0,h0]=profile[max(0,j-1)], [r1,h1]=profile[min(last,j+1)];
        const normal=profile[j][2] || unit([h1-h0,r0-r1]);
        vertex(add(center,[r*cos(t),h,r*sin(t)]),[normal[0]*cos(t),normal[1],normal[0]*sin(t)],color);
      });
    }
    function ball(p,r,c,count=14,steps=9) {
      const [x,y,z]=typeof r==='number' ? [r,r,r] : r;
      surface(count,steps,true,(i,j)=>{
        const angle=i*tau/count, a=PI*(j/steps-.5);
        const u=cos(angle)*cos(a), v=sin(a), w=sin(angle)*cos(a);
        vertex(add(p,[x*u,y*v,z*w]),unit([u/x,v/y,w/z]),c);
      });
    }
    function box(p,size,c,bevel=.06,quality=1) {
      const half=mul(size,.5), b=min(...half,bevel);
      const inner=half.map(v=>v-b);
      const coords=inner.map((v,k)=>{
        const pts=[0,v];
        for(let j=1;j<=quality;j++) pts.push(v+b*j/quality);
        return [...pts.slice(1).reverse().map(x=>-x),...pts];
      });
      for(let a=0;a<3;a++) for(const s of [-1,1]) {
        const u=(a+1)%3, v=(a+2)%3;
        surface(coords[u].length,coords[v].length-1,false,(i,j)=>{
          const point=[];
          point[a]=s*half[a];point[u]=coords[u][i];point[v]=coords[v][j];
          const near=point.map((x,k)=>max(-inner[k],min(inner[k],x)));
          const n=unit(sub(point,near));
          vertex(add(add(p,near),mul(n,b)),n,c);
        });
      }
    }
    // Courbes de Bézier à rayon variable pour les mèches et les détails.
    function curve(points,radii,c,steps=10,count=8) {
      const bezier=(pts,t)=> {
        if(pts.length===1)return pts[0];
        return bezier(pts.slice(1).map((b,i)=>add(mul(pts[i],1-t),mul(b,t))),t);
      };
      const path=Array.from({length:steps+1},(_,j)=>bezier(points,j/steps));
      const widths=path.map((_,j)=>typeof radii==='number'?radii:bezier(radii.map(x=>[x]),j/steps)[0]);
      let right;
      surface(count,steps,true,(i,j)=>{
        const a=tau*i/count, f=max(0,j-1), g=min(steps,j+1);
        const tangent=unit(sub(path[g],path[f]));
        if(!i)right=right?unit(cross(tangent,cross(right,tangent))):along(tangent)[0];
        const out=add(mul(right,cos(a)),mul(cross(tangent,right),sin(a)));
        const shift=(widths[f]-widths[g])/(Math.hypot(...sub(path[g],path[f]))||1);
        vertex(add(path[j],mul(out,widths[j])),unit(add(out,mul(tangent,shift))),c);
      });
    }
    function cord(points,r,c) {
      curve(points,r,c);
      ball(points[0],r,c,8,6);
      ball(points[points.length-1],r,c,8,6);
    }
    const skin=0xffc096, blush=0xff8979, black=0x1d1922, ink=0x130c14,
      gold=0xffb52b, white=0xfff8ef, cream=0xf5e2cd, scarlet=0xe91435, wine=0x9b1125,
      chestnut=0x79301c, copper=0xad481d, espresso=0x451721, jacket=serena ? white : 0x292430;
    const darker=serena?wine:0x15131f;
    function face(){
      box(zero,[2.04,1.83,1.78],skin,.39,3);
      for(const s of [-1,1]) {
        ball([s*.61,-.164,.887],[.137,.065,.016],blush);
        if(serena && s===-1){
          ball([-.386,.073,.895],[.113,.204,.044],ink);
          ball([-.411,.147,.937],[.032,.043,.012],white,8,6);
          cord([[-.458,.148,.91],[-.54,.166,.91],[-.572,.242,.91]],.024,ink);
        } else {
          const eye=serena ? [[.226,.05,.91],[.36,.174,.91],[.538,.046,.91]] :
            [[s*.227,.048,.91],[s*.27,.273,.91],[s*.482,.273,.91],[s*.544,.048,.91]];
          cord(eye,.045,ink);
          if(serena) for(let j=0;j<2;j++)cord([[.424+j*.06,.102-j*.033,.91],[.475+j*.071,.155-j*.016,.91]],.020,ink);
        }
      }
      // Bouche ouverte, langue et fossettes.
      const mouth=[[-.354,-.227,.909],[0,-.283,.91],[.354,-.227,.909]];
      const hollow=[[-.354,-.227,.909],[-.268,-.706,.91],[.268,-.706,.91],[.354,-.227,.909]];
      cord(mouth,.042,ink); cord(hollow,.042,ink);
      surface(2,18,false,(i,j)=>{
        const t=j/18, u=1-t;
        const p=i?[-.354*u**3-3*.268*u*u*t+3*.268*u*t*t+.354*t**3,-.227-1.437*u*t,.907]:[-.354+.708*t,-.227-.112*u*t,.907];
        vertex(p,axes[2],ink);
      });
      surface(2,16,false,(i,j)=>{
        const t=j/16, u=1-t;
        vertex([-.244+.488*t,-.465+(i?-.395:.346)*u*t,.915],axes[2],0xff4167);
      });
    }
    function lock(points,r,c) {
      curve(points,r,c,12,10);
      const sheen=points.map(([x,y,z],i)=>[x+.035,y+.01,z+r[i]*.95]);
      curve(sheen,[.001,.055,.05,.001],c===chestnut ? 0xb44a22 : 0xd56b28,11,6);
    }
    function sevenHair(){
      ball([0,.53,-.42],[1.16,.83,.76],espresso,20);
      for(let j=-2;j<=2;j++){
        const x=j*.35;
        curve([[x*.91,.98,-.757],[x*1.14,.748,-1.153],[x*1.19,.166,-1.019],[x*1.17,-.343,-.963]],[.109,.34,.284,.032],j%2?chestnut:0x682216,10,9);
      }
      for(const s of [-1,1]){
        for(let j=0;j<4;j++) {
          const z=.56-.4*j;
          lock([[.67*s,.98,z],[1.16*s,.89,z],[1.21*s,.31,z],[1.09*s,-.376+.048*j,z]],[.16,.278,.215,.025],j%2?chestnut:0x672416);
        }
      }
      lock([[.14,.832,.725],[-.686,1.12,.853],[-.99,.63,.784],[-.846,-.105,.897]],[.199,.351,.255,.035],copper);
      lock([[.033,.812,.868],[-.455,.999,.921],[-.701,.621,.969],[-.55,.336,.907]],[.195,.221,.209,.018],chestnut);
      lock([[-.084,.907,.74],[.748,1.168,.757],[.994,.456,.892],[.868,-.036,.825]],[.127,.356,.226,.044],copper);
      lock([[-.199,.905,.942],[.096,.968,1.12],[.197,.665,1.15],[.086,.164,.993]],[.142,.268,.181,.019],0x933519);
      group([0,1.19,-.068],rot(.02),()=>{
        spin(zero,[[0,-.362],[1.097,-.362],[1.153,-.321],[1.153,.275],[1.133,.3],[0,.3]],black,32);
        for(const y of [-.333,.243])spin([0,y,0],[[1.126,-.038],[1.169,-.036],[1.176,.028],[1.126,.04]],cream,32);
        ball([0,.613,0],[1.235,.741,1.122],white,28,12);
        for(let i=0;i<13;i++) {
          const t=i*tau/13;
          group([sin(t)*.973,.64,cos(t)*.973],rot(0,t,.17),()=>ball(zero,[.412,.582,.435],i%2?white:0xfff4e3,12,10));
        }
        for(const a of [-.464,0,.464]) group([sin(a)*1.165,-.04,cos(a)*1.165],rot(0,a),()=>{
          surface(10,1,true,(i,j)=>{
            const r=j?(i%2?.103:.218):0, t=-tau*i/10;
            vertex([sin(t)*r,cos(t)*r,j?.008:.085],unit([.32*sin(t),.32*cos(t),1]),gold);
          });
        });
      });
    }
    function serenaHair() {
      ball([0,.297,-.557],[1.224,1.008,.78],espresso,24,12);
      for(let j=-2;j<=2;j++){
        const x=j*.367;
        curve([[x*.58,.97,-.672],[x*1.21,.652,-1.499],[x*1.17,-.053,-1.045],[x*1.26,-1.104,-.791]],[.179,.413,.321,.018],j%2?0x652217:0x581d17,11,9);
      }
      ball([0,.777,-.146],[1.236,.655,1.06],chestnut,22,12);
      for(const s of [-1,1]){
        for(let i=0;i<4;i++) {
          const z=.442-.377*i;
          lock([[.67*s,1.12,z],[1.36*s,.706,z],[1.05*s,-.183,z],[1.231*s,-.829,z]],[.229,.357,.283,.022],i%2?chestnut:0x652217);
        }
        lock([[s*.409,.836,.54],[s*1.479,.559,.774],[s*.748,-.416,.696],[s*1.063,-.914,.615]],[.272,.348,.153,.008],chestnut);
        lock([[0,.782,.953],[s*.48,1.389,.891],[s*.795,.128,1.005],[s*1.375,.068,.644]],[.141,.249,.36,.013],copper);
        lock([[s*.022,.784,.938],[s*.715,1.564,.832],[s*.821,.322,.948],[s*1.3,.276,.673]],[.126,.336,.226,.007],chestnut);
      }
      // Queue de cheval.
      ball([.305,1.002,-.924],.497,wine);
      for(let i=0;i<7;i++){
        const angle=i*tau/7, x=.31*cos(angle), z=.273*sin(angle);
        curve([[.317,1.032,-.86],[.684+x,2.273,-1.74+z],[.952+x,.578,-1.682+z],[1.443+x,-.623,-1.282+z],[.43,-.681,-.852]],[.143,.494,.428,.33,.001],i%3?chestnut:copper,19,10);
      }
      const band = t=>[1.239*sin(t),1.366*cos(t)-.052,-.007];
      for(let i=-6;i<6;i++) {
        const a=i*.224;
        curve([band(a),band(a+.112),band(a+.224)],.17,scarlet,3);
        const b=band(a+.1);
        ball([b[0]+sin(a)*.103,b[1]+cos(a)*.126,b[2]+.086],.043,white,8,6);
      }
      group([.184,1.432,.499],rot(-.084),()=>{
        for(const s of [-1,1]) {
          group([s*.417,.113,0],rot(s*.367),()=>{
            ball(zero,[.542,.264,.181],scarlet,16);
            for(const [x,y,z] of [[-.19,.06,.163],[.051,-.071,.175],[.218,.08,.146],[.33,-.069,.12]])
              ball([s*x,y,z],.05,white,8,6);
          });
        }
        ball(zero,[.203,.184,.221],0xf5213d);
      });
    }
    function uniform(){
      for(const side of [-1,1]) {
        const x=side*.406;
        group([x,-1.353,0],rot(side*.054),()=>{
          box([0,-.583,-.001],[.739,1.162,.811],serena?0x343043:0x27232f,.11);
          box([0,-1.128,.104],[.782,.454,1.062],serena?0xb61531:black,.125,2);
          box([0,-1.315,.104],[.799,.12,1.087],serena?cream:0x16121a,.053);
          box([0,-1.05,.597],[.461,.059,.054],serena?white:gold,.024);
        });
      }
      box([0,-.761,0],[1.666,1.584,1.07],jacket,.162,2);
      box([0,-1.348,.016],[1.727,.415,1.121],darker,.109);
      if(serena){
        box([0,-1.039,0],[1.801,.288,1.156],scarlet,.09);
        box([0,-1.434,.426],[1.673,.864,.346],0xc8112e,.099);
        box([0,-1.612,.595],[.881,.38,.058],gold,.028);
        box([0,-1.59,.607],[.837,.343,.066],wine,.026);
        ball([0,-1.556,.651],[.097,.083,.024],gold);
        for(const s of [-1,1])group([.29*s,-1.087,-.62],rot(.192*s),()=>{
          ball(zero,[.35,.206,.15],scarlet);
          box([0,-.29,0],[.212,.638,.118],wine,.036);
        });
        ball([0,-1.108,-.762],.166,scarlet);
      }else{
        box([-.256,-.865,.535],[.038,1.371,.046],gold,.015);
        box([0,-1.389,.061],[1.775,.087,1.068],gold,.039);
      }
      for(const s of [-1,1]) for(const y of [-.426,-.73,...(serena?[]:[-1.047])])
        ball([.357*s,y,.556],[.091,.091,.052],gold);
      for(const s of [-1,1]) {
        cord([[0,-.271,.598],[.437*s,-.099,.58],[.628*s,.029,.414]],.093,scarlet);
      }
      group([.03,-.268,.634],rot(.29),()=>{
        ball([-.076,-.155,.017],[.122,.224,.069],scarlet);
        ball([.134,-.186,0],[.109,.201,.066],wine);
        ball(zero,[.166,.133,.123],scarlet);
      });
    }
    function burger(){
      const layers=[
        [.06,.202,.493,0xe68c28],[.192,.18,.55,0x793420],
        [.276,.158,.552,0xbe1a28],[.405,.093,.554,0x6dad21]
      ];
      for(const [h,size,r,c] of layers)spin([0,h,0],[[0,-size/2],[r*.89,-size/2],[r,-size*.3],[r,size*.31],[r*.906,size/2],[0,size/2]],c,22);
      group([0,.343,0],rot(0,.27),()=>box(zero,[.971,.065,.981],0xffb514,.032));
      ball([0,.511,0],[.575,.28,.571],0xffa43d,22,10);
      for(let i=0;i<17;i++) {
        const a=i*2.39, r=sqrt((i+.5)/17);
        ball([.532*cos(a)*r,.516+.282*sqrt(1-.855*r*r),.532*sin(a)*r],[.032,.014,.026],white,6,4);
      }
    }
    function fries(){
      for(let i=0;i<11;i++) {
        const x=(i%5)*.167-.36, z=Math.floor(i/5)*.158-.15;
        group([x,.693+.083*sin(3.43*i),z],rot(-x*.81,0,.1*sin(i)),()=>{
          box(zero,[.141,.824,.135],i%2?0xffbe30:0xff9b0a,.029);
        });
      }
      box([0,.34,0],[.978,.66,.587],scarlet,.106,2);
      box([0,.591,0],[.995,.081,.604],gold,.033);
      // Emblème de la toque.
      for(const s of [-1,0,1])ball([.121*s,.345-.046*abs(s),.292],[.102,.102,.018],white,10,7);
      box([0,.22,.295],[.284,.146,.032],white,.015);
      box([0,.144,.295],[.284,.038,.032],gold,.013);
    }
    function arms(){
      for(const s of [-1,1]){
        const up=serena ? s===1 : s===-1;
        const shoulder=[.975*s,-.31,0];
        const end=up?[1.337*s,-.989,.827]:[1.327*s,-1.284,.059];
        const tilt=along(sub(shoulder,end));
        const length=Math.hypot(...sub(shoulder,end));
        group(end,tilt,()=>{
          box([0,length*.525,0],[.69,length+.404,.749],jacket,.184,2);
          box([0,.083,0],[.711,.179,.78],serena?cream:black,.074);
          box([0,.123,0],[.729,.065,.791],serena?scarlet:gold,.029);
        });
        if(up){
          group([1.303*s,-1.003,1.073],rot(0,.055*s,.022),()=>{
            box(zero,[.669,.459,.751],skin,.154,2);
            spin([0,.245,.033],[[0,-.05],[.522,-.05],[.727,.039],[.734,.079],[0,.081]],white,28);
            group([0,.336,.045],axes,serena?fries:burger);
          });
        }else{
          group(add(end,[.012*s,-.226,.042]),tilt,()=>box(zero,[.617,.519,.627],skin,.14,2));
        }
      }
    }
    uniform();arms();
    group([0,.824,.035],rot(serena?-.068:.083,serena?-.062:.062),()=>{
      face();
      if(serena)serenaHair();else sevenHair();
    });
    return {v:Float32Array.from(vertices),f:Uint32Array.from(triangles)};
  }
  // Projection, éclairage, puis test de profondeur par pixel.
  function renderer(canvas,mesh,serena) {
    const {v,f}=mesh, p=new Float32Array(v.length/9*6);
    const ctx=canvas.getContext('2d');
    let zbuf, frame;
    return function draw(theta,fast=false) {
      const ratio=min((fast ? 1.15 : 2.3), (fast ? 424 : 864)/max(canvas.clientWidth,canvas.clientHeight,1));
      const w=Math.round(canvas.clientWidth*ratio), h=Math.round(canvas.clientHeight*ratio);
      if(!w || !h)return;
      if(!frame || w!==canvas.width || h!==canvas.height){
        canvas.width=w;canvas.height=h;
        zbuf=new Float32Array(w*h);
        frame=ctx.createImageData(w,h);
      }
      zbuf.fill(-1e7);
      const data=frame.data;
      data.fill(0);
      const cy=cos(theta),sy=sin(theta),sx=.137,cx=sqrt(1-sx*sx);
      const k=min(w/5.38,h/(serena?6.17:6.72));
      for(let j=0,i=0;j<v.length;j+=9,i+=6){
        const x=cy*v[j]+sy*v[j+2],z=cy*v[j+2]-sy*v[j],y=v[j+1];
        p[i]=w*.5+x*k;
        p[i+1]=h*.5-(cx*y-sx*z+(serena?-.026:-.355))*k;
        p[i+2]=(sx*y+cx*z)*k;
        const u=cy*v[j+3]+sy*v[j+5],q=cy*v[j+5]-sy*v[j+3],b=cx*v[j+4]-sx*q,d=sx*v[j+4]+cx*q;
        const key=max(0,-.466*u+.659*b+.59*d);
        const edge=max(0,.757*u+.424*b-.49*d);
        const back=max(0,-.799*u+.229*b-.553*d);
        const flat=.717+.343*key+.049*b;
        const spec=max(0,-.263*u+.376*b+.889*d)**27;
        p[i+3]=v[j+6]*(flat+.04)+spec*37+93*edge**3+68*back**3;
        p[i+4]=v[j+7]*flat+spec*34+58*edge**3+12*back**3;
        p[i+5]=v[j+8]*(flat+.025)+spec*29+23*edge**3+31*back**3+4;
      }
      for(let j=0;j<f.length;j+=3){
        const a=f[j]*6,b=f[j+1]*6,c=f[j+2]*6;
        const ax=p[a],ay=p[a+1],bx=p[b],by=p[b+1],cx=p[c],cy=p[c+1];
        const e=bx-ax,f1=by-ay,g=cx-ax,h1=cy-ay;
        const det=e*h1-f1*g;
        if(abs(det)<.0002)continue;
        const x0=max(0,Math.ceil(min(ax,bx,cx))), x1=min(w-1,Math.floor(max(ax,bx,cx)));
        const y0=max(0,Math.ceil(min(ay,by,cy))), y1=min(h-1,Math.floor(max(ay,by,cy)));
        const du=h1/det,dv=-f1/det;
        for(let y=y0;y<=y1;y++){
          let u=(x0-ax)*du-(y-ay)*g/det, v=(x0-ax)*dv+(y-ay)*e/det;
          for(let x=x0;x<=x1;x++,u+=du,v+=dv){
            const r=1-u-v;
            if(u<-.00001||v<-.00001||r<-.00001)continue;
            const i=x+y*w;
            const depth=r*p[a+2]+u*p[b+2]+v*p[c+2];
            if(depth<=zbuf[i])continue;
            zbuf[i]=depth;
            const l=i*4;
            data[l]=r*p[a+3]+u*p[b+3]+v*p[c+3];
            data[l+1]=r*p[a+4]+u*p[b+4]+v*p[c+4];
            data[l+2]=r*p[a+5]+u*p[b+5]+v*p[c+5];
            data[l+3]=255;
          }
        }
      }
      if(!fast){
        const step=max(1,Math.round(.064*k));
        const taps=[1,-1,w,-w,w+1,-w-1,w-1,1-w].map(s=>s*step);
        for(let j=0;j<zbuf.length;j++){
          if(!data[j*4+3])continue;
          let occlusion=0;
          for(let n=0;n<taps.length;n++){
            const dz=(zbuf[j+taps[n]]-zbuf[j])/step;
            if(dz>.56&&dz<5)occlusion+=min(1,dz-.56,5-dz);
          }
          const shade=1-occlusion*.052;
          for(let channel=0;channel<3;channel++)data[j*4+channel]*=shade;
        }
      }
      ctx.putImageData(frame,0,0);
    };
  }
  /* UI */
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const still=()=>motion.matches||document.documentElement.classList.contains('still');
  surfaces.forEach(canvas=>{
    const serena=canvas.dataset.chef==='serena';
    const home=serena ? .286 : -.286;
    let angle=home, goal=home, render, inView=false, pointer=null, frame, delay, idle;
    const card=canvas.closest('.chef-card');
    canvas.tabIndex=0;
    canvas.style.touchAction='pan-y pinch-zoom';
    canvas.style.cursor='grab';
    if(!canvas.hasAttribute('aria-label'))canvas.setAttribute('aria-label','Figurine 3D de '+(serena?'Serena':'Seven')+'. Fais glisser ou utilise les flèches pour tourner.');
    function idleMotion(){
      if(still()||!inView||pointer!==null||document.hidden||!canvas.animate){
        if(idle){idle.cancel();idle=null;}
        return;
      }
      if(!idle)idle=canvas.animate([{translate:'0 0'},{translate:'0 -3px'},{translate:'0 0'}],{
        duration:serena?4450:4820,iterations:Infinity,easing:'ease-in-out'
      });
    }
    motion.addEventListener('change',idleMotion);
    new MutationObserver(idleMotion).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',idleMotion);
    function paint(fast=false){
      if(!render) render=renderer(canvas,sculpt(serena),serena);
      render(angle,fast);
    }
    function refresh(){
      if(!inView || pointer!==null)return;
      clearTimeout(delay);
      delay=setTimeout(()=>{if(inView && pointer===null) paint();},render ? 95 : 0);
    }
    if('ResizeObserver' in window)new ResizeObserver(refresh).observe(canvas);
    else window.addEventListener('resize',refresh);
    if('IntersectionObserver' in window) {
      new IntersectionObserver(([entry])=>{
        inView=entry.isIntersecting;
        idleMotion();
        if(inView)refresh();
      },{rootMargin:'320px 0px'}).observe(canvas);
    }else{
      inView=true;refresh();idleMotion();
    }
    function turn(step) {
      cancelAnimationFrame(frame);
      clearTimeout(delay);
      goal=step ? goal+step*PI/4 : home;
      const start=angle, distance=Math.atan2(sin(goal-start),cos(goal-start));
      if(still()||!inView){angle=goal;paint();return;}
      let time;
      function animate(now){
        if(time===undefined)time=now;
        const t=still() ? 1 : min(1,(now-time)/300);
        angle=start+distance*(1-(1-t)**3);
        if(t===1){angle=goal;paint();return;}
        paint(true);
        frame=requestAnimationFrame(animate);
      }
      frame=requestAnimationFrame(animate);
    }
    card?.querySelectorAll('[data-turn]').forEach(button=>{
      button.addEventListener('click',()=>turn(Number(button.dataset.turn)));
    });
    canvas.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','Home'].includes(event.key))return;
      event.preventDefault();
      turn(event.key==='Home'?0:event.key==='ArrowRight'?1:-1);
    });
    let x,y,initial;
    canvas.addEventListener('pointerdown',event=>{
      if(!event.isPrimary||event.button!==0||pointer!==null)return;
      pointer=event.pointerId;
      initial=goal=angle;
      x=event.clientX;y=event.clientY;
      canvas.setPointerCapture(pointer);
      canvas.style.cursor='grabbing';
      clearTimeout(delay);
      cancelAnimationFrame(frame);
      idleMotion();
    });
    canvas.addEventListener('pointermove',event=>{
      if(event.pointerId!==pointer)return;
      const delta=event.clientX-x;
      if(initial===angle && abs(delta)<max(3,abs(event.clientY-y)))return;
      angle=goal=initial+delta*tau/max(230,canvas.clientWidth);
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>paint(true));
    });
    function release(event) {
      if(event.pointerId!==pointer)return;
      pointer=null;
      canvas.style.cursor='grab';
      cancelAnimationFrame(frame);
      idleMotion();
      frame=requestAnimationFrame(()=>paint());
    }
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,release);
  });
})();
