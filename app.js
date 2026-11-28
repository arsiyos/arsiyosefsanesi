// Ayarlar: Supabase bilgilerini yazınca site kendi içeriğini gösterir.
const CONFIG={
  siteAdi:"Benim Hayatım",
  hakkimda:"Buraya kendinle ilgili birkaç cümle yaz.",
  iletisim:"E-posta: ornek@mail.com\nInstagram: @kullaniciadi",
  supabaseUrl:"",      // örn: https://abcdxyz.supabase.co
  supabaseAnahtar:""   // anon (public) key. service role key buraya ASLA yazılmaz.
};
const demo={
  entries:[
    {baslik:"Bu yaz",aciklama:"Denize girdiğim, geç saatlere kadar dışarıda kaldığım günler.",metin:"Örnek yazı. Kendi anlarını admin panelinden ekleyeceksin.",renk:"#17343a",kapak:"linear-gradient(160deg,#2c6b73,#e7c9a1)"},
    {baslik:"Yolda",aciklama:"Giderken çektiğim fotoğraflar ve aklımdan geçenler.",metin:"Örnek yazı.",renk:"#4a1f2b",kapak:"linear-gradient(200deg,#8a3550,#f0b9a0)"},
    {baslik:"Evde",aciklama:"Sakin günler, kahve ve müzik.",metin:"Örnek yazı.",renk:"#232a52",kapak:"linear-gradient(150deg,#4a56a8,#c4b9ee)"},
    {baslik:"Akşamlar",aciklama:"Gün bittikten sonra geriye kalanlar.",metin:"Örnek yazı.",renk:"#3b3f22",kapak:"linear-gradient(170deg,#6b7a35,#e1dca3)"}],
  photos:[
    {g:"linear-gradient(160deg,#3b2a40,#d79aac)",r:"4/5",aciklama:"Örnek fotoğraf: akşam yürüyüşü"},
    {g:"linear-gradient(200deg,#1f3a4d,#8fb8c9)",r:"1/1",aciklama:"Örnek fotoğraf: deniz kenarı"},
    {g:"linear-gradient(120deg,#4a3320,#e0b27a)",r:"3/4",aciklama:"Örnek fotoğraf: kahve"},
    {g:"linear-gradient(180deg,#2b2f4a,#a59bd6)",r:"5/4",aciklama:"Örnek fotoğraf: gökyüzü"}]
};
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const canli=!!(CONFIG.supabaseUrl&&CONFIG.supabaseAnahtar);
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const bos=t=>`<p class="muted">${esc(t)}</p>`;
const renk=c=>/^#[0-9a-f]{3,8}$/i.test(c||"")?c:"#222";
const kapakStil=k=>!k?"background:#0003":/^https?:\/\//.test(k)?`background:#000 url('${encodeURI(k).replace(/'/g,"%27")}') center/cover`:`background:${k}`;
let entries=[],foto=[];

async function al(tablo){
  if(!canli) return demo[tablo];
  const r=await fetch(`${CONFIG.supabaseUrl}/rest/v1/${tablo}?select=*&order=created_at.desc`,
    {headers:{apikey:CONFIG.supabaseAnahtar,Authorization:"Bearer "+CONFIG.supabaseAnahtar}});
  if(!r.ok) throw new Error(r.status);
  return r.json();
}
const yuz=p=>p.url
  ? `<img src="${esc(p.url)}" alt="${esc(p.aciklama)}" loading="lazy">`
  : `<div style="background:${p.g};aspect-ratio:${p.r}" role="img" aria-label="${esc(p.aciklama)}"></div>`;
const S=h=>({c:"sayfa",h});

const views={
  async anlar(){
    entries=await al("entries");
    if(!entries.length) return S(bos("Henüz bir şey eklenmedi."));
    const n=entries.length;
    return {c:"slaytlar",h:entries.map((e,i)=>`<section class="slayt" style="--c:${renk(e.renk)}"><div class="kapak" style="${kapakStil(e.kapak)}"></div><span class="no">${i+1} / ${n}</span><h2>${esc(e.baslik)}</h2><p>${esc(e.aciklama)}</p><button class="ac" data-i="${i}">Yazıyı oku</button>${i<n-1?'<span class="kaydir">Kaydır</span>':""}</section>`).join("")};
  },
  async galeri(){
    foto=await al("photos");
    if(!foto.length) return S(bos("Henüz fotoğraf yok."));
    return S(`<div class="grid">${foto.map((p,i)=>`<figure><button class="ph" data-i="${i}" aria-label="Fotoğrafı büyüt">${yuz(p)}</button>${p.aciklama?`<figcaption>${esc(p.aciklama)}</figcaption>`:""}</figure>`).join("")}</div>`);
  },
  async hakkimda(){ return S(`<p class="about">${esc(CONFIG.hakkimda)}</p>`); },
  async iletisim(){ return S(`<p class="about">${esc(CONFIG.iletisim)}</p>`); }
};

async function ciz(){
  const k=location.hash.replace(/^#\/?/,"")||"anlar", v=views[k]?k:"anlar", view=$("#view");
  try{
    const r=await views[v]();
    view.className=r.c; view.innerHTML=r.h;
    document.body.classList.toggle("sayfa-modu",r.c==="sayfa");
  }catch(e){
    view.className="sayfa"; document.body.classList.add("sayfa-modu");
    view.innerHTML=bos("İçerik yüklenemedi. İnternet bağlantını ve Supabase bilgilerini kontrol et.");
  }
  scrollTo(0,0);
}

// Menü
const menu=$("#menu"),mb=$("#menuBtn");
const menuAc=a=>{menu.hidden=!a;mb.setAttribute("aria-expanded",a);};
mb.onclick=()=>menuAc(true); $("#menuKapat").onclick=()=>menuAc(false);
addEventListener("keydown",e=>{if(e.key==="Escape")menuAc(false);});
addEventListener("hashchange",()=>{menuAc(false);ciz();});

// Fotoğraf büyütme ve yazı okuma
$("#view").addEventListener("click",e=>{
  const ph=e.target.closest(".ph"),ac=e.target.closest(".ac");
  if(ph){
    const p=foto[+ph.dataset.i];
    $("#lb").innerHTML=yuz(p)+(p.aciklama?`<p>${esc(p.aciklama)}</p>`:"");
    $("#lb").showModal();
  }
  if(ac){
    const x=entries[+ac.dataset.i],d=$("#oku");
    d.style.setProperty("--c",renk(x.renk));
    $("#okuB").textContent=x.baslik;
    $("#okuM").textContent=x.metin||x.aciklama||"";
    d.showModal();
  }
});
$("#lb").addEventListener("click",()=>$("#lb").close());
$("#oku .x").onclick=()=>$("#oku").close();

// Açılış ekranı
async function basla(){
  $("#ad").textContent=CONFIG.siteAdi; $("#logo").textContent=CONFIG.siteAdi; document.title=CONFIG.siteAdi;
  if(!canli) $("#not").textContent="Örnek içerik gösteriliyor. Supabase bilgilerini app.js içindeki ayarlara yazınca kendi içeriğin görünür.";
  const set=p=>{$("#cubuk").style.width=p+"%";$("#yuzde").textContent=Math.round(p)+"%";};
  let p=0,calisiyor=!reduce;
  const adim=()=>{if(!calisiyor)return;p+=(90-p)*.06;set(p);requestAnimationFrame(adim);};
  adim();
  await Promise.all([ciz(),new Promise(r=>setTimeout(r,reduce?0:1100))]);
  calisiyor=false; set(100);
  setTimeout(()=>$("#yukleme").classList.add("bitti"),reduce?0:300);
}
basla();
