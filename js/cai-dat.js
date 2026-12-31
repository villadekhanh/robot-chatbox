// Màn hình cài đặt, sao lưu, tự lên bản mới, khởi động.
'use strict';
function veDS(){
  const ve=(id,ds,chu,xoa,trong)=>{const u=$(id);u.textContent='';if(!ds.length){const l=document.createElement('small');l.textContent=trong;u.append(l)}
    ds.forEach(x=>{const l=document.createElement('li'),a=document.createElement('span'),b=document.createElement('button');a.textContent=chu(x);b.type='button';b.textContent='Xóa';b.onclick=()=>{xoa(x);veDS()};l.append(a,b);u.append(l)})};
  ve('dsNhac',NHAC,x=>luc(x.t)+' · '+x.nd+(x.lap?' ('+lapNoi(x.lap)+')':''),x=>{NHAC=NHAC.filter(y=>y!==x);luuNhac()},'Chưa có. Hãy nói: "10 phút nữa nhắc tôi tắt bếp".');
  ve('dsNho',NHO,x=>x,x=>{NHO=NHO.filter(y=>y!==x);CAT('chatbox-nho',NHO)},'Chưa có. Hãy nói: "Nhớ là tôi thích cà phê sữa".');
  ve('dsTu',TU,x=>x,x=>{TU=TU.filter(y=>y!==x);CAT('chatbox-tu',TU)},'Chưa có. Thêm ở trang điện thoại, mục Trí nhớ.');
  ve('dsTom',[...TOM].reverse(),x=>NGAY_NGAN(x.t)+' · '+x.nd,x=>{TOM=TOM.filter(y=>y!==x);CAT('chatbox-tom',TOM)},'Chưa có.');
  ve('dsSai',[...SOLOI].reverse(),x=>NGAY_NGAN(x.t)+' · '+(x.noi.filter(y=>y.startsWith('Người dùng: ')).pop()||'').slice(12)+' → '+x.dung,x=>{SOLOI=SOLOI.filter(y=>y!==x);CAT('chatbox-sai',SOLOI);setTimeout(guiHoc,1000)},'Chưa có lỗi nào.');
  ve('dsDanh',Object.entries(DSACH).flatMap(([k,d])=>d.map(x=>[k,x])),x=>x[0]+' · '+x[1],x=>{DSACH[x[0]]=DSACH[x[0]].filter(y=>y!==x[1]);if(!DSACH[x[0]].length)delete DSACH[x[0]];CAT('chatbox-dsach',DSACH)},'Chưa có. Hãy nói: "Thêm sữa vào danh sách mua sắm".');
}
// ---------- cài đặt các bộ não AI ----------
let dangSua=null;                // id đang sửa, '' là thêm mới
for(const h in HANG)$('nHang').add(new Option(HANG[h][0],h));
const luuNao=()=>{CAT('chatbox-nao',NAO)};
function veNao(){
  const u=$('dsNao');u.textContent='';
  NAO.forEach((n,i)=>{const l=document.createElement('li'),a=document.createElement('span'),h=document.createElement('div');
    a.textContent=n.loai==='gemini'?'Gemini'+(C.khoa?'':' (chưa có khóa)'):n.ten+' · '+n.mau;
    const nut=(t,ten,f,tat)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-label',ten+' '+n.ten);b.disabled=!!tat;b.onclick=f;h.append(b)};
    nut('↑','Đưa lên',()=>{[NAO[i-1],NAO[i]]=[NAO[i],NAO[i-1]];luuNao();veNao()},!i);
    if(n.loai!=='gemini'){nut('Sửa','Sửa',()=>suaNao(n));nut('Xóa','Xóa',()=>{if(!confirm('Xóa '+n.ten+' và khóa của hãng này?'))return;const cu=coi();NAO=NAO.filter(x=>x!==n);doiNha(cu);luuNao();if(typeof kiemGiong==='function')kiemGiong(true);if(dangSua===n.id)dongSua();veNao()})}
    l.append(a,h);u.append(l)});
}
function suaNao(n){
  dangSua=n?n.id:'';const m=n||{ten:HANG.openai[0],dc:HANG.openai[1],khoa:'',mau:'',hinh:false};
  $('nHang').value=Object.keys(HANG).find(h=>HANG[h][1]===m.dc)||'khac';
  $('nTen').value=m.ten;$('nDc').value=m.dc;$('nKhoa').value=m.khoa;$('nMau').value=m.mau;$('nHinh').checked=m.hinh;$('nNhac').checked=!!m.nhac;$('nHopBao').hidden=!m.nhac;
  $('nDsMau').textContent='';$('nBao').textContent='';$('nSua').hidden=false;$('nThem').hidden=true;$('nSua').scrollIntoView({block:'nearest'});
}
function dongSua(){dangSua=null;$('nKhoa').value='';$('nSua').hidden=true;$('nThem').hidden=false}
const docSua=()=>({id:dangSua||'n'+Date.now().toString(36),loai:'openai',ten:$('nTen').value.trim()||'AI',dc:$('nDc').value.trim().replace(/\/+$/,''),khoa:$('nKhoa').value.trim(),mau:$('nMau').value.trim(),hinh:$('nHinh').checked,...($('nNhac').checked?{nhac:true}:{})});
const loiSua=(n,canMau)=>!dcDung(n.dc)?'Địa chỉ API phải bắt đầu bằng https://':canMau&&!n.mau?'Chưa nhập tên mẫu AI.':'';
$('nThem').onclick=()=>suaNao(null);$('nHuy').onclick=dongSua;
$('nHang').onchange=()=>{const[t,d]=HANG[$('nHang').value];$('nTen').value=d?t:'';$('nDc').value=d;$('nKhoa').value='';$('nMau').value='';$('nNhac').checked=false;$('nHopBao').hidden=true;$('nDsMau').textContent='';$('nBao').textContent=''};   // đổi hãng thì xóa khóa, tránh gửi nhầm nơi
$('nSua').onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')e.preventDefault()};
$('nLuu').onclick=()=>{
  const n=docSua(),l=loiSua(n,true);if(l){$('nBao').textContent=l;return}
  const cu=coi(),i=NAO.findIndex(x=>x.id===n.id);if(i<0)NAO.push(n);else NAO[i]=n;
  if(n.nhac)for(const x of NAO)if(x!==n)delete x.nhac;   // chỉ một nơi giữ nhắc việc
  doiNha(cu);
  delete HET[khoaNao(n)];CAT('chatbox-het',HET);luuNao();kiemGiong(true);dongSua();veNao()};
$('nNhac').onchange=()=>{$('nHopBao').hidden=!$('nNhac').checked};
$('nThuBao').onclick=async()=>{
  const n=docSua(),l=loiSua(n);if(l){$('nBao').textContent=l;return}
  $('nBao').textContent='Đang gửi…';
  try{const r=await goiNha(n,'/nhac/thu',{}),j=await r.json().catch(()=>({}));$('nBao').textContent=r.ok?'Đã gửi. Xem điện thoại có thông báo chưa.':(j.error&&j.error.message)||'Hãng này không có chức năng báo nhắc việc ('+r.status+').'}
  catch(e){$('nBao').textContent='Không gọi được homelab.'}};
$('nLay').onclick=async()=>{
  const n=docSua(),l=loiSua(n);if(l){$('nBao').textContent=l;return}
  $('nBao').textContent='Đang lấy…';const c=new AbortController(),h=setTimeout(()=>c.abort(),15000);
  try{
    const q=await fetch(n.dc+'/models',{signal:c.signal,referrerPolicy:'no-referrer',headers:n.khoa?{Authorization:'Bearer '+n.khoa}:{}});
    if(!q.ok)throw{bao:q.status===401||q.status===403?'Khóa không đúng hoặc chưa được phép.':'Hãng báo lỗi '+q.status+'.'};
    const j=await q.json(),ds=(Array.isArray(j)?j:j.data||[]).map(x=>x&&x.id).filter(x=>typeof x==='string').sort();
    $('nDsMau').replaceChildren(...ds.map(x=>new Option(x,x)));
    $('nBao').textContent=ds.length?'Có '+ds.length+' mẫu. Chạm vào ô Tên mẫu AI rồi gõ vài chữ để chọn.':'Hãng không trả về mẫu nào, hãy gõ tay.';
  }catch(e){$('nBao').textContent=e.bao||'Không lấy được danh sách. Hãy gõ tay tên mẫu.'}finally{clearTimeout(h)}};
$('nThu').onclick=async()=>{                        // hỏi thật một câu cần công cụ, không chạy công cụ thật
  const n=docSua(),l=loiSua(n,true);if(l){$('nBao').textContent=l;return}
  $('nThu').disabled=true;$('nBao').textContent='Đang thử…';const giay=t=>((Date.now()-t)/1000).toLocaleString('vi-VN',{maximumFractionDigits:1})+' giây';
  try{
    const lich=[{role:'user',parts:[{text:'Thời tiết Hà Nội bây giờ thế nào?'}]}],he=huongDan()+khongMang();
    let t=Date.now();const a=await goiOpenAI(n,lich,he),f=a.parts.filter(x=>x.functionCall).map(x=>x.functionCall),t1=giay(t);
    if(!f.some(x=>x.name==='thoi_tiet'&&!x.hong)){$('nBao').textContent='Kết nối được ('+t1+'), nhưng mẫu này không gọi công cụ. Trò chuyện được, còn nhắc việc và thời tiết có thể không chạy. Nên chọn mẫu khác.';return}
    lich.push(a,{role:'user',parts:f.map(x=>({functionResponse:{id:x.id,name:x.name,response:x.name==='thoi_tiet'?{noi:'Hà Nội',hien_tai:{do_c:21,troi:'ít mây'}}:{loi:'Không dùng lúc thử'}}}))});
    t=Date.now();const b=await goiOpenAI(n,lich,he),x=b.parts.filter(q=>q.text).map(q=>q.text).join('').trim();
    $('nBao').textContent=x?'Chạy tốt. Gọi công cụ '+t1+', trả lời '+giay(t)+'.\n“'+x.slice(0,200)+'” (số liệu mẫu)':'Gọi được công cụ nhưng không trả lời tiếp. Nên chọn mẫu khác.';
  }catch(e){$('nBao').textContent=e.loai==='het'?'Khóa đúng nhưng đang hết lượt. '+che(e.chiTiet||'',n.khoa):(e.bao||'Chưa được.')+' '+che(e.chiTiet||e.message||'',n.khoa)}
  finally{$('nThu').disabled=false}};

// ---------- sao lưu ----------
function taoSaoLuu(kem){
  const cd={...C};if(!kem){delete cd.khoa;delete cd.khoaTra}
  return{loai:'robot-chatbox',ban:1,luc:new Date().toISOString(),cai_dat:cd,nao:NAO.map(({khoa,...n})=>kem&&khoa?{...n,khoa}:n),nho:NHO,nhac:NHAC,tom:TOM,ds:DSACH,tu:TU};
}
function nhapSaoLuu(j){
  if(!j||j.loai!=='robot-chatbox'||j.ban!==1)throw Error('Tệp này không phải bản sao lưu của robot.');
  const c=j.cai_dat||{},chon={giong:Object.keys(GIONG),vai:Object.keys(VAI),noi:Object.keys(NOI),duong:['tudong','tietkiem']};if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(c.tinGio))delete c.tinGio;if(!/^\d{1,3}(\.\d{1,2})?$/.test(c.tran))delete c.tran;
  for(const k in MAC)if(typeof c[k]===typeof MAC[k]&&(!chon[k]||chon[k].includes(c[k]))&&(!/^khoa/.test(k)||c[k]))C[k]=typeof c[k]==='string'?c[k].slice(0,1500):c[k];
  if(Array.isArray(j.nao)){
    const ghep=new Set();
    const moi=chuanNao(j.nao).map(n=>{
      if(n.loai!=='openai')return n;
      const cu=NAO.find(x=>x.id===n.id)||(!n.khoa?NAO.find(x=>x.loai==='openai'&&!ghep.has(x.id)&&x.dc===n.dc&&x.khoa):null);
      if(cu&&cu.dc===n.dc){ghep.add(cu.id);return !n.khoa&&cu.khoa?{...n,khoa:cu.khoa}:n}
      return n;
    });
    NAO=chuanNao([...moi,...NAO.filter(x=>!ghep.has(x.id)&&!moi.some(n=>n.id===x.id))]);
  }
  for(const x of Array.isArray(j.nho)?j.nho:[])if(typeof x==='string'&&x.trim()&&NHO.length<40&&!NHO.includes(x.trim().slice(0,200)))NHO.push(x.trim().slice(0,200));
  for(const x of Array.isArray(j.nhac)?j.nhac:[])if(x&&typeof x==='object'){
    const l=x.lap?chuanLap(x.lap):null;if(typeof l==='string')continue;const t=l?lanKe(l,Date.now()):Number(x.t);
    if(t>Date.now()&&!NHAC.some(y=>y.nd===x.nd&&(l?JSON.stringify(y.lap)===JSON.stringify(l):y.t===t)))themNhac(t,x.nd,l)}
  for(const x of Array.isArray(j.tom)?j.tom:[])if(x&&typeof x.nd==='string'&&x.nd.trim()&&x.t>0&&x.t<=Date.now()&&!TOM.some(y=>y.t===x.t))TOM.push({t:Number(x.t),nd:x.nd.slice(0,400)});
  TOM=TOM.sort((a,b)=>a.t-b.t).slice(-60);
  if(j.ds&&typeof j.ds==='object'&&!Array.isArray(j.ds))for(const[k,v]of Object.entries(j.ds).slice(0,10))if(Array.isArray(v)&&(DSACH[k]||Object.keys(DSACH).length<10)){const d=[...new Set([...(Object.hasOwn(DSACH,k)?DSACH[k]:[]),...v.filter(x=>typeof x==='string'&&x.trim()).map(x=>x.slice(0,100))])].slice(0,60);if(d.length)DSACH[k.slice(0,40)]=d}
  for(const x of Array.isArray(j.tu)?j.tu:[])if(typeof x==='string'&&x.trim()&&TU.length<40&&!TU.includes(x.trim().slice(0,60)))TU.push(x.trim().slice(0,60));
  CAT('chatbox-tom',TOM);CAT('chatbox-dsach',DSACH);CAT('chatbox-tu',TU);
  HET={};CAT('chatbox-het',HET);CAT('chatbox',C);luuNao();CAT('chatbox-nho',NHO);dongBo();if(typeof kiemGiong==='function')kiemGiong(true);
}
$('slXuat').onclick=()=>{const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(taoSaoLuu($('slKhoa').checked),null,1)],{type:'application/json'}));
  a.href=u;a.download='robot-sao-luu-'+new Date().toLocaleDateString('sv-SE')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),10000);$('slBao').textContent='Đã lưu vào thư mục Tải xuống.'};
$('slNha').onclick=async()=>{const n=nha(),b=t=>{$('slBao').textContent=t};if(!n)return b('Chưa có cổng homelab. Hãy thêm nó ở mục Bộ não AI trước.');b('Đang lấy…');
  try{const r=await fetch(n.dc+'/so',{headers:{Authorization:'Bearer '+n.khoa},referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(r.status===404?'Cổng homelab cần cập nhật.':'Homelab báo lỗi '+r.status+'.');
    const ds=(await r.json()).ban.sort((x,y)=>(x.may===MAY)-(y.may===MAY)||y.luc-x.luc),x=ds[0];if(!x)return b('Homelab chưa có bản nào.');   // máy vừa xóa Chrome có mã mới, nên ưu tiên bản của mã cũ
    if(!confirm('Lấy lại bản lưu lúc '+luc(x.luc)+'?'))return b('');
    nhapSaoLuu(x.so);await saoVeNha();if(x.may!==MAY&&!saoVeNha.hong)goiNha(n,'/so',{bo:x.may}).catch(()=>{});moCai();b('Đã lấy lại từ homelab.')}
  catch(e){b(e.name==='TypeError'||e.name==='TimeoutError'?'Không nối được với homelab.':e.message)}};
$('slNhap').onclick=()=>$('slTep').click();
$('slTep').onchange=async()=>{const t=$('slTep').files[0];$('slTep').value='';if(!t)return;
  try{nhapSaoLuu(JSON.parse(await t.text()));moCai();$('slBao').textContent='Đã lấy lại từ tệp.'}
  catch(e){$('slBao').textContent=e.name==='SyntaxError'?'Tệp bị hỏng, không đọc được.':e.message}};

function moCai(){veDB();if(P)dung('','mở cài đặt');veLoa();veGiong();veTien();for(const k in MAC)if(typeof MAC[k]==='boolean')$(k).checked=C[k];else $(k).value=C[k];veDS();dongSua();veNao();$('slBao').textContent='';$('slKhoa').checked=false;$('nk').textContent='Bản '+PHIEN_BAN+'\n'+NK.slice().reverse().join('\n')||'Chưa có gì';$('cai').hidden=false}
$('mat').onclick=()=>{
  if(!P){clearTimeout(hen);batDau()}
  else if(document.body.dataset.s==='noi'){ghi('chạm để ngừng câu');const p=P,x=p.xongLuot;p.boQua=!x;catLoi(p);p.xongLuot=x}   // chỉ ngừng câu đang nói
  else dung('',document.body.dataset.s==='nghi'?'chạm khi đang nghĩ':'chạm khi đang nghe');
};
$('mat').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('mat').click()}};
$('nut').onclick=moCai;$('dong').onclick=()=>{dongSua();$('cai').hidden=true;nghi()};
$('f').onsubmit=e=>{e.preventDefault();
  if(dangSua!==null&&($('nKhoa').value||$('nMau').value)){$('nBao').textContent='Hãy bấm "Lưu hãng này" hoặc "Hủy" trước.';$('nSua').scrollIntoView({block:'center'});return}
  const khoaCu=C.khoa+'|'+C.khoaTra;
  for(const k in MAC)C[k]=typeof MAC[k]==='boolean'?$(k).checked:k==='giongNha'?$(k).value.trim():$(k).value.trim()||MAC[k];
  if(C.khoa+'|'+C.khoaTra!==khoaCu){HET={};CAT('chatbox-het',HET)}
  CAT('chatbox',C);$('cai').hidden=true;nghi();capTroi();if(khoaMan&&!C.sang)khoaMan.release().catch(()=>{});giuSang()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&P)dung('','rời trang hoặc tắt màn hình');giuSang();if(!document.hidden)dongHo()});
let moi=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();moi=e;$('caiDat').hidden=false});
$('caiDat').onclick=async()=>{if(!moi)return;moi.prompt();await moi.userChoice;moi=null;$('caiDat').hidden=true};
(function liec(){setTimeout(()=>{                    // thỉnh thoảng liếc quanh rồi nhìn lại
  const m=$('mats'),d=document.body.dataset,k=d.s==='ngu'?.5:1;
  if(!document.hidden&&d.s!=='nghi'&&d.s!=='loi'&&!d.m){m.style.translate=((Math.random()<.5?-1:1)*(5+Math.random()*4)*k).toFixed(1)+'vmin '+((Math.random()*6-3.5)*k).toFixed(1)+'vmin';setTimeout(()=>{m.style.translate=''},600+Math.random()*900)}
  liec()},3500+Math.random()*5500)})();
(function chop(){setTimeout(()=>{$('mats').classList.add('chop');setTimeout(()=>$('mats').classList.remove('chop'),130);chop()},2200+Math.random()*3800)})();
async function lenBanMoi(){                       // Chrome có thể mở bản cũ đã lưu: tự chuyển sang bản mới
  try{
    const t=await(await fetch(location.pathname+'?kt='+Date.now(),{cache:'no-store'})).text(),v=+(/PHIEN_BAN=(\d+)/.exec(t)||[])[1];
    if(v>PHIEN_BAN&&!P&&$('cai').hidden&&$('bao').hidden&&!location.search.includes('b='+v)){ghi('lên bản '+v);location.replace(location.pathname+'?b='+v)}
  }catch(e){}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)lenBanMoi()});
setInterval(()=>{if(!P)lenBanMoi()},3600000);
nghi();capTroi();giuSang();lenBanMoi();dongBo();layCongCu();kiemGiong();chayDB();
window.DU=true;   // tới đây là mọi tệp đã nạp đủ
