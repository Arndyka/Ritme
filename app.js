'use strict';
const $ = s => document.querySelector(s);
const icons = {
 agenda:'M4 5h16v16H4z M4 10h16M8 3v4m8-4v4M8 14h3m-3 3h7',
 calendar:'M4 5h16v16H4z M4 10h16M8 3v4m8-4v4M8 14h.3m3.7 0h.3m3.7 0h.3M8 17h.3m3.7 0h.3',
 gym:'M6 3 3 6l5 5 3-3zM16 13l-3 3 5 5 3-3zM4 7 2 9l3 3 2-2m10 4 2-2 3 3-2 2M10 10l4 4M2 2l2 2m16 16 2 2',
 overtime:'M20 11A9 9 0 1 0 11 21M12 7v5l3 2m3 1v7m-3.5-3.5h7',
 plus:'M12 5v14M5 12h14',prev:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6',
 down:'m6 9 6 6 6-6',close:'m6 6 12 12M6 18 18 6',
 more:'M5 12h.3m6.5 0h.3m6.6 0h.3',
 work:'M4 7h16q1 0 1 1v11q0 1-1 1H4q-1 0-1-1V8q0-1 1-1M8 7V4h8v3M3 11q9 5 18 0m-9 1v3',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 repeat:'M4 11V9a3 3 0 0 1 3-3h13m-3-3 3 3-3 3M20 13v2a3 3 0 0 1-3 3H4m3 3-3-3 3-3',
 check:'m5 12 4 4L19 6',edit:'m15 5 4 4M4 20l4-1L21 6l-3-3L5 16z',
 settings:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
 spark:'m10 4 2.4 6.6L19 13l-6.6 2.4L10 22l-2.4-6.6L1 13l6.6-2.4zM19 2v6m-3-3h6',
};
const icon = (id,n=20) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${id==='more'?3.5:1.85}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[id]}"/></svg>`;
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn = (act,html,cls='',label='') => `<button type="button" class="${cls}" data-act="${act}" ${label?`aria-label="${esc(label)}" title="${esc(label)}"`:''}>${html}</button>`;
const pad = n => String(n).padStart(2,'0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today = () => key(new Date());
const date = s => new Date(s+'T12:00:00');
function add(s,n){const d=date(s); d.setDate(d.getDate()+n);return key(d)}
const index = s => (date(s).getDay()+6)%7;
const monday = s => add(s,-index(s));
const seq = (n,f) => Array.from({length:n},(_,i)=>f(i));
const week = s => seq(7,i=>add(monday(s),i));
const days = ['Sen','Sel','Rab','Kam','Jum','Sab','Min'];
const fmt = (s,opt={weekday:'long',day:'numeric',month:'long',year:'numeric'})=>date(s).toLocaleDateString('id-ID',opt);
const short = s=>fmt(s,{day:'numeric',month:'short'});
const month = s=>fmt(s,{month:'long',year:'numeric'});
const mins = t => Number(t.slice(0,2))*60+Number(t.slice(3));
const time = (m,sep='.') => pad(Math.floor(m/60)%24)+sep+pad(m%60);
const range = e => time(e.start)+' – '+time(e.end)+(e.end>=1440?' (+1 hari)':'');
const dur = m => [m>=60?Math.floor(m/60)+' jam':'',m%60?m%60+' menit':''].filter(Boolean).join(' ')||'0 jam';
const now = () => new Date().getHours()*60+new Date().getMinutes();
const firstGym='2027-01-05';
const programs = [
 {name:'Pull · Back Day',focus:'Punggung & bisep',ex:[
 ['Lat pulldown',3,'10–12'],['Seated cable row',3,'10–12'],['Dumbbell curl',2,'10–12'],['Goblet squat',2,'10–12'],['Machine chest press',2,'10–12'],['Dead bug',2,'8 repetisi per sisi']]},
 {name:'Push Day',focus:'Dada, bahu & trisep',ex:[
 ['Machine chest press',3,'8–12'],['Dumbbell shoulder press',2,'10–12'],['Triceps pushdown',2,'10–12'],['Seated cable row',2,'10–12'],['Leg press',2,'10–12'],['Plank',2,'25–35 detik']]},
 {name:'Leg Day',focus:'Kaki, pinggul & perut',ex:[
 ['Leg press',3,'10–12'],['Seated leg curl',3,'10–12'],['Glute bridge',2,'12–15'],['Calf raise',2,'12–15'],['Incline push-up',2,'8–12'],['Bird dog',2,'8 repetisi per sisi']]}
];
const storageKey='ritme.v1';
let db={version:1,work:{start:540,end:1080,skip:[]},ot:{},events:[]};
let readError=false;
try{const raw=localStorage.getItem(storageKey);if(raw)db=validate(JSON.parse(raw))}catch{readError=true}
let selected=today(), page='agenda', gymWeek=monday(today()>firstGym?today():firstGym),period='week',otDate=today(),timer;
const modal=$('#modal');
function validate(x){
 const validDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&key(date(d))===d;
 const validTime=e=>Number.isInteger(e.start)&&Number.isInteger(e.end)&&e.start>=0&&e.end>e.start&&e.end<1440;
 const ok=x?.version===1&&validTime(x.work)&&x.work.skip.every(validDate)&&x.ot&&typeof x.ot==='object'&&!Array.isArray(x.ot)&&
 Object.entries(x.ot).every(([d,o])=>validDate(d)&&Number.isInteger(o.start)&&o.start>=0&&o.start<1440&&Number.isInteger(o.length)&&o.length>0&&o.length<=1440)&&
 x.events.every(e=>validDate(e.date)&&validTime(e)&&/^[\w-]+$/.test(e.id)&&typeof e.title==='string'&&typeof e.note==='string'&&
 (e.kind==='agenda'||(e.kind==='gym'&&[0,1,2].includes(e.program)&&e.date>=firstGym&&Array.isArray(e.done)&&e.done.every(n=>typeof n==='string'))));
 if(!ok)throw Error('Format tidak sesuai');return x
}
function toast(msg){
 const el=$('#toast');el.textContent=msg;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,3200)
}
function save(change,msg,restore=false){
 try{
  if(readError&&!restore)throw Error();
  const next=structuredClone(db);change(next);validate(next);
  localStorage.setItem(storageKey,JSON.stringify(next));db=next;readError=false;
 }catch{error('Gagal menyimpan. Cek ruang penyimpanan dan izin browser.');return false}
 if(modal.open)modal.close();render();toast(msg);return true
}
function error(msg){const el=$('#error');if(el)el.textContent=msg;else toast(msg)}
function sheet(title,html){
 modal.innerHTML=`<div class="head"><h2 id="modalTitle">${esc(title)}</h2>${btn('close',icon('close'),'round','Tutup')}</div>${html}<div id="error" role="alert"></div>`;
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
const workday=d=>index(d)<5&&!db.work.skip.includes(d);
function events(d){
 const items=db.events.filter(e=>e.date===d);
 if(workday(d))items.push({...db.work,title:'Kerja',kind:'work',id:'work',date:d});
 for(const day of [add(d,-1),d]){
  const o=db.ot[day];if(!o)continue;
  const start=day===d?o.start:0,end=o.start+o.length-(day===d?0:1440);
  if(end>0)items.push({title:day===d?'Lembur':'Lanjutan lembur',kind:'overtime',date:day,id:'ot'+day,start,end});
 }
 return items.sort((a,b)=>a.start-b.start)
}
const otTotal=dates=>dates.reduce((sum,d)=>sum+(db.ot[d]?.length||0),0);
const conflict=(d,start,end,id)=>events(d).some(e=>e.id!==id&&e.start<end&&e.end>start);
function header(){
 const tabs=[['agenda','Agenda'],['calendar','Kalender'],['plus','Tambah'],['gym','Gym'],['overtime','Lembur']];
 $('#nav').innerHTML=tabs.map(([k,v])=>k==='plus'?btn('new',icon(k,28),'fab','Tambah jadwal'):btn('page:'+k,icon(k,22)+v,page===k?'active':'')).join('');
 $('#tools').innerHTML=btn('search',icon('search',22),'round','Cari jadwal')+btn('settings',icon('settings',22),'round','Pengaturan')+btn('new',icon('plus')+'Tambah jadwal','primary desktop');
}
function banner(){
 const d=today(),n=now(),h=Math.floor(n/60);
 const live=events(d).find(e=>e.start<=n&&e.end>n);
 const later=events(d).filter(e=>e.start>n);
 const greet=h<4?'malam':h<11?'pagi':h<15?'siang':h<18?'sore':'malam';
 const text=live?`${esc(live.title)} hingga ${time(live.end)}`:later.length?`Berikutnya · ${esc(later[0].title)} pukul ${time(later[0].start)}`:events(d).length?'Jadwal hari ini sudah berakhir.':'Belum ada jadwal hari ini.';
 return `<section class="hero ${greet==='malam'?'night':'day'}"><div class="line">${icon('calendar',17)}${window.innerWidth<530?fmt(d,{weekday:'long',day:'numeric',month:'short',year:'numeric'}):fmt(d)}</div><h1>Selamat ${greet}!</h1><div class="subtitle">${text}</div></section>`
}
function controls(act,title){
 return `<div class="head"><h2>${title}</h2><div class="line">${btn(act+':-1',icon('prev'),'round','Sebelumnya')}${btn(act+':1',icon('next'),'round','Berikutnya')}</div></div>`
}
function dateBtn(d,compact=false){
 const list=events(d);
 return btn('date:'+d,`${compact?'':`<span>${days[index(d)]}</span>`}<b>${date(d).getDate()}</b><i>${[...new Set(list.map(e=>e.kind))].map(k=>`<em class="${k}"></em>`).join('')}</i>`,`date ${selected===d?'chosen':''} ${today()===d?'today':''}`,fmt(d))
}
function dates(){
 const cal=page==='calendar',first=selected.slice(0,8)+'01',count=new Date(date(first).getFullYear(),date(first).getMonth()+1,0).getDate();
 const heading=cal?month(selected):btn('page:calendar',month(selected)+icon('down',17),'month');
 return `<div class="head dates"><h2>${heading}</h2><div class="line">${btn('today','Hari ini','small')}${btn('move:-1',icon('prev'),'round','Sebelumnya')}${btn('move:1',icon('next'),'round','Berikutnya')}</div></div>
 <div class="grid ${cal?'cal':''}">${cal?days.map(d=>`<span>${d}</span>`).join('')+'<div></div>'.repeat(index(first))+seq(count,i=>dateBtn(add(first,i),true)).join(''):week(selected).map(d=>dateBtn(d)).join('')}</div>`
}
const badge=k=>`<span class="badge ${k}">${icon(k,23)}</span>`;
function row(e,d){
 const past=d<today()||(d===today()&&e.end<=now()),live=d===today()&&!past&&e.start<=now();
 const desc=e.kind==='work'?'Senin – Jumat':e.kind==='gym'?programs[e.program].focus:e.kind==='overtime'?dur(e.end-e.start):e.note||'Kegiatan pribadi';
 return `<div class="entry ${e.kind}"><div class="times"><b>${time(e.start)}</b><small>${time(e.end)}${e.end>=1440?' +1':''}</small></div>
 <div class="event">${btn('detail:'+e.id+':'+d,`${badge(e.kind)}<span class="grow"><strong>${esc(e.title)}</strong><small>${e.kind==='work'?icon('repeat',16):''}${esc(desc)}</small></span>${live?'<span class="pill">Berlangsung</span>':past?'<span class="pill past">Lewat</span>':''}${icon('next',18)}`,'eventMain')}
 ${e.kind==='work'?btn('ot:'+d,icon('overtime',17)+(db.ot[d]?'Ubah lembur':'Tambah lembur'),'extra'):''}
 ${conflict(d,e.start,e.end,e.id)?'<small class="warning">Bertabrakan dengan jadwal lain</small>':''}</div></div>`
}
function agenda(){
 const list=events(selected);
 const dateTitle=selected===today()?'Agenda hari ini':fmt(selected,{weekday:'long',day:'numeric',month:'short'});
 return `<section class="panel">${dates()}<div class="head listhead"><h2>${dateTitle} <span class="count">${list.length}</span></h2>${btn('new',icon('plus',18)+'Tambah','link')}</div>
 ${db.work.skip.includes(selected)?btn('skip:'+selected,'Hari kerja dilewati · Pulihkan','link'):''}
 ${list.map(e=>row(e,selected)).join('')||'<p class="empty">Belum ada kegiatan di tanggal ini.</p>'}</section>`
}
function side(){
 const sum=otTotal(week(selected)),g=nextGym();
 return `<aside><section class="panel summary"><div class="line">${badge('overtime')}<div class="grow"><h3>Lembur ${monday(selected)===monday(today())?'minggu ini':'mingguan'}</h3><small>${short(monday(selected))} – ${short(add(monday(selected),6))}</small></div>${btn('page:overtime',icon('next'),'round','Rekap lembur')}</div>
 <div class="head"><strong class="total">${dur(sum)}</strong>${btn('ot:'+selected,icon('plus',17)+'Catat','small')}</div></section>
 <section class="panel summary"><div class="line">${badge('gym')}<div class="grow"><h3>Rencana gym</h3><small>Menengah · Turun berat badan</small></div></div>
 ${g?`<div class="next"><strong>${programs[g.program].name}</strong><small>${g.id?'Terjadwal':'Usulan'} · ${fmt(g.date,{weekday:'short',day:'numeric',month:'short'})}, ${time(g.start)}</small></div>`:''}
 ${btn('page:gym',icon('spark',18)+'Lihat rekomendasi','soft mint')}</section></aside>`
}
function render(){
 header();
 $('#main').innerHTML=(readError?'<p class="warning">Data lokal sulit dibaca. Cek pengaturan penyimpanan atau pulihkan cadangan.</p>':'')+(page==='gym'?gymPage():page==='overtime'?otPage():`${page==='agenda'?banner():''}<div class="columns">${agenda()}${side()}</div>`)
}


function otPage(){
 const weekly=period==='week',start=weekly?monday(otDate):otDate.slice(0,8)+'01';
 const dates=weekly?week(start):seq(new Date(date(start).getFullYear(),date(start).getMonth()+1,0).getDate(),i=>add(start,i));
 const title=weekly?short(start)+' – '+short(dates.at(-1))+' '+dates.at(-1).slice(0,4):month(start);
 const logged=dates.filter(d=>db.ot[d]);
 return `<div class="head title"><h1>Lembur</h1>${btn('ot:'+otDate,icon('plus')+'Catat lembur','primary')}</div><div class="columns"><section class="panel">
 <div class="toggle">${btn('period:week','Mingguan',weekly?'active':'')}${btn('period:month','Bulanan',weekly?'':'active')}</div>${controls('otMove',title)}
 <div class="highlight overtime">${badge('overtime')}<div><small>Total tercatat · ${logged.length} hari</small><strong class="total">${dur(otTotal(dates))}</strong></div></div>
 <h3>Riwayat lembur</h3>${logged.reverse().map(d=>btn('ot:'+d,`<span class="grow"><strong>${fmt(d,{weekday:'long',day:'numeric',month:'short'})}</strong><small>${range({start:db.ot[d].start,end:db.ot[d].start+db.ot[d].length})}</small></span>${dur(db.ot[d].length)}${icon('next',17)}`,'item')).join('')||'<p class="empty">Belum ada lembur di periode ini.</p>'}</section>
 <aside><section class="panel"><h3>Cara perhitungan</h3><p>Durasi dihitung dari jam pulang kantor pada tanggal yang kamu pilih. Semua menit yang kamu simpan masuk ke tanggal mulai, termasuk jika melewati tengah malam.</p><p>Total mencakup catatan untuk tanggal mendatang.</p>${btn('otToday','Kembali ke hari ini','soft')}</section></aside></div>`
}
const dateInput=(d,min='')=>`<label>Tanggal<input type="date" name="date" required min="${min||'1900-01-01'}" max="9999-12-31" value="${d}"></label>`;
const timeInput=(name,label,v)=>`<label>${label}<input name="${name}" type="time" required value="${time(v,':')}"></label>`;
const submit=text=>`<button class="primary wide" type="submit">${text}</button>`;
function overtime(d){
 const old=db.ot[d],n=old?.length??60,start=old?.start??db.work.end;
 sheet(old?'Ubah lembur':'Catat lembur',`<form id="ot">${dateInput(d)}
 <div class="quick">${[15,30,60,120].map(m=>btn('quick:'+m,dur(m),'small')).join('')}</div>
 <div class="split"><label>Jam<input type="number" name="hours" inputmode="numeric" required min="0" max="24" value="${Math.floor(n/60)}"></label><label>Menit<input type="number" name="minutes" inputmode="numeric" required min="0" max="59" value="${n%60}"></label></div><div id="preview"></div>
 ${submit('Simpan lembur')}${old?btn('delete:ot:'+d,'Hapus catatan','danger wide'):''}</form>`);
 const f=$('#ot'),v=f.elements;
 v.date.onchange=()=>{if(v.date.value&&v.date.validity.valid)overtime(v.date.value)};
 const length=()=>Number(v.hours.value)*60+Number(v.minutes.value);
 function update(){
  const n=length(),end=start+n;
  const clash=conflict(d,start,end,'ot'+d)||(end>1440&&conflict(add(d,1),0,end-1440,'ot'+d));
  $('#preview').innerHTML=`<div class="hint">${workday(d)?'Mulai setelah kerja':'Di luar hari kerja'} · ${range({start,end})}<strong>Total ${dur(n)}</strong></div>${clash?'<p class="warning">Ada jadwal yang bertabrakan. Periksa agenda setelah menyimpan.</p>':''}`;
 }
 f.oninput=update;update();
 f.onsubmit=ev=>{ev.preventDefault();const n=length();if(n<1||n>1440)return error('Masukkan durasi 1 menit sampai 24 jam.');
  selected=d;otDate=d;save(x=>x.ot[d]={start,length:n},'Lembur tersimpan · '+dur(n))
 }
}
function gymPlan(weekStart){
 const dates=week(weekStart);
 const booked=db.events.filter(e=>e.kind==='gym');
 const plan=booked.filter(e=>dates.includes(e.date));
 const used=booked.map(e=>e.date);
 for(const d of dates){
  if(plan.length>=3)break;
  if(d<firstGym||d<today()||[add(d,-1),d,add(d,1)].some(v=>used.includes(v)))continue;
  const candidates=index(d)<5?[1140,1170,1200,1230]:[1140,1170,1200,540,600,960];
  const start=candidates.find(m=>!(d===today()&&m<=now())&&(!workday(d)||m>=db.work.end+30)&&
    !events(d).some(e=>e.start<m+60&&e.end+(e.kind==='overtime'?30:0)>m));
  if(!start)continue;
  const program=[0,1,2].find(p=>!plan.some(e=>e.program===p));
  plan.push({kind:'gym',program,date:d,start,end:start+60});used.push(d)
 }
 return plan.sort((a,b)=>a.date.localeCompare(b.date)||a.start-b.start)
}
function nextGym(){
 const start=monday(today()>firstGym?today():firstGym);
 return [...gymPlan(start),...gymPlan(add(start,7))].find(e=>e.date>today()||e.date===today()&&e.end>now())
}
function workout(e,open=false){
 const p=programs[e.program],has=!!e.id;
 return `<article class="panel session">
 <div class="head"><span class="tag ${has?'mint':''}">${has?'Terjadwal':'Usulan'}</span><small>${fmt(e.date,{weekday:'long',day:'numeric',month:'short'})} · ${time(e.start)}</small></div>
 <div class="line">${badge('gym')}<div><h2>${p.name}</h2><small>${p.focus} · 60 menit</small></div></div>
 ${has&&conflict(e.date,e.start,e.end,e.id)?'<p class="warning">Jadwal bertabrakan. Pilih waktu lain.</p>':''}
 <details ${open?'open':''}><summary>${has?'Catat set latihan':'Lihat rincian latihan'}${icon('down',18)}</summary>
 <p>Awali dengan jalan santai 5–10 menit. Istirahat 60–90 detik antarset atau lebih bila perlu.</p>
 ${p.ex.map(([title,sets,reps],i)=>`<div class="exercise"><strong>${title}</strong><small>${sets} set × ${reps}${reps.includes('detik')||reps.includes('sisi')?'':' repetisi'}</small>
 ${has?`<div class="line">${seq(sets,j=>`<label class="set"><input type="checkbox" data-set="${e.id}:${i}-${j}" ${e.done.includes(i+'-'+j)?'checked':''}>Set ${j+1}</label>`).join('')}</div>`:''}</div>`).join('')}
 <p>Akhiri dengan jalan cepat atau sepeda statis 10–15 menit, lalu pelankan selama 5 menit.</p></details>
 ${btn('plan:'+e.date+':'+e.program+':'+e.start+':'+(e.id||''),has?'Ubah jadwal':icon('plus',18)+'Jadwalkan','soft mint')}
 </article>`
}
function gymPage(){
 const plan=gymPlan(gymWeek);
 return `<div class="head title"><h1>Rencana gym</h1>${btn('gymNow','Minggu awal','small')}</div>
 <div class="columns"><div class="stack"><section class="panel">${controls('gymMove',short(gymWeek)+' – '+short(add(gymWeek,6))+' '+add(gymWeek,6).slice(0,4))}
 <p>Mulai 5 Januari 2027 · Usulan mengikuti waktu luang dan jeda pemulihan. Hanya sesi yang kamu jadwalkan yang masuk agenda.</p></section>
 ${plan.map((e,i)=>workout(e,i===0)).join('')||'<section class="panel">Tidak ada waktu yang cocok. Coba minggu berikutnya.</section>'}</div>
 <aside><section class="panel guide"><div class="line">${badge('gym')}<div><h3>Turun berat badan</h3><small>Level menengah</small></div></div>
 <p>Usahakan tiga latihan seluruh tubuh dengan fokus bergantian. Beri jeda minimal satu hari penuh antarsesi.</p>
 <p>Bangun kebiasaan hingga 150 menit kardio intensitas sedang per minggu, termasuk kardio di gym. Tambahkan jalan cepat di hari lain dan imbangi dengan pola makan yang sesuai.</p>
 <p>Gunakan beban yang masih menyisakan 2–3 repetisi dengan teknik rapi. Jika baru mulai, coba satu set ringan dulu dan minta pelatih mengecek gerakan. Hentikan jika nyeri atau pusing.</p>
 <small>Panduan umum untuk dewasa sehat</small><div class="line refs"><a target="_blank" rel="noreferrer" href="https://acsm.org/resistance-training-guidelines-update-2026/">ACSM</a><a target="_blank" rel="noreferrer" href="https://www.cdc.gov/healthy-weight-growth/physical-activity/">CDC</a><a target="_blank" rel="noreferrer" href="https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/weight-training/art-20045842">Mayo Clinic</a></div></section></aside></div>`
}
function planGym(d,p,m,id){
 const old=db.events.find(e=>e.id===id);
 sheet(old?'Ubah sesi gym':'Jadwalkan gym',`<form id="plan"><label>Fokus latihan<select name="program">${programs.map((v,i)=>`<option value="${i}" ${p===i?'selected':''}>${v.name}</option>`).join('')}</select></label>
 ${dateInput(d,firstGym)}${timeInput('start','Jam mulai · 60 menit',m)}
 <div id="planHint"></div>${submit('Simpan ke agenda')}${old?btn('delete:'+id,'Hapus sesi','danger wide'):''}</form>`);
 const f=$('#plan'),v=f.elements;
 function check(){
  const day=v.date.value,start=mins(v.start.value);
  if(!day||!Number.isFinite(start))return false;
  let msg='';
  if(start+60>=1440)msg='Pilih jam lebih awal agar sesi berakhir sebelum tengah malam.';
  else if(conflict(day,start,start+60,id))msg='Waktu ini bertabrakan dengan agenda. Pilih jam atau hari lain.';
  else if(db.events.some(e=>e.kind==='gym'&&e.id!==id&&[add(day,-1),day,add(day,1)].includes(e.date)))msg='Sisakan satu hari pemulihan di antara sesi gym.';
  $('#planHint').innerHTML=msg?`<span class="warning">${msg}</span>`:`${fmt(day)} · ${range({start,end:start+60})}`;
  if(old?.done.length&&old.program!==+v.program.value)$('#planHint').innerHTML+='<p class="warning">Mengganti fokus akan mengosongkan centang set sesi ini.</p>';
  return !msg
 }
 f.oninput=check;check();
 f.onsubmit=ev=>{ev.preventDefault();if(!check())return;
  const start=mins(v.start.value),program=+v.program.value;
  selected=v.date.value;gymWeek=monday(selected);
  const e={id:id||crypto.randomUUID(),kind:'gym',title:programs[program].name,note:'',date:selected,start,end:start+60,program,done:old?.program===program?old.done:[]};
  save(x=>x.events=[...x.events.filter(t=>t.id!==id),e],'Sesi gym tersimpan')
 }
}


function edit(e){
 const d=e?.date||selected;
 const start=e?.start??(workday(d)?Math.min(db.work.end+60,1320):540);
 sheet(e?'Ubah jadwal':'Tambah jadwal',`<form id="edit">
 ${e?'':`<div class="split">${btn('ot:'+d,icon('overtime')+'Lembur','soft')}${btn('page:gym',icon('gym')+'Gym','soft mint')}</div>`}
 <label>Nama kegiatan<input required maxlength="90" name="title" placeholder="Misalnya, makan malam" value="${esc(e?.title||'')}"></label>
 ${dateInput(d)}<div class="split">${timeInput('start','Mulai',start)}${timeInput('end','Selesai',e?.end??start+60)}</div>
 <label>Catatan<textarea name="note" rows="3" maxlength="600" placeholder="Lokasi atau detail lainnya">${esc(e?.note||'')}</textarea></label>
 <div class="warning" id="clash"></div>${submit('Simpan jadwal')}${e?btn('delete:'+e.id,'Hapus jadwal','danger wide'):''}</form>`);
 const f=$('#edit'),v=f.elements;
 f.oninput=()=>{$('#clash').textContent=v.date.value&&conflict(v.date.value,mins(v.start.value),mins(v.end.value),e?.id)?'Waktu beririsan dengan jadwal lain.':''};
 f.oninput();
 f.onsubmit=ev=>{ev.preventDefault();const start=mins(v.start.value),end=mins(v.end.value),title=v.title.value.trim();
  if(!title||end<=start)return error('Isi nama dan pastikan jam selesai setelah jam mulai.');
  selected=v.date.value;
  const event={id:e?.id||crypto.randomUUID(),kind:'agenda',title,note:v.note.value.trim(),date:selected,start,end};
  if(!['calendar','agenda'].includes(page))page='agenda';
  save(x=>x.events=[...x.events.filter(t=>t.id!==event.id),event],'Jadwal tersimpan')
 }
}
function work(d){
 sheet('Rutinitas kerja',`<form id="work"><p>Senin sampai Jumat · Berlaku untuk semua minggu. Catatan lembur yang tersimpan tetap menggunakan jam awalnya.</p>
 <div class="split">${timeInput('start','Mulai',db.work.start)}${timeInput('end','Pulang',db.work.end)}</div>
 ${submit('Simpan jam kerja')}${d?btn('ot:'+d,'Catat lembur','soft')+btn('skip:'+d,'Lewati kerja pada '+short(d),'danger wide'):''}</form>`);
 $('#work').onsubmit=ev=>{ev.preventDefault();const v=ev.target.elements,start=mins(v.start.value),end=mins(v.end.value);
 if(end<=start)return error('Jam pulang harus setelah jam mulai.');
 save(x=>Object.assign(x.work,{start,end}),'Jam kerja diperbarui')}
}
function search(){
 sheet('Cari jadwal','<input id="query" type="search" placeholder="Ketik nama kegiatan" aria-label="Kata kunci"><div id="results"></div>');
 const q=$('#query');q.focus();q.oninput=()=>{
  const query=q.value.trim().toLowerCase();
  const results=[...db.events,...Object.keys(db.ot).map(d=>({date:d,title:'Lembur',start:db.ot[d].start}))].filter(e=>(e.title+' '+(e.note||'')).toLowerCase().includes(query)).sort((a,b)=>b.date.localeCompare(a.date));
  $('#results').innerHTML=(('kerja'.includes(query)?btn('work','Kerja · Senin – Jumat','item'):'')+results.map(e=>btn('go:'+e.date,`<span>${esc(e.title)}<small>${fmt(e.date)} · ${time(e.start)}</small></span>`,'item')).join(''))||'<p>Tidak ada hasil.</p>'
 };q.oninput()
}
let installPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
function settings(){
 sheet('Pengaturan',`${btn('work',icon('work')+'Jam kerja · '+range(db.work),'item')}
 <h3>Pasang di HP</h3><p>Android · Buka menu Chrome dan pilih Tambahkan ke layar utama.</p><p>iPhone · Di Safari, pilih Bagikan, lalu Tambahkan ke Layar Utama.</p>${installPrompt?btn('install','Pasang Ritme','primary wide'):''}
 <h3>Data pribadi</h3><p>Jadwal mengikuti waktu lokal dan disimpan di browser ini. Simpan cadangan sebelum ganti perangkat, pindah browser, atau menghapus data situs.</p>
 ${btn('export','Unduh cadangan','soft')}<label class="import">Pulihkan cadangan<input type="file" id="file" accept="application/json,.json"></label>`);
 $('#file').onchange=async ev=>{const file=ev.target.files[0];if(!file)return;
  try{const data=validate(JSON.parse(await file.text()));
  if(confirm('Ganti seluruh jadwal pada perangkat ini dengan isi cadangan?'))save(x=>Object.assign(x,data),'Cadangan dipulihkan',true)}
  catch{error('Cadangan tidak valid. Pilih berkas JSON dari Ritme.')}
 }
}
function moveDate(d,n,byMonth){
 if(!byMonth)return add(d,7*n);
 const v=date(d);v.setDate(1);v.setMonth(v.getMonth()+n);return key(v)
}
function navigate(next){
 if(modal.open)modal.close();page=next;
 if(next==='overtime')otDate=selected;
 if(next==='gym')gymWeek=monday([firstGym,today(),selected].sort().at(-1));
 render();window.scrollTo(0,0)
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-act]');if(!b)return;
 const [a,k,d,m,id]=b.dataset.act.split(':');
 switch(a){
  case 'home':selected=today();return navigate('agenda');
  case 'page':return navigate(k);
  case 'go':selected=k;return navigate('agenda');
  case 'today':selected=today();break;
  case 'date':selected=k;break;
  case 'move':selected=moveDate(selected,+k,page==='calendar');break;
  case 'gymNow':gymWeek=monday(firstGym);break;
  case 'gymMove':if(+k<0&&gymWeek===monday(firstGym))return toast('Program dimulai 5 Januari 2027.');gymWeek=add(gymWeek,+k*7);break;
  case 'otMove':otDate=moveDate(otDate,+k,period==='month');break;
  case 'otToday':otDate=today();break;
  case 'period':period=k;break;
  case 'new':return edit();
  case 'search':return search();
  case 'settings':return settings();
  case 'work':return work();
  case 'skip':return save(x=>{x.work.skip=workday(k)?[...x.work.skip,k]:x.work.skip.filter(v=>v!==k)},workday(k)?'Hari kerja dilewati':'Hari kerja dipulihkan');
  case 'ot':return overtime(k);
  case 'plan':return planGym(k,+d,+m,id);
  case 'quick':{
   const f=$('#ot');f.elements.hours.value=Math.floor(+k/60);f.elements.minutes.value=+k%60;f.oninput();return
  }
  case 'delete':if(confirm('Hapus entri ini dari jadwal?'))save(x=>{if(k==='ot')delete x.ot[d];else x.events=x.events.filter(e=>e.id!==k)},'Entri dihapus');return;
  case 'close':return modal.close();
  case 'detail':{
   const e=events(d).find(e=>e.id===k);if(!e)return;
   if(e.kind==='work')return work(d);
   if(e.kind==='overtime')return overtime(e.date);
   if(e.kind==='gym')return sheet('Latihan gym',workout(e,true));
   return edit(e)
  }
  case 'install':installPrompt?.prompt();installPrompt=null;return;
  case 'export':{
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));
   a.download='Ritme-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);return
  }
 }
 render()
});
document.addEventListener('change',ev=>{
 const value=ev.target.dataset.set;if(!value)return;
 const [id,set]=value.split(':'),e=db.events.find(e=>e.id===id),before=e.done;
 e.done=ev.target.checked?[...before,set]:before.filter(s=>s!==set);
 try{localStorage.setItem(storageKey,JSON.stringify(db))}catch{e.done=before;ev.target.checked=!ev.target.checked;error('Gagal menyimpan set.')}
});
let lastDay=today();
function refresh(){
 if(modal.open)return;
 if(lastDay!==today()&&selected===lastDay)selected=today();
 lastDay=today();
 if(page==='agenda'||page==='calendar')render()
}
window.addEventListener('storage',ev=>{if(ev.key===storageKey&&ev.newValue){try{db=validate(JSON.parse(ev.newValue));render()}catch{toast('Pembaruan tidak terbaca.')}}});
setInterval(refresh,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
