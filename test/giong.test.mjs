// Giọng đọc và nghe tiếng Việt qua dịch vụ vina-tts trên homelab, rơi về Chrome khi lỗi.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mo, json} from './khung.mjs';

const N={id:'n',loai:'openai',ten:'Nhà',dc:'https://nha.example/v1',khoa:'khoa-thu-123456',mau:'m',nhac:true};
const L=(t={})=>({chatbox:{khoa:'',duong:'tietkiem',tinBat:false,giongNha:'truc-ly',ngheNha:true,...t},'chatbox-nao':[N]});

function taoWav(pcm){
  const b=new Uint8Array(44+pcm.length),v=new DataView(b.buffer),w=(o,s)=>{for(let i=0;i<s.length;i++)b[o+i]=s.charCodeAt(i)};
  w(0,'RIFF');v.setUint32(4,36+pcm.length,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);
  v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,48000,true);v.setUint32(28,96000,true);
  v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,pcm.length,true);
  b.set(pcm,44);return b;
}

function ganAudioGia(r){
  const daPhat=[];
  r.g.AudioContext=class{
    constructor(){this.state='running';this.currentTime=0;this.destination={};this.daChon=[]}
    async resume(){this.state='running'}
    createBuffer(ch,len,sr){const d=new Float32Array(len);return{numberOfChannels:ch,length:len,sampleRate:sr,duration:len/sr,getChannelData:()=>d}}
    createBufferSource(){
      const src={buffer:null,onended:null,connect(){},stop(){this.stopped=true},start(){daPhat.push(src);setTimeout(()=>{if(!src.stopped&&src.onended)src.onended()},2)}};
      return src;
    }
  };
  return daPhat;
}

test('kiemGiong: nhận danh sách giọng, ngôn ngữ; cổng cũ 404 thì tắt êm',async()=>{
  const r=mo({luu:L(),traLoi:()=>json({})});
  try{
    r.g.fetch=async u=>u.endsWith('/giong')?json({bat:true,giong:[{id:'truc-ly',ten:'Trúc Ly'},{id:'mai-anh',ten:'Mai Anh'}],nghe:['vi']}):json({});
    await r.e('kiemGiong(true)');
    assert.equal(r.e('dungGiongNha()'),true);
    assert.equal(r.e('coNgheNha("vi-VN")'),true);
    assert.equal(r.e('coNgheNha("en-US")'),false);
    r.e('veGiong()');
    assert.equal(r.els.giongNha.con.length,3);
    r.g.fetch=async()=>json({},404);
    await r.e('kiemGiong(true)');
    assert.equal(r.e('dungGiongNha()'),false);
    assert.equal(r.e('coNgheNha("vi-VN")'),false);
  }finally{r.dong()}
});

test('TTS nhà: stream WAV phát qua AudioContext; lỗi thì rơi về speechSynthesis',async()=>{
  const r=mo({luu:L(),traLoi:()=>json({})});
  try{
    const daPhat=ganAudioGia(r);
    const wav=taoWav(new Uint8Array(200));
    r.e('GIONG_NHA.doc=true;GIONG_NHA.loiDoc=0;GIONG_NHA.giong=[{id:"truc-ly",ten:"Trúc Ly"}]');
    r.g.fetch=async(u,o)=>{
      if(u.endsWith('/giong/noi')){
        const body=JSON.parse(o.body);
        assert.equal(body.giong,'truc-ly');assert.equal(body.tieng,'vi');
        return new Response(wav,{status:200,headers:{'content-type':'audio/wav'}});
      }
      return json({});
    };
    r.batDau();
    r.e('const d=P.doc=taoDoc(P);d.phat("Xin chào bạn.");d.het()');
    for(let i=0;i<200&&r.e('P&&P.nguon.size');i++)await new Promise(x=>setTimeout(x,3));
    assert.ok(daPhat.length>=1);
    assert.equal(r.doc.length,0);
    // Khi cổng lỗi 502 thì đặt cooldown và rơi ngay về speechSynthesis
    r.e('GIONG_NHA.doc=true;GIONG_NHA.loiDoc=0');
    r.g.fetch=async()=>json({error:{message:'lỗi'}},502);
    r.e('const d2=P.doc=taoDoc(P);d2.phat("Câu dự phòng.");d2.het()');
    for(let i=0;i<200&&r.e('P&&P.nguon.size');i++)await new Promise(x=>setTimeout(x,3));
    assert.deepEqual(r.doc,['Câu dự phòng.']);
    assert.ok(r.e('GIONG_NHA.loiDoc>Date.now()'));
  }finally{r.dong()}
});

test('STT nhà: ghi âm WAV gửi /giong/nghe rồi traLoi; lỗi thì rơi về Chrome',async()=>{
  const r=mo({luu:L(),traLoi:()=>json({choices:[{message:{content:'Dạ em nghe rồi.'}}]})});
  try{
    let onMsg=null,roiCalled=false,daGui=null;
    r.g.AudioContext=class{
      constructor(){this.state='running';this.audioWorklet={addModule:async()=>{}}}
      async resume(){this.state='running'}
      createMediaStreamSource(){return{connect(){}}}
    };
    r.g.AudioWorkletNode=class{
      constructor(){this.port={set onmessage(f){onMsg=f},get onmessage(){return onMsg}}}
    };
    r.g.URL={createObjectURL:()=>'blob:x',revokeObjectURL(){}};
    r.g.navigator={onLine:true,mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})}};
    const goiCu=r.g.fetch;
    r.g.fetch=async(u,o)=>{
      if(u.includes('/giong/nghe')){daGui={u,type:o.headers['Content-Type'],size:o.body.byteLength};return json({cau:'Bảo Osin viết lời chúc',tieng:'vi'})}
      return goiCu(u,o);
    };
    r.e('GIONG_NHA.nghe=["vi"];GIONG_NHA.loiNghe=0');
    r.batDau();
    r.e('ngheNha(P,()=>{})');
    for(let i=0;i<50&&!onMsg;i++)await new Promise(x=>setTimeout(x,2));
    assert.ok(onMsg);
    const im=new Int16Array(1600).buffer;
    const noi=new Int16Array(1600).fill(5000).buffer;
    for(let i=0;i<6;i++)onMsg({data:im});    // bỏ 300ms đầu + hiệu chỉnh nền
    for(let i=0;i<5;i++)onMsg({data:noi});   // đang nói (>=3 khung liên tiếp)
    for(let i=0;i<11;i++)onMsg({data:im});   // ngưng nói -> chốt câu
    for(let i=0;i<200&&!daGui;i++)await new Promise(x=>setTimeout(x,3));
    assert.ok(daGui);
    assert.match(daGui.u,/\/giong\/nghe\?tieng=vi$/);
    assert.equal(daGui.type,'audio/wav');
    assert.ok(daGui.size>44);
    for(let i=0;i<200&&!r.goi.some(q=>q.url.endsWith('/chat/completions'));i++)await new Promise(x=>setTimeout(x,3));
    const userMsg=r.goi.find(q=>q.url.endsWith('/chat/completions')).body.messages.find(m=>m.role==='user').content;
    assert.equal(userMsg,'Bảo Osin viết lời chúc');
    // Lỗi 503 -> gọi hàm rơi về Chrome
    onMsg=null;
    r.g.fetch=async()=>json({},503);
    r.e('P.tai=null;window.__roi=false;ngheNha(P,()=>{window.__roi=true})');
    for(let i=0;i<50&&!onMsg;i++)await new Promise(x=>setTimeout(x,2));
    assert.ok(onMsg);
    for(let i=0;i<6;i++)onMsg({data:im});
    for(let i=0;i<5;i++)onMsg({data:noi});
    for(let i=0;i<11;i++)onMsg({data:im});
    for(let i=0;i<200&&!r.e('window.__roi');i++)await new Promise(x=>setTimeout(x,3));
    roiCalled=r.e('window.__roi');
    assert.equal(roiCalled,true);
    assert.ok(r.e('GIONG_NHA.loiNghe>Date.now()'));
  }finally{r.dong()}
});

test('sao lưu giữ giongNha và ngheNha',()=>{
  const r=mo({luu:L({giongNha:'mai-anh',ngheNha:false}),traLoi:()=>json({})});
  try{
    const s=r.lay('taoSaoLuu(false)');
    assert.equal(s.cai_dat.giongNha,'mai-anh');
    assert.equal(s.cai_dat.ngheNha,false);
    r.e('C.giongNha="truc-ly";C.ngheNha=true');
    r.e(`nhapSaoLuu(${JSON.stringify(s)})`);
    assert.equal(r.e('C.giongNha'),'mai-anh');
    assert.equal(r.e('C.ngheNha'),false);
  }finally{r.dong()}
});

test('taoWav ghi đúng sampleRate 48000 khi AudioContext không chịu 16000',()=>{
  const r=mo({luu:L(),traLoi:()=>json({})});
  try{
    const w=r.e('taoWav(new Uint8Array(400),48000)');
    const dv=new DataView(w.buffer,w.byteOffset,44);
    assert.equal(dv.getUint32(24,true),48000);
    assert.equal(dv.getUint32(28,true),96000);
  }finally{r.dong()}
});

test('STT nhà: không có khung âm thanh từ AudioWorklet thì tự rơi về Chrome',async()=>{
  const r=mo({luu:L(),traLoi:()=>json({})});
  try{
    r.g.AudioContext=class{
      constructor(){this.state='running';this.sampleRate=48000;this.audioWorklet={addModule:async()=>{}}}
      async resume(){this.state='running'}
      createMediaStreamSource(){return{connect(){}}}
    };
    r.g.AudioWorkletNode=class{constructor(){this.port={onmessage:null}}};
    r.g.URL={createObjectURL:()=>'blob:x',revokeObjectURL(){}};
    r.g.navigator={onLine:true,mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})}};
    r.e('GIONG_NHA.nghe=["vi"];GIONG_NHA.loiNghe=0');
    r.batDau();
    r.e('window.__roi=false;ngheNha(P,()=>{window.__roi=true})');
    for(let i=0;i<200&&!r.e('window.__roi');i++)await new Promise(x=>setTimeout(x,3));
    assert.equal(r.e('window.__roi'),true);
    assert.ok(r.e('GIONG_NHA.loiNghe>Date.now()'));
  }finally{r.dong()}
});

test('STT nhà: tiếng chạm ngắn 1 khung không gửi lên cổng',async()=>{
  const r=mo({luu:L(),traLoi:()=>json({})});
  try{
    let onMsg=null,gui=0;
    r.g.AudioContext=class{
      constructor(){this.state='running';this.sampleRate=16000;this.audioWorklet={addModule:async()=>{}}}
      async resume(){this.state='running'}
      createMediaStreamSource(){return{connect(){}}}
    };
    r.g.AudioWorkletNode=class{constructor(){this.port={set onmessage(f){onMsg=f},get onmessage(){return onMsg}}}};
    r.g.URL={createObjectURL:()=>'blob:x',revokeObjectURL(){}};
    r.g.navigator={onLine:true,mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})}};
    r.g.fetch=async u=>{if(u.includes('/giong/nghe'))gui++;return json({cau:''})};
    r.e('GIONG_NHA.nghe=["vi"];GIONG_NHA.loiNghe=0');
    r.batDau();
    r.e('ngheNha(P,()=>{})');
    for(let i=0;i<50&&!onMsg;i++)await new Promise(x=>setTimeout(x,2));
    const im=new Int16Array(1600).buffer,tach=new Int16Array(1600).fill(12000).buffer;
    for(let i=0;i<6;i++)onMsg({data:im});
    onMsg({data:tach});                       // 1 tiếng chạm ngắn 100ms
    for(let i=0;i<15;i++)onMsg({data:im});
    await new Promise(x=>setTimeout(x,15));
    assert.equal(gui,0);
  }finally{r.dong()}
});

test('STT nhà: cổng trả rỗng không bị kẹt ở Đang hiểu',async()=>{
  const r=mo({luu:L(),traLoi:()=>json({})});
  try{
    let onMsg=null;
    r.g.AudioContext=class{
      constructor(){this.state='running';this.sampleRate=16000;this.audioWorklet={addModule:async()=>{}}}
      async resume(){this.state='running'}
      createMediaStreamSource(){return{connect(){}}}
    };
    r.g.AudioWorkletNode=class{constructor(){this.port={set onmessage(f){onMsg=f},get onmessage(){return onMsg}}}};
    r.g.URL={createObjectURL:()=>'blob:x',revokeObjectURL(){}};
    r.g.navigator={onLine:true,mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})}};
    r.g.fetch=async()=>json({cau:'',tieng:'vi'});
    r.e('GIONG_NHA.nghe=["vi"];GIONG_NHA.loiNghe=0');
    r.batDau();
    r.e('ngheNha(P,()=>{})');
    for(let i=0;i<50&&!onMsg;i++)await new Promise(x=>setTimeout(x,2));
    const im=new Int16Array(1600).buffer,noi=new Int16Array(1600).fill(5000).buffer;
    for(let i=0;i<6;i++)onMsg({data:im});
    for(let i=0;i<5;i++)onMsg({data:noi});
    for(let i=0;i<11;i++)onMsg({data:im});
    for(let i=0;i<100&&r.e('P.trong')===0;i++)await new Promise(x=>setTimeout(x,3));
    assert.equal(r.e('P.trong'),1);
  }finally{r.dong()}
});

test('STT nhà: 2 khung tiếng nói liên tiếp đủ để gửi /giong/nghe',async()=>{
  const r=mo({luu:L(),traLoi:()=>json({})});
  try{
    let onMsg=null,gui=0;
    r.g.AudioContext=class{
      constructor(){this.state='running';this.sampleRate=16000;this.audioWorklet={addModule:async()=>{}}}
      async resume(){this.state='running'}
      createMediaStreamSource(){return{connect(){}}}
    };
    r.g.AudioWorkletNode=class{constructor(){this.port={set onmessage(f){onMsg=f},get onmessage(){return onMsg}}}};
    r.g.URL={createObjectURL:()=>'blob:x',revokeObjectURL(){}};
    r.g.navigator={onLine:true,mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})}};
    r.g.fetch=async u=>{if(u.includes('/giong/nghe')){gui++;return json({cau:'Chào em',tieng:'vi'})}return json({choices:[{message:{content:'Chào anh.'}}]})};
    r.e('GIONG_NHA.nghe=["vi"];GIONG_NHA.loiNghe=0;GIONG_NHA.rong=0');
    r.batDau();
    r.e('ngheNha(P,()=>{})');
    for(let i=0;i<50&&!onMsg;i++)await new Promise(x=>setTimeout(x,2));
    const im=new Int16Array(1600).buffer,noi=new Int16Array(1600).fill(5000).buffer;
    for(let i=0;i<6;i++)onMsg({data:im});
    for(let i=0;i<2;i++)onMsg({data:noi});
    for(let i=0;i<11;i++)onMsg({data:im});
    for(let i=0;i<100&&gui===0;i++)await new Promise(x=>setTimeout(x,3));
    assert.equal(gui,1);
  }finally{r.dong()}
});

test('STT nhà: nghe rỗng lần 1 nhắc nói lại, lần 2 liên tiếp rơi về Chrome kể cả phiên mới',async()=>{
  const r=mo({luu:L(),traLoi:()=>json({})});
  try{
    let onMsg=null;
    r.g.AudioContext=class{
      constructor(){this.state='running';this.sampleRate=16000;this.audioWorklet={addModule:async()=>{}}}
      async resume(){this.state='running'}
      createMediaStreamSource(){return{connect(){}}}
    };
    r.g.AudioWorkletNode=class{constructor(){this.port={set onmessage(f){onMsg=f},get onmessage(){return onMsg}}}};
    r.g.URL={createObjectURL:()=>'blob:x',revokeObjectURL(){}};
    r.g.navigator={onLine:true,mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})}};
    r.g.fetch=async()=>json({cau:'',tieng:'vi'});
    r.e('GIONG_NHA.nghe=["vi"];GIONG_NHA.loiNghe=0;GIONG_NHA.rong=0;GIONG_NHA.lucRong=0');
    r.batDau();
    r.e('window.__roi=false;ngheNha(P,()=>{window.__roi=true})');
    for(let i=0;i<50&&!onMsg;i++)await new Promise(x=>setTimeout(x,2));
    const im=new Int16Array(1600).buffer,noi=new Int16Array(1600).fill(5000).buffer;
    for(let i=0;i<6;i++)onMsg({data:im});
    for(let i=0;i<3;i++)onMsg({data:noi});
    for(let i=0;i<11;i++)onMsg({data:im});
    for(let i=0;i<100&&r.e('P.trong')===0;i++)await new Promise(x=>setTimeout(x,3));
    assert.equal(r.e('P.trong'),1);
    assert.equal(r.e('window.__roi'),false);
    assert.equal(r.els.chu.textContent,'Chưa nghe rõ, bạn nói lại nhé…');
    // Tạo phiên mới mô phỏng người dùng chạm tắt rồi mở lại
    onMsg=null;
    r.batDau();
    r.e('P.tai=null;window.__roi=false;ngheNha(P,()=>{window.__roi=true})');
    for(let i=0;i<50&&!onMsg;i++)await new Promise(x=>setTimeout(x,2));
    for(let i=0;i<6;i++)onMsg({data:im});
    for(let i=0;i<3;i++)onMsg({data:noi});
    for(let i=0;i<11;i++)onMsg({data:im});
    for(let i=0;i<100&&!r.e('window.__roi');i++)await new Promise(x=>setTimeout(x,3));
    assert.equal(r.e('window.__roi'),true);
    assert.ok(r.e('GIONG_NHA.loiNghe>Date.now()'));
    assert.equal(r.e('GIONG_NHA.rong'),0);
  }finally{r.dong()}
});

test('STT nhà: bot xong lúc đang chờ nghe thì không kẹt; đang nói thì không cắt ngang',async()=>{
  const r=mo({luu:L(),traLoi:()=>json({})});
  try{
    let onMsg=null;
    r.g.AudioContext=class{
      constructor(){this.state='running';this.sampleRate=16000;this.audioWorklet={addModule:async()=>{}}}
      async resume(){this.state='running'}
      createMediaStreamSource(){return{connect(){}}}
    };
    r.g.AudioWorkletNode=class{constructor(){this.port={set onmessage(f){onMsg=f},get onmessage(){return onMsg}}}};
    r.g.URL={createObjectURL:()=>'blob:x',revokeObjectURL(){}};
    r.g.navigator={onLine:true,mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})}};
    r.e('GIONG_NHA.nghe=["vi"];GIONG_NHA.loiNghe=0;GIONG_NHA.doc=false');
    r.batDau();
    r.e('ngheNha(P,()=>{})');
    for(let i=0;i<50&&!onMsg;i++)await new Promise(x=>setTimeout(x,2));
    r.e("BOT_NOI=[{ma:'v1',noi:'Bot làm xong rồi.',tt:'xong'}];docViecBot()");
    for(let i=0;i<50&&!r.doc.length;i++)await new Promise(x=>setTimeout(x,3));
    assert.deepEqual(r.doc,['Bot làm xong rồi.']);
    // Khi đã bắt tiếng nói thì coTieng=true, docViecBot không cắt ngang
    onMsg=null;r.doc.length=0;
    r.e('if(P.doc)P.doc.stop();P.tai=null;BOT_NOI=[];ngheNha(P,()=>{})');
    for(let i=0;i<50&&!onMsg;i++)await new Promise(x=>setTimeout(x,2));
    const im=new Int16Array(1600).buffer,noi=new Int16Array(1600).fill(5000).buffer;
    for(let i=0;i<6;i++)onMsg({data:im});
    for(let i=0;i<2;i++)onMsg({data:noi});
    assert.equal(r.e('P.tai&&P.tai.coTieng'),true);
    r.e("BOT_NOI=[{ma:'v2',noi:'Chưa được chen.',tt:'xong'}];docViecBot()");
    await new Promise(x=>setTimeout(x,20));
    assert.deepEqual(r.doc,[]);
    assert.ok(r.e('P.tai'));
  }finally{r.dong()}
});

test('nhapSaoLuu gộp cổng cùng địa chỉ khi bản sao thiếu khóa, không sinh trùng; khác địa chỉ vẫn không chép khóa',()=>{
  const r=mo({luu:{chatbox:{khoa:'',duong:'tietkiem',tinBat:false},'chatbox-nao':[{id:'may-moi',loai:'openai',ten:'iPhone',dc:'https://nha.example/v1',khoa:'khoa-iphone',mau:'m',hinh:true}]},traLoi:()=>json({bat:true,giong:[],nghe:['vi']})});
  try{
    const ban={loai:'robot-chatbox',ban:1,cai_dat:{ten:'Na',giongNha:'truc-ly'},nao:[{id:'may-cu',loai:'openai',ten:'Chatgpt',dc:'https://nha.example/v1',mau:'m',hinh:true,nhac:true}]};
    r.e(`nhapSaoLuu(${JSON.stringify(ban)})`);
    const ds=r.lay("NAO.filter(n=>n.loai==='openai')");
    assert.equal(ds.length,1);
    assert.equal(ds[0].id,'may-cu');
    assert.equal(ds[0].khoa,'khoa-iphone');
    assert.equal(ds[0].nhac,true);
    // Địa chỉ khác thì không được chép khóa sang
    const la={loai:'robot-chatbox',ban:1,nao:[{id:'may-la',loai:'openai',ten:'La',dc:'https://ke-xau.example/v1',mau:'m'}]};
    r.e(`nhapSaoLuu(${JSON.stringify(la)})`);
    assert.equal(r.e("NAO.find(n=>n.id==='may-la').khoa"),'');
    assert.equal(r.e("NAO.find(n=>n.id==='may-cu').khoa"),'khoa-iphone');
  }finally{r.dong()}
});

test('Cài đặt lưu được giọng của máy (Chrome) rỗng, không nhảy lại về truc-ly',()=>{
  const r=mo({luu:L({giongNha:'truc-ly'}),traLoi:()=>json({})});
  try{
    r.e('GIONG_NHA.doc=true;GIONG_NHA.loiDoc=0;moCai()');
    r.els.giongNha.value='';
    r.els.f.onsubmit({preventDefault(){}});
    assert.equal(r.e('C.giongNha'),'');
    assert.equal(r.e('dungGiongNha()'),false);
  }finally{r.dong()}
});
