pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sb=supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
const pub=(bucket,p)=>sb.storage.from(bucket).getPublicUrl(p).data.publicUrl;
let cats=[],books=[],uid=null,uname='',sel=null; // sel: null=belum pilih, ''=semua, id=katalog
try{document.documentElement.dataset.theme=JSON.parse(localStorage.ph_dark||'""')}catch(e){}
function dark(){const d=document.documentElement.dataset.theme==='dark'?'':'dark';document.documentElement.dataset.theme=d;localStorage.ph_dark=JSON.stringify(d)}
const status=(m,e)=>{$('#stat').innerHTML=`<span class="${e?'err':''}">${esc(m)}</span>`};
const mb=n=>n?(n<1048576?Math.max(1,Math.round(n/1024))+' KB':(n/1048576).toFixed(1)+' MB'):'';
const kindOf=f=>(/pdf/i.test(f.type)||/\.pdf$/i.test(f.name))?'pdf':(f.type||'').startsWith('image/')?'image':'file';
const icon=b=>b.kind==='pdf'?'📕':b.kind==='image'?'🖼️':/\.(docx?|txt|odt)$/i.test(b.file_name)?'📝':/\.(xlsx?|csv)$/i.test(b.file_name)?'📊':/\.(zip|rar|7z)$/i.test(b.file_name)?'🗜️':/\.(mp3|wav|m4a)$/i.test(b.file_name)?'🎵':/\.(mp4|mov|mkv)$/i.test(b.file_name)?'🎬':'📄';
const catName=id=>cats.find(c=>c.id===id)?.name||'';

async function load(){
  const [c,b]=await Promise.all([sb.from('catalogs').select('*').order('name'),sb.from('books').select('*').order('created_at',{ascending:false})]);
  if(c.error||b.error){$('#cats').innerHTML='<p class="err">Gagal memuat: '+esc((c.error||b.error).message)+'<br>Periksa config.js & skema SQL.</p>';return}
  cats=c.data;books=b.data;render()}
function render(){
  const u=$('#ucat').value,n=id=>books.filter(b=>b.catalog_id===id).length;
  $('#ucat').innerHTML='<option value="" disabled selected>Pilih katalog tujuan…</option>'+cats.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');if(u)$('#ucat').value=u;
  $('#cats').innerHTML=`<div class="cc ${sel===''?'on':''}" onclick="selCat('')"><b>📚 Semua file</b><small>${books.length} file</small></div>`+
    cats.map(c=>`<div class="cc ${sel===c.id?'on':''}" onclick="selCat('${c.id}')"><b>📁 ${esc(c.name)}</b><small>${n(c.id)} file</small><span class="btn sm ghost">Lihat file</span></div>`).join('');
  drawFiles()}
function selCat(id){sel=id;render();$('#files').scrollIntoView({behavior:'smooth'})}
const card=b=>`<div class="bk"><img loading="lazy" src="${pub('covers',b.cover_path)}" alt=""><div><b>${icon(b)} ${esc(b.title)}</b><small>${esc(b.file_name)}<br>${mb(b.file_size)}${b.pages?' · '+b.pages+' hal.':''}${b.author?' · '+esc(b.author):''}</small><br><span class="tag">${esc(catName(b.catalog_id))}</span></div>
  <div class="acts"><button class="btn sm" onclick="openF('${b.id}')">${b.kind==='file'?'Unduh':'Lihat'}</button>${b.kind!=='file'?`<button class="btn sm ghost" onclick="dl('${b.id}')">Unduh</button>`:''}${b.owner_id===uid?`<button class="btn sm red" onclick="del('${b.id}')">✕</button>`:''}</div></div>`;
function drawFiles(){const sec=$('#files');if(sel===null){sec.hidden=true;return}sec.hidden=false;
  $('#fh').textContent='File di katalog: '+(sel?catName(sel):'Semua');
  const q=$('#s').value.toLowerCase(),a=books.filter(b=>(!sel||b.catalog_id===sel)&&(!q||(b.title+' '+b.author+' '+b.file_name).toLowerCase().includes(q)));
  $('#list').innerHTML=a.map(card).join('')||'<p>Belum ada file di katalog ini.</p>'}
$('#s').oninput=drawFiles;

$('#fcatnew').onsubmit=async e=>{e.preventDefault();const name=$('#cname').value.trim();if(!name)return;
  const {data,error}=await sb.from('catalogs').insert({name}).select().single();
  if(error)return alert(error.code==='23505'?'Nama katalog sudah ada.':error.message);
  $('#cname').value='';await load();$('#ucat').value=data.id};
$('#file').onchange=()=>{const f=$('#file').files[0];if(f&&!$('#title').value)$('#title').value=f.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ')};

/* ===== sampul: PDF halaman 1 / foto / ikon ekstensi ===== */
const toBlob=cv=>new Promise(r=>cv.toBlob(r,'image/jpeg',.92));
async function pdfCover(buf){const doc=await pdfjsLib.getDocument({data:buf}).promise,p=await doc.getPage(1),b=p.getViewport({scale:1});
  const vp=p.getViewport({scale:Math.min(3,1400/b.width)}),cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;
  const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);await p.render({canvasContext:x,viewport:vp}).promise;
  return {blob:await toBlob(cv),pages:doc.numPages}}
async function imgCover(f){try{const bm=await createImageBitmap(f),k=Math.min(1,900/Math.max(bm.width,bm.height)),cv=document.createElement('canvas');
  cv.width=Math.round(bm.width*k);cv.height=Math.round(bm.height*k);const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.drawImage(bm,0,0,cv.width,cv.height);return await toBlob(cv)}catch(e){return null}}
function extCover(name){const cv=document.createElement('canvas');cv.width=600;cv.height=800;const x=cv.getContext('2d');x.fillStyle='#b4532a';x.fillRect(0,0,600,800);
  x.fillStyle='#fff';x.textAlign='center';x.font='bold 150px Georgia';x.fillText((name.split('.').pop()||'FILE').slice(0,5).toUpperCase(),300,430);return toBlob(cv)}

$('#fup').onsubmit=async e=>{e.preventDefault();
  const f=$('#file').files[0],cat=$('#ucat').value;
  if(!cat)return status('Pilih katalog tujuan dulu.',1);
  if(f.size>52428800)return status('Ukuran maksimal 50 MB.',1);
  const kind=kindOf(f),ext=(f.name.split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,8)||'bin';
  $('#ubtn').disabled=true;const id=crypto.randomUUID(),pp=`${cat}/${id}.${ext}`,cp=`${cat}/${id}.jpg`;
  try{
    status('Menyiapkan sampul…');let blob=null,pages=null;
    if(kind==='pdf'){const r=await pdfCover(await f.arrayBuffer());blob=r.blob;pages=r.pages}else if(kind==='image')blob=await imgCover(f);
    if(!blob)blob=await extCover(f.name);
    status('Mengunggah file asli ('+mb(f.size)+')…');
    let r=await sb.storage.from('books').upload(pp,f,{contentType:f.type||'application/octet-stream',cacheControl:'31536000'});if(r.error)throw r.error;
    r=await sb.storage.from('covers').upload(cp,blob,{contentType:'image/jpeg',cacheControl:'31536000'});if(r.error)throw r.error;
    status('Menyimpan data…');
    r=await sb.from('books').insert({catalog_id:cat,title:$('#title').value.trim()||f.name,author:$('#author').value.trim(),file_path:pp,cover_path:cp,file_name:f.name,file_size:f.size,pages,mime_type:f.type||'application/octet-stream',kind});
    if(r.error)throw r.error;
    status('✓ Berhasil dikirim & tersimpan di cloud.');e.target.reset();$('#ucat').value=cat;sel=cat;await load();
  }catch(err){await sb.storage.from('books').remove([pp]);await sb.storage.from('covers').remove([cp]);status('Gagal: '+(err.message||err)+(/mime/i.test(err.message||'')?' (jalankan supabase-update2.sql)':''),1)}
  $('#ubtn').disabled=false};

async function dl(id){const b=books.find(x=>x.id===id),{data,error}=await sb.storage.from('books').download(b.file_path);
  if(error)return alert(error.message);const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=b.file_name;document.body.append(a);a.click();a.remove();logAct('unduh_buku',b);setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
async function del(id){const b=books.find(x=>x.id===id);if(!confirm(`Hapus "${b.title}" beserta file di cloud?`))return;
  const r=await sb.from('books').delete().eq('id',id);if(r.error)return alert(r.error.message);
  await sb.storage.from('books').remove([b.file_path]);await sb.storage.from('covers').remove([b.cover_path]);load()}
function openF(id){const b=books.find(x=>x.id===id);if(b.kind==='pdf')openR(id);else if(b.kind==='image'){$('#iv').src=pub('books',b.file_path);$('#ivt').textContent=b.title;$('#iview').hidden=false;logAct('baca_buku',b)}else dl(id)}

/* ===== Pembaca PDF (tajam) ===== */
let pdf=null,pn=1,sc=0,cur=null,tok=0;
async function openR(id){cur=books.find(x=>x.id===id);$('#reader').hidden=false;$('#rt').textContent=cur.title;$('#rm').textContent='Memuat…';sc=0;
  try{pdf=await pdfjsLib.getDocument({url:pub('books',cur.file_path)}).promise;pn=Math.min(+localStorage['pc_'+id]||1,pdf.numPages);$('#rm').textContent='';$('#pn').max=pdf.numPages;draw();logAct('baca_buku',cur)}
  catch(e){$('#rm').textContent='Gagal memuat PDF: '+e.message}}
async function draw(){const t=++tok,p=await pdf.getPage(pn),b=p.getViewport({scale:1});
  if(!sc)sc=Math.min(($('.rcanvas').clientWidth-24)/b.width,2.5);
  const vp=p.getViewport({scale:sc}),dpr=Math.max(window.devicePixelRatio||1,2),cv=$('#cv'),k=Math.min(dpr,Math.sqrt(16e6/(vp.width*vp.height)));
  const tmp=document.createElement('canvas');tmp.width=Math.floor(vp.width*k);tmp.height=Math.floor(vp.height*k);
  await p.render({canvasContext:tmp.getContext('2d'),viewport:vp,transform:[k,0,0,k,0,0],background:'#fff'}).promise;
  if(t!==tok)return;cv.width=tmp.width;cv.height=tmp.height;cv.style.width=vp.width+'px';cv.style.height=vp.height+'px';cv.getContext('2d').drawImage(tmp,0,0);
  $('#pn').value=pn;$('#pt').textContent='/ '+pdf.numPages;localStorage['pc_'+cur.id]=pn}
const pg=d=>goto(pn+d),goto=n=>{if(pdf&&n>=1&&n<=pdf.numPages){pn=n;draw()}};
function zm(d){if(!pdf)return;sc=d?Math.max(.4,Math.min(4,sc+d)):0;draw()}
function closeR(){$('#reader').hidden=true;pdf=null;if(document.fullscreenElement)document.exitFullscreen()}
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(!$('#reader').hidden){if(e.key==='ArrowRight')pg(1);if(e.key==='ArrowLeft')pg(-1);if(e.key==='Escape')closeR()}if(e.key==='Escape')$('#iview').hidden=true});

/* ===== Identitas anonim, log aktivitas, status online, chat ===== */
const logAct=(action,b)=>sb.from('activity_log').insert({actor_id:uid,actor_name:uname,action,target:b.title,detail:catName(b.catalog_id)});
async function init(){
  let {data:{session}}=await sb.auth.getSession();
  if(!session){const r=await sb.auth.signInAnonymously();if(r.error){$('#cats').innerHTML='<p class="err">Gagal login anonim: '+esc(r.error.message)+'</p>';return}session=r.data.session}
  uid=session.user.id;uname=localStorage.pc_name||'';
  if(!uname)await rename();else await saveProfile();
  await load();initChat();
  const beat=()=>sb.from('profiles').update({last_seen:new Date().toISOString()}).eq('id',uid);
  setInterval(beat,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)beat()});
  sb.channel('pub').on('postgres_changes',{event:'*',schema:'public',table:'books'},load).on('postgres_changes',{event:'*',schema:'public',table:'catalogs'},load).subscribe()}
async function saveProfile(){$('#me').textContent='Halo, '+uname;await sb.from('profiles').upsert({id:uid,name:uname,last_seen:new Date().toISOString()})}
async function rename(){const n=(prompt('Nama Anda? (terlihat oleh operator)',uname||'')||uname||'Pengguna').trim().slice(0,40)||'Pengguna';uname=n;localStorage.pc_name=n;await saveProfile()}
let cm=[],unread=0;
async function initChat(){
  const {data}=await sb.from('messages').select('*').eq('user_id',uid).order('created_at');cm=data||[];drawChat();
  sb.channel('m-'+uid).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'user_id=eq.'+uid},p=>{
    if(!cm.some(m=>m.id===p.new.id))cm.push(p.new);if(p.new.from_operator&&$('#cbox').hidden){unread++;badge()}drawChat()}).subscribe();
  const pr=sb.channel('online',{config:{presence:{key:uid}}});pr.subscribe(s=>{if(s==='SUBSCRIBED')pr.track({name:uname})})}
const badge=()=>{$('#cbadge').textContent=unread||'';$('#cbadge').hidden=!unread};
function drawChat(){const m=$('#msgs');m.innerHTML=cm.map(x=>`<div class="m ${x.from_operator?'op':'me'}">${esc(x.body)}<small>${x.from_operator?'Operator · ':''}${new Date(x.created_at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</small></div>`).join('')||'<small>Tulis pesan untuk operator…</small>';m.scrollTop=1e9}
function toggleChat(){const b=$('#cbox');b.hidden=!b.hidden;if(!b.hidden){unread=0;badge();drawChat()}}
async function sendMsg(e){e.preventDefault();const body=$('#cin').value.trim();if(!body)return;$('#cin').value='';
  const {data,error}=await sb.from('messages').insert({user_id:uid,from_operator:false,body}).select().single();
  if(error)return alert(error.message);if(!cm.some(m=>m.id===data.id)){cm.push(data);drawChat()}}
init();
