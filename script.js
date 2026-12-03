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
function scrollToSection(el){el.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});}
function closeOverlay(restore=true){if(!active)return;active.classList.remove('open');active.inert=true;active=null;document.body.classList.remove('modal-open');document.querySelectorAll('.site-header,.hero,.announcement,main,.philosophy-section,.brand-statement,.brand-section,.final-statement,.faq-section,.coming-soon,.newsletter,footer,#back-top').forEach(e=>e.inert=false);$('menu-button').setAttribute('aria-expanded','false');$('cart').setAttribute('aria-expanded','false');$('search-button').setAttribute('aria-expanded','false');$('heart').setAttribute('aria-expanded','false');if(restore&&returnFocus?.isConnected)returnFocus.focus({preventScroll:true});}
function openOverlay(el){const previous=active?returnFocus:document.activeElement;closeOverlay(false);returnFocus=previous;active=el;document.querySelectorAll('.site-header,.hero,.announcement,main,.philosophy-section,.brand-statement,.brand-section,.final-statement,.faq-section,.coming-soon,.newsletter,footer,#back-top').forEach(e=>e.inert=true);el.inert=false;el.classList.add('open');document.body.classList.add('modal-open');if(el.id==='navigation-drawer')$('menu-button').setAttribute('aria-expanded','true');if(el.id==='wishlist-drawer')$('heart').setAttribute('aria-expanded','true');if(el.id==='bag-drawer')$('cart').setAttribute('aria-expanded','true');el.querySelector('.modal-close,.drawer-heading button').focus();}
for(const [id,target] of [['menu-button','navigation-drawer'],['cart','bag-drawer']]){$(id).setAttribute('aria-controls',target);$(id).setAttribute('aria-expanded','false');}
$('menu-button').onclick=()=>openOverlay($('navigation-drawer'));
$('cart').onclick=()=>{renderBag();openOverlay($('bag-drawer'));};
$('shop-button').onclick=$('return-shop').onclick=()=>scrollToSection($('shop'));

document.querySelectorAll('[data-close],#modal-close,#modal-backdrop').forEach(e=>e.onclick=()=>closeOverlay());
document.addEventListener('keydown',e=>{if(!active)return;if(e.key==='Escape'){closeOverlay();return;}if(e.key==='Tab'){const items=[...active.querySelectorAll('button:not(:disabled),a[href],select,input:not(:disabled),summary,[tabindex="0"]')].filter(x=>x.getClientRects().length&& !x.classList.contains('drawer-backdrop'));const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}});
function applyFilters(){let list=[...catalog];if(sort==='new')list.sort((a,b)=>b.index-a.index);if(sort==='low')list.sort((a,b)=>a.cents-b.cents);if(sort==='high')list.sort((a,b)=>b.cents-a.cents);if(sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name));let count=0;for(const p of list){const visible=category==='ALL'||(category==='NEW ARRIVALS'?p.index>=22:p.category===category);p.el.hidden=!visible;if(visible)count++;grid.append(p.el);} $('product-count').textContent=`${count} PRODUCT${count===1?'':'S'}`;document.querySelectorAll('#category-filters button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===category)));}
function choose(c,fromMenu=false){category=c;if(fromMenu){closeOverlay();scrollToSection($('shop'));}applyFilters();}
for(const c of ['ALL','NEW ARRIVALS',...Object.keys(categories)]){const b=make('button',c);b.dataset.category=c;b.onclick=()=>choose(c);$('category-filters').append(b);const n=make('button',undefined,'nav-link');n.append(make('span',c==='ALL'?'SHOP ALL':c),make('span','›'));n.onclick=()=>choose(c,true);$('drawer-categories').append(n);}
$('sort-products').onchange=e=>{sort=e.target.value;applyFilters();};
$('about-chris').onclick=()=>{closeOverlay();scrollToSection(document.querySelector('.philosophy-section'));};
$('client-services').onclick=()=>{closeOverlay();scrollToSection($('faq'));};
applyFilters();
const sizeButtons=[...document.querySelectorAll('.size-button')];
function sizesFor(p){return p.type==='onesize'?['ONE SIZE']:p.key==='sneakers'?['US 7','US 8','US 9','US 10']:['S','M','L','XL'];}
function openProduct(p){current=p;quantity=1;selected=p.type==='onesize'?'ONE SIZE':'';$('modal-product-name').textContent=p.name;$('modal-product-price').textContent=p.price;imageFormats.delete($('modal-product-image'));$('modal-product-image').src=p.image;$('modal-product-image').alt=p.name;$('modal-product-description').textContent=p.description;$('quantity').textContent='1';$('size-section').style.display=p.type==='onesize'?'none':'block';sizeButtons.forEach((b,i)=>{b.textContent=sizesFor(p)[i]||'';b.classList.remove('selected');b.setAttribute('aria-pressed','false');});$('product-modal').querySelector('.modal-panel').scrollTop=0;renderProductExtras(p);syncWishlist();openOverlay($('product-modal'));}
for(const p of catalog){p.el.onclick=()=>openProduct(p);p.el.onkeydown=e=>{if(e.target===p.el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openProduct(p);}};}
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
const checkoutMessages=['YOUR ORDER HAS BEEN DECLINED BY CHRIS PERSONALLY.','CHRIS HAS DECIDED TO KEEP THIS ITEM.','YOUR PURCHASE WAS CONSIDERED TOO AMBITIOUS.'];
$('checkout').onclick=()=>showMessage(checkoutMessages[Math.floor(Math.random()*checkoutMessages.length)]);
renderBag();
document.querySelectorAll('.footer-joke').forEach(b=>b.onclick=()=>showMessage(b.dataset.message));
// Reveal once, and never hide content when reduced motion is requested.
if('IntersectionObserver' in window&&!reduced.matches){const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.remove('reveal-pending');observer.unobserve(e.target);}}, {threshold:0.08});document.querySelectorAll('.product,.shop-header,.philosophy-section > *, .brand-statement > *, .brand-section > *, .final-statement > *, .footer-wordmark,.coming-copy,.newsletter > h2').forEach(e=>{e.classList.add('reveal-ready','reveal-pending');observer.observe(e);e.addEventListener('focusin',()=>e.classList.remove('reveal-pending'));});reduced.addEventListener('change',()=>{if(reduced.matches){observer.disconnect();document.querySelectorAll('.reveal-pending').forEach(e=>e.classList.remove('reveal-pending'));}});}
// Top announcement: rotation, pause and reduced-motion support.
const announcements=['COMPLIMENTARY SHIPPING ON ORDERS OVER $100,000,000.','NOW SHIPPING TO SELECT CONTINENTS.','ALL PRODUCTS PERSONALLY APPROVED BY CHRIS.','ESTABLISHED 1776. QUESTIONS DISCOURAGED.'];
let announcementIndex=0,interval,transitionTimer,paused=reduced.matches;
function updateAnnouncement(){clearInterval(interval);clearTimeout(transitionTimer);$('top-message').classList.remove('changing');$('announcement-pause').textContent=paused?'▶':'Ⅱ';$('announcement-pause').setAttribute('aria-label',paused?'Play announcements':'Pause announcements');if(!paused)interval=setInterval(()=>{if(reduced.matches){announcementIndex=(announcementIndex+1)%announcements.length;$('top-message').textContent=announcements[announcementIndex];return;}$('top-message').classList.add('changing');transitionTimer=setTimeout(()=>{announcementIndex=(announcementIndex+1)%announcements.length;$('top-message').textContent=announcements[announcementIndex];$('top-message').classList.remove('changing');},250);},4000);}
$('announcement-pause').onclick=()=>{paused=!paused;updateAnnouncement();};reduced.addEventListener('change',()=>{paused=reduced.matches;updateAnnouncement();});updateAnnouncement();

const productSpecs={"tee": ["Textile of considerable cultural significance.", "Wash according to garment label. Devotion need not be washed out.", "One tee."], "hoodie": ["Soft garment construction with integrated hood.", "Follow garment label. Retain composure in colder climates.", "One hoodie."], "cap": ["Structured headwear.", "Store away from crushing obligations.", "One cap."], "sweats": ["Leisurewear textile.", "Follow garment label. Rest with purpose.", "One pair of sweats."], "tote": ["Reusable textile construction.", "Empty before cleaning. Priorities may remain.", "One tote."], "mug": ["Drinkware construction.", "Clean after use.", "One mug."], "candle": ["Wax and wick.", "Follow candle safety label; never leave burning unattended.", "One candle."], "shower-curtain": ["Privacy-oriented curtain material.", "Allow to dry after use.", "One curtain."], "floor-mat": ["Floor-facing material.", "Clean as appropriate; welcome selectively.", "One mat."], "fly-swatter": ["Handheld household object.", "Wipe clean; store responsibly.", "One swatter."], "pillow": ["Soft filled textile.", "Follow care label; avoid unnecessary emotional baggage.", "One pillow."], "guitar": ["Stringed instrument construction.", "Store in a suitable case; consult a technician for servicing.", "One guitar."], "umbrella": ["Canopy and supporting frame.", "Dry before storing.", "One umbrella."], "fire-extinguisher": ["Emergency equipment concept.", "Refer to certified equipment instructions for real safety needs.", "One display object."], "mailbox": ["Correspondence enclosure.", "Keep clean and accessible.", "One mailbox."], "portrait-frame": ["Decorative frame construction.", "Dust with a soft cloth.", "One frame."], "folding-chair": ["Portable seating construction.", "Keep dry; consult manufacturer instructions.", "One chair."], "toilet-paper": ["Paper of private cultural importance.", "Store dry.", "One roll."], "signal": ["Illuminated display concept.", "Professional servicing only.", "One signal."], "balloons": ["Inflatable decorative material.", "Keep away from sharp objects; supervise children.", "Decorative balloons."], "extension-cord": ["Electrical accessory concept.", "Follow certified manufacturer instructions for actual electrical equipment.", "One cord."], "mystery-box": ["Composition withheld.", "Store without asking further questions.", "Contents undisclosed."], "airplane": ["Aviation-inspired construction.", "Professional maintenance only.", "One airplane."], "foam-finger": ["Foam display construction.", "Keep dry; avoid unnecessary compression.", "One foam finger."], "waffle-iron": ["Kitchen appliance concept.", "Follow manufacturer cleaning instructions.", "One iron."], "bowling-pin": ["Pin-shaped sporting object.", "Wipe clean; recover dignity separately.", "One bowling pin."], "monumental-fountain": ["Architectural display construction.", "Professional conservation recommended.", "One fountain."], "excavator": ["Industrial machinery concept.", "Professional maintenance only.", "One excavator."], "time-capsule": ["Sealed archival object.", "Keep in stable conditions; resist premature nostalgia.", "One capsule; future not included."], "chainsaw": ["Power equipment concept.", "Refer to qualified servicing and manufacturer guidance.", "One display object."], "door": ["Premium door materials.", "Wipe clean; avoid becoming emotionally attached.", "One door; house and walls sold separately."], "wind-turbine": ["Renewable energy installation concept.", "Professional maintenance only.", "One turbine; wind subject to availability."], "wedding-dress": ["Ceremonial textile construction.", "Consult a specialist garment cleaner.", "One dress."], "blimp": ["Lighter-than-air design concept.", "Professional maintenance only.", "One blimp."], "glasses": ["Optical frame and lenses.", "Clean with a suitable lens cloth.", "One pair of glasses."], "snow-globe": ["Decorative globe and enclosed display.", "Dust gently; avoid impact.", "One globe."], "submarine": ["Maritime engineering concept.", "Professional maintenance only.", "One submarine."], "sneakers": ["Footwear construction.", "Clean according to material; avoid unnecessary journeys.", "One pair of sneakers."], "typewriter": ["Mechanical correspondence object.", "Keep dust-free; specialist servicing recommended.", "One typewriter."], "motherboard": ["Electronic circuit board concept.", "Store in suitable protective packaging.", "One motherboard."], "baseball-jersey": ["Athletic textile construction.", "Follow garment label.", "One jersey; athletic ability not included."], "pirate-ship-anchor": ["Maritime anchor construction.", "Professional conservation recommended.", "One anchor; ship and crew not included."], "puzzle-set": ["Interlocking pieces.", "Keep pieces together whenever possible.", "One puzzle set."], "shadow": ["0% cotton. 0% polyester. Absence of light.", "Keep away from direct light. Do not machine wash.", "One shadow."], "bounce-house": ["Inflatable recreational structure concept.", "Follow manufacturer safety and storage guidance.", "One bounce house."]};
function productLink(p, cls){const b=make('button',undefined,cls),im=make('img');im.src=p.image;im.alt='';im.loading='lazy';const info=make('span');info.append(make('strong',p.name),make('small',p.price));b.append(im,info);b.onclick=()=>openProduct(p);return b;}
function renderProductExtras(p){$('style-number').textContent=`STYLE NO. CHR-FW26-${String(p.index+1).padStart(4,'0')}`;const specs=$('product-specs');specs.replaceChildren();const [material,care,included]=productSpecs[p.key];for(const [label,copy] of [['PRODUCT DETAILS',p.description],['MATERIALS & COMPOSITION',material],['CARE INSTRUCTIONS',care],['WHAT’S INCLUDED',included],['SHIPPING & RETURNS',p.key==='shadow'?'Delivery of intangible objects cannot be guaranteed. All absences are final.':'Complimentary shipping on orders over $100,000,000. I’m pretty sure all sales are final.']]){const d=make('details');d.append(make('summary',label),make('p',copy));specs.append(d);}const list=$('recommend-list');list.replaceChildren();const candidates=[...catalog.filter(x=>x.category===p.category&&x!==p).slice(0,1),...['mug','airplane','shadow','excavator','bowling-pin'].map(k=>byKey.get(k))];const chosen=[...new Set(candidates)].filter(x=>x&&x!==p).slice(0,4);chosen.forEach(x=>list.append(productLink(x,'recommend-card')));list.scrollLeft=0;}
const searchButton=$('search-button'),query=$('search-query');searchButton.setAttribute('aria-controls','search-drawer');searchButton.setAttribute('aria-expanded','false');
function renderSearch(){const q=query.value.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu,' ').trim();const tokens=q.split(/\s+/).filter(Boolean);const matches=q?catalog.filter(p=>tokens.every(t=>`${p.name} ${p.category} ${p.key} ${p.description} ${p.name.replace('♥','love')}`.toLowerCase().replace(/-/g,' ').includes(t))):['airplane','mug','shadow','submarine'].map(k=>byKey.get(k));$('search-count').textContent=q?`${matches.length} RESULT${matches.length===1?'':'S'}`:'POPULAR SEARCHES';const r=$('search-results');r.replaceChildren();if(!matches.length)r.append(make('p','CHRIS COULD NOT LOCATE THAT.','bag-empty'));matches.forEach(p=>r.append(productLink(p,'search-result')));}
searchButton.onclick=()=>{query.value='';renderSearch();openOverlay($('search-drawer'));searchButton.setAttribute('aria-expanded','true');query.focus();};query.addEventListener('input',renderSearch);
$('hero-scroll')?.addEventListener('click',()=>scrollToSection($('shop')));
// A non-blocking opening transition; never wait for images or a network request.
const loader=$('brand-loader');let firstVisit=true;try{firstVisit=!sessionStorage.getItem('chris-intro-v4');sessionStorage.setItem('chris-intro-v4','1');}catch{}
if(firstVisit&&!reduced.matches){loader.classList.add('loader-play');document.querySelector('.hero').classList.add('hero-intro');setTimeout(()=>loader.remove(),650);}else{loader.remove();if(!reduced.matches)document.querySelector('.hero').classList.add('hero-intro','hero-no-delay');}
const hero=$('hero');
const portrait=hero.querySelector('.hero-photo');
let frame=0;
function updateParallax(){
    frame=0;
    const scroll=Math.max(0,window.scrollY);
    const limit=Math.min(innerWidth<=750?44:54,portrait.clientHeight*.18);
    const distance=reduced.matches?0:Math.min(limit,scroll*.18);
    hero.style.setProperty('--portrait-offset',`${distance}px`);
}
function queueParallax(){if(!frame)frame=requestAnimationFrame(updateParallax);}
window.addEventListener('scroll',queueParallax,{passive:true});
window.addEventListener('resize',queueParallax);
window.addEventListener('pageshow',queueParallax);
reduced.addEventListener('change',queueParallax);
updateParallax();

// Wishlist: local only, independent of bag quantities.
let wishlist=new Set();
try{const stored=JSON.parse(localStorage.getItem('chris-wishlist-v5')||'[]');if(Array.isArray(stored))wishlist=new Set(stored.filter(k=>byKey.has(k)));}catch{}
const wishButtons=new Map();
for(const p of catalog){const b=make('button','♡','product-wish');b.type='button';b.onclick=e=>{e.stopPropagation();toggleWish(p.key);};p.el.querySelector('.product-image').append(b);wishButtons.set(p.key,b);}
function syncWishlist(){for(const p of catalog){const b=wishButtons.get(p.key),on=wishlist.has(p.key);b.textContent=on?'♥':'♡';b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',`${on?'Remove':'Save'} ${p.name} ${on?'from':'to'} wishlist`);}const heart=$('heart');heart.textContent=wishlist.size?'♥':'♡';heart.setAttribute('aria-label',`Wishlist (${wishlist.size})`);if(current){const on=wishlist.has(current.key);$('modal-wish').textContent=on?'♥ SAVED TO WISHLIST':'♡ SAVE TO WISHLIST';$('modal-wish').setAttribute('aria-pressed',String(on));}}
function toggleWish(key){if(wishlist.has(key))wishlist.delete(key);else wishlist.add(key);try{localStorage.setItem('chris-wishlist-v5',JSON.stringify([...wishlist]));}catch{}syncWishlist();if(active===$('wishlist-drawer')){renderWishlist();$('wishlist-title').focus();}}
function renderWishlist(){const list=$('wishlist-items');list.replaceChildren();$('wishlist-title').textContent=`YOUR WISHLIST (${wishlist.size})`;if(!wishlist.size)list.append(make('p','YOUR WISHLIST IS EMPTY.','bag-empty'));for(const key of wishlist){const p=byKey.get(key),row=make('div',undefined,'wishlist-row');row.append(productLink(p,'search-result'));const remove=make('button','REMOVE','wishlist-remove');remove.setAttribute('aria-label',`Remove ${p.name} from wishlist`);remove.onclick=()=>toggleWish(key);row.append(remove);list.append(row);}}
$('wishlist-title').tabIndex=-1;$('heart').setAttribute('aria-controls','wishlist-drawer');$('heart').setAttribute('aria-expanded','false');$('heart').onclick=()=>{renderWishlist();openOverlay($('wishlist-drawer'));};$('modal-wish').onclick=()=>{if(current)toggleWish(current.key);};syncWishlist();
// Scroll progress and return button.
let scrollFrame=0;function updateScrollUI(){scrollFrame=0;const max=document.documentElement.scrollHeight-innerHeight;const ratio=max>0?Math.max(0,Math.min(1,scrollY/max)):0;$('scroll-progress').style.transform=`scaleX(${ratio})`;$('back-top').hidden=scrollY<Math.max(500,innerHeight*.8);}
function queueScrollUI(){if(!scrollFrame)scrollFrame=requestAnimationFrame(updateScrollUI);}
addEventListener('scroll',queueScrollUI,{passive:true});addEventListener('resize',queueScrollUI);addEventListener('load',queueScrollUI);if('ResizeObserver' in window)new ResizeObserver(queueScrollUI).observe(document.body);$('back-top').onclick=()=>window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});updateScrollUI();
// No newsletter submission, storage, or network request.
$('newsletter-form').addEventListener('submit',e=>{e.preventDefault();$('newsletter-email').value='';$('newsletter-status').textContent='YOUR INTEREST HAS BEEN ACKNOWLEDGED.';});
const campaign=$('parachute-image');
// Try exact spelling first, then the common typo and image extensions.
const campaignPaths=['parachute','parachite'].flatMap(name=>['jpg','jpeg','png','JPG','JPEG','PNG','webp'].map(ext=>`images/chris-${name}.${ext}`));
let campaignIndex=0;
function showCampaign(){if(campaign.naturalWidth){campaign.parentElement.hidden=false;}}
function nextCampaign(){campaign.parentElement.hidden=true;campaignIndex++;if(campaignIndex<campaignPaths.length)campaign.src=campaignPaths[campaignIndex];}
campaign.addEventListener('load',showCampaign);
campaign.addEventListener('error',nextCampaign);
if(campaign.complete){if(campaign.naturalWidth)showCampaign();else nextCampaign();}

