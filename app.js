const $=s=>document.querySelector(s),L=(k,d)=>{try{return JSON.parse(localStorage.getItem('ph_'+k))??d}catch(e){return d}},S=(k,v)=>{try{localStorage.setItem('ph_'+k,JSON.stringify(v))}catch(e){alert('Penyimpanan penuh. Gunakan PDF lebih kecil.')}};
const DEMO='https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf';
const cover=(t,c)=>'data:image/svg+xml;utf8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="${c}"/><text x="100" y="150" fill="#fff" font-family="Georgia" font-size="20" text-anchor="middle">${t.slice(0,16)}</text></svg>`);
const seed=[['Laskar Pelangi','Andrea Hirata',2005,'Fiksi'],['Bumi Manusia','Pramoedya A. Toer',1980,'Sejarah'],['Kosmos','Carl Sagan',1980,'Sains'],['Clean Code','Robert C. Martin',2008,'Teknologi'],['Filosofi Teras','Henry Manampiring',2018,'Filsafat'],['Atomic Habits','James Clear',2018,'Pengembangan Diri'],['Sapiens','Yuval N. Harari',2011,'Sejarah'],['Dilan 1990','Pidi Baiq',2014,'Fiksi']];
const cols=['#b4532a','#2a6f77','#5b4b8a','#3c6e47','#8a3b52','#946b1d'];
let DB={books:L('books',seed.map((b,i)=>({id:i+1,title:b[0],author:b[1],year:b[2],cat:b[3],cover:cover(b[0],cols[i%6]),pdf:DEMO,syn:'Sinopsis singkat untuk '+b[0]+'.',views:(i*37)%90+10,rev:[]}))),
cats:L('cats',['Fiksi','Sejarah','Sains','Teknologi','Filsafat','Pengembangan Diri']),
users:L('users',[{u:'pembaca',name:'Pembaca',fav:[],hist:[],col:[],pos:{}}]),
notif:L('notif',['Selamat datang di Pustaka Hariena!'])};
const save=()=>{S('books',DB.books);S('cats',DB.cats);S('users',DB.users);S('notif',DB.notif)};
let route='katalog';const CATEN={Fiksi:'Fiction',Sejarah:'History',Sains:'Science',Teknologi:'Technology',Filsafat:'Philosophy','Pengembangan Diri':'Self-Development'};let lang=L('lang','id');
const user=()=>DB.users[0];
const bk=id=>DB.books.find(b=>b.id==id),avg=b=>b.rev.length?b.rev.reduce((a,r)=>a+r.s,0)/b.rev.length:0;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const modal=h=>{$('#mbox').innerHTML=h;$('#modal').hidden=false},closeM=()=>$('#modal').hidden=true;
$('#modal').onclick=e=>{if(e.target.id==='modal')closeM()};
function start(){$('#landing').hidden=true;$('#app').hidden=false;go('home')}
function toggleDark(){const d=document.documentElement.dataset.theme==='dark'?'':'dark';document.documentElement.dataset.theme=d;S('dark',d)}
function toggleNotif(){const p=$('#notif');p.hidden=!p.hidden;p.innerHTML='<b>Notifikasi</b>'+DB.notif.slice().reverse().map(n=>`<div class="rv">${esc(n)}</div>`).join('');$('#nc').textContent=''}
function go(r,to){route=r;const t=[['home','Home'],['katalog','Katalog Buku'],['tentang','Tentang Kami'],['rekom','Rekomendasi'],['favorit','Favorit'],['riwayat','Riwayat'],['koleksi','Koleksi Saya'],['profil','Profil'],['admin','Dashboard Admin']];
const pg=['home','katalog','tentang'].includes(r)?'home':r;to=to||(r==='katalog'||r==='tentang'?r:'');
$('#nav').innerHTML=t.map(x=>`<a class="${x[0]===r?'on':''}" onclick="go('${x[0]}')">${x[1]}</a>`).join('');const v=$('#view');
({home,rekom,favorit:()=>list('Buku Favorit',user().fav),riwayat,koleksi:()=>list('Koleksi Pribadi',user().col),profil,admin}[pg])(v);
if(to)setTimeout(()=>sc2(to),30);else window.scrollTo(0,0)}
const card=b=>`<div class="bk" onclick="detail(${b.id})"><img src="${b.cover}" alt=""><div><b>${esc(b.title)}</b><small>${esc(b.author)} · ${b.year}<br>${esc(b.cat)} ${avg(b)?'· ⭐'+avg(b).toFixed(1):''}</small></div></div>`;
const row=(t,a)=>a.length?`<h2>${t}</h2><div class="grid">${a.map(card).join('')}</div>`:'';
function katalogGrid(){const q=$('#q').value.toLowerCase(),c=window.fc||'',s=window.so||'baru';
let a=DB.books.filter(b=>(!c||b.cat===c)&&(!q||[b.title,b.author,b.cat,b.syn,b.synEn||'',CATEN[b.cat]||''].join(' ').toLowerCase().includes(q)));
a.sort((x,y)=>s==='pop'?y.views-x.views:s==='rate'?avg(y)-avg(x):y.id-x.id);
return `<div class="bar"><select onchange="fc=this.value;go('home','katalog')"><option value="">Semua kategori</option>${DB.cats.map(x=>`<option value="${x}" ${x===c?'selected':''}>${x}</option>`).join('')}</select>
<select onchange="so=this.value;go('home','katalog')"><option value="baru">Terbaru</option><option value="pop" ${s==='pop'?'selected':''}>Terpopuler</option><option value="rate" ${s==='rate'?'selected':''}>Rating tertinggi</option></select></div>
<p class="mut">${q||c?'Menampilkan '+a.length+' hasil':'Menampilkan semua buku'}</p>${a.length?`<div class="grid">${a.map(card).join('')}</div>`:'<p>Tidak ada buku.</p>'}`}
function home(v){v.innerHTML=`<section class="heroh"><h1>Ribuan halaman, satu rak digital.</h1><p>Pustaka Hariena menghadirkan koleksi buku yang bisa kamu baca kapan saja, dari HP maupun laptop. Cari judul favoritmu dan mulai membaca.</p>
<button class="btn" onclick="sc2('katalog')">Jelajahi katalog</button> <button class="btn ghost" onclick="sc2('tentang')">Tentang kami</button>
<div class="stats"><div class="stat"><b>${DB.books.length}+</b>Buku contoh</div><div class="stat"><b>${DB.cats.length}</b>Kategori</div><div class="stat"><b>24 jam</b>Selalu buka</div></div></section>
<section id="katalog"><h2>Katalog buku</h2>${katalogGrid()}</section>
<section id="tentang"><h2>Tentang Pustaka Hariena</h2><p>Pustaka Hariena adalah perpustakaan digital yang dibuat agar membaca terasa mudah dan dekat. Tidak perlu antre atau menunggu jam buka: pilih buku, baca sinopsisnya, lalu langsung mulai membaca.</p><p>Kami mengumpulkan bacaan dari fiksi, sains, sejarah, hingga teknologi untuk pembaca dari segala usia.</p>
<div class="stats"><div class="stat"><b>🔎</b>Mudah dicari<br><small>Temukan buku lewat judul, nama penulis, atau kategori.</small></div><div class="stat"><b>📱</b>Nyaman di semua layar<br><small>Tampilan menyesuaikan HP, tablet, dan laptop.</small></div><div class="stat"><b>🎁</b>Gratis untuk anggota<br><small>Semua koleksi terbuka untuk dibaca tanpa biaya.</small></div></div></section>
<footer class="foot">© Pustaka Hariena. Semua hak dilindungi.</footer>`}
function rekom(v){const u=user(),fcat=[...new Set(u.fav.concat(u.hist.map(h=>h.id)).map(i=>bk(i)?.cat))],like=DB.books.filter(b=>fcat.includes(b.cat)&&!u.fav.includes(b.id)).slice(0,6);
v.innerHTML=row('Buku Terbaru',DB.books.slice().sort((x,y)=>y.id-x.id).slice(0,6))+row('Populer',DB.books.slice().sort((x,y)=>y.views-x.views).slice(0,6))+row('Rating Tertinggi',DB.books.filter(b=>b.rev.length).sort((x,y)=>avg(y)-avg(x)).slice(0,6))+row('Mungkin Kamu Suka',like)+DB.cats.map(c=>row('Kategori: '+c,DB.books.filter(b=>b.cat===c).slice(0,6))).join('')}
const sc2=id=>document.getElementById(id)?.scrollIntoView({behavior:'smooth'});
function list(t,ids){const a=ids.map(bk).filter(Boolean);$('#view').innerHTML=a.length?row(t,a):`<h2>${t}</h2><p>Belum ada buku.</p>`}
function riwayat(v){const u=user(),a=u.hist.map(h=>[bk(h.id),h]).filter(x=>x[0]);v.innerHTML=`<h2>Sedang Dibaca / Riwayat</h2>`+(a.length?`<table><tr><th>Buku</th><th>Terakhir</th><th>Hal.</th><th></th></tr>${a.map(([b,h])=>`<tr><td>${esc(b.title)}</td><td>${new Date(h.t).toLocaleString('id-ID')}</td><td>${u.pos[b.id]||1}</td><td><button class="btn sm" onclick="read(${b.id})">Lanjutkan</button></td></tr>`).join('')}</table>`:'<p>Belum ada riwayat.</p>')}
function koleksi(){}
function profil(v){const u=user();v.innerHTML=`<h2>Profil</h2><p><b>${esc(u.name)}</b></p><div class="stats"><div class="stat"><b>${u.hist.length}</b>Buku dibaca</div><div class="stat"><b>${u.fav.length}</b>Favorit</div><div class="stat"><b>${u.col.length}</b>Koleksi</div><div class="stat"><b>${Object.values(u.pos).reduce((a,b)=>a+b,0)}</b>Halaman terbaca</div></div>
<h2>Ubah nama</h2><input id="nn" value="${esc(u.name)}"> <button class="btn sm" onclick="user().name=$('#nn').value;save();go('profil')">Simpan</button>`}
function detail(id){const b=bk(id),u=user();modal(`<div class="det"><img src="${b.cover}"><div style="flex:1"><h2 style="margin:0">${esc(b.title)}</h2><p>${esc(b.author)} · ${b.year} · ${esc(b.cat)}<br>⭐ ${avg(b).toFixed(1)} (${b.rev.length} ulasan)</p><p>${esc(lang==='en'&&b.synEn?b.synEn:b.syn)}</p>
<button class="btn" onclick="read(${id})">Baca sekarang</button> <button class="btn ghost sm" onclick="tg('fav',${id})">${u.fav.includes(id)?'♥ Favorit':'♡ Favorit'}</button> <button class="btn ghost sm" onclick="tg('col',${id})">${u.col.includes(id)?'✓ Koleksi':'+ Koleksi'}</button></div></div>
<h3>Ulasan</h3>${b.rev.map(r=>`<div class="rv">${'★'.repeat(r.s)} <b>${esc(r.n)}</b><br>${esc(r.c)}</div>`).join('')||'<small>Belum ada ulasan</small>'}
<label>Beri rating</label><select id="rs">${[5,4,3,2,1].map(n=>`<option>${n}</option>`)}</select><textarea id="rc" placeholder="Komentar"></textarea><button class="btn sm" onclick="addRev(${id})">Kirim</button>
<h3>QR Code</h3><div id="qr"></div><p><button class="btn ghost sm" onclick="closeM()">Tutup</button></p>`);
try{new QRCode($('#qr'),{text:location.href.split('#')[0]+'#buku-'+id,width:100,height:100})}catch(e){}}
function tg(k,id){const a=user()[k];a.includes(id)?a.splice(a.indexOf(id),1):a.push(id);save();detail(id)}
function addRev(id){const b=bk(id);b.rev.push({n:user().name,s:+$('#rs').value,c:$('#rc').value});save();detail(id)}
let pdf=null,pn=1,sc=1.2,cur=null;
async function read(id){closeM();const b=bk(id),u=user();cur=b;b.views++;u.hist=u.hist.filter(h=>h.id!==id);u.hist.unshift({id,t:Date.now()});save();
$('#reader').hidden=false;$('#rtitle').textContent=b.title;$('#rmsg').textContent='Memuat…';
try{pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';pdf=await pdfjsLib.getDocument(b.pdf).promise;pn=Math.min(u.pos[id]||1,pdf.numPages);$('#rmsg').textContent='';render()}catch(e){$('#rmsg').textContent='PDF tidak dapat dimuat (perlu internet / file belum diunggah).'}}
async function render(){const p=await pdf.getPage(pn),vp=p.getViewport({scale:sc}),c=$('#cv');c.width=vp.width;c.height=vp.height;await p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;$('#rpg').textContent=pn+' / '+pdf.numPages;user().pos[cur.id]=pn;save()}
function pg(d){if(pdf&&pn+d>=1&&pn+d<=pdf.numPages){pn+=d;render()}}
function zoom(d){sc=Math.max(.5,Math.min(3,sc+d));pdf&&render()}
function fs(){document.fullscreenElement?document.exitFullscreen():$('#reader').requestFullscreen()}
function closeReader(){$('#reader').hidden=true;if(document.fullscreenElement)document.exitFullscreen();pdf=null}
function admin(v){v.innerHTML=`<h2>Dashboard Admin</h2><div class="stats"><div class="stat"><b>${DB.books.length}</b>Buku</div><div class="stat"><b>${DB.cats.length}</b>Kategori</div><div class="stat"><b>${DB.books.reduce((a,b)=>a+b.rev.length,0)}</b>Ulasan</div><div class="stat"><b>${DB.books.reduce((a,b)=>a+b.views,0)}</b>Total dibaca</div></div>
<h2>Kategori</h2><p>${DB.cats.map(c=>`${esc(c)} <a href="#" onclick="delCat('${esc(c)}');return false">✕</a>`).join(' · ')}</p><input id="nc2" placeholder="Kategori baru"> <button class="btn sm" onclick="addCat()">Tambah</button>
<h2>Kelola Buku <button class="btn sm" onclick="bform()">+ Tambah buku</button></h2><table><tr><th>Judul</th><th>Penulis</th><th>Kategori</th><th></th></tr>${DB.books.map(b=>`<tr><td>${esc(b.title)}</td><td>${esc(b.author)}</td><td>${esc(b.cat)}</td><td><button class="btn sm" onclick="bform(${b.id})">Edit</button> <button class="btn sm red" onclick="delBook(${b.id})">Hapus</button></td></tr>`).join('')}</table>`}
function addCat(){const c=$('#nc2').value.trim();if(c&&!DB.cats.includes(c)){DB.cats.push(c);save();go('admin')}}
function delCat(c){DB.cats=DB.cats.filter(x=>x!==c);save();go('admin')}
function delBook(id){if(confirm('Hapus buku ini?')){DB.books=DB.books.filter(b=>b.id!==id);save();go('admin')}}
function bform(id){const b=id?bk(id):{title:'',author:'',year:2024,cat:DB.cats[0],syn:''};modal(`<h2>${id?'Edit':'Tambah'} Buku</h2><label>Judul</label><input id="f1" value="${esc(b.title)}"><label>Penulis</label><input id="f2" value="${esc(b.author)}"><label>Tahun</label><input id="f3" type="number" value="${b.year}"><label>Kategori</label><select id="f4">${DB.cats.map(c=>`<option value="${c}" ${c===b.cat?'selected':''}>${c}</option>`)}</select><label>Sinopsis</label><textarea id="f5">${esc(b.syn)}</textarea><label>Sinopsis (English)</label><textarea id="f8">${esc(b.synEn||'')}</textarea><label>Cover (gambar)</label><input id="f6" type="file" accept="image/*"><label>File PDF</label><input id="f7" type="file" accept="application/pdf">
<p><button class="btn" onclick="bsave(${id||0})">Simpan</button> <button class="btn ghost" onclick="closeM()">Batal</button></p>`)}
const rd=f=>new Promise(r=>{if(!f)return r(null);const x=new FileReader();x.onload=()=>r(x.result);x.readAsDataURL(f)});
async function bsave(id){const cv=await rd($('#f6').files[0]),pf=await rd($('#f7').files[0]);const t=$('#f1').value;if(!t)return alert('Judul wajib');
const d={title:t,author:$('#f2').value,year:+$('#f3').value,cat:$('#f4').value,syn:$('#f5').value,synEn:$('#f8').value};
if(id){const b=bk(id);Object.assign(b,d);if(cv)b.cover=cv;if(pf)b.pdf=pf}else{DB.books.push({id:Math.max(0,...DB.books.map(b=>b.id))+1,...d,cover:cv||cover(t,cols[0]),pdf:pf||DEMO,views:0,rev:[]});DB.notif.push('Buku baru: '+t);$('#nc').textContent='1'}
save();closeM();go('admin')}
function toggleChat(){$('#cbox').hidden=!$('#cbox').hidden;if(!$('#clog').innerHTML)bot('Halo! Sebutkan topik, penulis, atau kategori buku yang kamu cari.')}
const bot=t=>{$('#clog').innerHTML+=`<p><b>🤖</b> ${t}</p>`;$('#clog').scrollTop=1e9};
function chatSend(){const q=$('#cin').value.toLowerCase().trim();if(!q)return;$('#clog').innerHTML+=`<p><b>Kamu:</b> ${esc(q)}</p>`;$('#cin').value='';
const r=DB.books.filter(b=>[b.title,b.author,b.cat].join(' ').toLowerCase().split(/\s+/).some(w=>w.length>2&&q.includes(w))||q.includes(b.cat.toLowerCase())||q.includes((CATEN[b.cat]||'').toLowerCase())).slice(0,4);
bot(r.length?'Mungkin cocok: '+r.map(b=>`<a href="#" onclick="detail(${b.id});return false">${esc(b.title)}</a>`).join(', '):'Belum ketemu. Coba kata lain, mis. "sains" atau nama penulis.')}
document.documentElement.dataset.theme=L('dark','');

/* ===== Bahasa / Language (ID <-> EN) ===== */
const P={'Pustaka Hariena – Perpustakaan Digital':'Pustaka Hariena – Digital Library','Ribuan halaman, satu rak digital.':'Thousands of pages, one digital shelf.','Baca kapan saja dari HP maupun laptop.':'Read anytime, on your phone or laptop.',
'Pustaka Hariena menghadirkan koleksi buku yang bisa kamu baca kapan saja, dari HP maupun laptop. Cari judul favoritmu dan mulai membaca.':'Pustaka Hariena brings you a collection of books you can read anytime, on your phone or laptop. Find your favorite title and start reading.',
'Pustaka Hariena adalah perpustakaan digital yang dibuat agar membaca terasa mudah dan dekat. Tidak perlu antre atau menunggu jam buka: pilih buku, baca sinopsisnya, lalu langsung mulai membaca.':'Pustaka Hariena is a digital library made to make reading easy and close at hand. No queues or opening hours: pick a book, read its synopsis, and start reading right away.',
'Kami mengumpulkan bacaan dari fiksi, sains, sejarah, hingga teknologi untuk pembaca dari segala usia.':'We gather reading material from fiction, science, and history to technology, for readers of all ages.',
'Temukan buku lewat judul, nama penulis, atau kategori.':'Find books by title, author name, or category.','Tampilan menyesuaikan HP, tablet, dan laptop.':'The layout adapts to phones, tablets, and laptops.','Semua koleksi terbuka untuk dibaca tanpa biaya.':'All collections are open to read for free.',
'© Pustaka Hariena. Semua hak dilindungi.':'© Pustaka Hariena. All rights reserved.','Cari judul, penulis, kata kunci…':'Search title, author, keyword…','Tanya, mis. buku sains…':'Ask, e.g. science books…',
'PDF tidak dapat dimuat (perlu internet / file belum diunggah).':'The PDF could not be loaded (internet needed / file not uploaded).','Penyimpanan penuh. Gunakan PDF lebih kecil.':'Storage is full. Use a smaller PDF.',
'Halo! Sebutkan topik, penulis, atau kategori buku yang kamu cari.':'Hello! Tell me the topic, author, or category of the book you want.','Belum ketemu. Coba kata lain, mis. "sains" atau nama penulis.':'Nothing found yet. Try other words, e.g. "science" or an author name.',
'Selamat datang di Pustaka Hariena!':'Welcome to Pustaka Hariena!','Sinopsis singkat untuk ':'Short synopsis for ','Mungkin cocok: ':'Might fit: ','Buku baru: ':'New book: ','Hapus buku ini?':'Delete this book?',
'Jelajahi katalog':'Explore catalog','Tentang Pustaka Hariena':'About Pustaka Hariena','Nyaman di semua layar':'Comfortable on every screen','Gratis untuk anggota':'Free for members','Menampilkan semua buku':'Showing all books','Menampilkan':'Showing',' hasil':' results',
'Sedang Dibaca / Riwayat':'Currently Reading / History','Mungkin Kamu Suka':'You Might Like','Rating Tertinggi':'Top Rated','Rating tertinggi':'Top rated','Semua kategori':'All categories','Buku Terbaru':'Newest Books','Buku Favorit':'Favorite Books','Koleksi Pribadi':'Personal Collection','Koleksi Saya':'My Collection',
'Katalog Buku':'Book Catalog','Katalog buku':'Book catalog','Tentang Kami':'About Us','Tentang kami':'About us','Dashboard Admin':'Admin Dashboard','Kategori baru':'New category','Kategori: ':'Category: ','Kelola Buku':'Manage Books','+ Tambah buku':'+ Add book','Tambah Buku':'Add Book','Edit Buku':'Edit Book',
'Sinopsis (English)':'Synopsis (English)','Cover (gambar)':'Cover (image)','Baca sekarang':'Read now','Beri rating':'Give a rating','Buku dibaca':'Books read','Halaman terbaca':'Pages read','Total dibaca':'Total reads','Tidak ada buku.':'No books.','Belum ada buku.':'No books yet.','Belum ada riwayat.':'No history yet.','Belum ada ulasan':'No reviews yet',
'Judul wajib':'Title is required','Layar penuh':'Fullscreen','Berikutnya':'Next','Selalu buka':'Always open','Buku contoh':'Sample books','Mudah dicari':'Easy to find','Mode gelap':'Dark mode','Ubah nama':'Change name','File PDF':'PDF file','Kamu:':'You:',
'♥ Favorit':'♥ Favorite','♡ Favorit':'♡ Favorite','✓ Koleksi':'✓ Collection','+ Koleksi':'+ Collection',' ulasan)':' reviews)','24 jam':'24 hours','Memuat…':'Loading…',
'Notifikasi':'Notifications','Rekomendasi':'Recommendations','Pengembangan Diri':'Self-Development','Terpopuler':'Most popular','Lanjutkan':'Continue','Komentar':'Comment','Terakhir':'Last read','Penulis':'Author','Sinopsis':'Synopsis','Kategori':'Category','Beranda':'Home','Populer':'Popular','Terbaru':'Newest','Favorit':'Favorites','Riwayat':'History','Koleksi':'Collection','Profil':'Profile','Masuk':'Enter',
'Fiksi':'Fiction','Sejarah':'History','Sains':'Science','Teknologi':'Technology','Filsafat':'Philosophy','Ulasan':'Reviews','Simpan':'Save','Hapus':'Delete','Tambah':'Add','Batal':'Cancel','Kirim':'Submit','Tutup':'Close','Judul':'Title','Tahun':'Year','Hal.':'Page'};
const EX={Buku:'Books',Kategori:'Categories'},EXTH={Buku:'Book',Kategori:'Category'};
const esc2=k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),RX=new RegExp('(?<![\\p{L}])('+Object.keys(P).sort((a,b)=>b.length-a.length).map(esc2).join('|')+')(?![\\p{L}])','gu');
const tr=t=>lang==='en'?t.replace(RX,m=>P[m]):t;
const _al=window.alert.bind(window),_cf=window.confirm.bind(window);window.alert=m=>_al(tr(m));window.confirm=m=>_cf(tr(m));
const ORIG=new WeakMap();
function apply(root){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
while(n=w.nextNode()){const p=n.parentElement;if(!p||/SCRIPT|STYLE|TEXTAREA/.test(p.tagName))continue;let r=ORIG.get(n);if(!r||n.nodeValue!==r[1])r=[n.nodeValue,n.nodeValue];const o=r[0];let t=o;
if(lang==='en'){const k=o.trim();t=(p.tagName==='TH'&&EXTH[k])?o.replace(k,EXTH[k]):EX[k]?o.replace(k,EX[k]):tr(o)}n.nodeValue=t;ORIG.set(n,[o,t])}
root.querySelectorAll('[placeholder],[title]').forEach(e=>{for(const a of['placeholder','title']){if(!e.hasAttribute(a))continue;if(e.dataset['o'+a]===undefined)e.dataset['o'+a]=e.getAttribute(a);e.setAttribute(a,tr(e.dataset['o'+a]))}});
document.title=tr('Pustaka Hariena – Perpustakaan Digital')}
const cfg={childList:true,subtree:true,characterData:true},obs=new MutationObserver(()=>{obs.disconnect();apply(document.body);obs.observe(document.body,cfg)});
function toggleLang(){lang=lang==='id'?'en':'id';S('lang',lang);setLang()}
function setLang(){document.documentElement.lang=lang;document.querySelectorAll('.lb').forEach(b=>b.textContent='🌐 '+lang.toUpperCase());obs.disconnect();if(!$('#app').hidden)go(route);apply(document.body);obs.observe(document.body,cfg)}
setLang();
