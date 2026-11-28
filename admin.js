// Ayarlar: app.js içindekiyle aynı değerleri yaz. service role key ASLA yazılmaz.
const CONFIG={supabaseUrl:"",supabaseAnahtar:""};
const U=CONFIG.supabaseUrl,K=CONFIG.supabaseAnahtar;
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let oturum=null;try{oturum=JSON.parse(localStorage.getItem("oturum")||"null");}catch(e){}
const sakla=o=>{oturum=o;try{o?localStorage.setItem("oturum",JSON.stringify(o)):localStorage.removeItem("oturum");}catch(e){}};
const msg=(t,h)=>{const m=$("#msg");if(!m)return;m.textContent=t;m.className=h?"h":"";m.hidden=false;if(!h)setTimeout(()=>m.hidden=true,2500);};
const jwt=d=>({t:d.access_token,r:d.refresh_token,e:Date.now()+d.expires_in*1000});

async function auth(tur,govde){
  const r=await fetch(`${U}/auth/v1/token?grant_type=${tur}`,{method:"POST",headers:{apikey:K,"Content-Type":"application/json"},body:JSON.stringify(govde)});
  const d=await r.json();
  if(!r.ok){ if(tur==="refresh_token") sakla(null); throw new Error(d.msg||d.error_description||"Giriş başarısız"); }
  sakla(jwt(d));
}
async function api(yol,o={}){
  if(Date.now()>oturum.e-60000) await auth("refresh_token",{refresh_token:oturum.r});
  const r=await fetch(U+yol,{method:o.m||"GET",body:o.b,headers:{apikey:K,Authorization:"Bearer "+oturum.t,...(o.h||{})}});
  if(!r.ok) throw new Error((await r.text()).slice(0,200));
  const t=await r.text();return t?JSON.parse(t):null;
}
const js=(m,b)=>({m,b:JSON.stringify(b),h:{"Content-Type":"application/json",Prefer:"return=minimal"}});

// ---- Fotoğraf düzenleyici ----
const E={img:null,rot:0,oran:0,br:100,ct:100,sat:100,on:""};
const ORANLAR=[["Orijinal",0],["1:1",1],["4:5",.8],["3:4",.75],["16:9",16/9]];
const ONAYLAR=[["Normal",""],["Siyah beyaz","grayscale(1)"],["Sepya","sepia(.8)"],["Soğuk","hue-rotate(-20deg) saturate(1.1)"],["Sıcak","sepia(.3) saturate(1.3)"]];
function ciz(){
  if(!E.img)return;
  const dik=E.rot%180!==0,sw=dik?E.img.height:E.img.width,sh=dik?E.img.width:E.img.height;
  const t=document.createElement("canvas");t.width=sw;t.height=sh;
  const x=t.getContext("2d");x.translate(sw/2,sh/2);x.rotate(E.rot*Math.PI/180);x.drawImage(E.img,-E.img.width/2,-E.img.height/2);
  let cw=sw,ch=sh;if(E.oran){if(sw/sh>E.oran)cw=sh*E.oran;else ch=sw/E.oran;}
  const k=Math.min(1,1600/Math.max(cw,ch)),c=$("#cv");
  c.width=Math.round(cw*k);c.height=Math.round(ch*k);
  const g=c.getContext("2d");g.filter=`brightness(${E.br}%) contrast(${E.ct}%) saturate(${E.sat}%) ${E.on}`;
  g.drawImage(t,(sw-cw)/2,(sh-ch)/2,cw,ch,0,0,c.width,c.height);
}
async function yukle(){
  const b=await new Promise(r=>$("#cv").toBlob(r,"image/jpeg",.85));
  const ad=Date.now()+".jpg";
  await api(`/storage/v1/object/foto/${ad}`,{m:"POST",b,h:{"Content-Type":"image/jpeg"}});
  return `${U}/storage/v1/object/public/foto/${ad}`;
}

// ---- Ekranlar ----
let kapak="",duzenId=null,anlar=[],fotos=[];
function girisEkrani(){
  $("#a").innerHTML=`<h1>Yönetim</h1><p id="msg" class="h" hidden></p><input id="em" type="email" placeholder="E-posta" autocomplete="username"><input id="sf" type="password" placeholder="Şifre" autocomplete="current-password"><button class="b" id="gir">Giriş yap</button>`;
  $("#gir").onclick=async()=>{try{await auth("password",{email:$("#em").value.trim(),password:$("#sf").value});panel();}catch(e){msg(e.message,1);}};
}
function panel(){
  $("#a").innerHTML=`<h1>Yönetim</h1><button id="cik">Çıkış yap</button><p id="msg" hidden></p>
<h2>Fotoğraf düzenle</h2><input type="file" id="dosya" accept="image/*">
<div id="duzen" hidden><canvas id="cv"></canvas>
<div class="k"><button data-sol>Sola döndür</button><button data-sag>Sağa döndür</button></div>
<div class="k">${ORANLAR.map((o,i)=>`<button data-o="${i}">${o[0]}</button>`).join("")}</div>
<div class="k">${ONAYLAR.map((o,i)=>`<button data-f="${i}">${o[0]}</button>`).join("")}</div>
<label class="sol">Parlaklık</label><input type="range" id="br" min="50" max="150" value="100">
<label class="sol">Kontrast</label><input type="range" id="ct" min="50" max="150" value="100">
<label class="sol">Doygunluk</label><input type="range" id="sat" min="0" max="200" value="100">
<input id="acik" placeholder="Fotoğraf açıklaması (isteğe bağlı)">
<button class="b" id="galeri">Galeriye ekle</button><button id="kpk">Kapak yap</button></div>
<h2 id="ft">Yeni an ekle</h2>
<input id="b" placeholder="Başlık"><input id="ac" placeholder="Kısa açıklama"><textarea id="m" rows="5" placeholder="Yazı"></textarea>
<label class="sol">Arka plan rengi</label><input type="color" id="r" value="#17343a">
<p class="sol" id="kd">Kapak seçilmedi</p>
<button class="b" id="kay">Kaydet</button><button id="ip" hidden>Vazgeç</button>
<h2>Anlar</h2><div id="anl"></div><h2>Galeri</h2><div id="gal"></div>`;
  baglan();liste();
}
async function liste(){
  try{
    anlar=await api("/rest/v1/entries?select=*&order=created_at.desc");
    fotos=await api("/rest/v1/photos?select=*&order=created_at.desc");
    $("#anl").innerHTML=anlar.map((e,i)=>`<div class="satir"><span>${esc(e.baslik)}</span><button data-d="${i}">Düzenle</button><button data-s="${i}">Sil</button></div>`).join("")||'<p class="sol">Henüz an yok.</p>';
    $("#gal").innerHTML=fotos.map((p,i)=>`<div class="satir"><img class="m" src="${esc(p.url)}" alt=""><span>${esc(p.aciklama||"")}</span><button data-fs="${i}">Sil</button></div>`).join("")||'<p class="sol">Henüz fotoğraf yok.</p>';
  }catch(e){msg("Liste yüklenemedi: "+e.message,1);}
}
function sifirla(){duzenId=null;kapak="";["#b","#ac","#m"].forEach(s=>$(s).value="");$("#kd").textContent="Kapak seçilmedi";$("#ft").textContent="Yeni an ekle";$("#ip").hidden=true;}
function baglan(){
  $("#cik").onclick=()=>{sakla(null);girisEkrani();};
  $("#dosya").onchange=e=>{
    const f=e.target.files[0];if(!f)return;
    const im=new Image();
    im.onload=()=>{Object.assign(E,{img:im,rot:0,oran:0,br:100,ct:100,sat:100,on:""});["br","ct","sat"].forEach(i=>$("#"+i).value=100);$("#duzen").hidden=false;ciz();};
    im.src=URL.createObjectURL(f);
  };
  ["br","ct","sat"].forEach(i=>$("#"+i).oninput=e=>{E[i]=+e.target.value;ciz();});
  $("#duzen").onclick=e=>{
    const d=e.target.dataset;if(!d)return;
    if("sol" in d)E.rot=(E.rot+270)%360;
    if("sag" in d)E.rot=(E.rot+90)%360;
    if(d.o)E.oran=ORANLAR[+d.o][1];
    if(d.f)E.on=ONAYLAR[+d.f][1];
    ciz();
  };
  $("#galeri").onclick=async()=>{try{const url=await yukle();await api("/rest/v1/photos",js("POST",{url,aciklama:$("#acik").value}));$("#acik").value="";msg("Galeriye eklendi");liste();}catch(e){msg("Yüklenemedi: "+e.message,1);}};
  $("#kpk").onclick=async()=>{try{kapak=await yukle();$("#kd").textContent="Kapak seçildi";msg("Kapak hazır, şimdi kaydet");}catch(e){msg("Yüklenemedi: "+e.message,1);}};
  $("#kay").onclick=async()=>{
    const v={baslik:$("#b").value.trim(),aciklama:$("#ac").value,metin:$("#m").value,renk:$("#r").value};
    if(kapak)v.kapak=kapak;
    if(!v.baslik)return msg("Başlık yaz",1);
    try{
      await api(duzenId?`/rest/v1/entries?id=eq.${duzenId}`:"/rest/v1/entries",js(duzenId?"PATCH":"POST",v));
      sifirla();msg("Kaydedildi");liste();
    }catch(e){msg("Kaydedilemedi: "+e.message,1);}
  };
  $("#ip").onclick=sifirla;
  $("#a").addEventListener("click",async e=>{
    const d=e.target.dataset;
    if(d.d!==undefined){const x=anlar[+d.d];duzenId=x.id;kapak="";$("#b").value=x.baslik||"";$("#ac").value=x.aciklama||"";$("#m").value=x.metin||"";if(/^#[0-9a-f]{6}$/i.test(x.renk||""))$("#r").value=x.renk;$("#kd").textContent=x.kapak?"Kapak var (yenisini seçersen değişir)":"Kapak seçilmedi";$("#ft").textContent="Anı düzenle";$("#ip").hidden=false;scrollTo(0,$("#ft").offsetTop-20);}
    if(d.s!==undefined&&confirm("Bu an silinsin mi?")){try{await api(`/rest/v1/entries?id=eq.${anlar[+d.s].id}`,{m:"DELETE"});liste();}catch(er){msg(er.message,1);}}
    if(d.fs!==undefined&&confirm("Bu fotoğraf silinsin mi?")){
      const p=fotos[+d.fs];
      try{await api(`/rest/v1/photos?id=eq.${p.id}`,{m:"DELETE"});const ad=(p.url.split("/foto/")[1]||"");if(ad)await api(`/storage/v1/object/foto/${ad}`,{m:"DELETE"}).catch(()=>{});liste();}catch(er){msg(er.message,1);}
    }
  });
}
if(!U||!K){$("#a").innerHTML='<h1>Yönetim</h1><p>admin.js içindeki ayarlara Supabase adresini ve anon (public) anahtarını yaz.</p>';}
else if(oturum){panel();}else{girisEkrani();}
