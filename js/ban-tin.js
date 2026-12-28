// Tin tức và bản tin sáng.
'use strict';
const nha=()=>coi()||NAO.find(n=>n.loai==='openai'&&!Object.values(HANG).some(h=>h[1]===n.dc));   // cổng robot-cong: địa chỉ tự nhập
let tinCu=LAY('chatbox-tin',{});   // {t: lúc lấy, ds: các tin}, để hỏi lại "tin số hai" sau khi nghe
async function layTin(moi){
  if(!moi&&Date.now()-tinCu.t<7200000)return tinCu.ds;
  const n=nha();if(!n)throw Error('chưa có cổng homelab');
  const c=new AbortController(),h=setTimeout(()=>c.abort(),10000);
  try{const r=await fetch(n.dc+'/tin',{signal:c.signal,referrerPolicy:'no-referrer',headers:{Authorization:'Bearer '+n.khoa}});if(!r.ok)throw Error('HTTP '+r.status);
    const ds=((await r.json()).tin||[]).filter(x=>x&&typeof x.tua==='string').slice(0,10);if(!ds.length)throw Error('không có tin');
    tinCu={t:Date.now(),ds};CAT('chatbox-tin',tinCu);return ds}finally{clearTimeout(h)}
}
const deDoc=x=>x.replace(/\bNos?\. ?(?=\d)/g,'số ').replace(/\bOp\. ?(?=\d)/g,'opus ').replace(/\b(?:TP\.? ?HCM|TPHCM)\b/g,'Thành phố Hồ Chí Minh').replace(/\bTP\.? ?(?=\p{Lu})/gu,'Thành phố ').replace(/(\d+)\s*°\s*C?/g,'$1 độ').replace(/[.!?…]+(?=\s)/g,',').replace(/[\s.…]+$/,'');
function loiBanTin(w,ds){
  const d=new Date(),g=d.getHours(),o=[`Chào buổi ${g<11?'sáng':g<14?'trưa':g<18?'chiều':'tối'}, ${C.goi}!`,`Hôm nay là ${d.toLocaleDateString('vi-VN',{weekday:'long'})}, ngày ${d.getDate()} tháng ${d.getMonth()+1}.`];
  for(const[i,k]of[[0,'Hôm nay'],[1,'Ngày mai']]){const a=amLich(tuNgay(soNgay(d)+i));if(a&&(a.d===1||a.d===15))o.push(a.d===1&&a.m===1&&!a.nhuan?k+' là mùng một Tết.':`${k} là ${amNoi(a)} âm lịch.`)}
  if(w){const n=w.hom_nay,m=n.kha_nang_mua_phan_tram;o.push(`${deDoc(w.noi)} đang ${w.hien_tai.do_c} độ, ${w.hien_tai.troi}.`,`Trong ngày từ ${n.thap_nhat} đến ${n.cao_nhat} độ, khả năng mưa ${m} phần trăm${m>=60?', nhớ mang áo mưa nhé':''}.`)}
  const v=NHAC.filter(x=>x.t>Date.now()&&new Date(x.t).toDateString()===d.toDateString());
  if(v.length)o.push(`Hôm nay có ${v.length} việc cần nhắc.`,...v.slice(0,6).map(x=>`${gioNoi(x.t)}, ${deDoc(ndNhac(x))}.`));
  if(ds&&ds.length){o.push('Tin chính.');ds.slice(0,5).forEach((x,i)=>o.push(`Tin ${['một','hai','ba','bốn','năm'][i]}: ${deDoc(x.tua)}.`));o.push(`Muốn nghe kỹ tin nào thì chạm vào ${C.xung} rồi hỏi nhé.`)}
  else o.push(`${C.xung[0].toUpperCase()+C.xung.slice(1)} chưa lấy được tin tức sáng nay.`);
  return o.join(' ');
}
let dangTin=false;
function docTo(loi,tua,vi,lai){                      // robot tự lên tiếng một đoạn rồi nghỉ; Chrome chặn tiếng thì mời chạm để nghe
  clearTimeout(hen);const p=P={chu:true,san:true,nguon:new Set(),lich:[],cu:Date.now(),phu:'',xongLuot:true,ketThuc:true,vi,ws:{readyState:1,close(){},send(){}}};
  p.sau=()=>{if(p.biChan)moiNghe(tua,lai||(()=>docTo(loi,tua,vi)))};giuSang();nhacNho(true);
  const d=p.doc=taoDoc(p);d.phat(loi);d.het()}
async function docBanTin(){
  if(P||dangTin)return;dangTin=true;
  try{
    ghi('bản tin');
    const[w,ds]=await Promise.all([thoiTiet('').catch(()=>null),layTin(true).catch(e=>{ghi('không lấy được tin: '+(e.message||e));return null})]);
    if(P||!$('bao').hidden)return;                  // người dùng đã bắt đầu nói chuyện, hoặc chuông nhắc đang reo
    docTo(loiBanTin(w,ds),'Bản tin sáng đã sẵn sàng','hết bản tin',()=>docBanTin());
  }finally{dangTin=false}
}
function moiNghe(tua='Bản tin sáng đã sẵn sàng',lam=docBanTin){                                 // Chrome chưa cho phát tiếng vì từ lúc mở trang chưa ai chạm
  ghi('Chrome chặn tiếng, chờ chạm');$('baoGio').textContent=luc(Date.now());$('baoChu').textContent=tua;$('baoDuoi').textContent='Chạm để nghe';$('bao').hidden=false;
  const f=sauBao=()=>lam();setTimeout(()=>{if(sauBao===f){sauBao=null;$('bao').hidden=true}},7200000)}
function xetTin(){                                  // mỗi ngày một lần; mở trang muộn trong vòng 30 phút vẫn đọc
  if(!C.tinBat||P||dangTin||document.hidden||!$('cai').hidden||!$('bao').hidden)return;
  const d=new Date(),[h,m]=C.tinGio.split(':').map(Number),tre=d.getHours()*60+d.getMinutes()-h*60-m,nay=d.toDateString();
  if(tre<0||tre>=30||LAY('chatbox-tin-ngay','')===nay)return;
  CAT('chatbox-tin-ngay',nay);docBanTin()}
setInterval(xetTin,5000);
$('tinThu').onclick=()=>{$('cai').hidden=true;nghi();docBanTin()};

congCu({chay:async()=>({tin:await layTin()})},
  'tin_tuc','Tin chính trong ngày từ báo Việt Nam, kèm tóm tắt. Nếu robot vừa đọc bản tin thì đây đúng là các tin đó, theo thứ tự đã đọc');
