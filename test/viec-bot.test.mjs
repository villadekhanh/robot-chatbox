// Giao việc cho bot: chỉ lời đồng ý thật của người dùng mới gửi mã đi; mã không tới tay AI; bot xong thì robot tự đọc.
import {test} from 'node:test';import assert from 'node:assert/strict';import {mo,json} from './khung.mjs';
const N={id:'n',loai:'openai',ten:'Nhà',dc:'https://nha.example/v1',khoa:'k1234567890',mau:'m'},CAU='Giao bot Tìm: tìm quán cà phê. Đồng ý không?';
const DS=[{ten:'giao_bot',mo_ta:'Giao việc',tham_so:{bot:{type:'STRING'},viec:{type:'STRING'}},bat_buoc:['bot','viec'],xac_nhan:true}];
const ai=(...d)=>new Response(d.map(x=>'data: '+JSON.stringify({choices:[{delta:x}]})+'\n\n').join('')+'data: [DONE]\n\n',{headers:{'content-type':'text/event-stream'}});
const goiBot={tool_calls:[{index:0,id:'c1',type:'function',function:{name:'giao_bot',arguments:'{"bot":"Tìm","viec":"tìm quán cà phê"}'}}]};
const voi=(ten,f,them={})=>test(ten,async()=>{const s={ai:[goiBot],viec:[],gui:[]};
  const r=mo({luu:{chatbox:{khoa:'',duong:'tietkiem'},'chatbox-nao':[N],'chatbox-cong-cu':DS,...them},traLoi:q=>{
    if(q.url.endsWith('/cong-cu/giao_bot'))return json({xac_nhan:{ma:'BI-MAT',cau:CAU}});if(q.url.endsWith('/xac-nhan')){s.gui.push(q.body);return json({da_giao:true,ma:7,noi:'Đang giao cho bot Tìm.'})}
    if(q.url.endsWith('/viec-bot'))return json({viec:s.viec});if(q.url.endsWith('/chat/completions'))return ai(s.ai.shift()||{content:'Ừ.'});return json({})}});
  for(const i of['cai','bao'])r.e(`$('${i}').hidden=true`);try{await f(r,s)}finally{r.dong()}});
const aiNghe=r=>r.goi.filter(q=>q.url.endsWith('/chat/completions'));
voi('đồng ý thì giao, không hỏi AI, mã không lộ cho AI',async(r,s)=>{await r.hoi('bảo bot tìm quán cà phê');assert.ok(r.doc.join(' ').includes('Đồng ý không?'));assert.equal(s.gui.length,0);const n=aiNghe(r).length;
  await r.hoi('Ừ đồng ý, giao đi em');assert.deepEqual(s.gui,[{ma:'BI-MAT'}]);assert.equal(aiNghe(r).length,n);assert.deepEqual(r.lay("LAY('chatbox-viec-bot',[]).map(x=>x.ma)"),[7]);
  await r.hoi('đồng ý');assert.equal(s.gui.length,1);assert.ok(!JSON.stringify(aiNghe(r)).includes('BI-MAT'))});
voi('từ chối, hay nói ý khác thì không giao',async(r,s)=>{await r.hoi('bảo bot tìm quán');await r.hoi('Thôi không cần nữa');assert.match(r.doc.at(-1),/bỏ việc đó/);await r.hoi('đồng ý');assert.equal(s.gui.length,0);
  s.ai=[goiBot];await r.hoi('bảo bot tìm quán');await r.hoi('đúng rồi nhưng tìm ở quận 3');await r.hoi('ừ');assert.equal(s.gui.length,0)});
voi('để quá lâu thì bỏ',async(r,s)=>{await r.hoi('bảo bot tìm quán');r.e('P.choXN.t-=130000');await r.hoi('đồng ý');assert.equal(s.gui.length,0);assert.match(r.doc.join(' '),/chờ lâu quá/)});
voi('Gemini Live: AI tự gọi đồng ý thì không được, phải có lời người dùng',async(r,s)=>{r.e("P={ke:[],viec:[],cauDay:'bảo bot tìm quán cà phê'}");const k=await r.e("chay(P,'giao_bot',{bot:'Tìm',viec:'x'})");assert.ok(!JSON.stringify(k).includes('BI-MAT'));
  assert.ok((await r.e("chay(P,'dong_y_viec',{})")).loi);r.e("P.cauDay=''");assert.ok((await r.e("chay(P,'dong_y_viec',{})")).loi);assert.equal(s.gui.length,0);r.e("P.cauDay=' Đồng ý.'");assert.equal((await r.e("chay(P,'dong_y_viec',{})")).da_giao,true);assert.equal(s.gui.length,1);r.e('P=null')});
test('lời nào là đồng ý',()=>{const r=mo({luu:{}});try{for(const x of['Ừ','vâng ạ','Đúng rồi','OK','được rồi, làm đi','Đồng ý!'])assert.equal(r.e(`dongY(${JSON.stringify(x)})`),true,x);
  for(const x of['','không','đồng ý không','được không','ừ mà khoan','rồi','em','đúng rồi nhưng đổi lại','có gì vui không','đừng giao'])assert.equal(r.e(`dongY(${JSON.stringify(x)})`),false,x)}finally{r.dong()}});
const GIO=h=>`window.__D=window.__D||Date;Date=class extends window.__D{constructor(...a){a.length?super(...a):super(2026,11,28,${h},0)}}`;
voi('bot xong thì đọc một lần, đêm thì để sáng, đang nói chuyện thì chờ',async(r,s)=>{s.viec=[{ma:7,tt:'dang',noi:''},{ma:8,tt:'duyet',noi:'Bot B đang chờ duyệt.'}];r.e(GIO(23));await r.e('xemViecBot()');assert.equal(r.e('P'),null);
  r.e(GIO(9));r.e('xemBotLuc=0;P={}');await r.e('xemViecBot()');r.e('P=null');const xong=async()=>{r.e('xemBotLuc=0');await r.e('xemViecBot()');for(let i=0;i<300&&r.e('P');i++)await new Promise(k=>setTimeout(k,3))};
  await xong();assert.match(r.doc.join(' '),/chờ duyệt/);const n=r.doc.length;await xong();assert.equal(r.doc.length,n);
  s.viec=[{ma:7,tt:'xong',noi:'Bot Tìm làm xong rồi.'},{ma:8,tt:'mat',noi:''}];await xong();assert.equal(r.doc.at(-1),'Bot Tìm làm xong rồi.');assert.deepEqual(r.lay("LAY('chatbox-viec-bot',[])"),[])},{'chatbox-viec-bot':[{ma:7},{ma:8}]});
voi('món đã có trong danh sách thì nói là có rồi',async r=>{const f=a=>r.e(`(async()=>{const a=${JSON.stringify(a)},k=await chay({},'danh_sach',a);return CU.danh_sach.dap(a,k)})()`);
  assert.equal(await f({lenh:'them',ten:'mua sắm',muc:['sữa']}),'Sữa có trong danh sách mua sắm rồi.');assert.equal(await f({lenh:'them',ten:'mua sắm',muc:['sữa','trứng']}),'Đã thêm trứng vào danh sách mua sắm. Sữa có trong danh sách mua sắm rồi.')},{'chatbox-dsach':{'mua sắm':['sữa']}});
voi('đang chờ nghe mà bot xong thì đọc ngay rồi nghe tiếp; đang có người nói hay chờ đồng ý thì không chen',async(r,s)=>{s.viec=[{ma:7,tt:'xong',noi:'Bot Tìm làm xong rồi.'}];
  r.e("window.__mic=0;window.SpeechRecognition=class{start(){window.__mic++} abort(){setTimeout(()=>this.onend(),1)}}");r.batDau();r.e('P.loiNghe=0;P.trong=2;nghe(P)');
  r.e('P.tai.coTieng=true');await r.e('xemViecBot()');assert.equal(r.doc.length,0);r.e('P.tai.coTieng=false;P.choXN={};xemBotLuc=0');await r.e('xemViecBot()');assert.equal(r.doc.length,0);
  r.e('P.choXN=null;xemBotLuc=0');await r.e('xemViecBot()');for(let i=0;i<300&&r.e('window.__mic')<2;i++)await new Promise(k=>setTimeout(k,3));assert.deepEqual(r.doc,['Bot Tìm làm xong rồi.']);assert.equal(r.e('window.__mic'),2);assert.ok(r.e('!!P'));assert.deepEqual(r.lay("LAY('chatbox-viec-bot',[])"),[])},{'chatbox-viec-bot':[{ma:7}]});
