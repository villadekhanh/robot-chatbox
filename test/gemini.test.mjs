// Hành vi Gemini có từ trước khi thêm nhiều hãng: không được đổi.
import test from 'node:test';import assert from 'node:assert/strict';
import {mo,json,gemini} from './khung.mjs';
const luu={chatbox:{khoa:'AIzaKHOA_GIA_123',duong:'tietkiem'}};
const chay=(ten,traLoi,f)=>test(ten,async()=>{const r=mo({luu,traLoi});try{await f(r)}finally{r.dong()}});

chay('hỏi thường: đúng địa chỉ, khóa, nội dung',()=>gemini({text:'Chào bạn. Mình khỏe!'}),async r=>{
  await r.hoi('chào');
  assert.equal(r.goi.length,1);const q=r.goi[0];
  assert.equal(q.url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');
  assert.equal(q.headers['x-goog-api-key'],'AIzaKHOA_GIA_123');
  assert.deepEqual(Object.keys(q.body).sort(),['contents','systemInstruction','tools']);
  assert.deepEqual(q.body.contents,[{role:'user',parts:[{text:'chào'}]}]);
  const f=q.body.tools[0].functionDeclarations;assert.equal(f.length,17);assert.ok(f.every(x=>!('behavior' in x)));assert.equal(f[0].parameters.type,'OBJECT');
  assert.deepEqual(r.doc,['Chào bạn.','Mình khỏe!']);
});
chay('gọi công cụ rồi trả lời, giữ chữ ký suy luận',(q,i)=>i?gemini({text:'Đã đặt.'}):gemini({functionCall:{name:'hen_gio',args:{giay:600,noi_dung:'tắt bếp'}},thoughtSignature:'KY'}),async r=>{
  await r.hoi('10 phút nữa nhắc tôi tắt bếp rồi kể chuyện');   // còn ý khác nên phải hỏi AI tiếp
  assert.equal(r.lay('NHAC').length,1);assert.equal(r.lay('NHAC')[0].nd,'tắt bếp');
  const c=r.goi[1].body.contents;assert.equal(c[1].parts[0].thoughtSignature,'KY');
  assert.equal(c[2].role,'user');assert.equal(c[2].parts[0].functionResponse.name,'hen_gio');assert.equal(c[2].parts[0].functionResponse.response.noi_dung,'tắt bếp');
  assert.deepEqual(r.doc,['Đã đặt.']);
});
chay('429 thì sang mẫu dự phòng',(q,i)=>i?gemini({text:'Được.'}):json({error:{message:'quota per day'}},429),async r=>{
  await r.hoi('chào');assert.match(r.goi[1].url,/gemini-3\.1-flash-lite/);assert.deepEqual(r.doc,['Được.']);
});
chay('429 cả hai mẫu thì báo hết lượt',()=>json({error:{message:'quota'}},429),async r=>{
  await r.hoi('chào');assert.equal(r.e('P'),null);assert.match(r.els.chu.textContent,/Hết lượt miễn phí/);
});
chay('khóa sai thì báo và dừng',()=>json({error:{message:'API_KEY_INVALID'}},400),async r=>{
  await r.hoi('chào');assert.equal(r.goi.length,1);assert.match(r.els.chu.textContent,/Khóa API không đúng/);
});
chay('mất mạng thì mời nói lại, không để lại câu hỏng',()=>{throw Error('mạng')},async r=>{
  await r.hoi('chào');assert.equal(r.goi.length,2);assert.match(r.doc.join(' '),/Mạng đang chậm/);assert.deepEqual(r.lay('P.lich'),[]);
});
chay('tạm biệt thì nghỉ sau khi đọc xong',(q,i)=>i?gemini({text:'Tạm biệt nhé.'}):gemini({functionCall:{name:'ket_thuc',args:{}}}),async r=>{
  await r.hoi('tạm biệt');assert.deepEqual(r.doc,['Tạm biệt nhé.']);assert.equal(r.e('P'),null);
});
