// Đồng hồ lúc nghỉ, giữ sáng màn hình.
'use strict';
let troi='';
function dongHo(){
  const d=new Date(),h=d.getHours();
  $('g1').textContent=d.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
  const a=amLich(d);$('g2').textContent=d.toLocaleDateString('vi-VN',{weekday:'long',day:'numeric',month:'long'})+(a?` · ${a.d}/${a.m}${a.nhuan?' nhuận':''} âm`:'');
  $('g3').textContent=troi;$('g4').textContent=NHAC[0]?'Nhắc '+luc(NHAC[0].t)+': '+ndNhac(NHAC[0]).slice(0,40):'';
  document.body.classList.toggle('dem',h>=23||h<6);
}
let henTroi;async function capTroi(){clearTimeout(henTroi);let sau=1200000;try{const w=await thoiTiet('');troi=w.noi+' '+w.hien_tai.do_c+'°, '+w.hien_tai.troi}catch(e){troi='';sau=60000}dongHo();henTroi=setTimeout(capTroi,sau)}
setInterval(dongHo,5000);
async function giuSang(){                           // giữ màn hình sáng khi cần
  if(!(P||C.sang)||document.hidden){if(khoaMan){khoaMan.release().catch(()=>{});khoaMan=null}return}
  if(khoaMan)return;
  try{const k=await navigator.wakeLock.request('screen');khoaMan=k;k.onrelease=()=>{if(khoaMan===k)khoaMan=null}}catch(e){}
}
