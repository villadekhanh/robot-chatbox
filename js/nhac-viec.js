// Nhắc việc, hẹn giờ, chuông.
'use strict';
const coi=()=>NAO.find(n=>n.nhac),luuNhac=()=>{CAT('chatbox-nhac',NHAC);dongBo()};
let dangGui=false,canGui=false;
function lanToi(){                                  // việc lặp lại gửi sẵn 3 lần tới, để homelab báo được cả khi robot tắt vài ngày
  const o=[[],[],[]];for(const x of NHAC){let u=x.t;for(let i=0;i<(x.lap?3:1)&&u;i++){o[i].push({id:x.id,t:u,nd:ndNhac(x).slice(0,120)});if(x.lap)u=lanKe(x.lap,Math.max(u,Date.now()))}}
  return o.flat().slice(0,60)}
function xongNhac(x){                               // đã chạm tắt: việc một lần thì bỏ, việc lặp lại thì chuyển sang lần sau
  const t=x&&x.lap&&NHAC.includes(x)?lanKe(x.lap,Math.max(x.t,Date.now())):0;
  if(t){x.t=t;NHAC.sort((a,b)=>a.t-b.t)}else NHAC=NHAC.filter(y=>y!==x)}
async function goiNha(n,duong,d,han=10000){const c=new AbortController(),h=setTimeout(()=>c.abort(),han);
  try{return await fetch(n.dc+duong,{method:'POST',signal:c.signal,referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json',Authorization:'Bearer '+n.khoa},body:JSON.stringify(d)})}finally{clearTimeout(h)}}
async function dongBo(){                            // gửi cả danh sách về homelab, để homelab báo thay khi robot tắt
  canGui=true;if(dangGui)return;dangGui=true;
  try{while(canGui){const n=coi();if(!n){canGui=false;break}
    canGui=false;try{const r=await goiNha(n,'/nhac',{may:MAY,nhac:DB_OK?[]:lanToi()});if(!r.ok)throw Error('HTTP '+r.status);dongBo.hong=false}
    catch(e){canGui=true;if(!dongBo.hong)ghi('chưa gửi được nhắc việc về homelab: '+(e.message||e));dongBo.hong=true;break}}
  }finally{dangGui=false}}
setInterval(()=>{if(canGui&&!dangGui)dongBo()},30000);
function doiNha(cu){const m=coi();if(cu&&(!m||m.dc!==cu.dc))goiNha(cu,'/nhac',{may:MAY,nhac:[]}).catch(()=>{});dongBo()}   // thôi dùng homelab cũ thì xóa danh sách ở đó
function themNhac(t,nd,lap){
  if(!(t>Date.now()))return{loi:'Thời điểm đã qua hoặc không hợp lệ. Bây giờ là '+luc(Date.now())};
  if(NHAC.length>=30)return{loi:'Đã có quá nhiều nhắc việc'};
  const x={id:(NHAC.reduce((m,x)=>Math.max(m,x.id),0))+1,t,nd:String(nd||'Hết giờ').slice(0,120),...(lap?{lap}:{})};x.u=maNhac(x);while(NHAC.some(y=>y.u===x.u))x.u+='-2';
  NHAC.push(x);NHAC.sort((a,b)=>a.t-b.t);luuNhac();dongHo();
  return{id:NHAC.reduce((m,x)=>Math.max(m,x.id),0),da_dat:luc(t),noi_dung:nd,...(lap?{lap_lai:lapNoi(lap)+' lúc '+lap.gio}:{})};
}
function datNhac(a){                                // công cụ nhac_luc: một lần theo dương lịch, một lần theo âm lịch, hoặc lặp lại
  const am=a.am_lich===true,moc=/^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d:\d\d))?/.exec(a.thoi_diem||'')||[],k={ngay:'ngay',tuan:'tuan',thang:'thang',nam:'nam'}[a.lap];
  if(!k&&!am)return themNhac(new Date(a.thoi_diem).getTime(),a.noi_dung);
  const du=!am&&moc[1];                             // AI chỉ đưa thời điểm đầu tiên thì suy ra ngày từ đó. Âm lịch thì không đoán
  const l=chuanLap({k:k||'nam',am,gio:a.gio||moc[4],truoc:a.bao_truoc,thu:(Array.isArray(a.thu)?a.thu:du?[new Date(+moc[1],moc[2]-1,+moc[3]).getDay()+1]:[]).map(x=>Number(x)===8?0:Number(x)-1),
    d:a.ngay!==undefined?a.ngay:du?+moc[3]:undefined,m:a.thang!==undefined?a.thang:du?+moc[2]:undefined});
  if(typeof l==='string')return{loi:l};
  const t=lanKe(l,Date.now());return t?themNhac(t,a.noi_dung,k?l:null):{loi:'Không tính được ngày này'};
}
const gioNoi=t=>{const d=new Date(t),n=new Date(),m=d.getMinutes(),x=Math.round((new Date(d).setHours(0,0,0,0)-n.setHours(0,0,0,0))/864e5);
  return d.getHours()+' giờ'+(m?' '+m:'')+(x===0?'':x===1?' ngày mai':` ngày ${d.getDate()} tháng ${d.getMonth()+1}`)};
const gioChu=g=>{const[h,m]=g.split(':').map(Number);return h+' giờ'+(m?' '+m:'')};
const lauNoi=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),g=s%60;return[h&&h+' tiếng',m&&m+' phút',g&&g+' giây'].filter(Boolean).join(' ')};
let AM=null,reo=null;
function tieng(){                                   // hai tiếng chuông
  if(!AM)AM=new AudioContext();AM.resume();
  [0,.22,.44].forEach((d,i)=>{const o=AM.createOscillator(),g=AM.createGain(),t=AM.currentTime+d;o.frequency.value=[784,988,1319][i];g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.5,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.5);o.connect(g).connect(AM.destination);o.start(t);o.stop(t+.55)});
}
let sauBao=null;                 // việc làm khi chạm vào tấm báo, thay cho tắt chuông
function reoChuong(x){
  sauBao=null;$('baoDuoi').textContent='Chạm để tắt';
  if(P)dung('','có nhắc việc');
  nhacNho(true);
  $('baoGio').textContent=(Date.now()-x.t>120000?'Đã lỡ lúc ':'')+luc(x.t);$('baoChu').textContent=ndNhac(x);$('bao').hidden=false;ghi('nhắc việc');if(typeof ghiDaDoc==='function')ghiDaDoc('Nhắc việc: '+ndNhac(x));
  let n=0;const k=()=>{tieng();if(navigator.vibrate)navigator.vibrate([300,150,300]);if(n%4===1&&window.speechSynthesis){const u=new SpeechSynthesisUtterance(C.goi+' ơi, '+ndNhac(x));u.lang='vi-VN';speechSynthesis.speak(u)}if(++n>30){clearInterval(reo)}};
  k();reo=setInterval(k,4000);
}
let dangReo=null;
function dongBao(){nhacNho(false);dangReo=null;clearInterval(reo);if(window.speechSynthesis)speechSynthesis.cancel();if(navigator.vibrate)navigator.vibrate(0);$('bao').hidden=true}
$('bao').onclick=()=>{const x=dangReo,f=sauBao;dongBao();xongNhac(x);luuNhac();dongHo();sauBao=null;if(f)f()};
const congDB=()=>C.saoNha?nha()||null:null,baoDB=()=>!!coi();
function sauDB(moi){                                // dữ liệu vừa đổi từ máy khác, hoặc vừa biết homelab có đồng bộ hay không
  if(dangReo&&!sauBao&&!$('bao').hidden&&(!NHAC.includes(dangReo)||dangReo.t>Date.now())){ghi('đã tắt chuông ở máy khác');dongBao()}
  if(moi)dongBo();dongHo();if(!$('cai').hidden){veDS();veDB()}}
function veDB(){$('dbBao').textContent=!congDB()?'':LOI_DB.loi?LOI_DB.loi+'.':LOI_DB.luc?'Khớp với homelab lúc '+luc(LOI_DB.luc)+'.':'Đang nối với homelab…'}
setInterval(()=>{if(NHAC.length&&NHAC[0].t<=Date.now()&&($('bao').hidden||sauBao)){dangReo=NHAC[0];reoChuong(dangReo)}},1000);   // chạm tắt mới bỏ khỏi danh sách: tải lại trang giữa chừng vẫn reo tiếp

const hetCham=t=>String(t).trim().replace(/[.!?…]+$/,'');
const dapNhac=(luc,nd)=>`${luc} ${C.xung} sẽ nhắc ${C.goi}: ${hetCham(nd)}.`;
congCu({chay:a=>themNhac(Date.now()+Number(a.giay)*1000,a.noi_dung),gop:a=>dapNhac(lauNoi(Number(a.giay))+' nữa',a.noi_dung||'hết giờ')},
  'hen_gio','Đặt hẹn giờ đếm ngược',{giay:{type:'INTEGER',description:'Số giây kể từ bây giờ'},noi_dung:chu_('Việc cần nhắc, ngắn gọn')},['giay','noi_dung']);
congCu({chay:a=>datNhac(a),
  gop:(a,k)=>{const x=NHAC.find(y=>y.id===k.id);if(!x||!x.lap)return dapNhac('Lúc '+gioNoi(x?x.t:new Date(a.thoi_diem).getTime()),a.noi_dung||'hết giờ');
    const l=lapNoi(x.lap);return dapNhac(l[0].toUpperCase()+l.slice(1)+', lúc '+gioChu(x.lap.gio)+',',x.nd)+(x.lap.k==='ngay'?'':` Lần tới là ${gioNoi(x.t)}.`)}},
  'nhac_luc','Đặt nhắc việc: một lần vào thời điểm cụ thể, hoặc lặp lại theo ngày, tuần, tháng, năm, tính theo dương lịch hay âm lịch. Ngày âm thì đưa nguyên số ngày, tháng âm, không tự đổi sang dương lịch. Câu nghe được có thể mất chữ đầu: nếu câu cụt, ví dụ bắt đầu bằng "và mùng một", thì hỏi lại còn ngày nào nữa rồi mới đặt',{
    noi_dung:chu_('Việc cần nhắc, ngắn gọn'),thoi_diem:chu_('Chỉ cho nhắc một lần theo dương lịch: giờ Việt Nam dạng YYYY-MM-DDTHH:mm'),
    lap:{type:'STRING',enum:['khong','ngay','tuan','thang','nam'],description:'Kiểu lặp; giỗ, sinh nhật là nam; rằm và mùng một là thang'},
    gio:chu_('Giờ nhắc dạng HH:mm, cần khi lặp lại hoặc dùng ngày âm'),am_lich:{type:'BOOLEAN',description:'true nếu ngày, tháng là âm lịch'},
    thu:{type:'ARRAY',items:{type:'INTEGER'},description:'Cho lặp hằng tuần: 2 là thứ hai … 7 là thứ bảy, 8 là chủ nhật'},
    ngay:{type:'ARRAY',items:{type:'INTEGER'},description:'Các ngày trong tháng, ví dụ [1,15]'},thang:{type:'INTEGER',description:'Tháng, cho lặp hằng năm hoặc nhắc một lần theo ngày âm'},
    bao_truoc:{type:'INTEGER',description:'Báo trước mấy ngày, mặc định 0'}},['noi_dung']);
congCu({chay:()=>({danh_sach:NHAC.map(x=>({id:x.id,luc:luc(x.t),noi_dung:x.nd,...(x.lap?{lap_lai:lapNoi(x.lap)+' lúc '+x.lap.gio}:{})}))})},
  'xem_nhac','Liệt kê các nhắc việc đang chờ');
congCu({chay:a=>{const n=NHAC.length;NHAC=Number(a.id)===0?[]:NHAC.filter(x=>x.id!==Number(a.id));luuNhac();dongHo();return{da_huy:n-NHAC.length}}},
  'huy_nhac','Hủy nhắc việc, việc lặp lại thì hủy cả chuỗi. Lấy id từ xem_nhac',{id:{type:'INTEGER',description:'id cần hủy, hoặc 0 để hủy hết'}},['id']);
