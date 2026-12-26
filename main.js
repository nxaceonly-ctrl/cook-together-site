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
