import test from 'node:test';import assert from 'node:assert/strict';
import {mo,json,gemini} from './khung.mjs';
const A={id:'a',loai:'openai',ten:'Hang A',dc:'https://a.example/v1',khoa:'khoa-bi-mat-A',mau:'mau-a',hinh:false};
const B={id:'b',loai:'openai',ten:'Hang B',dc:'https://b.example/v1',khoa:'khoa-bi-mat-B',mau:'mau-b',hinh:true};
const G={id:'gemini'};
const oai=m=>json({choices:[{message:{role:'assistant',...m}}]});
const goiHam=(name,args,id='call_goc_dai_1',them={})=>({id,type:'function',function:{name,arguments:typeof args==='string'?args:JSON.stringify(args)},...them});
const sse=(ds,{cat=false,cham=0}={})=>new Response(new ReadableStream({async start(c){const e=new TextEncoder();
  for(const d of ds){const b=e.encode('data: '+JSON.stringify(d.raw||{choices:[{delta:d}]})+'\r\n\r\n');c.enqueue(b.slice(0,9));c.enqueue(b.slice(9));if(cham)await new Promise(r=>setTimeout(r,cham))}
  if(cat)c.error(Error('đứt'));else{c.enqueue(e.encode('data: [DONE]\n\n'));c.close()}}}),{headers:{'content-type':'text/event-stream'}});
const chay=(ten,nao,traLoi,f,khoa='')=>test(ten,async()=>{const r=mo({luu:{chatbox:{khoa,duong:'tietkiem'},'chatbox-nao':nao},traLoi});try{await f(r)}finally{r.dong()}});
const nk=r=>r.kho.get('chatbox-nk')||'';

chay('hỏi thường: đúng dạng OpenAI',[A],()=>oai({content:'Chào bạn.'}),async r=>{
  await r.hoi('chào');const q=r.goi[0];
  assert.equal(q.url,'https://a.example/v1/chat/completions');assert.equal(q.headers.Authorization,'Bearer khoa-bi-mat-A');assert.equal(q.body.model,'mau-a');
  assert.deepEqual(q.body.messages.map(m=>m.role),['system','user']);
  const t=q.body.tools;assert.equal(t.length,17);assert.ok(!JSON.stringify(t).match(/behavior|"STRING"|"OBJECT"|"INTEGER"/));
  assert.ok(t.every(x=>x.function.parameters.type==='object'));assert.deepEqual(r.doc,['Chào bạn.']);
});
chay('nhiều công cụ một lúc, trả kết quả đúng id',[A],(q,i)=>i?oai({content:'Xong.'}):oai({content:null,reasoning_content:'nghĩ',tool_calls:[goiHam('hen_gio',{giay:60,noi_dung:'trà'},'x1'),goiHam('ghi_nho',{noi_dung:'thích trà'},'x2')]}),async r=>{
  await r.hoi('nhắc và nhớ');const m=r.goi[1].body.messages;
  assert.equal(m[2].reasoning_content,'nghĩ');assert.deepEqual(m.slice(3).map(x=>[x.role,x.tool_call_id]),[['tool','x1'],['tool','x2']]);
  assert.equal(r.lay('NHAC').length,1);assert.deepEqual(r.lay('NHO'),['thích trà']);
});
chay('tham số không phải JSON: báo để gọi lại, không chạy công cụ',[A],(q,i)=>i?oai({content:'Ừ.'}):oai({tool_calls:[goiHam('hen_gio','{"giay":6')]}),async r=>{
  await r.hoi('hẹn');assert.equal(r.lay('NHAC').length,0);const m=r.goi[1].body.messages;assert.equal(m[2].tool_calls[0].function.arguments,'{}');assert.match(m[3].content,/JSON/);
});
chay('trả lời dần: đọc câu đầu trước khi xong, ghép đúng công cụ',[A],(q,i)=>i?sse([{content:'<think>Ừm. Để xem. '},{content:'</think>Trời đẹp. '},{content:'Khoảng 3.5 độ '},{content:'thôi.'}],{cham:15}):
  sse([{tool_calls:[{index:0,id:'k1',type:'function',function:{name:'ghi_nho',arguments:''}}]},{tool_calls:[{index:0,function:{arguments:'{"noi_dung":'}}]},{tool_calls:[{index:0,function:{arguments:'"cà phê"}'}}]}]),async r=>{
  let som=null;const g=r.g.speechSynthesis.speak;r.g.speechSynthesis.speak=function(u){if(som===null)som=r.e('P.lich.length');return g.call(this,u)};
  await r.hoi('nhớ');assert.deepEqual(r.lay('NHO'),['cà phê']);assert.equal(r.doc.join(' ').replace(/\s/g,''),'Trờiđẹp.Khoảng3.5độthôi.');
  assert.equal(som,3);assert.equal(r.lay('P.lich').length,4);
});
for(const[ten,tl]of[['429',()=>json({error:{message:'rate'}},429)],['401',()=>json({error:{message:'sai khoa-bi-mat-A'}},401)],['402',()=>json({error:{message:'x'}},402)],['404',()=>json({error:{message:'x'}},404)],['500',()=>new Response('<html>',{status:500})],
  ['mất mạng',()=>{throw Error('x')}],['quá chậm',()=>new Promise(()=>{})],['trả lời trống',()=>oai({content:''})],['JSON hỏng',()=>new Response('{',{headers:{'content-type':'application/json'}})],['lỗi trong dòng dữ liệu',()=>sse([{raw:{error:{message:'quá tải'}}}])]])
  chay(ten+': tự sang hãng kế, lượt sau không hỏi lại hãng lỗi trước',[A,B],q=>q.url.includes('a.example')?tl():oai({content:'B đây.'}),async r=>{
    await r.hoi('một');await r.hoi('hai');assert.deepEqual(r.doc,['B đây.','B đây.']);
    assert.deepEqual(r.goi.map(q=>q.url[8]),['a','b','b']);assert.ok(!nk(r).includes('khoa-bi-mat'),nk(r));
  });
chay('mọi hãng hết lượt',[A,B],()=>json({error:{message:'x'}},429),async r=>{await r.hoi('một');assert.equal(r.e('P'),null);assert.match(r.els.chu.textContent,/đều đang hết lượt/)});
chay('chỉ một hãng, khóa sai',[A],()=>json({},401),async r=>{await r.hoi('một');assert.match(r.els.chu.textContent,/Khóa Hang A không đúng/)});
chay('đổi A sang Gemini giữa lượt: thêm chữ ký thay thế, bỏ tin gốc',[A,G],(q,i)=>q.url.includes('a.example')?(i?json({},500):oai({tool_calls:[goiHam('xem_nhac',{},'x1')]})):gemini({text:'Chưa có gì.'}),async r=>{
  await r.hoi('có nhắc gì không');const c=r.goi[2].body.contents;
  assert.equal(c[1].parts[0].thoughtSignature,'skip_thought_signature_validator');assert.ok(!('goc'in c[1]));assert.equal(c[2].parts[0].functionResponse.id,'x1');assert.deepEqual(r.doc,['Chưa có gì.']);
},'AIzaTHU123');
chay('đổi A sang B: id công cụ viết lại, không gửi suy luận của A',[A,B],(q,i)=>q.url.includes('a.example')?(i?json({},500):oai({reasoning_content:'bí mật',tool_calls:[goiHam('xem_nhac',{},'id_rat_dai_cua_A')]})):oai({content:'Ừ.'}),async r=>{
  await r.hoi('x');const m=r.goi[2].body.messages;assert.match(m[2].tool_calls[0].id,/^[a-z0-9]{9}$/);assert.equal(m[3].tool_call_id,m[2].tool_calls[0].id);assert.ok(!('reasoning_content'in m[2]));
});
chay('có hình: ưu tiên hãng xem được hình',[A,B],()=>oai({content:'Cái ly.'}),async r=>{
  r.batDau();r.e("CAM={};P.hinh={data:'QUJD',mimeType:'image/jpeg'}");await r.hoi('cái gì đây');assert.equal(r.goi.length,1);assert.match(r.goi[0].url,/b\.example/);
  assert.equal(r.goi[0].body.messages[1].content[1].image_url.url,'data:image/jpeg;base64,QUJD');
});
chay('có hình mà không hãng nào xem được: nói thật',[A],()=>oai({content:'Chưa nhìn được.'}),async r=>{
  r.batDau();r.e("CAM={};P.hinh={data:'QUJD',mimeType:'image/jpeg'}");await r.hoi('cái gì đây');const m=JSON.stringify(r.goi[0].body.messages);assert.ok(!m.includes('QUJD'));assert.match(m,/không xem được hình/);
});
chay('đứt giữa câu: giữ phần đã nói, không hỏi hãng khác',[A,B],()=>sse([{content:'Câu một. '},{content:'Câu hai dở'}],{cat:true,cham:5}),async r=>{
  await r.hoi('x');assert.equal(r.goi.length,1);assert.equal(r.doc[0],'Câu một.');assert.equal(r.lay('P.lich').length,2);
});
chay('chạm để ngừng: dừng đọc, dừng tải, không hỏi hãng khác',[A,B],()=>sse([{content:'Câu một. '},{content:'Câu hai. '},{content:'Câu ba. '},{content:'Câu bốn. '}],{cham:40}),async r=>{
  r.batDau();const x=r.hoi('x');while(!r.doc.length)await new Promise(q=>setTimeout(q,2));r.els.mat.onclick();await x;
  assert.equal(r.goi.length,1);assert.ok(r.doc.length<4);const l=r.lay('P.lich');assert.equal(l.length,2);assert.equal(l[1].role,'model');assert.ok(!r.els.chu.textContent.includes('Mạng'));
});
chay('tạm biệt kèm lời chào: chỉ chào một lần',[A],()=>oai({content:'Tạm biệt nhé.',tool_calls:[goiHam('ket_thuc',{})]}),async r=>{await r.hoi('bye');assert.equal(r.goi.length,1);assert.deepEqual(r.doc,['Tạm biệt nhé.']);assert.equal(r.e('P'),null)});

test('máy đang dùng bản cũ: giữ khóa, Gemini đứng đầu',()=>{const r=mo({luu:{chatbox:{khoa:'AIzaCU',ten:'Bống'}}});assert.equal(r.e('C.khoa'),'AIzaCU');assert.deepEqual(r.lay('naoDung().map(n=>n.id)'),['gemini']);r.dong()});
test('địa chỉ không an toàn bị loại',()=>{const r=mo();for(const[d,k]of[['https://a.b/v1',true],['http://a.b/v1',false],['http://localhost:1/v1',true],['javascript:1',false],['https://u:p@a.b',false],['',false]])assert.equal(r.e(`dcDung(${JSON.stringify(d)})`),k,d);r.dong()});
test('sao lưu: không kèm khóa, nhập lại được, không chuyển khóa sang địa chỉ lạ',()=>{
  const r=mo({luu:{chatbox:{khoa:'AIzaCU',ten:'Tí'},'chatbox-nao':[A,G,B],'chatbox-nho':['thích trà'],'chatbox-nhac':[{id:1,t:Date.now()+9e6,nd:'họp'}]}});
  const t=r.e('JSON.stringify(taoSaoLuu(false))');assert.ok(!/AIzaCU|bi-mat/.test(t));assert.match(r.e('JSON.stringify(taoSaoLuu(true))'),/khoa-bi-mat-A/);
  const m=mo();m.g.__t=t;m.e('nhapSaoLuu(JSON.parse(window.__t))');assert.equal(m.e('C.ten'),'Tí');assert.deepEqual(m.lay('NAO.map(n=>n.id)'),['a','gemini','b']);assert.deepEqual(m.lay('NHO'),['thích trà']);assert.equal(m.lay('NHAC').length,1);
  m.e('nhapSaoLuu(JSON.parse(window.__t))');assert.equal(m.lay('NHAC').length,1);
  const x=JSON.parse(t);x.nao[0].dc='https://ke-xau.example/v1';r.g.__t=JSON.stringify(x);r.e('nhapSaoLuu(JSON.parse(window.__t))');
  assert.equal(r.e('NAO[0].khoa'),'');assert.equal(r.e('NAO[2].khoa'),'khoa-bi-mat-B');assert.equal(r.e('C.khoa'),'AIzaCU');
  assert.throws(()=>r.e('nhapSaoLuu({})'));m.dong();r.dong();
});
