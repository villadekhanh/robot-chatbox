// Đường giọng hay: Gemini Live. Kèm phần dùng chung khi bắt đầu và kết thúc cuộc nói chuyện.
'use strict';
const sang64=b=>{const u=new Uint8Array(b);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)};
const THU=`registerProcessor('thu',class extends AudioWorkletProcessor{constructor(){super();this.b=new Int16Array(1600);this.n=0}
process(i){const c=i[0][0];if(c)for(let k=0;k<c.length;k++){const v=Math.max(-1,Math.min(1,c[k]));this.b[this.n++]=v*32767;if(this.n===1600){this.port.postMessage(this.b.buffer.slice(0));this.n=0}}return true}})`;

async function batDau(){
  if(P)return;
  if(!naoDung().length&&!C.khoaTra){moCai();return}
  if(C.duong==='tietkiem'||!chonMau())return batDauChu();
  const p=P={ws:null,nguon:new Set(),gio:0,tiep:null,san:false,tim:C.tim,cu:Date.now(),lanLoi:0,phu:'',xongLuot:true,dem:DEM,hut:0,imTu:0};
  if(!AM)AM=new AudioContext();AM.resume();           // mở sẵn loa cho chuông nhắc việc
  trangThai('noi_mang');noi('Đang kết nối…');
  try{
    p.ra=new AudioContext({sampleRate:24000,latencyHint:'playback'});p.vao=new AudioContext({sampleRate:16000});
    for(const c of [p.ra,p.vao]){c.resume();c.onstatechange=()=>{if(P===p&&c.state!=='running'&&c.state!=='closed'){ghi('âm thanh '+c.state);c.resume()}}}
    p.do=p.ra.createAnalyser();p.do.fftSize=512;p.do.connect(p.ra.destination);
    p.mic=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    if(P!==p){don(p);return}
    const u=URL.createObjectURL(new Blob([THU],{type:'text/javascript'}));
    await p.vao.audioWorklet.addModule(u);URL.revokeObjectURL(u);
    if(P!==p){don(p);return}
    const n=new AudioWorkletNode(p.vao,'thu',{numberOfOutputs:0});
    p.vao.createMediaStreamSource(p.mic).connect(n);
    n.port.onmessage=e=>{if(p.san&&p.ws.readyState===1){
      if(!C.ngat&&(p.nguon.size||!p.xongLuot||Date.now()<p.imTu))new Uint8Array(e.data).fill(0);   // robot đang nói: gửi im lặng
      p.ws.send(JSON.stringify({realtimeInput:{audio:{data:sang64(e.data),mimeType:'audio/pcm;rate=16000'}}}))}};
  }catch(e){
    if(P===p)dung(e&&e.name==='NotAllowedError'?'Chưa được phép dùng micro. Hãy cho phép trong cài đặt trang của Chrome.':'Không mở được micro.');
    else don(p);
    return;
  }
  giuSang();nhacNho(true);
  noiMang(p);theoDoi(p);
}

function noiMang(p){
  const chon=chonMau();if(!chon)return sangChu(p);
  p.san=false;const{m,id}=chon;if(p.duongId!==id){p.duongId=id;p.mau=m;p.tra=chon.tra;p.tiep=null;p.tim=C.tim;p.gonLoi=false}
  const gon=p.tra&&!p.gonLoi;if(HET[id+'+tim']>Date.now())p.tim=false;const coTim=p.tim;
  const ws=p.ws=new WebSocket(DIA_CHI+'?key='+encodeURIComponent(p.tra?C.khoaTra:C.khoa));
  ws.onopen=()=>ws.send(JSON.stringify(cauHinh(p.tim,p.tiep,m,gon)));
  ws.onmessage=async e=>{
    let j;try{j=JSON.parse(typeof e.data==='string'?e.data:await e.data.text())}catch(x){return}
    if(P===p&&p.ws===ws)nhan(p,j);
  };
  ws.onclose=e=>{
    if(P!==p||p.ws!==ws)return;
    ghi('mất kết nối '+e.code+' '+(e.reason||''));
    const l=(e.reason||'').toLowerCase();
    if(p.tra&&/api key|api_key|unauthenticated|permission|prepay|depleted|payment required/.test(l)){      // khóa trả phí hỏng hoặc hết tiền: thôi dùng một giờ, đi tiếp bằng đường tiết kiệm
      ghi('khóa trả phí '+(/prepay|depleted|payment/.test(l)?'hết tiền':'không dùng được'));for(const x of MAU_TRA)danhHet('tra|'+x,3600000);return sangChu(p)}
    if(/api key|api_key|unauthenticated|permission/.test(l))return dung('Khóa API không đúng hoặc chưa được phép. Mở Cài đặt để nhập lại.');
    if(/prepay|depleted|payment required/.test(l))return dung('Khóa trả phí này đang hết tiền trả trước. Nạp trong AI Studio, hoặc đổi lại khóa miễn phí trong Cài đặt.');
    if(/quota|exhausted|rate.?limit|too many|billing|not found|not supported for/.test(l)){
      if(coTim){danhHet(id+'+tim',3600000);ghi('tìm Google hết lượt, nối lại không kèm tìm kiếm');catLoi(p);p.boQua=false;p.tiep=null;trangThai('noi_mang');return noiMang(p)}
      danhHet(id,3600000);                    // một giờ sau mới thử lại mẫu này
      const sau=chonMau();if(sau){ghi('chuyển sang '+sau.m+(sau.tra?' (trả phí)':''));catLoi(p);p.xongLuot=true;p.boQua=false;trangThai('noi_mang');noi('Đang đổi sang đường dự phòng…');return noiMang(p)}
      return sangChu(p);
    }
    if(++p.lanLoi>4)return dung(navigator.onLine?'Mất kết nối với Gemini. Chạm để thử lại.':'Máy đang mất mạng Wi-Fi.');
    if(!p.san&&gon)p.gonLoi=true;      // có thể mẫu này không nhận mức cắt bớt
    else if(!p.san&&p.tim)p.tim=false;      // có thể tài khoản không dùng được tìm kiếm
    setTimeout(()=>{if(P===p)noiMang(p)},700*p.lanLoi);
  };
}
function sangChu(p){                                 // bỏ Gemini Live giữa chừng, nói tiếp bằng đường tiết kiệm
  ghi('chuyển sang đường tiết kiệm');chotLuot(p);P=null;don(p);tatCam();batDauChu();if(P)P.ke=p.ke}
function nhan(p,j){
  if(j.usageMetadata)nhanToken(p,j.usageMetadata);
  if(j.setupComplete){p.san=true;p.cu=Date.now();ghi('đã kết nối '+p.mau+(p.tra?' (trả phí)':''));trangThai('nghe');noi(C.ten+' đang nghe…');if(p.chao){p.ws.send(JSON.stringify({realtimeInput:{text:p.chao}}));p.chao='';trangThai('nghi')}return}
  if(j.sessionResumptionUpdate&&j.sessionResumptionUpdate.resumable)p.tiep=j.sessionResumptionUpdate.newHandle;
  if(j.goAway){ghi('Google yêu cầu nối lại');const cu=p.ws;noiMang(p);cu.close(1000);return}
  if(j.toolCall){goiCongCu(p,j.toolCall.functionCalls||[]);return}
  const s=j.serverContent;if(!s)return;
  if(s.interrupted){ghi('bị ngắt lời');catLoi(p)}
  if(s.inputTranscription&&s.inputTranscription.text){p.cu=Date.now();p.lanLoi=0;if(!p.nguon.size)trangThai('nghi');
    p.cauDay=(p.cauDay||'')+s.inputTranscription.text;p.cauNghe=(p.cauNghe||'')+s.inputTranscription.text;if(ngheSai(p.cauNghe))p.cauNghe='';}
  if(p.boQua){if(s.turnComplete||s.interrupted){p.boQua=false;p.xongLuot=true}return}
  if(s.outputTranscription&&s.outputTranscription.text){
    if(p.xongLuot){chotLuot(p);keLai(p,'Người dùng',p.cauDay);p.cauDay='';p.phu='';p.xongLuot=false;p.daLac=false;p.cauNghe=''}
    p.phu+=s.outputTranscription.text;noi(p.phu.trim().slice(-220));netMat(p.phu);if(!p.daLac)p.daLac=lacGat(dongTac(p.phu));
  }
  for(const x of (s.modelTurn&&s.modelTurn.parts)||[])if(x.inlineData&&/^audio\/pcm/.test(x.inlineData.mimeType))phat(p,x.inlineData.data);
  if(s.turnComplete){if(!p.xongLuot)keLai(p,'Robot',p.phu);p.xongLuot=true;if(!p.nguon.size)hetCau(p)}
}
function phat(p,d){
  const t=atob(d),n=t.length>>1;if(!n)return;
  p.giayNoi=(p.giayNoi||0)+n/24000;
  const b=p.ra.createBuffer(1,n,24000),c=b.getChannelData(0);
  for(let i=0;i<n;i++){let v=t.charCodeAt(2*i)|t.charCodeAt(2*i+1)<<8;if(v>32767)v-=65536;c[i]=v/32768}
  const q=p.ra.createBufferSource();q.buffer=b;q.connect(p.do);
  const gio=p.ra.currentTime;
  if(p.gio<gio+.01){                               // bắt đầu câu mới, hoặc vừa bị hụt giữa câu
    if(p.dangNoi){p.hut++;ghi('hụt tiếng');p.dem=Math.min(1,p.dem+.2)}
    p.gio=gio+p.dem;
  }
  p.dangNoi=true;q.start(p.gio);p.gio+=b.duration;
  p.nguon.add(q);if(document.body.dataset.s!=='noi')trangThai('noi');p.cu=Date.now();
  q.onended=()=>{p.nguon.delete(q);p.cu=Date.now();if(!p.nguon.size){p.imTu=Date.now()+350;if(p.xongLuot)hetCau(p)}};
}
function hetCau(p){p.dangNoi=false;if(P===p&&p.tra&&!p.ketThuc&&!conTien()){ghi('chạm mức trần hôm nay');return sangChu(p)}if(P===p&&p.ketThuc){dung('',p.vi||'chào tạm biệt');if(p.sau)p.sau();return}
  if(P===p&&p.san)trangThai('nghe')}
function catLoi(p){for(const q of p.nguon){q.onended=null;try{q.stop()}catch(e){}}p.nguon.clear();p.gio=0;p.xongLuot=true;hetCau(p)}
function theoDoi(p){
  const a=new Uint8Array(p.do.fftSize),mieng=$('mieng');let ngam=true;
  p.canh=setInterval(()=>{if(!p.xongLuot&&!p.nguon.size&&Date.now()-p.cu>12000){p.xongLuot=true;p.boQua=false;hetCau(p)}   // phòng khi Google không báo hết câu
    if(P===p&&p.san&&!p.nguon.size&&Date.now()-p.cu>(p.tra?40000:IM_LANG))dung('','im lặng lâu')},1000);
  p.nhip=setInterval(()=>{                          // miệng: 12 lần/giây là đủ
    if(!p.nguon.size){if(!ngam){mieng.style.transform='';ngam=true}return}
    p.do.getByteTimeDomainData(a);let s=0;for(const v of a)s+=(v-128)**2;
    mieng.style.transform='scaleY('+(.15+Math.min(.85,Math.sqrt(s/a.length)*.037)).toFixed(2)+')';ngam=false;
  },80);
}
function don(p){
  clearInterval(p.nhip);clearInterval(p.canh);clearTimeout(p.henDoc);
  if(p.tai){const t=p.tai;p.tai=null;t.onend=t.onerror=t.onresult=null;try{t.abort()}catch(e){}}
  if(p.nguon)for(const q of p.nguon){q.onended=null;try{q.stop()}catch(e){}}
  if(p.doc&&p.doc.huy)p.doc.huy();
  if(p.mic)p.mic.getTracks().forEach(t=>t.stop());
  if(p.ws)try{p.ws.close(1000)}catch(e){}
  for(const c of [p.ra,p.vao])if(c&&c.state!=='closed')c.close();
}
function dung(loi,vi){
  const p=P;P=null;if(p){if(!p.chu)chotLuot(p);don(p);nhacNho(false);henTom(p)}
  tatCam();giuSang();delete document.body.dataset.m;
  clearTimeout(hen);$('mieng').style.transform='';
  if(p)ghi(loi?'dừng: '+loi:'nghỉ ('+(vi||'?')+')');
  if(loi){trangThai('loi');noi(loi);hen=setTimeout(()=>{if(!P)nghi()},12000)}else nghi();
}
function nghi(){trangThai('ngu');noi(naoDung().length||C.khoaTra?'Chạm để nói chuyện với '+C.ten:'Chạm để cài đặt lần đầu');dongHo()}
