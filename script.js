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
function openProduct(p){current=p;quantity=1;selected=p.type==='onesize'?'ONE SIZE':'';$('modal-product-name').textContent=p.name;$('modal-product-price').textContent=p.price;imageFormats.delete($('modal-product-image'));$('modal-product-image').src=p.image;$('modal-product-image').alt=p.name;$('modal-product-description').textContent=p.description;$('quantity').textContent='1';$('size-section').style.display=p.type==='onesize'?'none':'block';sizeButtons.forEach((b,i)=>{b.textContent=sizesFor(p)[i]||'';b.classList.remove('selected');b.setAttribute('aria-pressed','false');});$('product-modal').querySelector('.modal-panel').scrollTop=0;renderProductExtras(p);renderReviews(p);syncWishlist();openOverlay($('product-modal'));}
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



// Editorial review content for the parody catalog.
const editorialReviews = {
  "tee": [
    [
      5,
      "Xavier T.",
      "Washed nicely."
    ],
    [
      2,
      "Jimmy",
      "The shirt did absolutely nothing to improve my credit score."
    ],
    [
      5,
      "Oliver S.",
      "The lettering is crisp."
    ],
    [
      5,
      "Diana E.",
      "The neckline sits well."
    ],
    [
      5,
      "Wendy F.",
      "Nice cotton feel."
    ],
    [
      4,
      "Rebecca W.",
      "The print is very clear."
    ],
    [
      5,
      "James M.",
      "Fits as expected."
    ]
  ],
  "hoodie": [
    [
      5,
      "Elizabeth R.",
      "Comfortable and warm."
    ],
    [
      5,
      "Stefan W.",
      "Exactly my usual size."
    ],
    [
      1,
      "Jimmy",
      "I put the hood up and people could still recognize me. Furious."
    ],
    [
      5,
      "Hannah E.",
      "Soft on the inside."
    ],
    [
      5,
      "Priya S.",
      "Good thickness."
    ],
    [
      5,
      "Michael D.",
      "Good weight to the fabric."
    ],
    [
      5,
      "Wendy E.",
      "The cuffs are comfortable."
    ],
    [
      5,
      "George E.",
      "Nice roomy hood."
    ]
  ],
  "cap": [
    [
      4,
      "Priya M.",
      "Looks good with jeans."
    ],
    [
      5,
      "Nathan P.",
      "Very comfortable."
    ],
    [
      5,
      "Hannah L.",
      "Nice stitching."
    ],
    [
      5,
      "Thomas B.",
      "Fits well."
    ],
    [
      5,
      "Tessa T.",
      "The brim is a good length."
    ],
    [
      1,
      "Jimmy",
      "It did not make me any taller. I specifically bought a cap to reach the top shelf."
    ],
    [
      5,
      "Helen F.",
      "Exactly the color I wanted."
    ],
    [
      5,
      "Daniel S.",
      "Easy to adjust."
    ]
  ],
  "sweats": [
    [
      5,
      "Nina S.",
      "Very comfortable."
    ],
    [
      4,
      "Bella V.",
      "Good length."
    ],
    [
      5,
      "Vincent M.",
      "Soft material."
    ],
    [
      5,
      "Evan G.",
      "Nice relaxed fit."
    ],
    [
      4,
      "Samir A.",
      "Length was about right."
    ],
    [
      1,
      "Jimmy",
      "I wore these to a job interview and they still asked about my qualifications."
    ],
    [
      4,
      "Freya L.",
      "The waistband is comfortable."
    ]
  ],
  "tote": [
    [
      5,
      "Hannah A.",
      "Nice strong handles."
    ],
    [
      5,
      "Daniel K.",
      "Holds quite a lot."
    ],
    [
      5,
      "Maya H.",
      "Good for groceries."
    ],
    [
      5,
      "Julia C.",
      "The handles feel substantial."
    ],
    [
      5,
      "Simon K.",
      "Folds away neatly."
    ],
    [
      4,
      "Diana F.",
      "The print looks good."
    ],
    [
      2,
      "Jimmy",
      "I bought this to carry my refrigerator and the handles are much too short."
    ]
  ],
  "mug": [
    [
      5,
      "Liam M.",
      "Sits flat on the desk."
    ],
    [
      5,
      "Tara D.",
      "Easy to clean."
    ],
    [
      5,
      "Peter H.",
      "I use it in the morning."
    ],
    [
      1,
      "Jimmy",
      "I filled it with coffee yesterday and it was empty this morning. Unacceptable."
    ],
    [
      5,
      "Ethan R.",
      "The handle is comfortable."
    ],
    [
      4,
      "Nora D.",
      "Nice finish."
    ],
    [
      5,
      "Hazel A.",
      "Good for tea."
    ],
    [
      5,
      "Margaret L.",
      "A good size."
    ]
  ],
  "candle": [
    [
      5,
      "Hazel F.",
      "Nice container."
    ],
    [
      5,
      "Liam J.",
      "Subtle fragrance."
    ],
    [
      4,
      "Ben N.",
      "Lovely presentation."
    ],
    [
      4,
      "Olivia N.",
      "Looks nice on the table."
    ],
    [
      1,
      "Jimmy",
      "I left it next to my television and it did not improve the picture quality."
    ],
    [
      5,
      "Joanna M.",
      "Looks good on my shelf."
    ],
    [
      5,
      "Alex P.",
      "Pleasant scent."
    ]
  ],
  "shower-curtain": [
    [
      5,
      "Uma S.",
      "Hangs nicely."
    ],
    [
      5,
      "Paula K.",
      "Good length."
    ],
    [
      5,
      "Adrian R.",
      "Fits the rail well."
    ],
    [
      4,
      "Xavier E.",
      "The print is sharp."
    ],
    [
      5,
      "Rebecca W.",
      "Fits my shower."
    ],
    [
      1,
      "Jimmy",
      "I hung it across my driveway and cars still came through."
    ],
    [
      5,
      "Robert G.",
      "Looks like the photograph."
    ]
  ],
  "floor-mat": [
    [
      5,
      "Michael D.",
      "Stays where I put it."
    ],
    [
      2,
      "Jimmy",
      "I stood on it for forty minutes and it never took off."
    ],
    [
      5,
      "Stefan C.",
      "Nice understated design."
    ],
    [
      4,
      "Tara N.",
      "Good texture."
    ],
    [
      5,
      "Grace T.",
      "Good size for the entrance."
    ],
    [
      5,
      "Nathan T.",
      "Easy to shake out."
    ],
    [
      5,
      "Rachel S.",
      "Looks neat at the door."
    ]
  ],
  "fly-swatter": [
    [
      5,
      "Kevin W.",
      "Easy to hang up."
    ],
    [
      5,
      "Ethan S.",
      "Lightweight."
    ],
    [
      1,
      "Jimmy",
      "I waved it at the airport and absolutely nobody offered me a flight."
    ],
    [
      4,
      "David V.",
      "Easy to store."
    ],
    [
      5,
      "Helen F.",
      "As described."
    ],
    [
      3,
      "Tara S.",
      "Comfortable handle."
    ],
    [
      5,
      "Joanna D.",
      "Good length."
    ]
  ],
  "pillow": [
    [
      5,
      "Ethan G.",
      "Soft cover."
    ],
    [
      1,
      "Jimmy",
      "I slept on it and woke up on a Monday. Completely ruined my weekend."
    ],
    [
      5,
      "Anna J.",
      "The fabric feels nice."
    ],
    [
      3,
      "Simon W.",
      "Nice firmness."
    ],
    [
      4,
      "Xavier C.",
      "Looks good on the sofa."
    ],
    [
      5,
      "Samir A.",
      "Quite comfortable."
    ],
    [
      5,
      "Oliver F.",
      "Good shape."
    ]
  ],
  "guitar": [
    [
      5,
      "Julia C.",
      "Lovely finish."
    ],
    [
      5,
      "Fiona J.",
      "Beautiful color."
    ],
    [
      1,
      "Jimmy",
      "I bought this last Thursday and I am still not in a band."
    ],
    [
      5,
      "Liam E.",
      "Nice detailing."
    ],
    [
      5,
      "James M.",
      "Looks very nice in the room."
    ],
    [
      5,
      "Julia G.",
      "Good finish."
    ],
    [
      5,
      "Oliver N.",
      "Looks great on its stand."
    ]
  ],
  "umbrella": [
    [
      5,
      "Peter H.",
      "Good coverage."
    ],
    [
      5,
      "Clara S.",
      "Good size."
    ],
    [
      2,
      "Jimmy",
      "I opened it indoors and my ceiling was still there. Not what I expected."
    ],
    [
      5,
      "Stefan M.",
      "The handle feels nice."
    ],
    [
      5,
      "Clara K.",
      "Folds down neatly."
    ],
    [
      4,
      "Elizabeth R.",
      "Easy to carry."
    ],
    [
      5,
      "Vincent J.",
      "Nice canopy design."
    ]
  ],
  "fire-extinguisher": [
    [
      5,
      "Olivia N.",
      "The color is nice."
    ],
    [
      5,
      "Rachel C.",
      "Compact design."
    ],
    [
      5,
      "Rosa P.",
      "Good finish."
    ],
    [
      5,
      "Thomas B.",
      "Looks as pictured."
    ],
    [
      1,
      "Jimmy",
      "I placed it next to my electricity bill and the bill was not extinguished."
    ],
    [
      5,
      "Leah B.",
      "Neat appearance."
    ],
    [
      4,
      "Paula B.",
      "Looks tidy in the room."
    ],
    [
      5,
      "George L.",
      "The lettering is clear."
    ]
  ],
  "mailbox": [
    [
      5,
      "Robert G.",
      "Looks good from the road."
    ],
    [
      5,
      "Nina S.",
      "A suitable size."
    ],
    [
      1,
      "Jimmy",
      "I have owned this for a week and nobody has mailed me a million dollars."
    ],
    [
      3,
      "Uma F.",
      "Nice proportions."
    ],
    [
      5,
      "George L.",
      "The door closes neatly."
    ],
    [
      5,
      "Yara A.",
      "Looks good by the path."
    ],
    [
      3,
      "Hazel S.",
      "Good finish."
    ]
  ],
  "portrait-frame": [
    [
      5,
      "Marcus G.",
      "Looks lovely on the mantel."
    ],
    [
      1,
      "Jimmy",
      "I put a photograph of myself in it and I still look exactly the same age."
    ],
    [
      4,
      "Oscar D.",
      "Nice clean edges."
    ],
    [
      4,
      "Ben N.",
      "The finish suits the room."
    ],
    [
      4,
      "Daniel K.",
      "Fits the photograph perfectly."
    ],
    [
      5,
      "Grace T.",
      "The finish is lovely."
    ],
    [
      5,
      "Marcus N.",
      "Good size."
    ]
  ],
  "folding-chair": [
    [
      5,
      "Tessa H.",
      "Nice finish."
    ],
    [
      4,
      "Nora A.",
      "Good seat height."
    ],
    [
      2,
      "Jimmy",
      "I folded it and my living room did not become any larger."
    ],
    [
      5,
      "Margaret L.",
      "Comfortable enough."
    ],
    [
      5,
      "Uma E.",
      "Stores easily."
    ],
    [
      5,
      "George A.",
      "Convenient for guests."
    ],
    [
      5,
      "David V.",
      "Folds up neatly."
    ]
  ],
  "toilet-paper": [
    [
      5,
      "Alex P.",
      "No complaints."
    ],
    [
      4,
      "Adrian J.",
      "Good thickness."
    ],
    [
      5,
      "Simon W.",
      "Fits the holder."
    ],
    [
      5,
      "Anna J.",
      "Soft."
    ],
    [
      3,
      "Leah H.",
      "Very soft."
    ],
    [
      5,
      "Graham H.",
      "Neatly packaged."
    ],
    [
      1,
      "Jimmy",
      "I used it to wrap a birthday present and everyone was incredibly rude about it."
    ],
    [
      5,
      "Nathan G.",
      "Nice texture."
    ]
  ],
  "signal": [
    [
      5,
      "Xavier C.",
      "Nice housing."
    ],
    [
      1,
      "Jimmy",
      "I turned it on and the moon did not move out of the way."
    ],
    [
      5,
      "Ben K.",
      "Looks striking at night."
    ],
    [
      4,
      "Oscar D.",
      "The lettering is clear."
    ],
    [
      5,
      "Leah V.",
      "Good presentation."
    ],
    [
      4,
      "Rebecca W.",
      "Very pleased with the appearance."
    ],
    [
      5,
      "James M.",
      "Looks impressive at night."
    ]
  ],
  "balloons": [
    [
      5,
      "Kevin P.",
      "Great presentation."
    ],
    [
      5,
      "Alice W.",
      "Nice shape."
    ],
    [
      1,
      "Jimmy",
      "I tied them to my mortgage statement and the debt did not float away."
    ],
    [
      5,
      "Michael D.",
      "Looked good at the party."
    ],
    [
      4,
      "Daniel N.",
      "Looked good together."
    ],
    [
      4,
      "Rosa W.",
      "The colors are lovely."
    ],
    [
      4,
      "Freya F.",
      "Perfect for the occasion."
    ],
    [
      5,
      "Elizabeth R.",
      "Lovely color."
    ]
  ],
  "extension-cord": [
    [
      5,
      "Helen F.",
      "Exactly as pictured."
    ],
    [
      5,
      "Stefan R.",
      "Good length."
    ],
    [
      2,
      "Jimmy",
      "I bought an extension cord and my vacation still ended on Sunday."
    ],
    [
      5,
      "Xavier G.",
      "Nice compact coil."
    ],
    [
      4,
      "George N.",
      "Easy to store."
    ],
    [
      5,
      "Thomas B.",
      "The length was right."
    ],
    [
      3,
      "Paula T.",
      "Neatly finished."
    ]
  ],
  "mystery-box": [
    [
      4,
      "Samir A.",
      "I was surprised."
    ],
    [
      5,
      "Clara S.",
      "The box feels substantial."
    ],
    [
      5,
      "Vincent G.",
      "Enjoyed opening it."
    ],
    [
      5,
      "Simon B.",
      "Nice presentation."
    ],
    [
      4,
      "Hannah W.",
      "Beautiful packaging."
    ],
    [
      5,
      "Tara B.",
      "Good condition."
    ],
    [
      1,
      "Jimmy",
      "I asked it who stole my lunch and it refused to solve the mystery."
    ],
    [
      5,
      "Nina S.",
      "Nice packaging."
    ]
  ],
  "airplane": [
    [
      5,
      "Marcus H.",
      "The seats look lovely."
    ],
    [
      3,
      "Ethan E.",
      "Nice cabin layout."
    ],
    [
      4,
      "Ian A.",
      "Good exterior finish."
    ],
    [
      1,
      "Jimmy",
      "I tried putting it in my microwave and it would not fit. Nobody warned me about this."
    ],
    [
      5,
      "Julia C.",
      "Very pleased with the finish."
    ],
    [
      4,
      "Clara F.",
      "Very spacious."
    ],
    [
      5,
      "Daniel K.",
      "The interior is spacious."
    ]
  ],
  "foam-finger": [
    [
      5,
      "Hazel K.",
      "Nice soft material."
    ],
    [
      4,
      "Yara W.",
      "Fits comfortably."
    ],
    [
      4,
      "Fiona C.",
      "Looks just like the photo."
    ],
    [
      5,
      "Peter H.",
      "Nice and lightweight."
    ],
    [
      5,
      "Margaret L.",
      "Fits my hand."
    ],
    [
      1,
      "Jimmy",
      "I pointed it at my bank account and the balance refused to go up."
    ],
    [
      5,
      "Hazel D.",
      "Good color."
    ],
    [
      3,
      "Hazel R.",
      "Light and easy to carry."
    ]
  ],
  "waffle-iron": [
    [
      2,
      "Jimmy",
      "I ordered an iron and it has left squares all over my business shirt."
    ],
    [
      4,
      "Graham D.",
      "Nice compact shape."
    ],
    [
      4,
      "Bella T.",
      "Looks tidy on the counter."
    ],
    [
      4,
      "Olivia N.",
      "Nice finish."
    ],
    [
      5,
      "Leah V.",
      "Good finish."
    ],
    [
      5,
      "Alex P.",
      "Looks great in the kitchen."
    ],
    [
      4,
      "Graham G.",
      "The handle feels substantial."
    ]
  ],
  "bowling-pin": [
    [
      5,
      "Hazel E.",
      "Stands nicely."
    ],
    [
      5,
      "Robert G.",
      "Looks nice on the shelf."
    ],
    [
      4,
      "Evan J.",
      "The lettering is crisp."
    ],
    [
      5,
      "Pinjamin",
      "Good shape."
    ],
    [
      1,
      "Jimmy",
      "I entered my bowling pin at the bowling alley and they insisted I had to bowl as well."
    ],
    [
      5,
      "Ben N.",
      "Good weight."
    ],
    [
      3,
      "Hazel M.",
      "Looks great in the game room."
    ],
    [
      5,
      "Freya G.",
      "Nice smooth finish."
    ]
  ],
  "monumental-fountain": [
    [
      5,
      "Grace T.",
      "Lovely centerpiece."
    ],
    [
      4,
      "Ethan V.",
      "Nice detailing."
    ],
    [
      5,
      "Freya B.",
      "The proportions are lovely."
    ],
    [
      5,
      "Julia L.",
      "Looks good from the terrace."
    ],
    [
      5,
      "Clara W.",
      "Beautiful centerpiece."
    ],
    [
      5,
      "Michael D.",
      "Fits the courtyard nicely."
    ],
    [
      1,
      "Jimmy",
      "I bought this for my bedside table and it has occupied the entire bedroom."
    ]
  ],
  "excavator": [
    [
      4,
      "David V.",
      "Looks good on the property."
    ],
    [
      5,
      "Tara P.",
      "The proportions are right."
    ],
    [
      5,
      "Helen F.",
      "The color was exactly right."
    ],
    [
      5,
      "George G.",
      "Good exterior finish."
    ],
    [
      1,
      "Jimmy",
      "I bought it to dig through my email inbox. It has not answered a single message."
    ],
    [
      4,
      "Tara D.",
      "Nice cabin design."
    ],
    [
      5,
      "Daniel D.",
      "Looks substantial."
    ]
  ],
  "time-capsule": [
    [
      5,
      "Future Susan",
      "Nicely finished."
    ],
    [
      4,
      "Colin B.",
      "Lovely presentation."
    ],
    [
      2,
      "Jimmy",
      "I have been waiting since Tuesday and it is still not the year 2100."
    ],
    [
      5,
      "Anna J.",
      "I will update my review later."
    ],
    [
      5,
      "Tara A.",
      "Good finish."
    ],
    [
      5,
      "Hazel J.",
      "Nice sturdy container."
    ],
    [
      5,
      "Hannah B.",
      "The lid fits neatly."
    ]
  ],
  "chainsaw": [
    [
      3,
      "Hazel D.",
      "Good exterior finish."
    ],
    [
      5,
      "Quinn E.",
      "Looks as advertised."
    ],
    [
      1,
      "Jimmy",
      "I bought it to cut my expenses and my expenses have actually increased."
    ],
    [
      3,
      "Nathan D.",
      "Neat design."
    ],
    [
      5,
      "James M.",
      "The finish is good."
    ],
    [
      4,
      "Clara T.",
      "Happy with the appearance."
    ],
    [
      5,
      "Julia C.",
      "Looks as pictured."
    ],
    [
      5,
      "Leah V.",
      "The lettering looks nice."
    ]
  ],
  "door": [
    [
      5,
      "Doris Door",
      "Opens and closes."
    ],
    [
      1,
      "Jimmy",
      "I opened it and ended up in the same house. I was expecting somewhere in Italy."
    ],
    [
      5,
      "Rachel P.",
      "Looks very neat."
    ],
    [
      5,
      "Oliver K.",
      "Nice finish on the panels."
    ],
    [
      5,
      "Oliver L.",
      "The color suits the hallway."
    ],
    [
      5,
      "Ethan H.",
      "Happy with the appearance."
    ],
    [
      5,
      "Priya K.",
      "Good proportions."
    ],
    [
      4,
      "Elizabeth R.",
      "Replaced my previous door."
    ]
  ],
  "wind-turbine": [
    [
      5,
      "Stefan S.",
      "Very elegant shape."
    ],
    [
      5,
      "Ian A.",
      "Lovely finish."
    ],
    [
      5,
      "Thomas B.",
      "A little taller than I expected."
    ],
    [
      4,
      "Nora E.",
      "Looks good from the road."
    ],
    [
      5,
      "Isaac S.",
      "Nice clean silhouette."
    ],
    [
      5,
      "Wendy Breeze",
      "Looks nice from a distance."
    ],
    [
      1,
      "Jimmy",
      "I ordered this to cool my soup and now the entire neighborhood is looking at me."
    ]
  ],
  "wedding-dress": [
    [
      5,
      "Nina S.",
      "Fit was lovely."
    ],
    [
      5,
      "Ian E.",
      "The length was perfect."
    ],
    [
      4,
      "Victor L.",
      "Lovely drape."
    ],
    [
      3,
      "Rachel S.",
      "Beautiful neckline."
    ],
    [
      5,
      "Robert G.",
      "Beautiful fabric."
    ],
    [
      2,
      "Jimmy",
      "I bought the dress and my dentist still refuses to marry me."
    ],
    [
      5,
      "George W.",
      "Nice embroidery."
    ],
    [
      5,
      "Liam P.",
      "The fabric feels substantial."
    ]
  ],
  "blimp": [
    [
      4,
      "Daniel K.",
      "The lettering looks good."
    ],
    [
      1,
      "Jimmy",
      "I took it to the drive-through and they claimed it was not a car."
    ],
    [
      5,
      "George G.",
      "Lovely shape."
    ],
    [
      5,
      "Tessa D.",
      "Looks good in the sky."
    ],
    [
      5,
      "Quinn R.",
      "Nice lettering."
    ],
    [
      5,
      "Grace T.",
      "Very easy to spot."
    ],
    [
      4,
      "Adrian D.",
      "Very pleased with the design."
    ],
    [
      5,
      "Leah V.",
      "The color is very clear."
    ]
  ],
  "glasses": [
    [
      5,
      "Uma A.",
      "Comfortable on the nose."
    ],
    [
      5,
      "Hazel V.",
      "Lightweight frames."
    ],
    [
      4,
      "Victor T.",
      "Good fit."
    ],
    [
      5,
      "Clara R.",
      "The color suits me."
    ],
    [
      5,
      "Margaret L.",
      "Nice shape."
    ],
    [
      5,
      "Nora H.",
      "Nice shape."
    ],
    [
      1,
      "Jimmy",
      "I put them on and could still not see what my manager was talking about."
    ],
    [
      5,
      "David V.",
      "Comfortable fit."
    ]
  ],
  "snow-globe": [
    [
      5,
      "Alex P.",
      "The details are very nice."
    ],
    [
      4,
      "Maya L.",
      "Nice weight."
    ],
    [
      5,
      "Anna J.",
      "Lovely on the mantel."
    ],
    [
      1,
      "Jimmy",
      "I shook this for twenty minutes and the weather outside did not change at all."
    ],
    [
      4,
      "Julia E.",
      "Beautiful on the shelf."
    ],
    [
      4,
      "Simon J.",
      "The little details are lovely."
    ],
    [
      3,
      "Nathan N.",
      "Good clear glass."
    ]
  ],
  "submarine": [
    [
      5,
      "Victor T.",
      "Pleased with the color."
    ],
    [
      5,
      "Captain Dry Land",
      "The interior is quite quiet."
    ],
    [
      3,
      "Evan W.",
      "The exterior looks lovely."
    ],
    [
      2,
      "Jimmy",
      "I asked for a footlong and this will not even fit on my lunch tray."
    ],
    [
      5,
      "Vincent W.",
      "Nice interior finish."
    ],
    [
      3,
      "Julia C.",
      "Good layout."
    ],
    [
      5,
      "Ben C.",
      "Very spacious inside."
    ],
    [
      4,
      "Rebecca W.",
      "A little larger than expected."
    ]
  ],
  "sneakers": [
    [
      5,
      "Graham D.",
      "Good for everyday wear."
    ],
    [
      1,
      "Jimmy",
      "I wore these to a meeting and still had to speak. What is the point of sneakers if I cannot sneak out?"
    ],
    [
      5,
      "Victor K.",
      "The color is lovely."
    ],
    [
      5,
      "Nora R.",
      "Nice stitching."
    ],
    [
      5,
      "Bella A.",
      "Very comfortable fit."
    ],
    [
      5,
      "Michael D.",
      "Comfortable for walking."
    ],
    [
      5,
      "Nora T.",
      "Good cushioning."
    ],
    [
      5,
      "Elizabeth R.",
      "True to size."
    ]
  ],
  "typewriter": [
    [
      5,
      "Helen F.",
      "Looks great on my desk."
    ],
    [
      3,
      "Oliver B.",
      "Looks good in the office."
    ],
    [
      5,
      "Stefan M.",
      "Good weight."
    ],
    [
      4,
      "Leah H.",
      "Lovely keyboard layout."
    ],
    [
      5,
      "Thomas B.",
      "The keys feel nice."
    ],
    [
      4,
      "Paula W.",
      "Nice finish on the keys."
    ],
    [
      1,
      "Jimmy",
      "I pressed the space bar repeatedly and remained on Earth."
    ]
  ],
  "motherboard": [
    [
      5,
      "Nora D.",
      "Neatly arranged components."
    ],
    [
      5,
      "Leah H.",
      "Looks as pictured."
    ],
    [
      5,
      "Graham R.",
      "Nice clean layout."
    ],
    [
      5,
      "Nina S.",
      "Looks exactly as pictured."
    ],
    [
      5,
      "Leah S.",
      "Good presentation."
    ],
    [
      4,
      "Samir A.",
      "Neatly packaged."
    ],
    [
      1,
      "Jimmy",
      "I bought this for Mother’s Day and my mother insists she is not a computer."
    ],
    [
      5,
      "Julia T.",
      "Pleased with the finish."
    ]
  ],
  "baseball-jersey": [
    [
      5,
      "George P.",
      "Nice breathable fabric."
    ],
    [
      5,
      "Simon W.",
      "Lovely stitching."
    ],
    [
      5,
      "Liam J.",
      "The print is crisp."
    ],
    [
      5,
      "Daniel K.",
      "Good fit."
    ],
    [
      5,
      "Adrian F.",
      "Good sleeve length."
    ],
    [
      5,
      "Julia C.",
      "The stitching looks nice."
    ],
    [
      5,
      "Uma J.",
      "Fits as expected."
    ],
    [
      2,
      "Jimmy",
      "I wore it to a game and they would not let me manage the team."
    ]
  ],
  "pirate-ship-anchor": [
    [
      1,
      "Jimmy",
      "I dropped it beside my television and it did not present the evening news."
    ],
    [
      5,
      "Paula T.",
      "Looks good by the dock."
    ],
    [
      3,
      "Xavier G.",
      "Nice substantial finish."
    ],
    [
      5,
      "Vincent L.",
      "Good proportions."
    ],
    [
      5,
      "Vincent C.",
      "Lovely shape."
    ],
    [
      5,
      "Peter H.",
      "Nice finish."
    ],
    [
      5,
      "Barnacle Bill",
      "Heavier than anticipated."
    ],
    [
      5,
      "George A.",
      "Very pleased with the detailing."
    ]
  ],
  "puzzle-set": [
    [
      4,
      "Wendy K.",
      "The print is clear."
    ],
    [
      1,
      "Jimmy",
      "I opened the box and the picture was in pieces. Surely somebody could have finished it before shipping."
    ],
    [
      3,
      "Evan A.",
      "Lovely finished picture."
    ],
    [
      5,
      "Ian P.",
      "The pieces fit well."
    ],
    [
      4,
      "Olivia N.",
      "The pieces fit nicely."
    ],
    [
      5,
      "Yara K.",
      "Enjoyable afternoon activity."
    ],
    [
      4,
      "Yara L.",
      "Nice thick pieces."
    ],
    [
      5,
      "Alex P.",
      "Enjoyed putting it together."
    ]
  ],
  "shadow": [
    [
      1,
      "Jimmy",
      "I turned off the lights and it disappeared. I want to speak to whoever is responsible."
    ],
    [
      5,
      "Ben B.",
      "Looks good on the wall."
    ],
    [
      5,
      "Tara M.",
      "Very pleased with the appearance."
    ],
    [
      5,
      "Nobody P.",
      "Arrived as expected."
    ],
    [
      5,
      "Nora A.",
      "Suits the room."
    ],
    [
      5,
      "Leah K.",
      "Nice understated shape."
    ],
    [
      5,
      "Robert G.",
      "Looks better in the afternoon."
    ]
  ],
  "bounce-house": [
    [
      5,
      "Michael D.",
      "A good size for the garden."
    ],
    [
      5,
      "Grace T.",
      "The children liked it."
    ],
    [
      4,
      "Nora J.",
      "Nice bright appearance."
    ],
    [
      5,
      "Fiona B.",
      "Lovely shape."
    ],
    [
      2,
      "Jimmy",
      "I listed this as my permanent address and the post office laughed at me."
    ],
    [
      5,
      "Bella D.",
      "Good size."
    ],
    [
      5,
      "Yara S.",
      "Looks great in the garden."
    ],
    [
      4,
      "Adrian J.",
      "The children were pleased."
    ]
  ]
};
function renderReviews(p){
 const entries=editorialReviews[p.key]||[];
 const section=$('customer-reviews'); section.open=false; section.hidden=!entries.length;
 const list=$('review-list'); list.replaceChildren();
 if(!entries.length)return;
 const avg=entries.reduce((sum,r)=>sum+r[0],0)/entries.length;
 $('review-score').textContent=`${avg.toFixed(1)} / 5 · ${entries.length} reviews`;
 for(const [rating,name,copy] of entries){
  const item=make('article',undefined,'review-entry');
  const stars=make('span','★'.repeat(rating)+'☆'.repeat(5-rating),'review-stars'); stars.setAttribute('aria-label',`${rating} out of 5 stars`);
  item.append(stars,make('p',copy),make('small',name)); list.append(item);
 }
}
// Fixed UTC anchor: shared repeating 30-day release cycle, no storage required.
const releaseAnchor=Date.UTC(2026,11,3,0,0,0);
const releaseCycle=30*24*60*60*1000;
function updateReleaseCountdown(){
 const phase=((Date.now()-releaseAnchor)%releaseCycle+releaseCycle)%releaseCycle;
 let remaining=Math.ceil((releaseCycle-phase)/1000);
 for(const [unit,seconds] of [['days',86400],['hours',3600],['minutes',60],['seconds',1]]){
  const value=Math.floor(remaining/seconds);remaining%=seconds;
  $('release-'+unit).textContent=String(value).padStart(2,'0');
 }
}
updateReleaseCountdown();setInterval(updateReleaseCountdown,1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateReleaseCountdown();});
