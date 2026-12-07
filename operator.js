const sb=supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{storageKey:'sb-operator'}}); // sesi terpisah dari halaman pengguna
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let P={},C=[],B=[],A=[],M=[],online=[],cur=null,sel=null,tab='feed';
const pub=(b,p)=>sb.storage.from(b).getPublicUrl(p).data.publicUrl,ico=b=>b.kind==='image'?'🖼️':b.kind==='pdf'?'📕':'📄',ago=d=>{const m=Math.round((Date.now()-new Date(d))/6e4);return m<1?'baru saja':m<60?m+' menit lalu':m<1440?Math.round(m/60)+' jam lalu':fmt(d)};
const nm=id=>P[id]?.name||'Pengguna',fmt=d=>new Date(d).toLocaleString('id-ID'),mb=n=>n?(n/1048576).toFixed(1)+' MB':'-';
const ACT={buat_katalog:['📁','membuat katalog'],unggah_buku:['⬆️','mengunggah'],hapus_buku:['🗑️','menghapus buku'],baca_buku:['📖','membaca'],unduh_buku:['⬇️','mengunduh']};
async function doLogin(e){e.preventDefault();const r=await sb.auth.signInWithPassword({email:$('#em').value,password:$('#pw').value});if(r.error)return $('#lerr').textContent=r.error.message;enter()}
async function enter(){const {data:{session}}=await sb.auth.getSession();if(!session)return;
  const {data}=await sb.from('operators').select('user_id').maybeSingle();
  if(!data){await sb.auth.signOut();return $('#lerr').textContent='Akun ini bukan operator.'}
  $('#login').hidden=true;$('#panel').hidden=false;await loadAll();live()}
async function out(){await sb.auth.signOut();location.reload()}
async function loadAll(){const [p,c,b,a,m]=await Promise.all([sb.from('profiles').select('*'),sb.from('catalogs').select('*').order('created_at',{ascending:false}),sb.from('books').select('*').order('created_at',{ascending:false}),
  sb.from('activity_log').select('*').order('created_at',{ascending:false}).limit(200),sb.from('messages').select('*').order('created_at').limit(1000)]);
  P={};(p.data||[]).forEach(x=>P[x.id]=x);C=c.data||[];B=b.data||[];A=a.data||[];M=m.data||[];draw()}
function draw(){stats();feed();cats();usr();chat()}
function stats(){$('#st').innerHTML=[['Pengguna',Object.keys(P).length],['Online',online.length],['Katalog',C.length],['Buku',B.length]].map(x=>`<div class="stat"><b>${x[1]}</b>${x[0]}</div>`).join('')}
function ev(a,n){const [i,t]=ACT[a.action]||['•',a.action];return `<div class="ev ${n?'new':''}"><span>${i}</span><div><b>${esc(a.actor_name)}</b> ${t} <b>${esc(a.target)}</b>${a.detail?' · katalog <i>'+esc(a.detail)+'</i>':''}<br><small>${fmt(a.created_at)}</small></div></div>`}
const feed=n=>$('#feed').innerHTML=A.map((a,i)=>ev(a,n&&i===0)).join('')||'<p>Belum ada aktivitas.</p>';
function cats(){const dot=u=>online.includes(u)?'🟢':'⚪';
 $('#cat').innerHTML=`<p class="note">Operator hanya dapat melihat. Penghapusan katalog hanya bisa dilakukan oleh pembuatnya.</p><table><tr><th>Katalog</th><th>Dibuat oleh</th><th>Jumlah file</th><th>Dibuat</th></tr>${C.map(c=>`<tr class="clk" onclick="sel='${c.id}';cats()"><td>${esc(c.name)}${sel===c.id?' ▾':''}</td><td>${dot(c.owner_id)} ${esc(nm(c.owner_id))}</td><td>${B.filter(b=>b.catalog_id===c.id).length}</td><td>${fmt(c.created_at)}</td></tr>`).join('')||'<tr><td colspan="4">Belum ada katalog.</td></tr>'}</table>`+
 (sel?`<h3>File di katalog "${esc(C.find(c=>c.id===sel)?.name)}"</h3><div class="grid">${B.filter(b=>b.catalog_id===sel).map(b=>`<div class="bk"><img src="${pub('covers',b.cover_path)}" loading="lazy" alt=""><div><b>${ico(b)} ${esc(b.title)}</b><small>${esc(b.file_name)}<br>${mb(b.file_size)} · ${esc(nm(b.owner_id))}<br>${fmt(b.created_at)}</small></div><div class="acts"><a class="btn sm" target="_blank" rel="noopener" href="${pub('books',b.file_path)}">Lihat</a><button class="btn sm ghost" onclick="dl('${b.id}')">Unduh</button></div></div>`).join('')||'<p>Katalog kosong.</p>'}</div>`:'')}
function usr(){const ids=Object.keys(P).sort((a,b)=>(online.includes(b)-online.includes(a))||String(P[b].last_seen).localeCompare(String(P[a].last_seen)));
 $('#usr').innerHTML=`<table><tr><th>Pengguna</th><th>Status</th><th>Terakhir aktif</th><th>Katalog</th><th>File</th><th>Aktivitas terakhir</th></tr>${ids.map(u=>{const on=online.includes(u),l=A.find(a=>a.actor_id===u);
 return `<tr><td>${esc(nm(u))}</td><td>${on?'🟢 Online':'⚪ Offline'}</td><td>${on?'sekarang':ago(P[u].last_seen)}</td><td>${C.filter(c=>c.owner_id===u).length}</td><td>${B.filter(b=>b.owner_id===u).length}</td><td>${l?esc(l.action.replace('_',' '))+' · '+esc(l.target):'-'}</td></tr>`}).join('')||'<tr><td colspan="6">Belum ada pengguna.</td></tr>'}</table>`}
async function dl(id){const b=B.find(x=>x.id===id),{data,error}=await sb.storage.from('books').download(b.file_path);if(error)return alert(error.message);const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=b.file_name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
/* chat */
const unreadOf=u=>M.filter(m=>m.user_id===u&&!m.from_operator&&!m.read).length;
function chat(){const ids=Object.keys(P).sort((a,b)=>{const t=u=>M.filter(m=>m.user_id===u).at(-1)?.created_at||P[u].created_at;return t(b).localeCompare(t(a))});
 $('#ulist').innerHTML=ids.map(u=>{const l=M.filter(m=>m.user_id===u).at(-1),n=unreadOf(u);return `<div class="u ${u===cur?'on':''}" onclick="openU('${u}')">${n?`<b class="n">${n}</b>`:''}<span class="dot ${online.includes(u)?'on':''}"></span><b>${esc(nm(u))}</b><small>${esc(l?.body||'Belum ada pesan')}</small></div>`}).join('')||'<p class="note">Belum ada pengguna.</p>';
 const t=M.reduce((s,m)=>s+(!m.from_operator&&!m.read?1:0),0);$('#ub').textContent=t;$('#ub').hidden=!t;
 if(cur){$('#uh').textContent=nm(cur)+(online.includes(cur)?' · online':' · offline (pesan tetap tersampaikan saat dibuka)');
  $('#msgs').innerHTML=M.filter(m=>m.user_id===cur).map(m=>`<div class="m ${m.from_operator?'me':'op'}">${esc(m.body)}<small>${fmt(m.created_at)}</small></div>`).join('')||'<small>Mulai percakapan…</small>';$('#msgs').scrollTop=1e9}}
async function openU(u){cur=u;M.forEach(m=>{if(m.user_id===u&&!m.from_operator)m.read=true});chat();await sb.from('messages').update({read:true}).eq('user_id',u).eq('from_operator',false).eq('read',false)}
async function send(e){e.preventDefault();const body=$('#cin').value.trim();if(!body||!cur)return;$('#cin').value='';
 const {data,error}=await sb.from('messages').insert({user_id:cur,from_operator:true,body}).select().single();if(error)return alert(error.message);if(!M.some(m=>m.id===data.id))M.push(data);chat()}
/* realtime */
function live(){
 sb.channel('ops').on('postgres_changes',{event:'INSERT',schema:'public',table:'activity_log'},p=>{A.unshift(p.new);feed(true);if(tab!=='feed')document.title='● Aktivitas baru'})
 .on('postgres_changes',{event:'*',schema:'public',table:'catalogs'},async()=>{await loadAll()}).on('postgres_changes',{event:'*',schema:'public',table:'books'},async()=>{await loadAll()})
 .on('postgres_changes',{event:'*',schema:'public',table:'profiles'},async p=>{if(p.eventType==='UPDATE'){P[p.new.id]=p.new;usr();chat()}else await loadAll()})
 .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},p=>{if(!M.some(m=>m.id===p.new.id)){if(p.new.user_id===cur&&!p.new.from_operator){p.new.read=true;sb.from('messages').update({read:true}).eq('id',p.new.id)}M.push(p.new)}chat()}).subscribe();
 const pr=sb.channel('online',{config:{presence:{key:'operator'}}});
 pr.on('presence',{event:'sync'},()=>{online=Object.keys(pr.presenceState()).filter(k=>k!=='operator');stats();usr();chat()}).subscribe()}
document.querySelectorAll('#tabs a').forEach(a=>a.onclick=()=>{tab=a.dataset.t;document.title='Panel Operator – Pustaka Hariena';document.querySelectorAll('#tabs a').forEach(x=>x.classList.toggle('on',x===a));['feed','usr','cat','chat'].forEach(t=>$('#'+t).hidden=t!==tab)});
enter();
