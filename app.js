// app.js - localStorage app for PG Finder (no backend)
const DB_KEY = 'pgAppDB_v1';
let db = loadDB();

// default sample data
function loadDB(){
  const raw = localStorage.getItem(DB_KEY);
  let db = raw ? JSON.parse(raw) : null;
  
  if(db){
    // Check if Guntur hostel exists, if not add it
    if(!db.hostels.find(h=>h.location==='Guntur')){
      db.hostels.push({ id:4, name:'Guntur Garden Residency', price:6500, type:'Standard', location:'Guntur', facilities:['Wi-Fi','Meals','24/7 Security','Laundry'], img:'https://images.unsplash.com/photo-1570129477492-45a003537e1f?auto=format&fit=crop&w=800&q=60', verified:true });
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    }
    return db;
  }
  
  const initial = {
    users: [
      { id:1, user:'admin', pass:'admin123', role:'admin', name:'Admin' },
      { id:2, user:'demo', pass:'demo123', role:'user', name:'Demo User' }
    ],
    hostels: [
      { id:1, name:'Sunshine Student PG', price:5000, type:'Budget', location:'Vijayawada', facilities:['Wi-Fi','Meals','Laundry'], img:'https://images.unsplash.com/photo-1567016527613-3a5a4b38e5a5?auto=format&fit=crop&w=800&q=60', verified:true },
      { id:2, name:'Elite Professional Stay', price:12000, type:'Luxury', location:'Banjara Hills', facilities:['AC','Private Room','Power Backup'], img:'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=60', verified:true },
      { id:3, name:'Campus View Hostel', price:8000, type:'Standard', location:'Madhapur', facilities:['Wi-Fi','24/7 Security'], img:'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=60', verified:true },
      { id:4, name:'Guntur Garden Residency', price:6500, type:'Standard', location:'Guntur', facilities:['Wi-Fi','Meals','24/7 Security','Laundry'], img:'https://images.unsplash.com/photo-1570129477492-45a003537e1f?auto=format&fit=crop&w=800&q=60', verified:true }
    ],
    bookings: [],
    sessions: {} // simple session store { currentUser: username }
  };
  localStorage.setItem(DB_KEY, JSON.stringify(initial));
  return initial;
}

function saveDB(){ localStorage.setItem(DB_KEY, JSON.stringify(db)); }

/* ---------- AUTH ---------- */
function doRegister(){
  const name = document.getElementById('reg-name').value.trim();
  const user = document.getElementById('reg-user').value.trim();
  const pass = document.getElementById('reg-pass').value;
  if(!name || !user || !pass){ document.getElementById('reg-msg').innerText='Please fill all fields'; return; }
  if(db.users.some(u=>u.user===user)){ document.getElementById('reg-msg').innerText='Username exists'; return; }
  const id = Math.max(0,...db.users.map(u=>u.id))+1;
  db.users.push({ id, user, pass, role:'user', name });
  saveDB();
  document.getElementById('reg-msg').innerText='Registered. Redirecting to sign in...';
  setTimeout(()=>location.href='login.html',1000);
}

function doLogin(){
  const user = document.getElementById('login-user').value.trim();
  const pass = document.getElementById('login-pass').value;
  const found = db.users.find(u=>u.user===user && u.pass===pass);
  if(!found){ document.getElementById('login-msg').innerText='Invalid credentials'; return; }
  db.sessions.currentUser = found.user;
  saveDB();
  // redirect after login
  if(found.role==='admin') location.href='admin.html';
  else location.href='browse.html';
}

function initApp(){
  // update nav UI
  const current = db.sessions.currentUser;
  const signin = document.getElementById('nav-signin');
  const logout = document.getElementById('nav-logout');
  if(signin && logout){
    if(current){ signin.classList.add('hidden'); logout.classList.remove('hidden'); logout.onclick = ()=>{ logoutNow(); } }
    else { signin.classList.remove('hidden'); logout.classList.add('hidden'); }
  }
  // hide admin/post links when not admin
  const navAdmin = document.getElementById('nav-admin');
  const navPost = document.getElementById('nav-postpg');
  if(navAdmin) navAdmin.classList.toggle('hidden', !(current && getCurrentUser().role==='admin'));
  if(navPost) navPost.classList.toggle('hidden', !current);
}

function logoutNow(){
  delete db.sessions.currentUser;
  saveDB();
  location.href='index.html';
}

function getCurrentUser(){
  if(!db.sessions.currentUser) return null;
  return db.users.find(u=>u.user===db.sessions.currentUser) || null;
}

/* ---------- RENDER PREVIEW (index) ---------- */
function renderPreview(){
  const list = document.getElementById('preview-list');
  if(!list) return;
  list.innerHTML = '';
  const results = db.hostels;
  document.getElementById('results-count').innerText = `Showing ${results.length} results`;
  results.forEach(h=>{
    list.innerHTML += previewCard(h);
  });
}

function previewCard(h){
  const fac = h.facilities.map(f=>`<span class="facility">${f}</span>`).join(' ');
  return `
    <article class="card list-card">
      <div class="media" style="background-image:url('${h.img}')"></div>
      <div class="info">
        <div style="display:flex;justify-content:space-between;align-items:flex-start">
          <div>
            <h3 class="title">${h.name}</h3>
            <div class="muted small">${h.location} · ${h.type}</div>
          </div>
          <div style="text-align:right">
            <div class="badge">${h.type}</div>
            <div class="price">₹${h.price} / mo</div>
          </div>
        </div>
        <div style="margin-top:.6rem">${fac}</div>
        <div style="margin-top:.6rem" class="cta-row">
          <a class="btn" href="details.html?id=${h.id}">View Details</a>
          <a class="btn-outline" href="booking.html?id=${h.id}">Book</a>
        </div>
      </div>
    </article>
  `;
}

/* ---------- BROWSE ---------- */
function renderBrowse(){
  const el = document.getElementById('browse-list');
  if(!el) return;
  const q = document.getElementById('browse-filter')?.value.toLowerCase()||'';
  const budget = document.getElementById('browse-budget')?.value||'';
  let results = db.hostels;
  if(q) results = results.filter(h=> (h.name+h.location+(h.facilities||[]).join(' ')).toLowerCase().includes(q));
  if(budget){
    const b = Number(budget);
    results = results.filter(h => (b===20000 ? h.price>10000 : h.price<=b));
  }
  el.innerHTML = results.map(previewCard).join('');
}

/* ---------- DETAILS ---------- */
function loadDetails(){
  const id = new URLSearchParams(location.search).get('id');
  const card = document.getElementById('details-card');
  if(!card) return;
  const h = db.hostels.find(x=>String(x.id)===String(id));
  if(!h){ card.innerHTML = '<div class="muted">No listing found</div>'; return; }
  card.innerHTML = `
    <div style="display:flex;gap:1rem;align-items:flex-start">
      <div style="flex:0 0 200px"><div class="media" style="width:200px;height:140px;background-image:url('${h.img}')"></div></div>
      <div style="flex:1">
        <h2>${h.name}</h2>
        <div class="muted">${h.location} · ${h.type}</div>
        <div style="margin-top:.6rem">${(h.facilities||[]).map(f=>`<span class="facility">${f}</span>`).join(' ')}</div>
        <div style="margin-top:.8rem"><strong class="price">₹${h.price} / mo</strong></div>
        <div style="margin-top:.8rem">
          <a class="btn" href="booking.html?id=${h.id}">Book Now</a>
          <a class="btn-outline" href="browse.html">Back</a>
        </div>
      </div>
    </div>
  `;
}

/* ---------- BOOKING ---------- */
function loadBooking(){
  const id = new URLSearchParams(location.search).get('id');
  const card = document.getElementById('booking-card');
  if(!card) return;
  const h = db.hostels.find(x=>String(x.id)===String(id));
  if(!h){ card.innerHTML = '<div class="muted">No listing found</div>'; return; }
  const current = getCurrentUser();
  if(!current){ card.innerHTML = `<div class="muted">Please <a href="login.html">sign in</a> to book this PG.</div>`; return; }

  card.innerHTML = `
    <h2>Confirm Booking</h2>
    <div class="muted">${h.name} · ${h.location}</div>
    <div style="margin-top:.6rem">
      <label>Room Type</label>
      <select id="booking-room">
        <option value="1">1 Sharing (Private) - 2.0x</option>
        <option value="1.5">2 Sharing - 1.5x</option>
        <option value="2">4 Sharing - 1.0x</option>
      </select>
    </div>
    <div style="margin-top:.6rem">
      <div class="muted small">Base price: ₹${h.price}</div>
      <div id="booking-total" class="price">Total: ₹${h.price + 500}</div>
    </div>
    <div style="margin-top:.6rem">
      <button class="btn" onclick="startPayment(${h.id})">Pay & Confirm</button>
      <a class="btn-outline" href="details.html?id=${h.id}">Cancel</a>
    </div>
    <div id="book-msg" class="muted small" style="margin-top:.6rem"></div>
  `;

  document.getElementById('booking-room').addEventListener('change', ev=>{
    const mult = Number(ev.target.value);
    const base = Math.round(h.price * (2 / mult)); // simple demonstration mapping (keeps variation)
    const total = base + 500;
    document.getElementById('booking-total').innerText = `Total: ₹${total}`;
  });
}

function startPayment(hostelId){
  const current = getCurrentUser();
  if(!current){ alert('Login to proceed'); location.href='login.html'; return; }
  // simple simulated payment flow
  const room = Number(document.getElementById('booking-room').value);
  const h = db.hostels.find(x=>x.id===hostelId);
  const total = Math.round(h.price * (2 / room)) + 500;
  if(!confirm(`Simulated payment of ₹${total}. Proceed?`)) return;
  // create booking record
  const id = Math.max(0,...db.bookings.map(b=>b.id||0))+1;
  const rec = { id, user:getCurrentUser().user, userName:getCurrentUser().name, hostelId: h.id, hostelName:h.name, amount:total, status:'Confirmed', createdAt:new Date().toISOString() };
  db.bookings.push(rec);
  saveDB();
  alert('Payment successful. Booking confirmed!');
  location.href='browse.html';
}

/* ---------- ADMIN ---------- */
function protectAdmin(){
  const cur = getCurrentUser();
  if(!cur || cur.role!=='admin'){ alert('Admin only.'); location.href='login.html'; return; }
  // render admin lists
  document.getElementById('btn-logout').addEventListener('click', logoutNow);
  renderAdminList();
  renderAdminBookings();
}

function adminAddPG(){
  const name = document.getElementById('admin-name').value.trim();
  const price = Number(document.getElementById('admin-price').value) || 0;
  const type = document.getElementById('admin-type').value;
  if(!name || !price){ alert('Name & price required'); return; }
  const id = Math.max(0,...db.hostels.map(h=>h.id))+1;
  db.hostels.push({ id, name, price, type, location:'Unknown', facilities:[], img:'https://images.unsplash.com/photo-1567016527613-3a5a4b38e5a5?auto=format&fit=crop&w=800&q=60', verified:true });
  saveDB();
  renderAdminList();
  alert('PG added');
}

function renderAdminList(){
  const wrap = document.getElementById('admin-list');
  wrap.innerHTML = '';
  db.hostels.forEach(h=>{
    wrap.innerHTML += `<div style="display:flex;justify-content:space-between;padding:.5rem 0;border-bottom:1px solid #f0f4ff">
      <div><strong>${h.name}</strong><div class="muted small">${h.location} · ₹${h.price}</div></div>
      <div style="display:flex;gap:.4rem">
        <button class="btn-outline" onclick="adminEdit(${h.id})">Edit</button>
        <button class="btn" onclick="adminDelete(${h.id})">Delete</button>
      </div>
    </div>`;
  });
}

function adminEdit(id){
  const h = db.hostels.find(x=>x.id===id);
  const newName = prompt('Name', h.name);
  if(newName===null) return;
  const newPrice = prompt('Price', h.price);
  if(newPrice===null) return;
  h.name = newName; h.price = Number(newPrice);
  saveDB(); renderAdminList();
}

function adminDelete(id){
  if(!confirm('Delete this PG?')) return;
  db.hostels = db.hostels.filter(h=>h.id!==id);
  saveDB(); renderAdminList();
}

function renderAdminBookings(){
  const el = document.getElementById('admin-bookings');
  el.innerHTML = db.bookings.map(b=>`<div style="padding:.5rem;border-bottom:1px dashed #eef">${b.userName} | ${b.hostelName} | ₹${b.amount} | ${new Date(b.createdAt).toLocaleString()}</div>`).join('');
}

/* ---------- POST PG (protected) ---------- */
function protectPostPG(){
  const cur = getCurrentUser();
  if(!cur){ alert('Please sign in to post a PG'); location.href='login.html'; }
}
function postPG(){
  const name = document.getElementById('post-name').value.trim();
  const price = Number(document.getElementById('post-price').value) || 0;
  const type = document.getElementById('post-type').value;
  const location = document.getElementById('post-location').value.trim();
  const facs = document.getElementById('post-facilities').value.split(',').map(s=>s.trim()).filter(Boolean);
  if(!name || !price || !location){ document.getElementById('post-msg').innerText='Name, price & location required'; return; }
  const id = Math.max(0,...db.hostels.map(h=>h.id))+1;
  db.hostels.push({ id, name, price, type, location, facilities:facs, img:'https://images.unsplash.com/photo-1567016527613-3a5a4b38e5a5?auto=format&fit=crop&w=800&q=60', verified:false });
  saveDB();
  document.getElementById('post-msg').innerText='Posted (pending verification).';
  setTimeout(()=>location.href='browse.html',1000);
}

/* ---------- HELPERS ---------- */
function checkAuthAndRender(){
  initApp();
  renderBrowse();
  // show/hide nav buttons
  const cur = getCurrentUser();
  const s2 = document.getElementById('nav-signin2');
  const l2 = document.getElementById('nav-logout2');
  if(s2 && l2){ if(cur){ s2.classList.add('hidden'); l2.classList.remove('hidden'); l2.onclick = logoutNow; } else { s2.classList.remove('hidden'); l2.classList.add('hidden'); } }
}
