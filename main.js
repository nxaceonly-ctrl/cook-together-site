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

  // Seul un relevé récent de l'univers correspondant permet le lancement direct.
  const placeId=$('meta[name=roblox-place-id]').content;
  const universeId=$('meta[name=roblox-universe-id]').content;
  const url='https://raw.githubusercontent.com/nxaceonly-ctrl/cook-together-site/roblox-stats/stats.json';
  const play=$('.play-now'), chip=play.querySelector('small'), launch=$('#launch-info');
  const title=$('#roblox-title'), availability=$('#availability');
  const notice=$('#freshness'), fields=all('[data-stat]');
  const format=new Intl.NumberFormat('fr-FR');
  let loading=false, lastCheck=0, lastDate=0, current=null, direct=false;

  function updateGame(){
    const stale=Date.now()-lastDate>3600000;
    const known=current!==null;
    direct=known && current.public && !stale;
    play.href=direct?'https://www.roblox.com/games/start?placeId='+placeId:launch.href;
    if(direct)play.removeAttribute('aria-haspopup');
    else play.setAttribute('aria-haspopup','dialog');
    chip.hidden=direct;
    chip.textContent=known&&current.public&&stale?'Roblox':'Bientôt';
    title.textContent=direct?'Cook Together!':known&&current.public?'Accès à vérifier':'Bientôt en jeu';
    if(direct){
      availability.textContent='Les statistiques de Cook Together! sur Roblox sont relevées environ toutes les dix minutes.';
    }else if(known&&current.public){
      availability.textContent='Le dernier relevé date de plus d’une heure. Vérifie la disponibilité sur Roblox.';
    }else{
      availability.textContent='Le jeu est encore privé. Dès son ouverture sur Roblox, tu pourras lancer ta partie ici.';
    }
    for(const field of fields){
      const value=direct?current[field.dataset.stat]:null;
      field.textContent=Number.isSafeInteger(value)&&value>=0?format.format(value):'—';
    }
    notice.hidden=false;
    if(!known){
      notice.textContent=loading?'Vérification en cours…':'Vérification momentanément indisponible. Consulte la fiche Roblox.';
    }else if(!current.public){
      notice.textContent='Les compteurs apparaîtront à l’ouverture du jeu.';
    }else{
      const stamp=new Date(lastDate).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'});
      const missing=fields.every(node=>node.textContent==='—');
      notice.textContent=missing&&!stale?'Les compteurs ne sont pas encore disponibles.':'Dernier relevé · '+stamp;
    }
  }

  async function refreshStats(){
    if(loading||document.hidden||Date.now()-lastCheck<30000)return;
    loading=true;lastCheck=Date.now();
    const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),9000);
    try{
      const res=await fetch(url,{cache:'no-store',signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      if(!res.ok)throw Error('Indisponible');
      const data=await res.json(),time=Date.parse(data.updatedAt);
      if(data.placeId!==placeId||data.universeId!==universeId||typeof data.public!=='boolean'||
         !Number.isFinite(time)||time>Date.now()+300000||time<lastDate)throw Error('Source incorrecte');
      current=data;lastDate=time;
    }catch{ /* Conserver le dernier état confirmé en cas de coupure. */ }
    finally{clearTimeout(timeout);loading=false;updateGame()}
  }
  function showInfo(){
    refreshStats();
    updateGame();
    popup.showModal();
  }
  play.addEventListener('click',event=>{
    updateGame();
    if(direct||event.ctrlKey||event.metaKey||event.shiftKey)return;
    event.preventDefault();
    showInfo();
  });
  $('[data-roblox]').addEventListener('click',showInfo);
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden){updateGame();refreshStats()}
  });
  window.addEventListener('pageshow',refreshStats);
  setInterval(()=>{if(!document.hidden){updateGame();refreshStats()}},120000);
  refreshStats();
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
  // Seuls les aperçus publics émis par le CDN Roblox peuvent alimenter la visionneuse.
  function robloxURL(raw) {
    const u=new URL(raw);
    if(u.protocol!=='https:'||!/^[a-z0-9-]+\.rbxcdn\.com$/.test(u.hostname)||u.search||u.hash||u.port||u.username||u.password)
      throw Error('Aperçu Roblox indisponible');
    return u.href;
  }
  function resource(ref){
    if(typeof ref!=='string')throw Error('Ressource invalide');
    if(ref.startsWith('https://'))return robloxURL(ref);
    if(!/^[a-zA-Z0-9_-]{16,180}$/.test(ref))throw Error('Identifiant de ressource invalide');
    let shard=31;
    for(let i=0;i<ref.length;i++)shard ^= ref.charCodeAt(i);
    return 'https://t'+(shard%8)+'.rbxcdn.com/'+ref;
  }
  async function grab(url,type,bytes) {
    const ctrl=new AbortController();
    const timer=setTimeout(()=>ctrl.abort(),18000);
    try{
      const response=await fetch(url,{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:type==='json'?'no-store':'default'});
      if(!response.ok||Number(response.headers.get('Content-Length'))>bytes)throw Error('Aperçu indisponible');
      const blob=await response.blob();
      if(blob.size>bytes)throw Error('Taille de la ressource incorrecte');
      if(type==='blob')return blob;
      const body=await blob.text();
      return type==='json'?JSON.parse(body):body;
    }finally{clearTimeout(timer)}
  }
  async function loadPicture(url){
    const blob=await grab(url,'blob',12800000);
    const local=URL.createObjectURL(blob),image=new Image();
    try{
      image.src=local;await image.decode();
      if(!image.naturalWidth||image.naturalWidth>4096||image.naturalHeight>4096)throw Error('Dimensions incorrectes');
      return image;
    }finally{URL.revokeObjectURL(local)}
  }
  function readMaterials(text,refs){
    const materials=new Map();
    let active;
    for(const raw of text.split('\n')){
      const [cmd,...args]=raw.split('#')[0].trim().split(/\s+/);
      if(cmd==='newmtl'){
        active={color:[1,1,1],opacity:1};
        materials.set(args.join(' '),active);
      }
      if(!active)continue;
      if(cmd==='Kd'&&args.length>=3&&args.slice(0,3).every(n=>Number.isFinite(+n)))active.color=args.slice(0,3).map(n=>Math.max(0,Math.min(1,+n)));
      if((cmd==='d'||cmd==='Tr')&&Number.isFinite(+args[0]))active.opacity=Math.max(0,Math.min(1,cmd==='Tr'?1-args[0]:+args[0]));
      if(cmd==='map_Kd'&&args.length){
        const path=args.at(-1), lower=path.toLowerCase(), token=lower.match(/[a-f0-9]{32}/)?.[0];
        const id=refs.find(r=>r.toLowerCase()===lower||(token&&r.toLowerCase().includes(token)));
        const index=Number(lower.match(/^(?:texture_?)?(\d+)(?:\.png)?$/)?.[1]);
        active.url=resource(id||refs[index]||(refs.length===1?refs[0]:path));
      }
    }
    return materials;
  }
  function readOBJ(text,materials) {
    const xyz=[], uv=[], normal=[], faces=new Map();
    const triple=parts=>parts.slice(0,3).map(Number);
    let name='',group,vertices=0;
    const index=(raw,len)=>{
      const n=Number(raw);
      if(!n||!Number.isInteger(n)||Math.abs(n)>len)throw Error('Indice OBJ invalide');
      return n>0?n-1:len+n;
    };
    function point(token){
      const [a,b,c]=token.split('/');
      return [index(a,xyz.length),b?index(b,uv.length):-1,c?index(c,normal.length):-1];
    }
    for(const raw of text.split('\n')){
      const [op,...parts]=raw.split('#')[0].trim().split(/\s+/);
      if(op==='v')xyz.push(triple(parts));
      else if(op==='vn')normal.push(triple(parts));
      else if(op==='vt')uv.push([+parts[0],+parts[1]]);
      else if(op==='usemtl')name=parts.join(' ');
      else if(op==='f'&&parts.length>=3){
        if(!faces.has(name))faces.set(name,[]);
        group=faces.get(name);
        const first=point(parts[0]);
        let prev=point(parts[1]);
        for(let k=2;k<parts.length;k++){
          if((vertices+=3)>1500000)throw Error('Modèle trop grand');
          const next=point(parts[k]);group.push(first,prev,next);prev=next;
        }
      }
    }
    if(!vertices)throw Error('Aucun triangle');
    const positions=new Float32Array(3*vertices),normals=new Float32Array(3*vertices),uvs=new Float32Array(2*vertices),groups=[];
    let i=0;
    for(const [key,points] of faces){
      const mat=materials.get(key)||(materials.size===1?[...materials.values()][0]:null)||{color:[1,1,1]};
      if(mat.url&&!mat.image)throw Error('Texture manquante');
      groups.push({start:i,count:points.length,...mat});
      let flat;
      for(let k=0;k<points.length;k++){
        const [a,b,c]=points[k];
        positions.set(xyz[a],3*i);
        if(b>=0)uvs.set(uv[b],2*i);
        if(c>=0)normals.set(normal[c],3*i);
        else {
          const t=k-k%3;
          if(!flat||k%3===0){
            const p=xyz[points[t][0]],q=xyz[points[t+1][0]],r=xyz[points[t+2][0]];
            const A=q.map((v,j)=>v-p[j]),B=r.map((v,j)=>v-p[j]);
            const n=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]];
            const len=Math.hypot(...n)||1;flat=n.map(x=>x/len);
          }
          normals.set(flat,3*i);
        }
        i++;
      }
    }
    if(!positions.every(Number.isFinite)||!uvs.every(Number.isFinite)||!normals.every(Number.isFinite))throw Error('Coordonnées invalides');
    return {positions,normals,uvs,groups};
  }
  async function loadOfficialModel(url){
    const info=await grab(robloxURL(url),'json',300000);
    const refs=Array.isArray(info.textures)?info.textures.filter(r=>typeof r==='string'):[];
    const [obj,mtl]=await Promise.all([grab(resource(info.obj),'text',24000000),grab(resource(info.mtl),'text',512000)]);
    const materials=readMaterials(mtl,refs),textures=new Map();
    if(!materials.size)throw Error('Matériaux indisponibles');
    if(materials.size>256)throw Error('Trop de matériaux');
    for(const mat of materials.values()){
      if(!mat.url&&refs.length===1&&materials.size===1)mat.url=resource(refs[0]);
      if(mat.url)textures.set(mat.url,null);
    }
    if(textures.size>40)throw Error('Trop de textures');
    await Promise.all([...textures.keys()].map(async u=>textures.set(u,await loadPicture(u))));
    materials.forEach(m=>{if(m.url)m.image=textures.get(m.url)});
    const model=readOBJ(obj,materials);
    const view=info.camera?.direction, pos=info.camera?.position, bounds=info.aabb;
    if(Number.isFinite(view?.x)&&Number.isFinite(view?.z))model.yaw=-Math.atan2(view.x,view.z);
    else if(pos&&bounds?.min&&bounds?.max)model.yaw=-Math.atan2(pos.x-(bounds.min.x+bounds.max.x)/2,pos.z-(bounds.min.z+bounds.max.z)/2);
    else model.yaw=Math.PI;
    return model;
  }

  // Géométrie OBJ, axe Y vertical, caméra côté +Z, angles en radians.
  function createAvatarViewer(canvas, model) {
    const {positions, normals, uvs, groups} = model;
    const count = positions.length / 3;
    if (!count || count % 3 || normals.length !== count * 3 || uvs.length !== count * 2 ||
        !groups.length || groups.some(g => !Number.isInteger(g.start) || !Number.isInteger(g.count) ||
        g.start < 0 || g.count < 0 || g.count % 3 || g.start + g.count > count)) {
      throw Error('Géométrie de l’avatar invalide');
    }

    // Le cadrage reste stable pendant un tour complet, même avec des accessoires.
    const lo = [Infinity, Infinity, Infinity], hi = lo.map(x => -x);
    for (let i = 0; i < positions.length; i++) {
      const k = i % 3;
      lo[k] = Math.min(lo[k], positions[i]);
      hi[k] = Math.max(hi[k], positions[i]);
    }
    const center = lo.map((v, k) => (v + hi[k]) / 2);
    let radius = 0;
    for (let i = 0; i < positions.length; i += 3) {
      radius = Math.max(radius, Math.hypot(positions[i] - center[0], positions[i+2] - center[2]));
    }
    const halfHeight = (hi[1] - lo[1]) / 2 + .05 * radius;
    if (!(halfHeight > 0) || !Number.isFinite(radius + halfHeight)) throw Error('Avatar vide');

    const gl = canvas.getContext('webgl', {alpha:true, antialias:true, premultipliedAlpha:true});
    if (!gl || gl.isContextLost()) throw Error('WebGL indisponible');
    const initial = Number.isFinite(model.yaw) ? model.yaw : 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const events = new AbortController();
    const on = (name, fn) => canvas.addEventListener(name, fn, {signal:events.signal});
    const oldTouch = canvas.style.touchAction, oldTab = canvas.getAttribute('tabindex');
    let angle = initial, goal = angle, frame = 0, last = 0, pointer = null, disposed = false;
    let program, uniforms, batches, observer;
    const buffers = [], textures = new Map();

    function setup() {
      program = gl.createProgram();
      function shader(type, source) {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, source);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          const log = gl.getShaderInfoLog(sh);
          gl.deleteShader(sh);
          throw Error(log || 'Shader invalide');
        }
        gl.attachShader(program, sh);
        gl.deleteShader(sh);
      }
      shader(gl.VERTEX_SHADER, `
        attribute vec3 position, normal;
        attribute vec2 uv;
        uniform vec3 center, scale;
        uniform vec2 turn;
        varying mediump vec2 tex;
        varying mediump vec3 n;
        vec3 orient(vec3 p) {
          float z = turn.x*p.z - turn.y*p.x;
          return vec3(turn.x*p.x + turn.y*p.z, .99875*p.y - .05*z, .05*p.y + .99875*z);
        }
        void main() {
          gl_Position = vec4(orient(position-center)*scale, 1.);
          tex = uv;
          n = orient(normal);
        }`);
      shader(gl.FRAGMENT_SHADER, `
        precision mediump float;
        varying mediump vec2 tex;
        varying mediump vec3 n;
        uniform sampler2D diffuse;
        uniform vec4 tint;
        uniform bool translucent;
        void main() {
          vec4 base = texture2D(diffuse, tex) * tint;
          if (base.a < .005 || (base.a < .995) != translucent) discard;
          vec3 N = dot(n,n) > .0001 ? normalize(n) : vec3(0.,0.,1.);
          if (N.z < 0.) N = -N;
          float key = max(0., dot(N, vec3(-.44, .60, .67)));
          float fill = max(0., dot(N, vec3(.79, .17, .58)));
          float rim = pow(1.-clamp(N.z, 0., 1.), 3.) * max(.0, N.y*.55 + N.x*.45 + .42);
          vec3 light = vec3(.70, .69, .72) + key*vec3(.39,.38,.35) + fill*vec3(.09,.10,.12);
          vec3 rgb = base.rgb * light + vec3(.21,.12,.12) * rim;
          gl_FragColor = vec4(min(vec3(1.),rgb)*base.a, base.a);
        }`);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      uniforms = {};
      for (const k of ['center','scale','turn','tint','translucent']) uniforms[k] = gl.getUniformLocation(program, k);
      gl.uniform3fv(uniforms.center, center);
      function attribute(name, size, data) {
        const b = gl.createBuffer(), location = gl.getAttribLocation(program, name);
        buffers.push(b);
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
      }
      attribute('position', 3, positions);
      attribute('normal', 3, normals);
      attribute('uv', 2, uvs);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      function texture(img) {
        if (textures.has(img)) return textures.get(img);
        const t = gl.createTexture();
        textures.set(img, t);
        gl.bindTexture(gl.TEXTURE_2D, t);
        if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255,255,255,255]));
        const pot = x => x > 0 && (x & (x - 1)) === 0;
        const mip = img && pot(img.naturalWidth) && pot(img.naturalHeight);
        if (mip) gl.generateMipmap(gl.TEXTURE_2D);
        else {
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
        return t;
      }
      batches = groups.filter(g => g.count).map(g => {
        let x = 0, z = 0;
        for (let i = g.start; i < g.start + g.count; i++) {
          x += positions[3*i];
          z += positions[3*i+2];
        }
        return {...g, x:x/g.count, z:z/g.count, texture:texture(g.image), tint:[...g.color, g.opacity ?? 1]};
      });
      if (!batches.length || gl.getError() !== gl.NO_ERROR) throw Error('Chargement 3D impossible');
      gl.enable(gl.DEPTH_TEST);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0,0,0,0);
    }

    function draw() {
      if (disposed || gl.isContextLost()) return;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2, 2048 / Math.max(w,h));
      const W = Math.max(1, Math.round(w*dpr)), H = Math.max(1, Math.round(h*dpr));
      if (canvas.width !== W) canvas.width = W;
      if (canvas.height !== H) canvas.height = H;
      const c = Math.cos(angle), s = Math.sin(angle), fit = .93 / Math.max(halfHeight, radius*h/w);
      gl.viewport(0,0,W,H);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(uniforms.turn, c, s);
      gl.uniform3f(uniforms.scale, fit*h/w, fit, -.97/(radius + .05*halfHeight));
      batches.sort((a,b) => c*(a.z-b.z)-s*(a.x-b.x));
      for (const pass of [0,1]) {
        if (pass) gl.enable(gl.BLEND);
        else gl.disable(gl.BLEND);
        gl.depthMask(!pass);
        gl.uniform1i(uniforms.translucent, pass);
        for (const batch of batches) {
          gl.bindTexture(gl.TEXTURE_2D, batch.texture);
          gl.uniform4fv(uniforms.tint, batch.tint);
          gl.drawArrays(gl.TRIANGLES, batch.start, batch.count);
        }
      }
    }

    function tick(now) {
      frame = 0;
      const dt = last ? Math.min(60, now-last) : 16;
      last = now;
      angle += (goal-angle) * (1 - Math.exp(-dt/65));
      if (reduced.matches || document.documentElement.classList.contains('still') || pointer || Math.abs(goal-angle) < .001) angle = goal;
      else frame = requestAnimationFrame(tick);
      draw();
    }
    function rotate(radians) {
      if (disposed || !Number.isFinite(radians)) return;
      goal += radians;
      if (!frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    }
    function reset() {
      goal = angle;
      rotate(Math.atan2(Math.sin(initial-angle), Math.cos(initial-angle)));
    }
    function destroy() {
      if (disposed) return;
      disposed = true;
      events.abort();
      observer?.disconnect();
      cancelAnimationFrame(frame);
      for (const b of buffers) gl.deleteBuffer(b);
      for (const t of textures.values()) gl.deleteTexture(t);
      if (program) gl.deleteProgram(program);
      canvas.style.touchAction = oldTouch;
      if (oldTab === null) canvas.removeAttribute('tabindex');
      else canvas.setAttribute('tabindex',oldTab);
    }
    try {
      setup();
      draw();
      observer = new ResizeObserver(draw);
      observer.observe(canvas);
      canvas.style.touchAction = 'pan-y pinch-zoom';
      if (oldTab === null) canvas.tabIndex = 0;
      on('webglcontextlost', e => e.preventDefault());
      on('webglcontextrestored', () => {
        buffers.length = 0;
        textures.clear();
        setup();
        draw();
      });
      on('pointerdown', e => {
        if (e.button !== 0 || !e.isPrimary) return;
        pointer = {id:e.pointerId, x:e.clientX, start:angle};
        goal = angle;
        canvas.setPointerCapture(e.pointerId);
      });
      on('pointermove', e => {
        if (pointer?.id !== e.pointerId) return;
        goal = pointer.start + 2*Math.PI*(e.clientX-pointer.x)/Math.max(1,canvas.clientWidth);
        rotate(0);
      });
      on('lostpointercapture', e => { if (pointer?.id === e.pointerId) pointer = null; });
      on('keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'Home') reset();
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') rotate((e.key === 'ArrowLeft' ? -1 : 1)*Math.PI/8);
        else return;
        e.preventDefault();
      });
      return {rotate, reset, destroy};
    } catch (error) {
      destroy();
      throw error;
    }
  }

  // Projection orthographique en Canvas 2D pour les appareils sans WebGL.
  function createSoftwareAvatarViewer(canvas, model) {
    const ctx=canvas.getContext('2d');
    if(!ctx) throw Error('Canvas 2D indisponible');
    const {positions:p,normals:n,uvs:uv}=model, initial=model.yaw||0;
    const textures=new Map();
    function texture(img) {
      if(!img) return {w:1,h:1,pixels:[255,255,255,255]};
      if(textures.has(img)) return textures.get(img);
      const tmp=document.createElement('canvas'), scale=Math.min(1,1024/Math.max(img.naturalWidth,img.naturalHeight));
      const w=tmp.width=Math.max(1,Math.round(img.naturalWidth*scale)), h=tmp.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const c=tmp.getContext('2d');
      c.drawImage(img,0,0,w,h);
      const tex={w,h,pixels:c.getImageData(0,0,w,h).data};
      textures.set(img,tex);
      return tex;
    }
    const groups=model.groups.map(g=>({...g,...texture(g.image)}));
    const min=[Infinity,Infinity,Infinity], max=min.map(x=>-x);
    for(let i=0;i<p.length;i++){
      const k=i%3;
      min[k]=Math.min(min[k],p[i]); max[k]=Math.max(max[k],p[i]);
    }
    const [cx,cy,cz]=min.map((x,k)=>(x+max[k])/2);
    let r2=0;
    for(let i=0;i<p.length;i+=3) r2=Math.max(r2,(p[i]-cx)**2+(p[i+2]-cz)**2);
    const radius=Math.sqrt(r2), half=(max[1]-min[1])/2+.05*radius;
    const pos=new Float32Array(p.length), light=new Float32Array(p.length/3);
    let yaw=initial, frame, depth, drag=null, timer=0, last=0, disposed=false;
    function paint() {
      timer=0;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(disposed||!w||!h) return;
      last=performance.now();
      const res=Math.min(drag?300:620,Math.max(w,h)*Math.min(2,window.devicePixelRatio||1))/Math.max(w,h);
      const W=Math.max(1,Math.round(w*res)), H=Math.max(1,Math.round(h*res));
      if(!frame||frame.width!==W||frame.height!==H) {
        canvas.width=W; canvas.height=H;
        frame=ctx.createImageData(W,H); depth=new Float32Array(W*H);
      }
      const buf=frame.data, zoom=.465*Math.min(W/radius,H/half);
      const c=Math.cos(yaw),s=Math.sin(yaw);
      buf.fill(0); depth.fill(-Infinity);
      for(let i=0;i<p.length;i+=3){
        const x=p[i]-cx,y=p[i+1]-cy,z=p[i+2]-cz,t=c*z-s*x;
        pos[i]=W*.5+zoom*(c*x+s*z);
        pos[i+1]=H*.5-zoom*(.99875*y-.05*t);
        pos[i+2]=.05*y+.99875*t;
        const nx=c*n[i]+s*n[i+2], ny=n[i+1], nz=c*n[i+2]-s*n[i];
        const side=nz<0?-1:1;
        light[i/3]=.70+.38*Math.max(0,side*(-.44*nx+.60*ny+.67*nz))+.1*Math.max(0,side*(.79*nx+.17*ny+.58*nz));
      }
      for(const g of groups) {
        const {pixels,w:tw,h:th,color,opacity=1}=g;
        if(opacity<=0) continue;
        for(let j=g.start;j<g.start+g.count;j+=3) {
          const a=3*j, u=2*j;
          const x=pos[a],y=pos[a+1], bx=pos[a+3],by=pos[a+4], dx=pos[a+6],dy=pos[a+7];
          const det=(bx-x)*(dy-y)-(by-y)*(dx-x);
          if(Math.abs(det)<.00001) continue;
          const x0=Math.max(0,Math.ceil(Math.min(x,bx,dx)-.5)),x1=Math.min(W-1,Math.floor(Math.max(x,bx,dx)-.5));
          const y0=Math.max(0,Math.ceil(Math.min(y,by,dy)-.5)),y1=Math.min(H-1,Math.floor(Math.max(y,by,dy)-.5));
          for(let iy=y0;iy<=y1;iy++) for(let ix=x0;ix<=x1;ix++){
            const px=ix+.5-x,py=iy+.5-y;
            const B=(px*(dy-y)-py*(dx-x))/det, C=(py*(bx-x)-px*(by-y))/det, A=1-B-C;
            if(A<-.00001||B<-.00001||C<-.00001) continue;
            const z=A*pos[a+2]+B*pos[a+5]+C*pos[a+8],o=iy*W+ix;
            if(z<=depth[o]) continue;
            const tu=A*uv[u]+B*uv[u+2]+C*uv[u+4], tv=A*uv[u+1]+B*uv[u+3]+C*uv[u+5];
            const tx=Math.min(tw-1,Math.max(0,Math.floor(tu*tw))), ty=Math.min(th-1,Math.max(0,Math.floor((1-tv)*th)));
            const k=4*(ty*tw+tx), alpha=pixels[k+3]*opacity;
            if(alpha<16) continue;
            depth[o]=z;
            const l=A*light[j]+B*light[j+1]+C*light[j+2], d=4*o;
            for(let channel=0;channel<3;channel++) buf[d+channel]=pixels[k+channel]*color[channel]*l;
            buf[d+3]=alpha;
          }
        }
      }
      ctx.putImageData(frame,0,0);
    }
    function schedule(){
      if(!timer&&!disposed)timer=setTimeout(paint,Math.max(0,last+50-performance.now()));
    }
    function rotate(delta){if(Number.isFinite(delta)){yaw+=delta;schedule();}}
    function reset(){yaw=initial;schedule();}
    const events=new AbortController(), style=canvas.style.touchAction, tabindex=canvas.getAttribute('tabindex');
    const on=(type,fn)=>canvas.addEventListener(type,fn,{signal:events.signal});
    const observer=new ResizeObserver(schedule);
    observer.observe(canvas);
    canvas.style.touchAction='pan-y pinch-zoom';
    if(tabindex===null)canvas.tabIndex=0;
    on('pointerdown',e=>{
      if(e.button||!e.isPrimary)return;
      drag={id:e.pointerId,x:e.clientX,yaw};
      canvas.setPointerCapture(e.pointerId);
    });
    on('pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      yaw=drag.yaw+2*Math.PI*(e.clientX-drag.x)/Math.max(1,canvas.clientWidth);
      schedule();
    });
    on('lostpointercapture',()=>{drag=null;schedule();});
    on('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.key==='Home')reset();
      else if(e.key==='ArrowLeft'||e.key==='ArrowRight')rotate((e.key==='ArrowLeft'?-1:1)*Math.PI/8);
      else return;
      e.preventDefault();
    });
    schedule();
    function destroy(){
      disposed=true;clearTimeout(timer);observer.disconnect();events.abort();
      canvas.style.touchAction=style;
      if(tabindex===null)canvas.removeAttribute('tabindex');else canvas.setAttribute('tabindex',tabindex);
      textures.clear(); groups.length=0; frame=depth=null;
    }
    return {rotate,reset,destroy};
  }

  // Un changement de tenue remplace indépendamment le portrait et le modèle de chaque membre.
  const team = document.querySelector('#equipe');
  const manifest = 'https://raw.githubusercontent.com/nxaceonly-ctrl/cook-together-site/roblox-avatars/avatars.json';
  const users = {serena:909570173,seven:336776450};

  function bindMember(card) {
    const img = card.querySelector('.official'), canvas = card.querySelector('canvas');
    const name = canvas.dataset.chef;
    const toggle = card.querySelector('.portrait-toggle'), turns = card.querySelectorAll('[data-turn]');
    const choices = toggle.querySelectorAll('[data-portrait]');
    const local = img.src;
    let viewer = null, activeURL = null, showPortrait = false;
    function show() {
      const is3D = !!viewer && !showPortrait;
      toggle.hidden = !viewer;
      canvas.hidden = !is3D;
      img.hidden = is3D;
      for (const button of turns) button.hidden = !is3D;
      for (const button of choices) button.setAttribute('aria-pressed',String((button.dataset.portrait==='model')===is3D));
      if (is3D) viewer.rotate(0);
    }
    for (const button of choices) button.addEventListener('click',()=>{
      showPortrait = button.dataset.portrait==='official';
      show();
    });
    for (const button of turns) button.addEventListener('click',()=>viewer?.rotate(Number(button.dataset.turn)*Math.PI/6));
    img.addEventListener('error',()=>{
      if (img.src!==local) { img.style.transform=''; img.src=local; }
      delete card.dataset.synced;
    });
    // Le cadrage du PNG Roblox varie avec les accessoires. Conserver une marge en haut et en bas.
    function fitPortrait(photo) {
      const sample = document.createElement('canvas');
      const size = sample.width = sample.height = 96;
      const ctx = sample.getContext('2d');
      ctx.drawImage(photo,0,0,size,size);
      const rgba = ctx.getImageData(0,0,size,size).data;
      let left=size, top=size, right=0, bottom=0;
      for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
        if (rgba[(y*size+x)*4+3]<35) continue;
        left=Math.min(left,x); right=Math.max(right,x+1);
        top=Math.min(top,y); bottom=Math.max(bottom,y+1);
      }
      if (bottom<=top || right<=left) return;
      const scale=Math.min(1.3, .89*size/(bottom-top), .97*size/(right-left));
      const dx=(size-left-right)*scale*50/(size*1.1), dy=(size-top-bottom)*scale*50/size;
      img.style.transform='translate('+dx+'%,'+dy+'%) scale('+scale+')';
    }
    async function updatePortrait(url) {
      if (img.src!==url || !img.naturalWidth) {
        const preview = new Image();
        preview.referrerPolicy = 'no-referrer';
        preview.crossOrigin = 'anonymous';
        preview.src = url;
        await Promise.race([preview.decode(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Portrait indisponible')),16000))]);
        if (!preview.naturalWidth) throw Error('Portrait vide');
        img.src = url;
        img.style.transform = '';
        try { fitPortrait(preview); } catch { /* Cadrage standard */ }
      }
      card.dataset.synced = 'true';
    }
    async function updateModel(url) {
      if (url===activeURL) return;
      viewer?.destroy();
      viewer = activeURL = null;
      show();
      if (!url) return;
      const model = await loadOfficialModel(robloxURL(url));
      viewer = canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true})
        ? createAvatarViewer(canvas,model)
        : createSoftwareAvatarViewer(canvas,model);
      activeURL = url;
      show();
    }
    return async data=>{
      const row = data[name];
      if (!row || row.id!==users[name]) return;
      const url = robloxURL(row.portrait);
      if (img.src!==url) delete card.dataset.synced;
      await Promise.allSettled([updatePortrait(url),updateModel(row.model || null)]);
    };
  }

  const members = Array.from(team.querySelectorAll('.chef-card'),bindMember);
  const indicator = team.querySelector('.team-status');
  let nearby = false, busy = false, checked = 0;
  async function syncAvatars() {
    if (!nearby || document.hidden || busy || Date.now()-checked<60000) return;
    busy = true;
    try {
      const data = await grab(manifest,'json',8192);
      await Promise.allSettled(members.map(apply=>apply(data)));
      indicator.hidden = team.querySelectorAll('[data-synced]').length!==members.length;
      checked = Date.now();
    } catch {
      // Les portraits locaux restent visibles si le relevé ne peut pas être lu.
      indicator.hidden = true;
    } finally { busy = false; }
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry])=>{
      nearby = entry.isIntersecting;
      if (nearby) syncAvatars();
    },{rootMargin:'650px 0px'});
    observer.observe(team);
  } else {
    nearby = true;
    syncAvatars();
  }
  window.addEventListener('pageshow',syncAvatars);
  document.addEventListener('visibilitychange',syncAvatars);
  setInterval(syncAvatars,120000);
})();
