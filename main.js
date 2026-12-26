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

  // Le portrait Roblox et la figurine sont deux vues de la même personne.
  for(const card of all('.chef-card')){
    const canvas=card.querySelector('canvas'), portrait=card.querySelector('.official');
    const choices=[...card.querySelectorAll('[data-portrait]')];
    const change=official=>{
      canvas.hidden=official; portrait.hidden=!official;
      for(const ctrl of card.querySelectorAll('[data-turn]'))ctrl.hidden=official;
      for(const choice of choices)choice.setAttribute('aria-pressed',String((choice.dataset.portrait==='official')===official));
    };
    for(const choice of choices)choice.addEventListener('click',()=>change(choice.dataset.portrait==='official'));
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

  function sculpt(serena,portrait) {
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
    const ink=0x17151c, dark=0x222029, ivory=0xeeeef1, metal=0xbbc5d5, skin=0xe1bfb0;
    const chocolate=0x48322b, mocha=0x372721;
    function segment(a,b,w,d,color,bevel=.043){
      const diff=sub(a,b);
      group(mul(add(a,b),.5),along(diff),()=>box(zero,[w,Math.hypot(...diff)+.06,d],color,bevel));
    }
    function lock(points,width,c,tone){
      curve(points,width,c,10,9);
      if(tone){
        const line=points.map(([x,y,z],i)=>[x-.02,y+.009,z+width[i]*.976]);
        curve(line,width.map((r,i)=>i===0||i===width.length-1 ? .002 : .147*r),tone,10,5);
      }
    }
    function ribbon(pos,size,color,tilt=.1){
      group(pos,rot(tilt),()=>{
        for(const s of [-1,1]) {
          group([s*.221*size,0,0],rot(s*.128),()=>{
            box(zero,mul([.399,.324,.19],size),color,.072*size);
            ball([.085*size*s,0,.001],mul([.131,.186,.121],size),color);
          });
        }
        ball(zero,mul([.112,.144,.139],size),color);
      });
    }
    function skirt(y,top,bottom,height,color,folds=0){
      const amount=folds?100:38;
      surface(amount,5,true,(i,j)=>{
        const t=tau*i/amount, v=j/5, fold=folds*v*v;
        const radius=top+(bottom-top)*v+.032*sin(PI*v)+.033*cos(t*20)*fold;
        const n=t+.417*sin(t*20)*fold;
        vertex([sin(t)*radius,y-height*v,cos(t)*radius*.729],unit([sin(n),.13+.213*v,cos(n)*1.25]),color);
      });
    }
    function serenaLook(){
      for(const s of [-1,1]){
        const left=s<0;
        const hip=[.437*s,-.975,0], knee=[left?-.553:.447,-1.969,left ? .317 : 0];
        segment(hip,knee,.819,.852,skin,.068);
        group(knee,rot(left?-.104:0,left ? .085 : 0,left ? .213 : 0),()=>{
          box([0,-.415,0],[.807,1.02,.824],skin,.072);
          box([0,-.796,.021],[.818,.576,.855],ivory,.046);
          box([0,-.554,.021],[.845,.112,.874],0xdbd9df,.033);
          box([0,-1.048,.052],[.831,.228,.916],ink,.032);
          ball([0,-.964,.442],[.34,.087,.107],dark);
          cord([[-.345,-.984,.478],[0,-1.039,.516],[.345,-.984,.478]],.026,ivory);
          for(let j=0;j<14;j++){
            const t=j/14*tau, scale=.417/max(abs(sin(t)),abs(cos(t)));
            ball([scale*sin(t),-.548,.019+.99*scale*cos(t)],[.104,.052,.054],0xdad9db,8,5);
          }
          if(left)ribbon([-.181,-.629,.447],.315,ink,-.16);
        });
      }
      box([0,-.493,-.051],[1.359,1.283,.809],0x221f29,.169);
      skirt(-.779,.848,1.112,.373,0x211c23,1);
      skirt(-.714,.861,1.022,.186,ink);
      skirt(.273,.65,.933,.985,0x141219);
      box([0,.007,-.009],[1.298,1.422,.794],skin,.185);
      box([0,.075,.015],[1.396,.563,.817],ink,.177);
      surface(13,6,false,(i,j)=>{
        const u=(i-6)/6,t=j/6,y=-.015-.699*t,z=.583+.166*t;
        vertex([u*(.215+.086*t),y,z-.039*u*u],unit([u*.32,.23,1]),skin);
      });
      ball([0,-.405,.694],[.022,.073,.018],metal,8);
      for(const s of [-1,1]){
        curve([[.618*s,.512,.163],[.413*s,-.389,.485],[.556*s,-.807,.683],[.993*s,-.673,.303]],[.218,.366,.252,.078],dark);
        for(let i=0;i<6;i++)ball([s*(.264+.004*i*i),.207-.149*i,.523+i*.024],[.094,.109,.066],ink,8,5);
        const a=[.67*s,.452,-.033], b=[.973*s,-.259,.084], c=[1.49*s,.599,.239];
        segment(a,b,.352,.382,skin,.113);
        segment(b,c,.284,.307,skin,.064);
        ball(b,.167,skin,10,7);
        group(c,rot(-.36*s,.15*s,.22),()=>{
          box([s*.23,-.047,.015],[.443,.249,.356],skin,.096);
          box([s*.311,-.22,.094],[.244,.236,.319],skin,.052);
          box([s*.044,.052,.095],[.194,.118,.145],skin,.057);
          for(let j=-1;j<=1;j++)ball([.446*s,-.224,.109+j*.088],[.055,.019,.036],ivory,8,4);
        });
        cord([[0,.511,.405],[.632*s,.587,.428],[.751*s,.719,.086]],.017,ink);
      }
      ribbon([0,.314,.498],1.272,ink,-.023);
      ribbon([0,-.837,.736],.317,dark,-.113);
      spin([0,.856,0],[[.212,-.221],[.211,.626]],skin);
      spin([0,.745,0],[[.227,-.03],[.227,.03]],ink);
      group([0,1.939,0],rot(.068,.074),()=>{
        box([0,.015,-.029],[1.398,1.216,1.245],skin,.276,2);
        // Longues mèches, raie au milieu, oreilles blanches et nœud rose.
        ball([0,.229,-.213],[1.019,.892,.886],mocha,22,12);
        for(let i=-5;i<=5;i++){
          const x=i*.179,z=-.982+.452*x*x;
          curve([[x*.453,.95,-.253],[x*1.14,.431,z-.167],[x,-1.721,z],[x*1.435,-2.548+.143*abs(x),-.485]],[.173,.384,.26,.011],i%2?chocolate:mocha,13,9);
        }
        for(const s of [-1,1]){
          for(let j=0;j<5;j++){
            const z=.534-.227*j,x=(.867+.066*j)*s;
            lock([[0,.896,.116],[x*.944,1.414,z],[x*1.257,.082,z+.079],[x*.782,-1.425,z],[x*1.046,-2.727+j*.159,z-.224]],[.082,.175,.273,.13,.009],j%2?chocolate:mocha,j%2?0x684940:0x503931);
          }
          lock([[.006,.937,.198],[s*.764,1.234,.958],[s*1.027,-.385,.811],[.394*s,-1.886,.711]],[.077,.287,.127,.013],chocolate,0x664a39);
          lock([[-.013,.825,.299],[.284*s,1.144,.731],[s*.451,.442,.752],[s*.623,.01,.752]],[.116,.287,.178,.034],mocha,0x503932);
          for(let i=0;i<3;i++) {
            const y=.042-i*.243;
            curve([[s*.784,y,.658],[s*1.038,y+.052-i*.046,.693],[s*1.285,y+.035-i*.071,.685]],[.039,.036,.012],ink,6,6);
          }
          group([s*.843,.753,.222],rot(-s*.811),()=>{
            spin(zero,[[0,-.264],[.371,-.204],[.349,-.111],[.144,.272],[.061,.326],[0,.34]],ivory);
          });
        }
        ribbon([.645,.854,.54],1.06,0xe68eb1,-.552);
        // Dessin imprimé sur l'accessoire, échantillonné dans le portrait officiel.
        box([0,-.086,.837],[1.362,.993,.023],0xcac6c5,.009);
        if(portrait)surface(68,49,false,(i,j)=>{
          const u=i/67,t=j/49;
          const x=Math.round(281+14*t+(127-14*t)*u);
          const y=Math.round(157+88*t-9*u);
          const q=(x+720*y)*4;
          vertex([(u-.5)*1.349,.406-.981*t,.852+.026*sin(PI*u)],axes[2],
            (portrait[q]<<16)+(portrait[q+1]<<8)+portrait[q+2]);
        });
      });
    }
    function sevenLook(){
      const denim=0x273342, stitch=0x726556;
      for(const s of [-1,1]){
        group([s*.449,-.942,.01],rot(.019*s,.074*s),()=>{
          box([0,-.983,0],[.883,2.095,1.013],denim,.043);
          box([0,-1.888,.049],[.899,.354,1.089],0x12141c,.042);
          for(const j of [-1,1]){
            cord([[.365*j,-.015,.514],[.314*j,-.153,.519],[.032*j,-.249,.52]],.012,stitch);
            cord([[.34*j,-.138,-.516],[.29*j,-.489,-.517],[0,-.495,-.521]],.012,stitch);
            cord([[.413*j,-.021,.514],[.419*j,-1.895,.512]],.009,stitch);
          }
          for(const [y,color] of [[-.392,0x323d48],[-.512,0x1d2634],[-1.408,0x242a34],[-1.547,0x1b2532],[-1.716,denim],[-1.834,0x202431]]){
            curve([[-.42,y,.502],[.023,y+.178,.511],[.423,y-.067,.505]],[.016,.093,.017],color,9,6);
          }
        });
        group([1.345*s,.055,0],rot(.038*s),()=>{
          box(zero,[.826,2.199,1.047],0x14131b,.066);
          box([0,-.888,0],[.844,.259,1.052],ink,.044);
          if(s===-1){
            for(let i=0;i<7;i++) group([0,-1.055+i*.12,.008],rot(.035*sin(i*1.8)),()=>{
              box(zero,[.854,.123,1.085],i%3?0xc2bdbb:0xa8a5a6,.036);
            });
          }else box([0,-1.028,.002],[.842,.067,1.06],ivory,.02);
        });
      }
      box([0,.064,0],[1.824,2.197,1.065],ink,.053);
      box([0,.052,.514],[.816,2.107,.11],0xdedce0,.021);
      box([0,-.878,.535],[.844,.073,.094],metal,.022);
      for (const s of [-1,1]){
        segment([.502*s,1.073,.601],[.046*s,.495,.603],.109,.071,ink,.027);
        for(let i=0;i<6;i++)ball([.438*s,.795-i*.302,.559],[.036,.043,.018],s===1?ivory:0x56545d,8,5);
        cord([[s*.645,1.527,.468],[.68*s,1.007,.741],[.069*s,.677,.694],[0,.167,.767]],.014,metal);
        curve([[0,-1.007,.644],[.614*s,-1.373,.568],[1.037*s,-.967,.414]],[.008,.016,.006],metal,13,6);
      }
      box([0,.015,.621],[.132,1.701,.071],dark,.027);
      ribbon([0,1.033,.661],.551,dark,-.072);
      curve([[0,.167,.767],[.152,.007,.823],[-.128,-.879,.603],[.191,-1.393,.601]],[.013,.015,.009,.005],metal,18);
      group([0,1.86,.008],rot(-.02,-.036),()=>{
        box([0,-.112,0],[1.449,1.253,1.305],0x13131a,.215,2);
        ball([0,.252,-.213],[1.076,.974,.931],0x191920,20,12);
        for(const s of [-1,1]){
          for(let i=0;i<11;i++){
            const t=i*.273,x=sin(t),z=cos(t);
            const sx=s*x;
            lock([[sx*.542,.74,z*.389],[sx*1.167,.664,z*1.192-.234],[sx*1.011,.021,z-.241],[sx*1.263,-.374+.091*(i%3),z*1.114-.188]],[.122,.327,.164,.009],i%2?dark:ink,0x36333d);
          }
          for(let j=0;j<4;j++) {
            const x=.119+j*.238;
            lock([[.006,.711,-.948],[s*x,1.099,-1.301],[s*x*1.237,.055,-1.078],[s*x*1.21,-.429,-1.001+.327*x]],[.053,.283,.181,.006],j%2?dark:ink,0x353544);
          }
          for(let j=0;j<4;j++) {
            const y=.967-.21*j;
            lock([[s*.008,y,.588],[.601*s,y+.647,.526],[.955*s,y-.675,.579],[s*(1.308-.081*j),y-.113,.55]],[.036,.307,.183,.002],j%2?0x1b1b22:0x24242c,j%2?0x3f3d48:0x454451);
          }
          lock([[s*.87,.467,.085],[s*1.011,-.081,.468],[s*.794,-.465,.551],[s*.881,-.794,.477]],[.189,.217,.151,.009],dark,0x45434f);
          const center=s*.319;
          ball([center,-.264,.681],[.273,.229,.047],0x2d2b37,16);
          for(let i=0;i<8;i++){
            const p=t=>[center+.28*sin(t),-.264+.22*cos(t),.714];
            curve([p(i*PI/4),p((i+.5)*PI/4),p((i+1)*PI/4)],.023,0x111016,3,5);
          }
          curve([[center-.119,-.263,.732],[center-.019,-.146,.736],[center+.04,-.126,.733]],[.004,.016,.003],0x898492,6,4);
        }
        for(let j=0;j<6;j++){
          const x=(j-2.5)*.242, shade=j===2||j===4?0x8e8d92:0x4c4a59;
          lock([[.151,.856,.613],[x+.328,1.034,.946],[x+.025,.101,.916],[x-.192,-.168+.148*sin(j),.823]],[.097,.232,.149,.006],j%2?0x1c1b21:0x2e2e36,shade);
        }
        lock([[.133,.843,.704],[.246,.561,1.182],[-.213,.169,1.136],[-.697,.057,.873]],[.113,.189,.12,.002],0x26252e,0xb6b8bf);
        lock([[0,.799,.346],[.114,1.239,.249],[-.167,1.405,.243],[-.587,1.294,.129]],[.119,.097,.083,.003],ink,0x44424c);
      });
    }
    if(serena)serenaLook();else sevenLook();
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
      const cy=cos(theta),sy=sin(theta),sx=.106,cx=sqrt(1-sx*sx);
      const k=min(w/5.38,h/(serena?6.99:6.82));
      for(let j=0,i=0;j<v.length;j+=9,i+=6){
        const x=cy*v[j]+sy*v[j+2],z=cy*v[j+2]-sy*v[j],y=v[j+1];
        p[i]=w*.5+x*k;
        p[i+1]=h*.5-(cx*y-sx*z+(serena?.096:-.116))*k;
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
    const home=serena ? -.225 : .315;
    let angle=home, goal=home, render, inView=false, pointer=null, frame, delay, idle;
    let portrait;
    if(serena && typeof Image!=='undefined'){
      const source=new Image();
      source.onload=()=>{
        if(source.naturalWidth!==720||source.naturalHeight!==720)return;
        try{
          const sheet=document.createElement('canvas');
          sheet.width=720;sheet.height=720;
          const texture=sheet.getContext('2d');
          texture.drawImage(source,0,0);
          portrait=texture.getImageData(0,0,720,720).data;
          if(render){render=null;refresh();}
        }catch{/* Le modèle reste accessible si l’image est hébergée ailleurs. */}
      };
      source.src='assets/serena.png';
    }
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
      if(!render) render=renderer(canvas,sculpt(serena,portrait),serena);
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
