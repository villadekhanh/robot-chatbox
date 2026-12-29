import test from 'node:test';import assert from 'node:assert/strict';import {mo,json,gemini} from './khung.mjs';
const voi=async f=>{const r=mo();try{await f(r)}finally{r.dong()}};
const am=(r,y,m,d)=>{const a=r.lay(`amLich(new Date(${y},${m-1},${d}))`);return a&&[a.d,a.m,a.y,a.nhuan].join()};
test('mùng một Tết các năm',()=>voi(r=>{for(const[y,m,d]of[[2024,2,10],[2025,1,29],[2026,2,17],[2027,2,6],[2028,1,26],[2029,2,13],[2030,2,2],[2031,1,23],[2032,2,11],[2033,1,31]])assert.equal(am(r,y,m,d),`1,1,${y},0`)}));
test('tháng nhuận, giao năm, ngoài bảng',()=>voi(r=>{assert.equal(am(r,2025,7,25),'1,6,2025,1');assert.equal(am(r,2025,7,24),'30,6,2025,0');assert.equal(am(r,2025,8,23),'1,7,2025,0');
  assert.equal(am(r,2027,2,5),'29,12,2026,0');assert.equal(am(r,2027,1,1),'24,11,2026,0');assert.equal(am(r,2090,1,1),null)}));
test('mọi ngày 2024-2070 nối nhau, không hụt không trùng',()=>voi(r=>assert.equal(r.e(`(()=>{let n=0,t=null;for(let i=soNgay(new Date(2024,1,10));i<soNgay(new Date(2070,11,1));i++){const a=amLich(tuNgay(i));if(!a)return'thiếu '+i;if(t&&!(a.d===t.d+1||(a.d===1&&t.d===t.dai)))return'đứt '+i;t=a;n++}return n>17000?'ok':n})()`),'ok')));
const ke=(r,l,s)=>{const t=r.e(`(()=>{const l=chuanLap(${JSON.stringify(l)});return typeof l==='string'?l:lanKe(l,+new Date('${s}'))})()`);return typeof t==='string'?t:new Date(t).toLocaleString('sv-SE').slice(0,16)};
test('lần nhắc kế tiếp',()=>voi(r=>{for(const[l,s,k]of[
  [{k:'ngay',gio:'20:00'},'2026-12-31T20:00:00','2027-01-01 20:00'],[{k:'ngay',gio:'7:05'},'2026-12-31T06:00:00','2026-12-31 07:05'],
  [{k:'tuan',thu:[1,2,3,4,5],gio:'06:30'},'2027-01-01T07:00:00','2027-01-04 06:30'],[{k:'tuan',thu:[0],gio:'09:00'},'2027-01-01T07:00:00','2027-01-03 09:00'],
  [{k:'thang',d:[31],gio:'08:00'},'2027-01-31T09:00:00','2027-02-28 08:00'],[{k:'nam',d:29,m:2,gio:'08:00'},'2027-01-01T00:00:00','2027-02-28 08:00'],
  [{k:'thang',am:true,d:[1,15],gio:'06:00'},'2026-12-27T00:00:00','2027-01-08 06:00'],[{k:'thang',am:true,d:[1,15],gio:'06:00'},'2027-01-08T06:00:00','2027-01-22 06:00'],
  [{k:'nam',am:true,d:30,m:12,gio:'08:00'},'2027-01-01T00:00:00','2027-02-05 08:00'],
  [{k:'nam',am:true,d:15,m:6,gio:'08:00'},'2025-07-10T00:00:00','2026-07-28 08:00'],
  [{k:'nam',am:true,d:12,m:3,gio:'08:00',truoc:1},'2026-12-27T00:00:00','2027-04-17 08:00'],
  ])assert.equal(ke(r,l,s),k,JSON.stringify(l))}));
test('kiểu lặp sai thì báo lỗi',()=>voi(r=>{for(const l of[{k:'gi',gio:'08:00'},{k:'ngay'},{k:'ngay',gio:'25:00'},{k:'tuan',gio:'08:00',thu:[]},{k:'thang',gio:'08:00',d:[40]},{k:'nam',gio:'08:00',d:3},{k:'nam',gio:'08:00',d:31,m:4}])assert.equal(typeof r.e(`chuanLap(${JSON.stringify(l)})`),'string',JSON.stringify(l))}));
test('công cụ nhac_luc',()=>voi(r=>{const d=a=>r.lay(`datNhac(${JSON.stringify(a)})`),x=()=>r.lay('NHAC[NHAC.length-1]');
  assert.match(d({lap:'ngay',gio:'20:00',noi_dung:'uống thuốc'}).lap_lai,/^mỗi ngày lúc 20:00/);assert.match(d({lap:'tuan',thu:[2,3,4,5,6],gio:'06:00',noi_dung:'dậy'}).lap_lai,/^thứ hai đến thứ sáu hằng tuần/);
  assert.match(d({lap:'tuan',thu:[8,7],gio:'06:00',noi_dung:'chạy'}).lap_lai,/^thứ bảy và chủ nhật hằng tuần/);assert.match(d({lap:'thang',am_lich:true,ngay:[15,1],gio:'06:00',noi_dung:'hương'}).lap_lai,/^mùng một và rằm âm lịch hằng tháng/);
  assert.match(d({lap:'nam',am_lich:true,ngay:[12],thang:3,gio:'08:00',bao_truoc:1,noi_dung:'giỗ'}).lap_lai,/^ngày 12 tháng 3 âm lịch hằng năm, báo trước 1 ngày/);
  assert.match(d({lap:'nam',thoi_diem:'2027-05-20T09:00',noi_dung:'sinh nhật'}).lap_lai,/^ngày 20 tháng 5 hằng năm lúc 09:00/);
  assert.match(d({lap:'nam',am_lich:true,thoi_diem:'2027-05-20T09:00',noi_dung:'giỗ'}).loi,/Thiếu ngày/);assert.match(d({lap:'ngay',noi_dung:'x'}).loi,/giờ/);
  const k=d({am_lich:true,ngay:[23],thang:12,gio:'09:00',noi_dung:'cúng ông Táo'});assert.ok(k.da_dat&&!k.lap_lai);assert.equal(r.lay('NHAC.find(x=>x.nd==="cúng ông Táo")').lap,undefined);
  assert.equal(r.e('(()=>{const a=amLich(new Date(NHAC.find(x=>x.nd==="cúng ông Táo").t));return a.d+"/"+a.m})()'),'23/12')}));
test('chạm tắt: việc lặp sang lần sau, trễ nhiều ngày chỉ reo một lần',()=>voi(r=>{r.e("themNhac(Date.now()+5000,'thuốc',chuanLap({k:'ngay',gio:'20:00'}));NHAC[0].t=Date.now()-3*864e5;dangReo=NHAC[0];$('bao').onclick()");
  assert.equal(r.lay('NHAC').length,1);const t=r.e('NHAC[0].t-Date.now()');assert.ok(t>0&&t<=864e5);assert.equal(r.e('dangReo'),null);assert.equal(JSON.parse(r.kho.get('chatbox-nhac'))[0].lap.gio,'20:00')}));
test('hủy lúc đang reo thì không sống lại',()=>voi(async r=>{r.e("themNhac(Date.now()+5000,'thuốc',chuanLap({k:'ngay',gio:'20:00'}));dangReo=NHAC[0]");await r.e("chay({},'huy_nhac',{id:1})");r.e("$('bao').onclick()");assert.equal(r.lay('NHAC').length,0)}));
test('gửi homelab 3 lần tới, không quá 60 và việc nào cũng có mặt',()=>voi(r=>{r.e("themNhac(Date.now()+60000,'một lần');themNhac(Date.now()+5000,'thuốc',chuanLap({k:'ngay',gio:'20:00'}))");let l=r.lay('lanToi()');
  assert.equal(l.filter(x=>x.nd==='thuốc').length,3);assert.equal(new Set(l.map(x=>x.id+' '+x.t)).size,4);assert.deepEqual(Object.keys(l[0]).sort(),['id','nd','t']);
  r.e("for(let i=0;i<28;i++)themNhac(Date.now()+5000,'v'+i,chuanLap({k:'ngay',gio:'20:00'}))");l=r.lay('lanToi()');assert.equal(l.length,60);assert.equal(new Set(l.map(x=>x.id)).size,30)}));
test('sao lưu giữ kiểu lặp, bỏ kiểu lặp hỏng, không nhân đôi',()=>voi(r=>{r.e("themNhac(Date.now()+5000,'thuốc',chuanLap({k:'ngay',gio:'20:00'}))");
  r.e("window.__j=JSON.parse(JSON.stringify(taoSaoLuu(false)));__j.nhac[0].t=5;__j.nhac.push({t:9e13,nd:'hỏng',lap:{k:'x'}});nhapSaoLuu(__j)");assert.equal(r.lay('NHAC').length,1);
  r.e('NHAC=[];nhapSaoLuu(__j)');const n=r.lay('NHAC');assert.equal(n.length,1);assert.equal(n[0].lap.k,'ngay');assert.ok(n[0].t>Date.now())}));
test('nói lại đúng kiểu lặp, không hỏi AI lần hai',async()=>{const r=mo({luu:{chatbox:{khoa:'AIzaKHOA_GIA_123',duong:'tietkiem'}},traLoi:(q,i)=>i?gemini({text:'AI'}):gemini({functionCall:{name:'nhac_luc',args:{lap:'ngay',gio:'20:30',noi_dung:'uống thuốc'}}})});
  try{await r.hoi('mỗi ngày 8 rưỡi tối nhắc tôi uống thuốc');assert.equal(r.goi.length,1);assert.match(r.doc.join(' '),/Mỗi ngày, lúc 20 giờ 30, mình sẽ nhắc bạn: uống thuốc\./);assert.match(JSON.stringify(r.goi[0].body),/Âm lịch hôm nay là/)}finally{r.dong()}});
test('báo trước thì nói rõ còn mấy ngày; bản tin nói rằm, mùng một',()=>voi(r=>{r.e("themNhac(Date.now()+5000,'giỗ ông nội',chuanLap({k:'nam',am:true,d:12,m:3,gio:'08:00',truoc:1}))");assert.equal(r.e('ndNhac(NHAC[0])'),'Ngày mai: giỗ ông nội');assert.equal(r.lay('lanToi()')[0].nd,'Ngày mai: giỗ ông nội');
  const tin=(...d)=>r.e(`(()=>{const G=Date;Date=class extends G{constructor(...a){a.length?super(...a):super(${d.join()})}};try{return loiBanTin(null,[])}finally{Date=G}})()`);
  assert.match(tin(2027,0,22,6),/ngày 22 tháng 1, tức rằm tháng chạp âm lịch\./);assert.match(tin(2027,0,7,6),/Ngày mai là mùng một tháng chạp âm lịch\./);assert.match(tin(2027,1,6,6),/Hôm nay là mùng một Tết\./);assert.match(tin(2027,0,12,6),/tức ngày 5 tháng chạp âm lịch\./);assert.doesNotMatch(tin(2027,0,12,6),/Ngày mai/)}));
