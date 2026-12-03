'use strict';
const $ = id => document.getElementById(id);
const products = [...document.querySelectorAll('.product')];
const grid = document.querySelector('.products');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const categories = {
  'APPAREL':['tee','hoodie','sweats','wedding-dress','sneakers','baseball-jersey'],
  'ACCESSORIES':['cap','tote','umbrella','glasses'],
  'HOME':['mug','candle','shower-curtain','floor-mat','fly-swatter','pillow','mailbox','portrait-frame','folding-chair','toilet-paper','waffle-iron','door','snow-globe','monumental-fountain'],
  'OBJECTS':['guitar','signal','balloons','mystery-box','foam-finger','bowling-pin','time-capsule','typewriter','puzzle-set','bounce-house'],
  'INDUSTRIAL':['fire-extinguisher','extension-cord','excavator','chainsaw','wind-turbine','motherboard'],
  'AVIATION':['airplane','blimp'], 'MARITIME':['submarine','pirate-ship-anchor'], 'INTANGIBLES':['shadow']
};
// Accept the uploaded image format without changing product identifiers.
const imageFormats = new WeakMap();
function tryImageFormat(img) {
  const src = img.getAttribute('src') || '';
  if (!/^images\/chris-.+\.(?:jpe?g|png)$/i.test(src)) return;
  const base = src.replace(/\.(?:jpe?g|png)$/i, '');
  let state = imageFormats.get(img);
  if (!state || state.base !== base) { state = {base, tried: new Set()}; imageFormats.set(img, state); }
  state.tried.add(src);
  const next = ['jpg','jpeg','png'].map(ext => base + '.' + ext).find(path => !state.tried.has(path));
  if (next) img.src = next;
}
document.addEventListener('error', event => { if (event.target instanceof HTMLImageElement) tryImageFormat(event.target); }, true);
products.forEach(el => { const img = el.querySelector('img'); if (img.complete && !img.naturalWidth) tryImageFormat(img); });
const catalog = products.map((el,index)=>{
  const key=el.dataset.image.split('/').pop().replace(/^chris-|\.(?:jpe?g|png)$/gi,'');
  const category=Object.keys(categories).find(c=>categories[c].includes(key)) || 'OBJECTS';
  el.dataset.category=category; el.tabIndex=0; el.setAttribute('role','button');
  el.setAttribute('aria-label',`${el.dataset.name}, ${el.dataset.price}, view details`);
  el.querySelector('img').loading='lazy';
  return {el,index,key,category,name:el.dataset.name,image:el.dataset.image,price:el.dataset.price,cents:Math.round(Number(el.dataset.price.replace(/[^0-9.]/g,''))*100),type:el.dataset.type,description:el.dataset.description};
});
const byKey=new Map(catalog.map(p=>[p.key,p]));
const money=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
let category='ALL', sort='featured', current=null, quantity=1, selected='', active=null, returnFocus=null, timer;
function showMessage(text){clearTimeout(timer);$('fake-message-text').textContent=text;$('fake-message').classList.add('show');timer=setTimeout(()=>$('fake-message').classList.remove('show'),3500);}
function scrollTo(el){el.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});}
function closeOverlay(restore=true){if(!active)return;active.classList.remove('open');active.inert=true;active=null;document.body.classList.remove('modal-open');document.querySelectorAll('.site-header,.hero,.announcement,main,.philosophy-section,.brand-statement,.brand-section,.final-statement,footer').forEach(e=>e.inert=false);$('menu-button').setAttribute('aria-expanded','false');$('cart').setAttribute('aria-expanded','false');if(restore&&returnFocus?.isConnected)returnFocus.focus({preventScroll:true});}
function openOverlay(el){const previous=active?returnFocus:document.activeElement;closeOverlay(false);returnFocus=previous;active=el;document.querySelectorAll('.site-header,.hero,.announcement,main,.philosophy-section,.brand-statement,.brand-section,.final-statement,footer').forEach(e=>e.inert=true);el.inert=false;el.classList.add('open');document.body.classList.add('modal-open');if(el.id==='navigation-drawer')$('menu-button').setAttribute('aria-expanded','true');if(el.id==='bag-drawer')$('cart').setAttribute('aria-expanded','true');el.querySelector('.modal-close,.drawer-heading button').focus();}
for(const [id,target] of [['menu-button','navigation-drawer'],['cart','bag-drawer']]){$(id).setAttribute('aria-controls',target);$(id).setAttribute('aria-expanded','false');}
$('menu-button').onclick=()=>openOverlay($('navigation-drawer'));
$('cart').onclick=()=>{renderBag();openOverlay($('bag-drawer'));};
$('shop-button').onclick=$('return-shop').onclick=()=>scrollTo($('shop'));
$('heart').onclick=()=>{const on=$('heart').textContent.trim()!=='♥';$('heart').textContent=on?'♥':'♡';$('heart').setAttribute('aria-pressed',String(on));showMessage(on?'AN EXCELLENT DECISION.':'YOUR DECISION HAS BEEN NOTED.');};
document.querySelectorAll('[data-close],#modal-close,#modal-backdrop').forEach(e=>e.onclick=()=>closeOverlay());
document.addEventListener('keydown',e=>{if(!active)return;if(e.key==='Escape'){closeOverlay();return;}if(e.key==='Tab'){const items=[...active.querySelectorAll('button:not(:disabled),a[href],select,[tabindex="0"]')].filter(x=>x.getClientRects().length&& !x.classList.contains('drawer-backdrop'));const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}});
function applyFilters(){let list=[...catalog];if(sort==='new')list.sort((a,b)=>b.index-a.index);if(sort==='low')list.sort((a,b)=>a.cents-b.cents);if(sort==='high')list.sort((a,b)=>b.cents-a.cents);if(sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name));let count=0;for(const p of list){const visible=category==='ALL'||(category==='NEW ARRIVALS'?p.index>=22:p.category===category);p.el.hidden=!visible;if(visible)count++;grid.append(p.el);} $('product-count').textContent=`${count} PRODUCT${count===1?'':'S'}`;document.querySelectorAll('#category-filters button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===category)));}
function choose(c,fromMenu=false){category=c;if(fromMenu){closeOverlay();scrollTo($('shop'));}applyFilters();}
for(const c of ['ALL','NEW ARRIVALS',...Object.keys(categories)]){const b=make('button',c);b.dataset.category=c;b.onclick=()=>choose(c);$('category-filters').append(b);const n=make('button',undefined,'nav-link');n.append(make('span',c==='ALL'?'SHOP ALL':c),make('span','›'));n.onclick=()=>choose(c,true);$('drawer-categories').append(n);}
$('sort-products').onchange=e=>{sort=e.target.value;applyFilters();};
$('about-chris').onclick=()=>{closeOverlay();scrollTo(document.querySelector('.philosophy-section'));};
$('client-services').onclick=()=>{closeOverlay();scrollTo(document.querySelector('footer'));};
applyFilters();
const sizeButtons=[...document.querySelectorAll('.size-button')];
function sizesFor(p){return p.type==='onesize'?['ONE SIZE']:p.key==='sneakers'?['US 7','US 8','US 9','US 10']:['S','M','L','XL'];}
function openProduct(p){current=p;quantity=1;selected=p.type==='onesize'?'ONE SIZE':'';$('modal-product-name').textContent=p.name;$('modal-product-price').textContent=p.price;imageFormats.delete($('modal-product-image'));$('modal-product-image').src=p.image;$('modal-product-image').alt=p.name;$('modal-product-description').textContent=p.description;$('quantity').textContent='1';$('size-section').style.display=p.type==='onesize'?'none':'block';sizeButtons.forEach((b,i)=>{b.textContent=sizesFor(p)[i]||'';b.classList.remove('selected');b.setAttribute('aria-pressed','false');});$('product-modal').querySelector('.modal-panel').scrollTop=0;openOverlay($('product-modal'));}
for(const p of catalog){p.el.onclick=()=>openProduct(p);p.el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openProduct(p);}};}
sizeButtons.forEach(b=>b.onclick=()=>{selected=b.textContent;sizeButtons.forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',String(x===b));});});
$('quantity-minus').onclick=()=>{$('quantity').textContent=quantity=Math.max(1,quantity-1);};
$('quantity-plus').onclick=()=>{if(quantity===12)showMessage('LIMIT 12 PER HOUSEHOLD.');else $('quantity').textContent=++quantity;};
let bag=[];
try{const saved=JSON.parse(localStorage.getItem('chris-bag-v3')||'[]');if(Array.isArray(saved))bag=saved.filter(x=>x&&byKey.has(x.key)&&sizesFor(byKey.get(x.key)).includes(x.size)&&Number.isInteger(x.qty)&&x.qty>0&&x.qty<=12);}catch{}
function save(){try{localStorage.setItem('chris-bag-v3',JSON.stringify(bag));}catch{}renderBag();}
function renderBag(){const count=bag.reduce((n,x)=>n+x.qty,0),total=bag.reduce((n,x)=>n+byKey.get(x.key).cents*x.qty,0);$('cart-count').textContent=`(${count})`;$('bag-title').textContent=`YOUR BAG (${count})`;$('bag-subtotal').textContent=money(total);$('shipping-note').textContent=total>10000000000?'YOUR ORDER QUALIFIES FOR COMPLIMENTARY SHIPPING.':'COMPLIMENTARY SHIPPING ON ORDERS OVER $100,000,000.';$('checkout').disabled=!count;const container=$('bag-items');container.replaceChildren();if(!count)container.append(make('p','YOUR BAG IS CURRENTLY DEVOID OF CHRIS.','bag-empty'));
for(const item of bag){const p=byKey.get(item.key),row=make('div',undefined,'bag-row'),img=make('img');img.src=p.image;img.alt=p.name;const detail=make('div');detail.append(make('h3',p.name),make('p',`${item.size} · ${money(p.cents*item.qty)}`));const actions=make('div',undefined,'bag-actions');for(const [label,delta] of [['−',-1],['+',1]]){const b=make('button',label);b.setAttribute('aria-label',`${delta>0?'Increase':'Decrease'} quantity of ${p.name}`);b.onclick=()=>{if(delta>0&&bag.filter(x=>x.key===item.key).reduce((n,x)=>n+x.qty,0)>=12){showMessage('LIMIT 12 PER HOUSEHOLD.');return;}item.qty+=delta;if(item.qty===0)bag=bag.filter(x=>x!==item);save();$('bag-title').focus();};actions.append(b);if(delta<0)actions.append(make('span',String(item.qty)));}const remove=make('button','REMOVE');remove.onclick=()=>{bag=bag.filter(x=>x!==item);save();$('bag-title').focus();};actions.append(remove);detail.append(actions);row.append(img,detail);container.append(row);}}
$('bag-title').tabIndex=-1;
$('add-to-bag').onclick=()=>{if(!current)return;if(!selected){showMessage('PLEASE SELECT A SIZE. CHRIS INSISTS.');return;}if(bag.filter(x=>x.key===current.key).reduce((n,x)=>n+x.qty,0)+quantity>12){showMessage('LIMIT 12 PER HOUSEHOLD.');return;}const existing=bag.find(x=>x.key===current.key&&x.size===selected);if(existing)existing.qty+=quantity;else bag.push({key:current.key,size:selected,qty:quantity});save();openOverlay($('bag-drawer'));showMessage('AN EXCEPTIONAL ADDITION TO YOUR BAG.');};
$('checkout').onclick=()=>showMessage('YOUR ORDER HAS BEEN DECLINED BY CHRIS PERSONALLY.');
renderBag();
document.querySelectorAll('.footer-joke').forEach(b=>b.onclick=()=>showMessage(b.dataset.message));
// Reveal once, and never hide content when reduced motion is requested.
if('IntersectionObserver' in window&&!reduced.matches){const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.remove('reveal-pending');observer.unobserve(e.target);}}, {threshold:0.08});document.querySelectorAll('.product,.shop-header,.philosophy-section > *, .brand-statement > *, .brand-section > *, .final-statement > *').forEach(e=>{e.classList.add('reveal-ready','reveal-pending');observer.observe(e);e.addEventListener('focusin',()=>e.classList.remove('reveal-pending'));});reduced.addEventListener('change',()=>{if(reduced.matches){observer.disconnect();document.querySelectorAll('.reveal-pending').forEach(e=>e.classList.remove('reveal-pending'));}});}
// Top announcement: rotation, pause and reduced-motion support.
const announcements=['COMPLIMENTARY SHIPPING ON ORDERS OVER $100,000,000.','NOW SHIPPING TO SELECT CONTINENTS.','ALL PRODUCTS PERSONALLY APPROVED BY CHRIS.','ESTABLISHED 1776. QUESTIONS DISCOURAGED.'];
let announcementIndex=0,interval,transitionTimer,paused=reduced.matches;
function updateAnnouncement(){clearInterval(interval);clearTimeout(transitionTimer);$('top-message').classList.remove('changing');$('announcement-pause').textContent=paused?'▶':'Ⅱ';$('announcement-pause').setAttribute('aria-label',paused?'Play announcements':'Pause announcements');if(!paused)interval=setInterval(()=>{if(reduced.matches){announcementIndex=(announcementIndex+1)%announcements.length;$('top-message').textContent=announcements[announcementIndex];return;}$('top-message').classList.add('changing');transitionTimer=setTimeout(()=>{announcementIndex=(announcementIndex+1)%announcements.length;$('top-message').textContent=announcements[announcementIndex];$('top-message').classList.remove('changing');},250);},4000);}
$('announcement-pause').onclick=()=>{paused=!paused;updateAnnouncement();};reduced.addEventListener('change',()=>{paused=reduced.matches;updateAnnouncement();});updateAnnouncement();
