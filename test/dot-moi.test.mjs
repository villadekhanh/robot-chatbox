// Nghe đúng hơn, tra mạng, homelab tự báo, khóa riêng.
import test from 'node:test';import assert from 'node:assert/strict';import {mo,json,gemini} from './khung.mjs';
const N={id:'n',loai:'openai',ten:'Nhà',dc:'https://nha.example/v1',khoa:'khoa-chung-123456',mau:'m',nhac:true},L=(t={})=>({chatbox:{khoa:'',duong:'tietkiem',tinBat:false},'chatbox-nao':[N],...t});
const G=t=>({chatbox:{gopY:true,khoa:'AIza-gia-000000000000000000000000000',duong:'tietkiem'},...t});
const voi=(ten,luu,tl,f)=>test(ten,async()=>{const r=mo({luu,traLoi:tl});for(const i of['cai','bao'])r.e(`$('${i}').hidden=true`);r.e('DB_OK=true');try{await f(r)}finally{r.dong()}});
const cho=async f=>{for(let i=0;i<500&&!f();i++)await new Promise(r=>setTimeout(r,3));assert.ok(f())};
const goi=(name,args)=>gemini({functionCall:{name,args}});
const gio=(r,h,m=0)=>r.e(`window.__D=window.__D||Date;Date=class extends window.__D{constructor(...a){a.length?super(...a):super(2026,11,30,${h},${m})}}`);

voi('cách nghe khác được đưa cho AI, bỏ bản trùng',G(),()=>gemini({text:'Vâng.'}),async r=>{r.batDau();
  await r.e("traLoi(P,'nhờ ô sin tìm quán phở',['Nhờ ô sin tìm quán phở.','nhờ Osin tìm quán phở',''])");const u=r.goi.at(-1).body.contents.at(-1).parts[0].text;
  assert.equal(u,'nhờ ô sin tìm quán phở\n(Máy còn đoán là: nhờ Osin tìm quán phở)');assert.deepEqual(r.lay('DO[homNay()].nghe_khac'),[1])});
voi('lời đồng ý chỉ xét câu chính',L(),()=>json({choices:[{message:{content:'Sao ạ?'}}]}),async r=>{r.batDau();
  r.e("P.choXN={ma:'m1',cau:'Giao nhé?',t:Date.now()}");await r.e("traLoi(P,'đồng hồ',['đồng ý'])");assert.ok(!r.goi.some(q=>q.url.endsWith('/xac-nhan')))});
voi('từ riêng của nhà có trong lời dặn AI, có trong sao lưu',L({'chatbox-tu':['Osin']}),()=>json({}),r=>{assert.match(r.e('huongDan()'),/Từ riêng trong nhà[^.]*Osin/);r.e('TU=[]');assert.doesNotMatch(r.e('huongDan()'),/Từ riêng/)});
for(const co of[false,true])voi('từ riêng '+(co?'gửi lên cổng mới':'không gửi lên cổng cũ, vẫn giữ ở máy'),L({'chatbox-tu':['Osin'],'chatbox-nho':['trà']}),
  q=>json(q.url.endsWith('/dong-bo')?{doi:'d',stt:0,gio:Date.now(),muc:[],...(q.body.doi?{}:{lai:'moi'}),...(co?{loai:['ds','nhac','nho','tom','tu']}:{})}:{}),async r=>{
  for(let i=0;i<3;i++)await r.e('motLuot(0)');const g=r.goi.filter(q=>q.url.endsWith('/dong-bo')).flatMap(q=>q.body.muc.map(x=>x.loai));assert.ok(g.includes('nho'));assert.equal(g.includes('tu'),co);assert.deepEqual(r.lay('TU'),['Osin'])});

const TRA=[{ten:'tra_mang',mo_ta:'Tra mạng',tham_so:{cau_hoi:{type:'STRING'}},bat_buoc:['cau_hoi'],lau:true}];
const traVe=kq=>q=>q.url.endsWith('/cong-cu/tra_mang')?json(kq):q.url.endsWith('/chat/completions')?json({choices:[{message:q.body.messages.some(m=>m.role==='tool')?{content:'Chưa tra được ạ.'}:{content:null,tool_calls:[{id:'1',type:'function',function:{name:'tra_mang',arguments:'{"cau_hoi":"giá vàng"}'}}]}}]}):json({});
voi('tra mạng: báo chờ rồi đọc thẳng kết quả, không hỏi AI lần hai',L({'chatbox-cong-cu':TRA}),traVe({doc:'Vàng 130 triệu.',nguon:['sjc.com.vn']}),async r=>{
  assert.match(r.e('khongMang()'),/tra_mang/);await r.hoi('giá vàng hôm nay');assert.match(r.doc.join(' '),/tra thử nhé\. Vàng 130 triệu\./);assert.equal(r.goi.filter(q=>q.url.endsWith('/chat/completions')).length,1)});
voi('tra mạng hỏng thì AI nói lại, không đọc bừa',L({'chatbox-cong-cu':TRA}),traVe({loi:'Chưa tra được'}),async r=>{await r.hoi('giá vàng');assert.match(r.doc.join(' '),/Chưa tra được ạ/)});
voi('không có công cụ tra mạng thì vẫn dặn AI đừng đoán',L(),()=>json({}),r=>assert.match(r.e('khongMang()'),/không tra cứu được trên mạng/));

const BAO=ds=>q=>q.url.endsWith('/bao')?json({noi:ds.splice(0)}):json({});
voi('homelab báo: rảnh thì đọc một lần',L(),BAO(['Plex không trả lời.']),async r=>{gio(r,9);await r.e('xemBao()');await cho(()=>r.e('P')===null);assert.match(r.doc.join(' '),/ơi\. Plex không trả lời\./);const n=r.doc.length;await r.e('xemBao()');assert.equal(r.doc.length,n)});
voi('ban đêm, đang nói chuyện, sắp tới bản tin: không nhận tin',L(),BAO(['x']),async r=>{const so=()=>r.goi.filter(q=>q.url.endsWith('/bao')).length;
  gio(r,23);await r.e('xemBao()');gio(r,9);r.batDau();await r.e('xemBao()');r.e('P=null;C.tinBat=true');gio(r,6,5);await r.e('xemBao()');assert.equal(so(),0);gio(r,9);await r.e('xemBao()');assert.equal(so(),1)});
voi('cổng cũ chưa có đường báo: hỏi một lần rồi nghỉ một giờ',L(),()=>json({},404),async r=>{gio(r,9);await r.e('xemBao()');await r.e('xemBao()');assert.equal(r.goi.filter(q=>q.url.endsWith('/bao')).length,1)});
voi('bản tin: ngày âm, chuyện đêm qua, VN-Index; bị chặn tiếng thì chạm lại vẫn đủ',L(),BAO(['Ổ đĩa sắp đầy.']),async r=>{gio(r,6,15);
  r.e("thoiTiet=async()=>null;layTin=async()=>null;chungKhoan=async c=>({chi_so:c==='VNINDEX'?[{diem:1750.4,thay_doi:-8,phan_tram:-0.45}]:[]})");const noi=r.g.speechSynthesis.speak;
  r.g.speechSynthesis.speak=u=>setTimeout(()=>u.onerror({error:'not-allowed'}),1);await r.e('docBanTin()');await cho(()=>r.els.bao.hidden===false);
  r.g.speechSynthesis.speak=noi;r.e("$('bao').onclick()");await cho(()=>/điểm/.test(r.doc.join(' ')));const x=r.doc.join(' ');
  assert.match(x,/ngày 30 tháng 12, tức .* âm lịch/);assert.match(x,/Từ tối qua tới giờ\. Ổ đĩa sắp đầy\./);assert.match(x,/VN-Index giảm 0,45 phần trăm, còn 1\.750 điểm\./)});

const MOI='tb-'+'a'.repeat(43);
voi('khóa chung đổi sang khóa riêng khi đã thử được',L(),q=>json(q.url.endsWith('/thiet-bi')?{khoa:MOI}:{data:[]}),async r=>{await r.e('doiKhoa()');assert.equal(r.e('nha().khoa'),MOI);assert.match(r.kho.get('chatbox-nao'),/tb-a/);const n=r.goi.length;await r.e('doiKhoa()');assert.equal(r.goi.length,n)});
voi('khóa mới không dùng được thì giữ khóa cũ',L(),q=>q.url.endsWith('/thiet-bi')?json({khoa:MOI}):json({},401),async r=>{await r.e('doiKhoa()');assert.equal(r.e('nha().khoa'),N.khoa)});
voi('cổng cũ không cấp khóa thì thôi',L(),()=>json({},404),async r=>{await r.e('doiKhoa()');assert.equal(r.e('nha().khoa'),N.khoa)});
