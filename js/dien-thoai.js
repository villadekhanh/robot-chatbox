// Trang điện thoại: xem, thêm, sửa, xóa nhắc việc, danh sách, trí nhớ. Dữ liệu và đồng bộ dùng chung với robot.
'use strict';
const $=i=>document.getElementById(i);
let CONG=LAY('dt-cong',null),dangSuaU=null;
const congDB=()=>CONG,baoDB=()=>undefined,sauDB=()=>ve();
const dcTot=d=>{try{const u=new URL(d);return!u.username&&!u.search&&!u.hash&&(u.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(u.hostname))}catch(e){return false}};
function baoLoi(id,t){$(id).hidden=!t;$(id).textContent=t||''}
function dong(u,chu,phu,sua,xoa,qua){               // một dòng: chữ, chữ phụ, chạm để sửa, nút xóa
  const l=document.createElement('li'),a=document.createElement(sua?'button':'span'),b=document.createElement('button');a.textContent=chu;
  if(phu){const s=document.createElement('small');s.textContent=phu;if(qua)s.className='qua';a.append(s)}if(sua){a.type='button';a.onclick=sua}
  b.type='button';b.className='xoa';b.textContent='×';b.setAttribute('aria-label','Xóa '+chu);b.onclick=xoa;l.append(a,b);u.append(l)}
function veUl(id,ds,trong,f){const u=$(id);u.textContent='';for(const x of ds)f(u,x);if(!ds.length){const p=document.createElement('li');p.className='trong';p.style.background='none';p.textContent=trong;u.append(p)}}
function veDB(){const co=!!CONG;
  $('tt').textContent=!co?'':LOI_DB.loi?LOI_DB.loi+', sẽ tự gửi sau':LOI_DB.luc?'Đã khớp với homelab':'Đang nối…';$('tt').className=LOI_DB.loi?'loi':'';}
function ve(){
  const co=!!CONG;$('noi').hidden=co;$('nav').hidden=!co;for(const t of['nhac','ds','nho'])$('t-'+t).hidden=!co||t!==the;
  veDB();
  if(!co)return;
  for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-selected',b.dataset.t===the);
  veUl('dsNhac',NHAC,'Chưa có việc nào.',(u,x)=>{const qua=x.t<=Date.now();
    dong(u,x.nd,(qua?'Chưa ai tắt chuông, ':'')+luc(x.t)+(x.lap?' · '+lapNoi(x.lap):''),()=>suaNhac(x),()=>{if(!confirm('Xóa "'+x.nd+'"'+(x.lap?' và mọi lần lặp lại':'')+'?'))return;NHAC=NHAC.filter(y=>y.u!==x.u);CAT('chatbox-nhac',NHAC);if(dangSuaU===x.u)thoiSua();ve()},qua)});
  $('cacDs').replaceChildren(...Object.keys(DSACH).map(k=>new Option(k)));const o=$('dsDanh');o.textContent='';
  for(const[k,d]of Object.entries(DSACH)){const h=document.createElement('h2'),u=document.createElement('ul');h.textContent=k[0].toUpperCase()+k.slice(1);o.append(h,u);
    for(const x of d)dong(u,x,'',null,()=>{DSACH[k]=(DSACH[k]||[]).filter(y=>y!==x);if(!DSACH[k].length)delete DSACH[k];CAT('chatbox-dsach',DSACH);ve()})}
  veUl('dsNho',NHO,'Chưa có gì.',(u,x)=>dong(u,x,'',null,()=>{if(!confirm('Quên "'+x+'"?'))return;NHO=NHO.filter(y=>y!==x);CAT('chatbox-nho',NHO);ve()}));
  veUl('dsTu',TU,'Chưa có từ nào.',(u,x)=>dong(u,x,'',null,()=>{TU=TU.filter(y=>y!==x);CAT('chatbox-tu',TU);ve()}));
  veUl('dsTom',[...TOM].reverse(),'Chưa có lần nào.',(u,x)=>dong(u,x.nd,new Date(x.t).toLocaleDateString('vi-VN'),null,()=>{if(!confirm('Xóa tóm tắt này?'))return;TOM=TOM.filter(y=>y.t!==x.t);CAT('chatbox-tom',TOM);ve()}))}
let the='nhac';for(const b of document.querySelectorAll('nav button'))b.onclick=()=>{the=b.dataset.t;ve();scrollTo(0,0)};
// ---------- nhắc việc ----------
['T2','T3','T4','T5','T6','T7','CN'].forEach((t,i)=>{const l=document.createElement('label'),c=document.createElement('input'),s=document.createElement('span');c.type='checkbox';c.value=(i+1)%7;c.setAttribute('aria-label',i===6?'Chủ nhật':'Thứ '+(i+2));s.textContent=t;l.append(c,s);$('oThu').append(l)});
const oThu=()=>[...$('oThu').querySelectorAll('input')];
function hienO(){const k=$('k').value;$('oNgay').hidden=!!k;$('ngay').required=!k;$('oThu').hidden=k!=='tuan';$('oAm').hidden=$('oThang').hidden=k!=='thang'&&k!=='nam';$('oM').hidden=k!=='nam';$('oTruoc').hidden=!k||k==='ngay'}
$('k').onchange=hienO;
const ngayIso=d=>d.toLocaleDateString('sv-SE'),gioIso=d=>d.toLocaleTimeString('sv-SE',{hour:'2-digit',minute:'2-digit'});
function thoiSua(){dangSuaU=null;$('fNhac').reset();const d=new Date(Date.now()+36e5);$('ngay').value=ngayIso(d);$('gio').value=gioIso(d);$('luuNhac').textContent='Thêm nhắc việc';$('thoi').hidden=true;baoLoi('bNhac');hienO()}
$('thoi').onclick=thoiSua;
function suaNhac(x){thoiSua();dangSuaU=x.u;const l=x.lap||{},d=new Date(x.t);$('nd').value=x.nd;$('k').value=l.k||'';$('ngay').value=ngayIso(d);$('gio').value=l.gio||gioIso(d);$('am').checked=!!l.am;$('d').value=(l.d||[]).join(', ');$('m').value=l.m||'';$('truoc').value=l.truoc||0;
  for(const c of oThu())c.checked=(l.thu||[]).includes(+c.value);$('luuNhac').textContent='Lưu thay đổi';$('thoi').hidden=false;hienO();$('nd').focus();scrollTo(0,0)}
$('fNhac').onsubmit=e=>{e.preventDefault();
  const nd=$('nd').value.trim(),k=$('k').value;let lap=null,t;if(!nd)return baoLoi('bNhac','Hãy ghi việc cần nhắc.');
  if(k){lap=chuanLap({k,gio:$('gio').value,am:$('am').checked,d:$('d').value.split(/[^\d]+/).filter(Boolean),m:$('m').value||undefined,thu:oThu().filter(c=>c.checked).map(c=>c.value),truoc:k==='ngay'?0:$('truoc').value||0});
    if(typeof lap==='string')return baoLoi('bNhac',lap.replace(/\. Hãy hỏi lại.*/,'')+'.');t=lanKe(lap,Date.now());if(!t)return baoLoi('bNhac','Không tính được ngày này.')}
  else{t=new Date($('ngay').value+'T'+$('gio').value).getTime();if(!(t>Date.now()))return baoLoi('bNhac','Giờ này đã qua.')}
  let x=dangSuaU&&NHAC.find(y=>y.u===dangSuaU);
  if(dangSuaU&&!x){thoiSua();return baoLoi('bNhac','Việc này vừa bị xóa ở máy khác.')}
  if(!x){if(NHAC.length>=30)return baoLoi('bNhac','Đã có 30 nhắc việc, hãy xóa bớt.');
    x={id:NHAC.reduce((m,y)=>Math.max(m,y.id),0)+1};const u=maNhac({nd,t,lap});if(NHAC.some(y=>y.u===u))return baoLoi('bNhac','Việc này đã có rồi.');x.u=u;NHAC.push(x)}
  delete x.lap;Object.assign(x,{nd,t,...(lap?{lap}:{})});NHAC.sort((a,b)=>a.t-b.t);CAT('chatbox-nhac',NHAC);thoiSua();ve()};
// ---------- danh sách, trí nhớ ----------
$('fDs').onsubmit=e=>{e.preventDefault();const k=$('dsTen').value.trim().toLowerCase(),m=[...new Set($('dsMuc').value.split(/[,\n]/).map(x=>x.trim().slice(0,100)).filter(Boolean))];if(!k||!m.length)return baoLoi('bDs','Hãy ghi ít nhất một mục.');
  const co=Object.hasOwn(DSACH,k),d=co?DSACH[k]:[],moi=m.filter(x=>!d.some(y=>y.toLowerCase()===x.toLowerCase()));if(!co&&Object.keys(DSACH).length>=10)return baoLoi('bDs','Đã có 10 danh sách, hãy xóa bớt.');if(d.length+moi.length>60)return baoLoi('bDs','Mỗi danh sách tối đa 60 mục.');
  if(moi.length){DSACH[k]=[...d,...moi];CAT('chatbox-dsach',DSACH)}baoLoi('bDs');$('dsMuc').value='';ve()};
$('fNho').onsubmit=e=>{e.preventDefault();const t=$('nho').value.trim();if(!t)return;if(NHO.length>=40)return baoLoi('bNho','Trí nhớ đã đủ 40 điều, hãy xóa bớt.');if(!NHO.includes(t)){NHO.push(t);CAT('chatbox-nho',NHO)}baoLoi('bNho');$('nho').value='';ve()};
$('fTu').onsubmit=e=>{e.preventDefault();const t=$('tu').value.replace(/\s+/g,' ').trim();if(!t)return;if(TU.length>=40)return baoLoi('bTu','Đã đủ 40 từ, hãy xóa bớt.');if(!TU.includes(t)){TU.push(t);CAT('chatbox-tu',TU)}baoLoi('bTu');$('tu').value='';ve()};
// ---------- nối và ngắt ----------
function noiCong(dc,khoa){dc=String(dc||'').trim().replace(/\/+$/,'');khoa=String(khoa||'').trim();if(!dcTot(dc)||!khoa)return false;CONG={dc,khoa};CAT('dt-cong',CONG);LOI_DB.loi='';ngu.day();return true}
$('noi').onsubmit=e=>{e.preventDefault();if(!noiCong($('nDc').value,$('nKhoa').value))return baoLoi('nBao','Địa chỉ phải bắt đầu bằng https:// và khóa không được trống.');baoLoi('nBao');$('nKhoa').value='';ve()};
$('ngat').onclick=()=>{if(!confirm('Ngắt điện thoại này? Dữ liệu trên homelab và robot vẫn còn.'))return;
  if(!localStorage.getItem('chatbox'))for(const k of[...Object.keys(KHO_DB),'chatbox-bong'])localStorage.removeItem(k);   // có robot chạy chung trình duyệt này thì giữ dữ liệu của nó
  localStorage.removeItem('dt-cong');location.reload()};
{const h=new URLSearchParams(location.hash.slice(1));if(h.get('k')){noiCong(h.get('dc'),h.get('k'));history.replaceState(null,'',location.pathname)}}   // khóa nằm sau dấu #, không gửi tới máy chủ; xóa khỏi thanh địa chỉ
napKho();thoiSua();ve();setInterval(ve0,60000);chayDB();
function ve0(){if(!document.hidden&&!document.activeElement.closest('form'))ve()}
