import test from 'node:test';import assert from 'node:assert/strict';import {mo,json,gemini} from './khung.mjs';
const N={id:'n',loai:'openai',ten:'Nhà',dc:'https://nha.example/v1',khoa:'khoa-nha-123456',mau:'m',nhac:false},G={id:'gemini',loai:'gemini',ten:'Gemini'};
const cho=async f=>{for(let i=0;i<300&&!f();i++)await new Promise(r=>setTimeout(r,3));assert.ok(f())};
const ca=(ten,cau,args,loa,f,them={})=>test(ten,async()=>{let ai=0;const r=mo({luu:{chatbox:{khoa:'AIzaKHOA_GIA_123',duong:'tietkiem',loa:'Phòng'},'chatbox-nao':[G,N],...them},traLoi:q=>q.url.endsWith('/loa')?loa(q):ai++?gemini({text:'AI đáp.'}):gemini({functionCall:{name:'loa',args}})});
  try{await r.hoi(cau);r.ai=()=>ai;r.lenh=()=>r.goi.filter(q=>q.url.endsWith('/loa')).map(q=>q.body);await f(r)}finally{r.dong()}});
ca('mở nhạc: báo ngay rồi nghỉ, không hỏi AI lần hai','mở nhạc Diễm Xưa',{lenh:'phat',tim:'Diễm Xưa'},()=>json({da_mo:'Diem Xua của Bao Yen',loa:'Phòng',trang_thai:'đang phát'}),async r=>{
  assert.equal(r.ai(),1);assert.deepEqual(r.lenh()[0],{lenh:'phat',tim:'Diễm Xưa',loa:'Phòng'});assert.match(r.doc.join(' '),/Mở Diem Xua của Bao Yen ở loa Phòng nhé\./);await cho(()=>!r.e('P'))});
ca('không có bài: AI nói lý do, vẫn nghe tiếp','mở Khánh Ly',{lenh:'phat',tim:'Khánh Ly'},()=>json({loi:'Trong kho không có Khánh Ly.'}),r=>{assert.equal(r.ai(),2);assert.ok(r.e('!!P&&!P.ketThuc'));assert.match(JSON.stringify(r.goi.at(-1).body),/không có Khánh Ly/)});
ca('chỉnh âm lượng: không nghỉ','nhỏ lại chút',{lenh:'am_luong',thay_doi:-10,tim:''},()=>json({am_luong:40,loa:'Phòng'}),r=>{assert.deepEqual(r.lenh()[0],{lenh:'am_luong',thay_doi:-10,loa:'Phòng'});assert.match(r.doc.join(' '),/Âm lượng 40 phần trăm/);assert.ok(r.e('!!P'))});
ca('cổng cũ chưa có phần nhạc','mở nhạc',{lenh:'phat'},()=>json({},404),r=>{assert.match(JSON.stringify(r.goi.at(-1).body),/cần cập nhật/)});
test('đọc tên nhạc cổ điển',()=>{const r=mo();try{assert.equal(r.e("deDoc('Beethoven: Symphony No.9 in D minor, Op. 125')"),'Beethoven: Symphony số 9 in D minor, opus 125')}finally{r.dong()}});
test('vặn nhỏ khi nói, trả lại khi nghỉ; chưa mở nhạc thì không gửi gì',async()=>{const r=mo({luu:{chatbox:{duong:'tietkiem'},'chatbox-nao':[N]},traLoi:()=>json({ket_qua:'ok'})});try{
  const l=()=>r.goi.map(q=>q.body.lenh);r.e('nhacNho(true)');await new Promise(x=>setTimeout(x,20));assert.deepEqual(l(),[]);
  r.e("CAT('chatbox-loa-luc',Date.now());batDauChu()");await cho(()=>l().length===1);r.e("dung('','thử')");await cho(()=>l().length===2);assert.deepEqual(l(),['vat_nho','tra_lai']);
  r.e("C.loaNho=false;batDauChu();dung('','thử')");await new Promise(x=>setTimeout(x,20));assert.equal(l().length,2)}finally{r.dong()}});
