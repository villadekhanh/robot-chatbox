// Kiểm thử 5 gói nâng cấp trí thông minh (31/12/2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import {mo, json} from './khung.mjs';

const N={id:'n',loai:'openai',ten:'Nhà',dc:'https://nha.example/v1',khoa:'khoa-thu-123456',mau:'m',nhac:true};
const L=(t={})=>({chatbox:{khoa:'',duong:'tietkiem',tinBat:false,nhoChuyen:true,giongNha:'truc-ly',ngheNha:true,...t},'chatbox-nao':[N]});
const cho=async f=>{for(let i=0;i<300&&!f();i++)await new Promise(r=>setTimeout(r,3));assert.ok(f())};

function taoWav(pcm){
  const b=new Uint8Array(44+pcm.length),v=new DataView(b.buffer),w=(o,s)=>{for(let i=0;i<s.length;i++)b[o+i]=s.charCodeAt(i)};
  w(0,'RIFF');v.setUint32(4,36+pcm.length,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);
  v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,48000,true);v.setUint32(28,96000,true);
  v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,pcm.length,true);
  b.set(pcm,44);return b;
}

test('Gói 1.1: henTom kích hoạt từ 2 lượt đủ dài và tomTat JSON cập nhật NHO',async()=>{
  const r=mo({luu:L({'chatbox-nho':['thích cà phê đen']}),traLoi:()=>json({choices:[{message:{content:JSON.stringify({tom:'Đổi sang uống trà xanh.',them:['dị ứng đậu phộng'],bo:['cà phê đen']})}}]})});
  try{
    r.batDau();
    r.e("P.ke=[['Người dùng','Dạo này mình không uống cà phê đen nữa vì mất ngủ buổi tối.'],['Robot','Vậy bạn chuyển sang trà nhé.'],['Người dùng','Đúng rồi, với nhớ là mình bị dị ứng đậu phộng nhé.'],['Robot','Mình nhớ rồi.']]");
    r.e("dung('','thử')");
    await cho(()=>r.lay('TOM').length===1);
    assert.deepEqual(r.lay('TOM')[0].nd,'Đổi sang uống trà xanh.');
    assert.deepEqual(r.lay('NHO'),['dị ứng đậu phộng']);
  }finally{r.dong()}
});

test('Gói 1.2 & 2.1: nguCanhSong có nhắc việc 24h, danh sách, TIN_DA_DOC và lọc TU trước dấu =',()=>{
  const sap=Date.now()+3600000;
  const r=mo({luu:{...L(),'chatbox-nhac':[{id:1,u:'n-1',t:sap,nd:'uống nước'}],'chatbox-dsach':{'mua sắm':['sữa','trứng']},'chatbox-tu':['Osin = ô sin','Misa']},traLoi:()=>json({})});
  try{
    r.e("ghiDaDoc('Lyrion đã chạy lại.')");
    const h=r.e('huongDan()');
    assert.match(h,/uống nước/);
    assert.match(h,/mua sắm \(2 mục\)/);
    assert.match(h,/Lyrion đã chạy lại\./);
    assert.match(h,/Osin; Misa/);
    assert.doesNotMatch(h,/ô sin/);
    assert.match(h,/vừa nhắc\/báo gì không/);
  }finally{r.dong()}
});

test('Gói 2.4: loiTat trả lời giờ, ngày âm và dừng/chỉnh nhạc không gọi AI',async()=>{
  const r=mo({luu:L(),traLoi:q=>q.url.endsWith('/loa')?json({ok:true,am_luong:45}):json({choices:[{message:{content:'AI trả lời'}}]})});
  try{
    await r.hoi('Mấy giờ rồi');
    assert.match(r.doc.join(' '),/Bây giờ là \d+ giờ/);
    await r.hoi('Hôm nay ngày mấy âm lịch');
    assert.match(r.doc.join(' '),/âm lịch/);
    await r.hoi('Dừng nhạc đi');
    assert.match(r.doc.join(' '),/Dừng nhạc rồi nhé/);
    await r.hoi('Nhỏ nhạc lại');
    assert.match(r.doc.join(' '),/Âm lượng 45 phần trăm/);
    assert.equal(r.goi.filter(q=>q.url.endsWith('/chat/completions')).length,0);
  }finally{r.dong()}
});

test('Gói 2.2 & 3: camXuc gửi đúng mood và prefetch nạp trước câu kế tiếp, stop hủy sạch',async()=>{
  const r=mo({luu:L(),traLoi:()=>json({})});
  try{
    const gui=[];
    const wav=taoWav(new Uint8Array(200));
    r.g.AudioContext=class{
      constructor(){this.state='running';this.currentTime=0;this.destination={}}
      async resume(){this.state='running'}
      createBuffer(ch,len,sr){const d=new Float32Array(len);return{numberOfChannels:ch,length:len,sampleRate:sr,duration:len/sr,getChannelData:()=>d}}
      createBufferSource(){const s={onended:null,connect(){},stop(){this.stopped=true},start(){setTimeout(()=>{if(!s.stopped&&s.onended)s.onended()},20)}};return s}
    };
    r.g.fetch=async(u,o)=>{
      if(u.endsWith('/giong/noi')){gui.push(JSON.parse(o.body));return new Response(wav,{status:200,headers:{'content-type':'audio/wav'}})}
      return json({});
    };
    r.e('GIONG_NHA.doc=true;GIONG_NHA.loiDoc=0');
    r.batDau();
    assert.equal(r.e("camXuc('Tuyệt quá, chúc mừng bạn!')"),'vui');
    assert.equal(r.e("camXuc('Ôi bất ngờ quá!')"),'ngạc nhiên');
    assert.equal(r.e("camXuc('Tiếc quá đi mất.')"),'buồn');
    r.e('const d=P.doc=taoDoc(P);d.phat("Chúc mừng bạn nhé! Hôm nay trời mát.");d.het()');
    await cho(()=>gui.length>=2);
    assert.equal(gui[0].cam_xuc,'vui');
    assert.equal(gui.length,2);              // câu 2 đã được prefetch khi câu 1 đang phát
    r.e('P.doc.stop()');
    await new Promise(x=>setTimeout(x,30));
    assert.equal(r.e('P.nguon.size'),0);
  }finally{r.dong()}
});

test('TIN_DA_DOC ghi nhận cả chuông nhắc việc và bản tin sáng',async()=>{
  const r=mo({luu:{...L(),chatbox:{khoa:'',duong:'tietkiem',tinBat:true,giongNha:'truc-ly',ngheNha:true}},traLoi:q=>q.url.includes('open-meteo')?json({current:{temperature_2m:28,apparent_temperature:30,relative_humidity_2m:70,weather_code:0},daily:{weather_code:[0,0],temperature_2m_max:[32,32],temperature_2m_min:[24,24],precipitation_probability_max:[10,10]}}):q.url.endsWith('/tin')?json({muc:[{nguon:'VnExpress',tieu_de:'Tin thử'}]}):json({})});
  try{
    r.g.AudioContext=class{constructor(){this.state='running';this.currentTime=0;this.destination={}}async resume(){}createOscillator(){return{frequency:{value:0},connect(){return{connect(){}}},start(){},stop(){}}}createGain(){return{gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){return{connect(){}}}}}};
    r.e("reoChuong({id:1,u:'n-1',t:Date.now(),nd:'Uống nước'});dongBao()");
    assert.ok(r.e("TIN_DA_DOC.some(x=>x.nd.includes('Nhắc việc: Uống nước'))"));
    await r.e('docBanTin()');
    assert.ok(r.e("TIN_DA_DOC.some(x=>x.nd.includes('Bản tin sáng:'))"));
  }finally{r.dong()}
});
