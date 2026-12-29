// Thời tiết và chứng khoán.
'use strict';
const NOI={hcm:['TP. Hồ Chí Minh',10.82,106.63],hn:['Hà Nội',21.03,105.85]};
const TROI=m=>m<1?'trời quang':m<3?'ít mây':m<4?'nhiều mây':m<50?'sương mù':m<58?'mưa phùn':m<66?'mưa':m<80?'mưa lạnh':m<83?'mưa rào':m<95?'mưa tuyết':'mưa dông';
const lay=u=>lay1(u).catch(()=>new Promise(r=>setTimeout(r,600)).then(()=>lay1(u)));   // hụt thì thử lại một lần
const lay1=async u=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),6000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(t)}};
async function thoiTiet(noi){
  let n=NOI[C.noi]||NOI.hcm;const q=(noi||'').trim(),l=q.toLowerCase();
  if(/hồ chí minh|hcm|sài gòn/.test(l))n=NOI.hcm;else if(/hà nội/.test(l))n=NOI.hn;
  else if(q){const g=(await lay('https://geocoding-api.open-meteo.com/v1/search?count=1&language=vi&name='+encodeURIComponent(q))).results;if(!g)return{loi:'Không tìm thấy nơi '+q};n=[g[0].name+(g[0].country?', '+g[0].country:''),g[0].latitude,g[0].longitude]}
  const j=await lay(`https://api.open-meteo.com/v1/forecast?latitude=${n[1]}&longitude=${n[2]}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=2&timezone=auto`);
  const c=j.current,d=j.daily,ng=i=>({troi:TROI(d.weather_code[i]),cao_nhat:Math.round(d.temperature_2m_max[i]),thap_nhat:Math.round(d.temperature_2m_min[i]),kha_nang_mua_phan_tram:d.precipitation_probability_max[i]});
  return{noi:n[0],hien_tai:{do_c:Math.round(c.temperature_2m),cam_giac:Math.round(c.apparent_temperature),do_am:c.relative_humidity_2m,troi:TROI(c.weather_code)},hom_nay:ng(0),ngay_mai:ng(1)};
}
async function chungKhoan(chi){
  const L=[['VN-Index','VNINDEX',1],['VN30','VN30',1],['UPCoM','UPCOM',1],['S&P 500','us.INX'],['Dow Jones','us.DJI'],['Nasdaq','us.IXIC'],['Hang Seng','hkHSI'],['Thượng Hải','sh000001']].filter(x=>!chi||x[1]===chi),T=Math.floor(Date.now()/1000);
  const o=await Promise.allSettled(L.map(async([ten,m,vn])=>{let d;
    if(vn){const j=await lay(`https://dchart-api.vndirect.com.vn/dchart/history?resolution=D&symbol=${m}&from=${T-20*86400}&to=${T}`);d=j.t.map((t,i)=>[new Date(t*1000).toISOString().slice(0,10),+j.c[i],+j.o[i]]).filter(x=>x[1]>0&&x[2]>0)}
    else d=(await lay(`https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=${m},day,,,10,qfq`)).data[m].day.map(x=>[x[0],+x[2]]);
    const a=d.at(-1),b=d.at(-2),k=a[1]-b[1];return{ten,phien:a[0],diem:+a[1].toFixed(2),thay_doi:+k.toFixed(2),phan_tram:+(k/b[1]*100).toFixed(2)}}));
  const co=o.filter(x=>x.status==='fulfilled').map(x=>x.value);
  return co.length?{chi_so:co,khong_lay_duoc:L.filter((x,i)=>o[i].status!=='fulfilled').map(x=>x[0])}:{loi:'Không lấy được dữ liệu lúc này'};
}
congCu({chay:a=>thoiTiet(a.noi)},
  'thoi_tiet','Thời tiết hiện tại, hôm nay và ngày mai',{noi:chu_('Tên thành phố, bỏ trống là nơi ở của người dùng')});
congCu({chay:()=>chungKhoan()},
  'chung_khoan','Các chỉ số chứng khoán Việt Nam, Mỹ, Hồng Kông, Trung Quốc');
