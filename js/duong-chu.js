// Đường tiết kiệm: Chrome nghe, các bộ não AI trả lời bằng chữ, máy đọc.
'use strict';
const HET_LUOT='Hết lượt miễn phí hôm nay. Google cấp lại vào khoảng 14 đến 15 giờ chiều.';
function batDauChu(){
  if(!(window.SpeechRecognition||window.webkitSpeechRecognition||coNgheNha()))return dung('Trình duyệt này không tự nghe được. '+(C.khoa?HET_LUOT:''));
  const p=P={chu:true,san:true,nguon:new Set(),lich:[],trong:0,loiNghe:0,cu:Date.now(),phu:'',xongLuot:true,
    ws:{readyState:1,close(){},send(t){const v=JSON.parse(t).realtimeInput.video;if(v)p.hinh=v}}};
  if(!AM)AM=new AudioContext();AM.resume();giuSang();nhacNho(true);ghi('đường tiết kiệm');
  if(typeof coNgheNha==='function'&&coNgheNha((VAI[C.vai]||{}).ma)){
    try{p.vao=new AudioContext({sampleRate:16000});p.vao.resume()}catch(e){}
    trangThai('noi_mang');nghe(p);return;
  }
  trangThai('noi_mang');setTimeout(()=>nghe(p),300);
}
function nghe(p){
  if(P!==p||p.tai)return;
  const ma=(VAI[C.vai]||{}).ma;
  if(typeof coNgheNha==='function'&&coNgheNha(ma))return ngheNha(p,()=>ngheChrome(p));
  return ngheChrome(p);
}
function ngheChrome(p){
  if(P!==p||p.tai)return;
  const K=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!K)return dung('Trình duyệt này không tự nghe được.');
  const t=p.tai=new K();let cau='',khac=[];
  t.lang=(VAI[C.vai]||{}).ma||'vi-VN';t.interimResults=true;t.maxAlternatives=3;
  t.onresult=e=>{t.coTieng=true;moMic();let x='';for(const q of e.results){x+=q[0].transcript;if(q.isFinal){cau=x;khac=e.results.length===1?[...q].slice(1).map(y=>String(y.transcript||'').trim()):[]}}if(x.trim())noi('“'+x.trim().slice(-180)+'”')};
  t.onerror=e=>{
    if(e.error==='not-allowed'||e.error==='service-not-allowed'){p.tai=null;dung('Chưa được phép dùng micro. Hãy cho phép trong cài đặt trang của Chrome.');return}
    if(e.error!=='no-speech'&&e.error!=='aborted'){ghi('nghe lỗi: '+e.error);p.loiNghe++}
  };
  t.onend=()=>{
    if(P!==p||p.tai!==t)return;p.tai=null;cau=cau.trim();
    if(cau){p.trong=0;p.loiNghe=0;traLoi(p,cau,khac);return}
    if(p.loiNghe>3)return dung(navigator.onLine?'Máy không nghe được lúc này. Chạm để thử lại.':'Máy đang mất mạng Wi-Fi.');
    if(docBotGiuaChung(p))return;
    dem('nghe_trong');if(++p.trong>=3)return dung('','im lặng lâu');  // mỗi lượt nghe Chrome kêu một tiếng, nên không nghe mãi
    setTimeout(()=>nghe(p),300);
  };
  // Chrome mất cỡ một giây mới mở micro: chỉ báo đang nghe khi micro mở thật, kẻo người dùng nói sớm bị mất chữ đầu
  const moMic=()=>{if(P===p&&p.tai===t&&document.body.dataset.s!=='nghe'){trangThai('nghe');noi('Nói đi, '+C.ten+' đang nghe…')}};
  const t0=Date.now();t.onaudiostart=()=>{dem('mo_mic',Date.now()-t0);moMic()};t.onspeechstart=()=>{t.coTieng=true;moMic()};trangThai('noi_mang');noi('Đợi chút…');
  try{t.start()}catch(e){p.tai=null;p.loiNghe++;if(p.loiNghe>3)dung('Máy không nghe được lúc này. Chạm để thử lại.');else setTimeout(()=>nghe(p),600)}
}
// Lịch trò chuyện giữ theo dạng Gemini. Câu của hãng khác có thêm goc: tin nhắn gốc, chỉ gửi lại cho đúng hãng và mẫu đó.
// Lỗi ném ra: loai 'het' = hết lượt, 'hong' = khóa hay cài đặt sai, 'tam' = lỗi tạm thời
async function goiGemini(p){
  let ky;const contents=p.lich.map(({goc,role,parts})=>(ky=true,{role,parts:!goc?parts:parts.map(x=>{
    if(!x.functionCall)return x;const{id,name,args}=x.functionCall,o={functionCall:{id,name,args}};
    if(ky){o.thoughtSignature='skip_thought_signature_validator';ky=false}return o})}));   // câu gọi công cụ của hãng khác không có chữ ký của Gemini
  const than=JSON.stringify({systemInstruction:{parts:[{text:huongDan()+khongMang()}]},
    contents,tools:[{functionDeclarations:CONG_CU.map(({behavior,...f})=>f)}]});
  let het=0;
  for(const m of MAU_CHU){
    if(HET[m]>Date.now()){het++;continue}
    const c=new AbortController(),h=setTimeout(()=>c.abort(),9000);
    try{
      const q=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+m+':generateContent',{method:'POST',signal:c.signal,headers:{'Content-Type':'application/json','x-goog-api-key':C.khoa},body:than});
      const j=await q.json();
      if(q.ok){const n=j.candidates&&j.candidates[0]&&j.candidates[0].content;if(n&&n.parts&&n.parts.length)return{role:'model',parts:n.parts};ghi(m+' trả lời trống');continue}
      const l=JSON.stringify(j.error||{});ghi(m+' lỗi '+q.status+' '+((j.error||{}).message||'').slice(0,90));
      if(q.status===429){het++;danhHet(m,/PerDay|per day/i.test(l)?3600000:60000)}
      else if(q.status===402)throw{loai:'hong',bao:'Khóa trả phí này đang hết tiền trả trước. Đổi lại khóa miễn phí trong Cài đặt.'};
      else if(q.status===401||q.status===403||/API_KEY_INVALID/.test(l))throw{loai:'hong',bao:'Khóa API không đúng hoặc chưa được phép. Mở Cài đặt để nhập lại.'};
    }catch(e){if(e.loai)throw e;ghi(m+(e.name==='AbortError'?' quá chậm':' mất mạng'))}
    finally{clearTimeout(h)}
  }
  throw{loai:het===MAU_CHU.length?'het':'tam'};
}
const kieuThuong=o=>Array.isArray(o)?o.map(kieuThuong):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,k==='type'&&typeof v==='string'?v.toLowerCase():kieuThuong(v)])):o;
const cauCuoi=l=>{for(let i=l.length-1;i>=0;i--)if(l[i].role==='user'&&l[i].parts.some(x=>x.text))return i;return 0};
const canHinh=l=>l.slice(cauCuoi(l)).some(c=>c.parts.some(x=>x.inlineData));
function sangOpenAI(n,lich,he){
  const o=[{role:'system',content:he}],k=khoaNao(n),luot=cauCuoi(lich);let so=0,cho=[],anhCuoi=-1;
  lich.forEach((c,i)=>{if(c.parts.some(x=>x.inlineData))anhCuoi=i});          // chỉ gửi hình mới nhất
  lich.forEach((c,i)=>{
    const chu=c.parts.filter(x=>x.text&&!x.thought).map(x=>x.text).join('');
    if(c.role==='model'){
      const g=c.goc&&c.goc.k===k?c.goc.msg:null,ds=c.parts.filter(x=>x.functionCall).map(x=>x.functionCall);
      const goi=g&&g.tool_calls||ds.map(f=>({id:'goi'+String(++so).padStart(6,'0'),type:'function',function:{name:f.name,arguments:JSON.stringify(f.args||{})}}));
      cho=goi.map(x=>x.id);
      o.push(g||{role:'assistant',content:chu||(ds.length?null:'…'),...(ds.length?{tool_calls:goi}:{})});return;
    }
    const kq=c.parts.filter(x=>x.functionResponse);
    kq.forEach((x,j)=>o.push({role:'tool',tool_call_id:cho[j],content:JSON.stringify(x.functionResponse.response)}));
    const anh=c.parts.filter(x=>x.inlineData).map(x=>x.inlineData);
    if(anh.length&&i===anhCuoi&&n.hinh)o.push({role:'user',content:[{type:'text',text:chu||'Hình mới nhất từ camera:'},...anh.map(a=>({type:'image_url',image_url:{url:'data:'+a.mimeType+';base64,'+a.data}}))]});
    else if(anh.length&&i>=luot&&!n.hinh)o.push({role:'user',content:(chu?chu+'\n':'')+'(Có hình từ camera nhưng bạn không xem được hình. Hãy nói thật là chưa nhìn được.)'});
    else if(chu)o.push({role:'user',content:chu});
  });
  return o;
}
const chuCua=c=>typeof c==='string'?c:Array.isArray(c)?c.filter(x=>x&&x.type==='text').map(x=>x.text||'').join(''):'';
const boNghi=t=>t.replace(/<think>[\s\S]*?(<\/think>\s*|$)/gi,'');      // vài mẫu để lẫn phần suy nghĩ vào câu trả lời
function gopManh(g,d){                              // ghép các mảnh trả lời được gửi dần
  g.content+=chuCua(d.content);
  if(d.reasoning_content)g.reasoning_content=(g.reasoning_content||'')+d.reasoning_content;
  if(d.reasoning_details)g.reasoning_details=(g.reasoning_details||[]).concat(d.reasoning_details);
  for(const t of d.tool_calls||[]){
    let x=t.index!=null?g.goi.find(y=>y.i===t.index):t.id?g.goi.find(y=>y.t.id===t.id):g.goi[g.goi.length-1];
    if(!x)g.goi.push(x={i:t.index,t:{id:'',type:'function',function:{name:'',arguments:''}}});
    const{index,id,type,function:f={},...them}=t;Object.assign(x.t,them);if(id)x.t.id=id;
    if(f.name&&!x.t.function.name)x.t.function.name=f.name;
    if(f.arguments)x.t.function.arguments+=typeof f.arguments==='string'?f.arguments:JSON.stringify(f.arguments);
  }
}
async function goiOpenAI(n,lich,he,d){              // d: bộ đọc, để nói ngay khi có câu đầu
  const c=new AbortController(),g={content:'',goi:[]};let h;const hen=ms=>{clearTimeout(h);h=setTimeout(()=>c.abort(),ms)};
  if(d)d.huy=()=>c.abort();
  hen(20000);
  try{
    const q=await fetch(n.dc+'/chat/completions',{method:'POST',signal:c.signal,referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json',...(n.khoa?{Authorization:'Bearer '+n.khoa}:{})},
      body:JSON.stringify({model:n.mau,stream:true,messages:sangOpenAI(n,lich,he),tools:CONG_CU.map(f=>({type:'function',function:{name:f.name,description:f.description,parameters:f.parameters?kieuThuong(f.parameters):{type:'object',properties:{}}}}))})});
    if(!q.ok){
      const t=await q.text();let l=t;try{const j=JSON.parse(t),e=j.error||j;l=(e.code?e.code+' ':'')+(e.message||(typeof e==='string'?e:t))}catch(e){}
      const chiTiet=q.status+' '+String(l).slice(0,140);
      if(q.status===402||/insufficient_quota|insufficient balance/i.test(l))throw{loai:'hong',bao:n.ten+' đang hết tiền trong tài khoản API.',chiTiet};
      if(q.status===429)throw{loai:'het',ms:/per.?day|daily|\b[RT]PD\b/i.test(l)?3600000:60000,chiTiet};
      if(q.status===401||q.status===403)throw{loai:'hong',bao:'Khóa '+n.ten+' không đúng hoặc chưa được phép. Mở Cài đặt để sửa.',chiTiet};
      if(q.status===404)throw{loai:'hong',bao:n.ten+' không có mẫu '+n.mau+'. Mở Cài đặt để chọn lại.',chiTiet};
      throw{loai:'tam',chiTiet};
    }
    const nhan=j=>{if(j.error)throw{loai:'tam',chiTiet:String(j.error.message||'lỗi giữa chừng').slice(0,140)};
      const x=j.choices&&j.choices[0];if(x)gopManh(g,x.delta||x.message||{});if(d&&!d.tat)d.cap(boNghi(g.content))};
    if(!/event-stream/.test(q.headers.get('content-type')||''))nhan(await q.json());
    else{
      const r=q.body.getReader(),gm=new TextDecoder();let con='';
      const dong=l=>{l=l.trim();if(!l.startsWith('data:'))return;l=l.slice(5).trim();if(l&&l!=='[DONE]')nhan(JSON.parse(l))};
      for(;;){const{done,value}=await r.read();if(done)break;hen(15000);con+=gm.decode(value,{stream:true});const ds=con.split('\n');con=ds.pop();ds.forEach(dong)}
      dong(con);
    }
  }catch(e){
    if(!(d&&(d.gui||d.tat)))throw e.loai?e:{loai:'tam',chiTiet:e.name==='AbortError'?'quá chậm':e.name==='SyntaxError'?'trả lời sai định dạng':'mất mạng'};
    if(!d.tat)ghi(n.ten+' đứt giữa câu');g.goi=[];   // đã nói một phần rồi: giữ phần đó, không hỏi hãng khác để khỏi nói lặp
  }finally{clearTimeout(h);if(d)d.huy=null}
  const chu=boNghi(g.content),parts=chu.trim()?[{text:chu}]:[],goi=[];
  g.goi.forEach(({t},i)=>{
    let a,hong=false;try{a=JSON.parse(t.function.arguments||'{}')}catch(e){hong=true}
    if(a===null)a={};if(typeof a!=='object'||Array.isArray(a)){a={};hong=true}
    if(!t.id)t.id='goi'+String(100000+i);if(hong)t.function.arguments='{}';else t.function.arguments=t.function.arguments||'{}';
    goi.push(t);parts.push({functionCall:{id:t.id,name:t.function.name,args:a,...(hong?{hong}:{})}});
  });
  if(!parts.length){if(d&&d.tat)parts.push({text:'…'});else throw{loai:'tam',chiTiet:'trả lời trống'}}
  return{role:'model',parts,goc:{k:khoaNao(n),msg:{role:'assistant',content:chu||(goi.length?null:'…'),
    ...(goi.length?{tool_calls:goi,...(g.reasoning_content?{reasoning_content:g.reasoning_content}:{}),...(g.reasoning_details?{reasoning_details:g.reasoning_details}:{})}:{})}}};
}
async function goiChu(p,d){                         // hỏi lần lượt từng bộ não cho tới khi có câu trả lời
  const hong=p.hong||(p.hong={}),tam=p.tam||(p.tam={}),hinh=canHinh(p.lich);
  const ds=naoDung().map((n,i)=>{const k=khoaNao(n);return{n,k,i,x:(tam[k]>Date.now()?2:0)+(hinh&&n.loai!=='gemini'&&!n.hinh?1:0)}}).sort((a,b)=>a.x-b.x||a.i-b.i);   // vừa lỗi hoặc không xem được hình thì xếp sau
  let bao='',het=0,coTam=false;
  for(const{n,k}of ds){
    if(hong[k]){bao=bao||hong[k];continue}
    if(HET[k]>Date.now()){het++;continue}
    try{
      const kq=n.loai==='gemini'?await goiGemini(p):await goiOpenAI(n,p.lich,huongDan()+khongMang(),d);
      delete tam[k];if(p.nao!==k){p.nao=k;ghi('trả lời bằng '+n.ten)}return kq;
    }catch(e){
      if(P!==p||!e.loai)throw e;
      if(e.chiTiet)ghi(n.ten+' lỗi: '+e.chiTiet);
      if(e.loai==='hong'){hong[k]=e.bao;bao=bao||e.bao}
      else if(e.loai==='het'){het++;if(e.ms)danhHet(k,e.ms)}
      else{coTam=true;tam[k]=Date.now()+60000}
    }
  }
  throw{dung:coTam?'':bao||(het?(ds.length===1&&ds[0].k==='gemini'?HET_LUOT:'Các bộ não AI đều đang hết lượt. Chờ một lát rồi thử lại.'):'')};
}
async function loiTat(p,cau){                         // vài lệnh siêu quen trả lời ngay, không tốn lượt gọi AI
  if(p.choXN||(VAI[C.vai]||{}).ma)return'';
  const x=cauTron(cau);
  if(/^(?:(?:bây giờ|hiện tại) )?mấy giờ(?: rồi)?(?: em| ơi| vậy| thế| nhỉ| nhé| ạ)*$/u.test(x)){const d=new Date(),m=d.getMinutes();return`Bây giờ là ${d.getHours()} giờ${m?' '+m:''}.`}
  if(/^(?:hôm nay (?:là )?)?(?:ngày )?(?:mấy|bao nhiêu)(?: âm lịch)?(?: rồi)?(?: em| ơi| vậy| thế| nhỉ| nhé| ạ)*$/u.test(x)||/^(?:hôm nay )?mùng mấy(?: âm)?(?: rồi)?(?: em| ơi| vậy| thế| nhỉ| nhé| ạ)*$/u.test(x)){const d=new Date(),a=amLich(d);return`Hôm nay là ${d.toLocaleDateString('vi-VN',{weekday:'long'})}, ngày ${d.getDate()} tháng ${d.getMonth()+1}${a?', tức '+amNoi(a)+' âm lịch':''}.`}
  if(/^(?:dừng|tắt|ngừng) nhạc(?: đi| nhé| lại| giúp| em| ạ)*$/u.test(x)){const k=await dungLoa(p,{lenh:'tam_dung'});return k.loi?'':'Dừng nhạc rồi nhé.'}
  if(/^(?:vặn )?nhỏ nhạc(?: lại| đi| xuống| một chút| chút| nhé| em| ạ)*$/u.test(x)){const k=await dungLoa(p,{lenh:'am_luong',thay_doi:-15});return k.loi?'':`Âm lượng ${k.am_luong} phần trăm.`}
  if(/^(?:vặn )?(?:to|lớn) nhạc(?: lên| đi| một chút| chút| nhé| em| ạ)*$/u.test(x)){const k=await dungLoa(p,{lenh:'am_luong',thay_doi:15});return k.loi?'':`Âm lượng ${k.am_luong} phần trăm.`}
  return''}
async function traLoi(p,cau,khac=[]){              // khac: các cách nghe khác của máy, chỉ để AI đoán; lời đồng ý chỉ xét câu chính
  khac=[...new Set(khac)].filter(x=>x&&cauTron(x)!==cauTron(cau)).slice(0,2);if(khac.length)dem('nghe_khac');
  const moc=p.lich.length,anh=()=>CAM&&p.hinh?[{inlineData:p.hinh}]:[],d=p.doc=taoDoc(p);
  const catLich=()=>{while(p.lich.length>24||(p.lich.length&&!(p.lich[0].role==='user'&&p.lich[0].parts[0].text)))p.lich.shift()};
  robotVua(p);keLai(p,'Người dùng',cau);p.t0=Date.now();trangThai('nghi');ngheSai(cau);p.lich.push({role:'user',parts:[{text:cau+(khac.length?'\n(Máy còn đoán là: '+khac.join('; ')+')':'')},...anh()]});
  try{
    const y=await traLoiDongY(p,cau)||await loiTat(p,cau);if(P!==p)return;if(y){p.lich.push({role:'model',parts:[{text:y}]});catLich();d.cap(y,true);return d.het()}
    for(let i=0;i<5;i++){
      if(d.tat){p.lich.push({role:'model',parts:[{text:'…'}]});return catLich()}   // người dùng đã chạm để ngừng
      d.gui=0;const n=await goiChu(p,d);if(P!==p)return;
      const x=n.parts.filter(q=>q.text&&!q.thought).map(q=>q.text).join('');
      if(d.tat){p.lich.push({role:'model',parts:[{text:x||'…'}]});return catLich()}
      const ds=n.parts.filter(x=>x.functionCall).map(x=>x.functionCall);
      if(!ds.length){p.lich.push(n);catLich();d.cap(x.trim()?x:'Mình chưa nghĩ ra câu trả lời.',true);return d.het()}
      if(d.gui)d.cap(x,true);
      if(n.goc&&x.trim()&&ds.every(f=>f.name==='ket_thuc')){ghi('ket_thuc');p.lich.push(n);p.ketThuc=true;d.cap(x,true);return d.het()}   // đã chào rồi, không hỏi thêm
      if(!i&&ds.some(f=>CU[f.name]&&CU[f.name].lau))d.phat(`Để ${C.xung} tra thử nhé.`);
      const kq=await Promise.all(ds.map(async f=>{const a=f.args||{};let k;
        if(f.hong)k={loi:'Tham số không phải JSON hợp lệ, hãy gọi lại'};
        else if(f.name==='doi_nhan_vat'&&VAI[a.nhan_vat]){C.vai=a.nhan_vat;CAT('chatbox',C);k={ket_qua:'Đã đổi. Chào một câu ngắn đúng vai mới.'}}
        else if(f.name==='ket_thuc'){p.ketThuc=true;k={ket_qua:'Hãy chào tạm biệt một câu ngắn.'}}
        else try{k=await chay(p,f.name,a)}catch(e){k={loi:'Không lấy được dữ liệu lúc này'}}
        ghi(f.name+(k.loi?' lỗi: '+k.loi:''));return{functionResponse:{...(f.id?{id:f.id}:{}),name:f.name,response:k}}}));
      if(P!==p)return;
      if(d.tat){p.choXN=null;return}                 // đã chạm để thôi trong lúc công cụ chạy, có thể đang nói câu khác rồi
      p.lich.push(n);const xn=hoiDongY(p)||(i?'':xacNhan(cau,ds,kq));
      if(xn){p.lich.push({role:'user',parts:kq},{role:'model',parts:[{text:xn}]});catLich();d.gui=0;d.cap(xn,true);return d.het()}
      p.lich.push({role:'user',parts:[...kq,...(ds.some(f=>f.name==='mo_camera')?anh():[])]});
    }
    d.phat('Việc này hơi rối, bạn nói lại giúp nhé.');d.het();
  }catch(e){
    if(P!==p)return;p.lich.length=Math.min(p.lich.length,moc);
    if(e.dung)dung(e.dung);else{if(!e.dung&&e.dung!=='')ghi('lỗi: '+(e.message||e));d.phat('Mạng đang chậm, '+C.goi+' nói lại giúp '+C.xung+' nhé.');d.het()}
  }
}
function taoDoc(p){                                 // đọc dần từng câu; het() là không còn gì thêm
  const mieng=$('mieng');let cho=0,con=0,dong=false,xong=false,bat=false,hangNha=Promise.resolve(),qNha=[],dangBom=false;
  const ket=()=>{if(xong)return;xong=true;clearTimeout(p.henDoc);clearInterval(p.nhip);mieng.style.transform='';p.nguon.delete(d);
    if(P!==p)return;p.boQua=false;hetCau(p);if(P===p)setTimeout(()=>nghe(p),250)};
  const canh=()=>{clearTimeout(p.henDoc);if(cho)p.henDoc=setTimeout(()=>{ghi('đọc quá lâu');d.stop()},8000+con*130)};
  const noiChrome=(x,lang,qua)=>{const u=new SpeechSynthesisUtterance(x);u.lang=lang;
    u.onstart=()=>{if(p.t0){dem('tra_loi',Date.now()-p.t0);p.t0=0}if(P===p&&!xong){noi(x);netMat(x);lacGat(dongTac(x))}};
    u.onerror=e=>{if(e.error==='not-allowed')p.biChan=true;if(e.error==='canceled'||e.error==='interrupted'){if(!xong)d.stop();return}ghi('đọc lỗi: '+e.error);qua()};
    u.onend=qua;speechSynthesis.speak(u)};
  const bomNha=()=>{                                // nạp trước tối đa 1 câu kế tiếp trong lúc câu hiện tại đang phát
    if(xong||d.tat||P!==p)return;
    if(dangBom){if(qNha.length&&!qNha[0].san&&dungGiongNha())qNha[0].san=taiCauNha(p,d,qNha[0].x,qNha[0].lang,qNha[0].cx);return}
    if(!qNha.length)return;
    dangBom=true;const muc=qNha.shift();
    if(!muc.san&&dungGiongNha())muc.san=taiCauNha(p,d,muc.x,muc.lang,muc.cx);
    if(qNha.length&&!qNha[0].san&&dungGiongNha())qNha[0].san=taiCauNha(p,d,qNha[0].x,qNha[0].lang,qNha[0].cx);
    hangNha=hangNha.then(async()=>{
      try{
        if(xong||d.tat||P!==p)return muc.qua();
        if(!dungGiongNha()){muc.san=null;return noiChrome(muc.x,muc.lang,muc.qua)}
        const ok=await phatCauNha(p,d,muc.x,muc.lang,()=>{if(p.t0){dem('tra_loi',Date.now()-p.t0);p.t0=0}if(P===p&&!xong){noi(muc.x);netMat(muc.x);lacGat(dongTac(muc.x))}},muc.cx,muc.san);
        if(ok||xong||d.tat||P!==p||p.biChan)muc.qua();else noiChrome(muc.x,muc.lang,muc.qua);
      }finally{dangBom=false;bomNha()}
    });
  };
  const d={gui:0,tat:false,huy:null,huyDs:[],nguonNha:new Set(),
    stop(){d.tat=true;qNha=[];if(d.huy)d.huy();for(const h of d.huyDs)h();d.huyDs=[];for(const q of d.nguonNha){q.onended=null;try{q.stop()}catch(e){}}d.nguonNha.clear();speechSynthesis.cancel();ket()},
    het(){dong=true;if(!cho)ket()},
    cap(t,cuoi){                                    // t: toàn bộ câu trả lời tới lúc này; chỉ đọc phần mới đã trọn câu
      let m=t.slice(d.gui);if(!cuoi){const k=/^[\s\S]*[.!?…\n]["”)]*\s/.exec(m);if(!k)return;m=k[0]}
      d.gui+=m.length;d.phat(m)},
    phat(t){
      if(xong||d.tat||P!==p)return;
      t=t.replace(/[*_#`>|~]+/g,'').replace(/\p{Extended_Pictographic}|\uFE0F/gu,'').replace(/\s+/g,' ').trim();
      const ma=(VAI[C.vai]||{}).ma,cac=(t.match(/(?:[^.!?…]|\.(?=\d))+[.!?…]*["”)]*/g)||[t]).map(x=>x.trim()).filter(x=>/[\p{L}\p{N}]/u.test(x));
      if(!cac.length)return;
      if(!bat){bat=true;p.nguon.add(d);trangThai('noi');speechSynthesis.cancel();
        p.nhip=setInterval(()=>{mieng.style.transform=cho?'scaleY('+(.2+Math.random()*.7).toFixed(2)+')':''},120)}
      if(!cho){noi(t.slice(0,220));netMat(t)}
      p.phu=t;
      let coNha=false;
      for(const x of cac){let roi=false;cho++;con+=x.length;
        const lang=ma&&!/[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i.test(x)?ma:'vi-VN';
        const qua=()=>{if(roi||xong)return;roi=true;cho--;con-=x.length;canh();if(!cho&&dong)ket()};
        if(typeof dungGiongNha==='function'&&dungGiongNha()){
          const cx=typeof camXuc==='function'?camXuc(x):'';
          qNha.push({x,lang,cx,qua,san:null});coNha=true;
        }else noiChrome(x,lang,qua)}
      if(coNha)bomNha();
      canh();
    }};
  return d;
}
