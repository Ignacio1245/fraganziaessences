/* script.js - FraganziaEssences
   - carga products/products.json
   - búsqueda, filtros por marca/tipo
   - carrito (localStorage)
   - admin para editar precios (contraseña: fraganzia123)
   - enviar pedido por WhatsApp con el número configurado
*/

const WHATSAPP_PHONE = "5493415499532"; // <-- Cambialo si necesitás otro número (sin +)

let PRODUCTS = [];
let CART = JSON.parse(localStorage.getItem("frag_cart_v2") || "[]");

const catalogEl = document.getElementById("catalog");
const categoryTitle = document.getElementById("category-title");
const brandFilter = document.getElementById("brand-filter");
const typeFilter = document.getElementById("type-filter");
const searchInput = document.getElementById("search");
const cartDrawer = document.getElementById("cart-drawer");
const overlay = document.getElementById("overlay");
const cartOpenBtn = document.getElementById("cart-open");
const cartCloseBtn = document.getElementById("cart-close");
const cartItemsEl = document.getElementById("cart-items");
const cartCountEl = document.getElementById("cart-count");
const totalArsEl = document.getElementById("total-ars");
const totalUsdEl = document.getElementById("total-usd");
const whatsappSend = document.getElementById("whatsapp-send");
const adminToggle = document.getElementById("admin-toggle");

let adminMode = false;
let activeCategory = "Hombre";

/* util */
function money(n){ return n===null||n===undefined ? 'Por consultar' : Number(n).toLocaleString('es-AR'); }

/* load products.json */
async function loadProducts(){
  try{
    const res = await fetch('products/products.json');
    PRODUCTS = await res.json();
  }catch(e){
    console.error('No se pudo cargar products.json', e);
    PRODUCTS = [];
  }
  populateBrandFilter();
  renderCatalog();
  updateCartUI();
}

/* llena select de marcas según categoría */
function populateBrandFilter(){
  const list = PRODUCTS.filter(p=>p.category===activeCategory);
  const brands = [...new Set(list.map(p=>p.brand))].sort((a,b)=>a.localeCompare(b,'es'));
  brandFilter.innerHTML = '<option value="all">Todas</option>' + brands.map(b=>`<option value="${b}">${b}</option>`).join('');
}

/* render del catálogo según filtros */
function renderCatalog(){
  const q = (searchInput.value||'').trim().toLowerCase();
  const brand = brandFilter.value || 'all';
  const type = typeFilter.value || 'all';
  categoryTitle.textContent = activeCategory === 'mujeres' ? 'Mujeres' : (activeCategory === 'hombres' ? 'Hombres' : 'Árabes');
  let list = PRODUCTS.filter(p=>p.category===activeCategory);
  if(brand!=='all') list = list.filter(p=>p.brand===brand);
  if(type!=='all'){
    if(type==='Tester') list = list.filter(p=>p.is_tester);
    else if(type==='Por Mayor') list = list.filter(p=>p.category==='arabes');
    else list = list.filter(p=>!p.is_tester);
  }
  if(q) list = list.filter(p=> (p.name+' '+p.brand).toLowerCase().includes(q));
  catalogEl.innerHTML = '';
  if(!list.length){ catalogEl.innerHTML = '<div class="empty">No se encontraron productos.</div>'; return; }
  list.forEach(p=>{
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = `
      <img class="card-img" src="${p.image}" alt="${p.name}" onerror="this.src='images/placeholder.jpg'">
      <div class="card-body">
        <h3 class="card-name">${p.name}</h3>
        <div class="card-brand">${p.brand} · <small>${p.is_tester? 'Tester':'Original'}</small></div>
        <div class="card-meta">
          <div class="price">${p.currency==='USD'? 'U$D ' : '$'}${p.price===null? 'Por consultar' : money(p.price)}</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <button class="btn-add" data-id="${p.id}">Agregar al carrito</button>
          ${'${adminMode ? `<button class="edit-price" data-id="${p.id}">Editar</button>` : ""}'}
        </div>
      </div>
    `;
    catalogEl.appendChild(card);
  });

  catalogEl.querySelectorAll('.btn-add').forEach(b=>b.addEventListener('click', e=>{
    addToCart(b.dataset.id); animateFly(e.target);
  }));
  catalogEl.querySelectorAll('.edit-price').forEach(b=>b.addEventListener('click', ()=> openEditModal(b.dataset.id)));
}

/* animación al agregar */
function animateFly(button){
  try{
    const img = button.closest('.card').querySelector('.card-img');
    if(!img) return;
    const clone = img.cloneNode();
    clone.style.position='fixed';
    const r = img.getBoundingClientRect();
    clone.style.left = r.left + 'px';
    clone.style.top = r.top + 'px';
    clone.style.width = r.width + 'px';
    clone.style.height = r.height + 'px';
    clone.style.zIndex = 9999;
    document.body.appendChild(clone);
    const cartRect = cartOpenBtn.getBoundingClientRect();
    requestAnimationFrame(()=> {
      clone.style.transition = 'transform .7s cubic-bezier(.2,.8,.2,1), opacity .7s';
      const dx = cartRect.left - r.left;
      const dy = cartRect.top - r.top;
      clone.style.transform = `translate(${dx}px,${dy}px) scale(.2)`;
      clone.style.opacity = '0.2';
    });
    setTimeout(()=> clone.remove(), 800);
  }catch(e){}
}

/* CART */
function saveCart(){ localStorage.setItem('frag_cart_v2', JSON.stringify(CART)); updateCartUI(); }
function addToCart(id){
  const prod = PRODUCTS.find(p=>p.id===id); if(!prod) return;
  const found = CART.find(i=>i.id===id);
  if(found) found.qty++;
  else CART.push({ id:prod.id, name:prod.name, brand:prod.brand, price:prod.price, currency:prod.currency, qty:1 });
  saveCart();
}
function removeFromCart(id){ CART=CART.filter(i=>i.id!==id); saveCart(); }
function updateCartUI(){
  cartCountEl.textContent = CART.reduce((s,i)=>s+i.qty,0);
  cartItemsEl.innerHTML = '';
  let totalARS=0, totalUSD=0;
  CART.forEach(item=>{
    const li = document.createElement('li');
    li.className = 'cart-item';
    li.innerHTML = `
      <div><div style="font-weight:600">${item.name}</div><small style="color:var(--muted)">${item.brand} · ${item.currency || ''} ${item.price===null? 'Por consultar': money(item.price)}</small></div>
      <div style="text-align:right"><div>${item.qty}x</div><button class="remove-btn" data-id="${item.id}">Eliminar</button></div>
    `;
    cartItemsEl.appendChild(li);
    if(item.currency==='USD') totalUSD += (item.price||0)*item.qty;
    else totalARS += (item.price||0)*item.qty;
  });
  totalArsEl.textContent = '$' + (totalARS? totalARS.toLocaleString('es-AR') : '0');
  totalUsdEl.textContent = 'U$D ' + (totalUSD? totalUSD.toLocaleString('es-AR') : '0');
  cartItemsEl.querySelectorAll('.remove-btn').forEach(b=>b.addEventListener('click', ()=> removeFromCart(b.dataset.id)));
  if(CART.length===0){ whatsappSend.href='#'; whatsappSend.classList.add('disabled'); } else {
    const lines = CART.map(i=>`- ${i.name} (${i.brand}) x${i.qty} ${i.currency? (i.currency==='USD' ? 'U$D '+i.price : '$'+i.price) : ''}`);
    const text = encodeURIComponent(`Hola! Quiero hacer este pedido:\n${lines.join('\n')}\n\nEnviado desde FraganziaEssences`);
    whatsappSend.href = `https://wa.me/${WHATSAPP_PHONE}?text=${text}`;
    whatsappSend.classList.remove('disabled');
  }
}

/* Drawer */
function openCart(){ cartDrawer.classList.add('open'); overlay.classList.add('show'); }
function closeCart(){ cartDrawer.classList.remove('open'); overlay.classList.remove('show'); }

/* Admin */
adminToggle.addEventListener('click', ()=>{
  if(!adminMode){
    const pass = prompt('Ingresa contraseña admin para editar precios:');
    if(pass === 'fraganzia123'){ adminMode = true; adminToggle.textContent='🔓'; adminToggle.title='Admin activo'; renderCatalog(); alert('Modo admin activado: ahora podés editar precios.'); }
    else alert('Contraseña incorrecta.');
  } else { adminMode=false; adminToggle.textContent='🔒'; adminToggle.title='Modo admin (editar precios)'; renderCatalog(); }
});

function openEditModal(id){
  const prod = PRODUCTS.find(p=>p.id===id); if(!prod) return;
  const newPrice = prompt(`Editar precio para:\n${prod.brand} - ${prod.name}\nActualmente: ${prod.price===null? 'Por consultar': prod.currency + ' ' + prod.price}\nIngresá el nuevo precio (ej: 120000 o U$D45). Dejar vacío = Por consultar`);
  if(newPrice === null) return;
  const clean = newPrice.trim();
  if(clean === ''){ prod.price = null; prod.currency = ''; saveProductsToMemoryAndUI(); return; }
  let currency = 'ARS';
  let priceNum = null;
  if(/^u\$|^usd/i.test(clean)){ currency='USD'; priceNum = Number(clean.replace(/[^0-9.,]/g,'')); }
  else { currency = 'ARS'; priceNum = Number(clean.replace(/[^0-9.,]/g,'')); }
  if(isNaN(priceNum)){ alert('Precio inválido. Usa números, ejemplo: 120000 o U$D45'); return; }
  prod.price = Math.round(priceNum);
  prod.currency = currency;
  saveProductsToMemoryAndUI();
}

function saveProductsToMemoryAndUI(){
  renderCatalog();
  updateCartUI();
}

/* Events */
document.querySelectorAll('.nav-btn').forEach(b=>b.addEventListener('click', ()=>{
  document.querySelectorAll('.nav-btn').forEach(x=>x.classList.remove('active'));
  b.classList.add('active');
  activeCategory = b.dataset.cat;
  populateBrandFilter();
  renderCatalog();
}));
brandFilter.addEventListener('change', renderCatalog);
typeFilter.addEventListener('change', renderCatalog);
searchInput.addEventListener('input', debounce(renderCatalog,180));
cartOpenBtn.addEventListener('click', openCart);
cartCloseBtn.addEventListener('click', closeCart);
overlay.addEventListener('click', closeCart);
whatsappSend.addEventListener('click', ()=> { if(CART.length===0) alert('Tu carrito está vacío'); });
document.addEventListener('keydown', e=> { if(e.key==='Escape') closeCart(); });

/* Loader simulation */
(function(){
  const prog = document.getElementById('loader-progress');
  let progress = 0;
  const ticker = setInterval(()=>{ progress = Math.min(progress + (3 + Math.random()*8), 95); prog.style.width = progress + '%'; if(progress>=95) clearInterval(ticker); }, 180);
  window.addEventListener('load', ()=>{ prog.style.width = '100%'; setTimeout(()=>{ document.getElementById('loader').classList.add('hidden'); setTimeout(()=> document.getElementById('loader').style.display='none', 600); }, 420); });
})();

/* Init */
loadProducts();
updateCartUI();

/* util debounce */
function debounce(fn,t){ let to; return function(...a){ clearTimeout(to); to=setTimeout(()=>fn.apply(this,a),t); }; }
