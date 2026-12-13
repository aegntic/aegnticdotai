// These illustrations are finished posters. Keep their typography and framing intact.
import { createRobotRenderer } from './robot-renderer.js';
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const paused = () => preference.matches || document.body.classList.contains('motion-paused');
const hero = document.querySelector('.pre-hero__stage');
const portrait = document.querySelector('.hero-bleed-reveal img');
const visible = new Set();
const boards = new Map();
let raf = 0;
let pointer = null;
let last = 0;
let optics;
let opticsRequested = false;
let heroButton;
let pressed = -Infinity;
let playing;
const look = { x: 0, y: 0 };

function control(label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label',label);
  button.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;padding:0;background:none;cursor:pointer;outline-offset:-5px;overflow:hidden;color:#bdf4ff';
  return button;
}

async function makeOptics() {
  const T = await import('./three-0.186.1.min.js');
  const renderer = createRobotRenderer(T);
  const camera = new T.OrthographicCamera(0,1024,0,-435,1,400);
  camera.position.z = 220;
  const scene = new T.Scene();
  const key = new T.DirectionalLight(0xd5f6ff,3);
  scene.add(key,new T.AmbientLight(0x8dbaff,.45));
  const lenses = [[134,143],[329,134],[525,129],[723,122],[913,121]].map(([x,y]) => {
    const glass = new T.Mesh(new T.SphereGeometry(11,24,16),
      new T.MeshStandardMaterial({color:0x1b5b82,roughness:.24,transparent:true,opacity:.38}));
    glass.position.set(x,-y,0);
    glass.scale.set(.91,1,.48);
    const pupil = new T.Mesh(new T.TorusGeometry(6,.52,8,40),
      new T.MeshBasicMaterial({color:0x61dfff,transparent:true}));
    glass.add(pupil);
    scene.add(glass);
    return { glass,pupil };
  });
  const canvas = renderer.domElement;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none';
  canvas.setAttribute('aria-hidden','true');
  renderer.setSize(1536,653,false);
  hero.querySelector('.pre-hero__img-wrap').append(canvas);
  canvas.addEventListener('webglcontextlost',()=>{
    renderer.dispose();
    const fallback = createRobotRenderer(T,true);
    fallback.setSize(1536,653);
    fallback.domElement.style.cssText = canvas.style.cssText;
    fallback.domElement.setAttribute('aria-hidden','true');
    canvas.replaceWith(fallback.domElement);
    optics = {...optics,renderer:fallback,canvas:fallback.domElement};
    sync();
  }, {once:true});
  optics = {canvas, renderer, scene, camera, key, lenses};
  sync();
}

function updateHero(now,ease,scroll) {
  const rect = hero.getBoundingClientRect();
  const x = pointer ? Math.tanh((pointer.x-rect.left-rect.width/2)/320) : 0;
  const y = pointer ? Math.tanh((pointer.y-rect.top-rect.height/2)/230) : scroll;
  look.x += (x-look.x)*ease;
  look.y += (y-look.y)*ease;
  const age = now-pressed;
  const lift = Math.sin(Math.PI*Math.min(1,Math.max(0,age)/690));
  hero.style.transform = 'perspective(1350px) rotateY('+look.x*1.7+'deg) rotateX('+(-look.y*1.5)+'deg) scale('+(1+.012*lift)+')';
  if (optics) {
    const {key,lenses,renderer,scene,camera} = optics;
    key.position.set(look.x*4-1,2-look.y*3,4);
    lenses.forEach(({glass,pupil},i) => {
      const pulse = Math.sin(Math.PI*Math.min(1,Math.max(0,age-i*78)/420));
      glass.rotation.set(look.y*.38,look.x*.52,0);
      pupil.position.set(look.x*2,-look.y*2,12);
      pupil.scale.setScalar(1-.62*pulse);
      pupil.material.opacity = .4+.6*pulse;
    });
    renderer.render(scene,camera);
  }
  return age<750 || Math.abs(look.x-x)+Math.abs(look.y-y)>.002;
}

function wake() {
  if (!raf && visible.size && !document.hidden && !paused()) raf = requestAnimationFrame(tick);
}

function tick(now) {
  raf = 0;
  if (paused() || document.hidden) return;
  const ease = 1-Math.exp(-Math.min(48,now-last)/105);
  last = now;
  for (const element of visible) {
    const rect = element.getBoundingClientRect();
    const scroll = Math.tanh((innerHeight/2-rect.top-rect.height/2)/330);
    if (element === hero) {
      if (updateHero(now,ease,scroll)) wake();
    } else if (element === portrait) {
      const dx = pointer ? (pointer.x/innerWidth-.5)*25 : 0;
      portrait.style.translate = dx+'px '+scroll*24+'px';
    } else {
      const {glint} = boards.get(element);
      const inside = pointer && pointer.x>rect.left && pointer.x<rect.right && pointer.y>rect.top && pointer.y<rect.bottom;
      const x = inside ? (pointer.x-rect.left)/rect.width : .5;
      const y = inside ? (pointer.y-rect.top)/rect.height : .5+scroll*.36;
      glint.style.transform = 'translate('+((x-.5)*100)+'%, '+((y-.5)*100)+'%)';
      glint.style.opacity = inside ? '1' : '.28';
    }
  }
}

function stopPlayback() {
  if (!playing) return;
  playing.layer.remove();
  playing.button.setAttribute('aria-label',playing.label);
  playing = null;
}

// Crossfade the nine actual camera angles, then return to the original contact sheet.
function play(button,image,label) {
  const repeat = playing?.button === button;
  stopPlayback();
  if (repeat || paused()) return;
  const layer = document.createElement('span');
  layer.style.cssText = 'position:absolute;inset:0;background:#070a10;pointer-events:none';
  layer.setAttribute('aria-hidden','true');
  button.append(layer);
  playing = {button,layer,label};
  button.setAttribute('aria-label','Stop rotation');
  for (let i=0;i<9;i++) {
    const frame = document.createElement('span');
    frame.style.cssText = 'position:absolute;inset:0;background-size:305% 305%;opacity:0';
    frame.style.backgroundImage = 'url("'+image.currentSrc+'")';
    frame.style.backgroundPosition = (.4+i%3*49.6)+'% '+(.4+Math.floor(i/3)*49.6)+'%';
    layer.append(frame);
    frame.animate([{opacity:0},{opacity:1}],
      {duration:170,delay:i*265,easing:'ease-in-out',fill:'forwards'});
  }
  const sequence = layer.animate([{opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.92},{opacity:0}],2550);
  sequence.onfinish = () => { if (playing?.layer===layer) stopPlayback(); };
}

function mountBoard(image) {
  const holder = document.createElement('div');
  holder.style.cssText = 'position:relative;overflow:hidden;border-radius:15px 15px 0 0';
  image.before(holder);
  const name = image.closest('figure').querySelector('.stage-board__name').textContent;
  const label = 'Play '+name+' robot rotation';
  const button = control(label);
  const glint = document.createElement('span');
  glint.style.cssText = 'position:absolute;inset:0;background:radial-gradient(ellipse 28% 40%,#53ceff30,transparent);transition:transform .35s ease-out,opacity .28s ease-out;pointer-events:none';
  button.append(glint);
  holder.append(image,button);
  button.onclick = () => play(button,image,label);
  boards.set(image,{button,glint});
  observer.observe(image);
}

function sync() {
  const stopped = paused();
  if (heroButton) heroButton.hidden = stopped;
  if (optics) optics.canvas.hidden = stopped;
  for (const {button} of boards.values()) button.hidden = stopped;
  if (stopped) {
    hero?.style.removeProperty('transform');
    portrait?.style.removeProperty('translate');
    stopPlayback();
  } else {
    if (hero && !opticsRequested) {
      opticsRequested = true;
      makeOptics().catch(error=>console.warn('Using the Don-Bot poster without optics',error));
    }
    wake();
  }
}

const observer = new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) {
    if (isIntersecting) visible.add(target);
    else {
      visible.delete(target);
      if (playing && boards.get(target)?.button===playing.button) stopPlayback();
    }
  }
  wake();
});

if (hero) {
  heroButton = control('Activate Don-Bot lenses');
  heroButton.style.zIndex = '3';
  heroButton.onclick = () => {
    pressed = performance.now();
    wake();
  };
  hero.append(heroButton);
  observer.observe(hero);
}
if (portrait) observer.observe(portrait);
for (const image of document.querySelectorAll('.stage-board img')) {
  if (image.complete && image.naturalWidth) mountBoard(image);
  else image.addEventListener('load',()=>{mountBoard(image);sync();},{once:true});
}
preference.addEventListener('change',sync);
new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',wake);
window.addEventListener('scroll',wake,{passive:true});
window.addEventListener('resize',wake);
document.addEventListener('pointermove',event=>{
  if (event.pointerType==='touch') return;
  pointer = {x:event.clientX,y:event.clientY};
  wake();
},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>{pointer=null;wake();});
sync();
