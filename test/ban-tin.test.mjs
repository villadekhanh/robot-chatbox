import test from 'node:test';import assert from 'node:assert/strict';import {mo} from './khung.mjs';
const N={id:'n',loai:'openai',ten:'Nhà',dc:'https://nha.example/v1',khoa:'khoa-nha-123456',mau:'m'};
const TIN=[{bao:'A',tua:'Hà Nội xuống 9 độ, TP HCM 22,5 độ C',tom_tat:'x'},{bao:'B',tua:'TP.HCM khánh thành dự án 10.000 tỉ đồng. Dân vui?',tom_tat:'y'}];
const W="thoiTiet=async()=>({noi:'TP. Hồ Chí Minh',hien_tai:{do_c:24,troi:'ít mây'},hom_nay:{thap_nhat:23,cao_nhat:31,kha_nang_mua_phan_tram:70}})";
const moR=(tin,them={})=>{const r=mo({luu:{'chatbox-nao':[N],...them}});r.e(W);r.g.__tin=tin;r.e("layTin=async()=>{if(!window.__tin)throw Error('hỏng');return window.__tin}");for(const i of['cai','bao'])r.e(`$('${i}').hidden=true`);return r};
const cho=async f=>{for(let i=0;i<400&&!f();i++)await new Promise(r=>setTimeout(r,3));assert.ok(f())};
test('đọc đủ thời tiết, nhắc việc, tin; xong thì nghỉ',async()=>{const r=moR(TIN);try{
  r.e("NHAC=[{id:1,t:Date.now()+1000,nd:'họp nhóm'}]");await r.e('docBanTin()');await cho(()=>r.e('P')===null);const x=r.doc.join(' ');
  assert.match(x,/^Chào buổi/);assert.match(x,/Thành phố Hồ Chí Minh đang 24 độ, ít mây\./);assert.match(x,/nhớ mang áo mưa/);
  assert.ok(r.doc.includes('Tin hai: Thành phố Hồ Chí Minh khánh thành dự án 10.000 tỉ đồng, Dân vui?.')||r.doc.some(y=>/^Tin hai: Thành phố Hồ Chí Minh khánh thành dự án 10\.000 tỉ đồng, Dân vui/.test(y)),x);
  assert.equal(r.els.bao.hidden,true);assert.match(r.kho.get('chatbox-nk'),/hết bản tin/)}finally{r.dong()}});
test('homelab hỏng thì vẫn đọc phần còn lại',async()=>{const r=moR(null);try{await r.e('docBanTin()');await cho(()=>r.e('P')===null);assert.match(r.doc.join(' '),/24 độ.*Mình chưa lấy được tin tức/)}finally{r.dong()}});
test('đúng giờ, mỗi ngày một lần',()=>{const r=moR(TIN);try{r.e("window.__n=0;docBanTin=()=>{window.__n++}");
  const luc=(h,m,d=28)=>{r.e(`window.__D=window.__D||Date;Date=class extends window.__D{constructor(...a){a.length?super(...a):super(2026,11,${d},${h},${m})}}`);r.e('xetTin()');return r.e('window.__n')};
  assert.equal(luc(6,14),0);assert.equal(luc(6,46),0);assert.equal(luc(6,15),1);assert.equal(luc(6,16),1);assert.equal(luc(6,20,29),2);
  r.e('C.tinBat=false');assert.equal(luc(6,15,30),2);r.e("C.tinBat=true;$('cai').hidden=false");assert.equal(luc(6,15,30),2)}finally{r.dong()}});
test('Chrome chặn tiếng thì mời chạm; chuông nhắc được ưu tiên',async()=>{const r=moR(TIN);try{
  r.g.speechSynthesis.speak=u=>setTimeout(()=>u.onerror({error:'not-allowed'}),1);await r.e('docBanTin()');await cho(()=>r.els.bao.hidden===false);
  assert.equal(r.els.baoDuoi.textContent,'Chạm để nghe');r.e("window.__n=0;docBanTin=()=>{window.__n++}");r.e("$('bao').onclick()");assert.equal(r.e('window.__n'),1);assert.equal(r.els.bao.hidden,true);
  r.e("moiNghe();tieng=()=>{};window.speechSynthesis.speak=()=>{};reoChuong({t:Date.now(),nd:'x'})");assert.equal(r.els.baoDuoi.textContent,'Chạm để tắt');r.e("$('bao').onclick()");assert.equal(r.e('window.__n'),1)}finally{r.dong()}});
test('chạm giữa bản tin thì dừng, không lỗi',async()=>{const r=moR(TIN);try{r.g.speechSynthesis.speak=()=>{};await r.e('docBanTin()');assert.equal(r.e('document.body.dataset.s'),'noi');r.e("$('mat').onclick()");assert.equal(r.e('P'),null)}finally{r.dong()}});
test('không gửi khóa của hãng khác đi lấy tin',()=>{const r=mo({luu:{'chatbox-nao':[{...N,dc:'https://api.openai.com/v1'}]}});try{assert.equal(r.lay('nha()'),null)}finally{r.dong()}});
