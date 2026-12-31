// Giọng đọc và nghe tiếng Việt qua dịch vụ vina-tts trên homelab. Lỗi hoặc chưa bật thì rơi về Chrome.
'use strict';
const GIONG_NHA={doc:false,nghe:[],giong:[],luc:0,loiDoc:0,loiNghe:0,rong:0,lucRong:0};
const tiengCua=ma=>/^en/i.test(ma||'')?'en':'vi';
const dungGiongNha=()=>!!(C.giongNha&&GIONG_NHA.doc&&GIONG_NHA.loiDoc<Date.now()&&nha());
const coNgheNha=ma=>!!(C.ngheNha&&GIONG_NHA.nghe.includes(tiengCua(ma))&&GIONG_NHA.loiNghe<Date.now()&&nha());
async function kiemGiong(ep){
  const n=nha();if(!n)return;if(!ep&&Date.now()-GIONG_NHA.luc<300000)return;
  GIONG_NHA.luc=Date.now();
  try{
    const r=await fetch(n.dc+'/giong',{headers:{Authorization:'Bearer '+n.khoa},referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(5000)});
    if(!r.ok)throw Error('HTTP '+r.status);
    const j=await r.json();
    GIONG_NHA.doc=!!j.bat;
    GIONG_NHA.nghe=Array.isArray(j.nghe)?j.nghe.filter(x=>x==='vi'||x==='en'):[];
    GIONG_NHA.giong=Array.isArray(j.giong)?j.giong.filter(x=>x&&typeof x.id==='string').map(x=>({id:x.id,ten:String(x.ten||x.id).slice(0,40)})):[];
    if(GIONG_NHA.doc){GIONG_NHA.loiDoc=0;GIONG_NHA.loiNghe=0}
  }catch(e){GIONG_NHA.doc=false;GIONG_NHA.nghe=[]}
  if(!$('cai').hidden)veGiong();
}
function veGiong(){
  const u=$('giongNha');if(!u)return;
  const chon=u.value!==undefined&&u.value!==''?u.value:C.giongNha;
  const ds=GIONG_NHA.giong.length?GIONG_NHA.giong:(C.giongNha?[{id:C.giongNha,ten:C.giongNha}]:[]);
  const seen=new Set();const opts=[new Option('Giọng của máy (Chrome)','')];
  for(const x of ds)if(!seen.has(x.id)){seen.add(x.id);opts.push(new Option(x.ten,x.id))}
  if(chon&&!seen.has(chon))opts.push(new Option(chon,chon));
  u.replaceChildren(...opts);u.value=chon||'';
}
const moAm=(c,ms=350)=>c.state==='running'?Promise.resolve():Promise.race([Promise.resolve(c.resume()).catch(()=>{}),new Promise(r=>setTimeout(r,ms))]);
function taoWav(pcm,sr=16000){
  sr=Math.max(8000,Math.min(96000,Math.round(sr)||16000));
  const b=new Uint8Array(44+pcm.byteLength),v=new DataView(b.buffer),w=(o,s)=>{for(let i=0;i<s.length;i++)b[o+i]=s.charCodeAt(i)};
  w(0,'RIFF');v.setUint32(4,36+pcm.byteLength,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);
  v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);
  v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,pcm.byteLength,true);
  b.set(pcm,44);return b;
}
function taiCauNha(p,d,cau,ma,cx){               // nạp trước một câu TTS từ homelab để giảm khựng giữa các câu
  const n=nha();if(!n||d.tat||P!==p)return null;
  const c=new AbortController(),tieng=tiengCua(ma),huy=()=>c.abort();
  d.huyDs=(d.huyDs||[]);d.huyDs.push(huy);
  const cho=AbortSignal.timeout?AbortSignal.timeout(20000):null;
  const sig=cho&&AbortSignal.any?AbortSignal.any([c.signal,cho]):c.signal;
  const body={cau,giong:C.giongNha,tieng,...(cx&&tieng==='vi'?{cam_xuc:cx}:{})};
  const pr=fetch(n.dc+'/giong/noi',{method:'POST',signal:sig,referrerPolicy:'no-referrer',
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+n.khoa},body:JSON.stringify(body)}).catch(e=>({__loi:e}));
  return{pr,huy};
}
async function phatCauNha(p,d,cau,ma,batDau,cx,san){
  const n=nha();if(!n||d.tat||P!==p)return false;
  if(!AM)AM=new AudioContext();
  await moAm(AM,350);
  if(AM.state!=='running'){p.biChan=true;return false}
  const job=san||taiCauNha(p,d,cau,ma,cx);if(!job)return false;
  d.nguonNha=d.nguonNha||new Set();
  let daPhat=false,gio=0,rate=48000,hdr=new Uint8Array(0),du=new Uint8Array(0),doi=[];
  try{
    const r=await job.pr;
    if(r&&r.__loi)throw r.__loi;
    if(!r.ok){
      GIONG_NHA.loiDoc=Date.now()+(r.status===404||r.status===503?3600000:60000);
      ghi('giọng nhà lỗi '+r.status);return false;
    }
    const ghep=(a,b)=>{if(!a.length)return b;if(!b.length)return a;const o=new Uint8Array(a.length+b.length);o.set(a);o.set(b,a.length);return o};
    const dayPcm=bytes=>{
      if(!bytes.length||d.tat||P!==p)return;
      const tat=ghep(du,bytes),nB=tat.length&~1;du=tat.slice(nB);
      const ns=nB>>1;if(!ns)return;
      const buf=AM.createBuffer(1,ns,rate),ch=buf.getChannelData(0),dv=new DataView(tat.buffer,tat.byteOffset,nB);
      for(let i=0;i<ns;i++)ch[i]=dv.getInt16(i*2,true)/32768;
      const src=AM.createBufferSource();src.buffer=buf;src.connect(AM.destination);
      const now=AM.currentTime;if(gio<now+0.02)gio=now+(daPhat?0.01:0.05);
      src.start(gio);gio+=buf.duration;d.nguonNha.add(src);
      doi.push(new Promise(ok=>{src.onended=()=>{d.nguonNha.delete(src);ok()}}));
      if(!daPhat){daPhat=true;if(batDau)batDau()}
    };
    const lay=async(chunk)=>{
      if(hdr.length<44){
        hdr=ghep(hdr,chunk);
        if(hdr.length>=44){const dv=new DataView(hdr.buffer,hdr.byteOffset,44);const sr=dv.getUint32(24,true);if(sr>=8000&&sr<=96000)rate=sr;const rest=hdr.slice(44);hdr=hdr.slice(0,44);dayPcm(rest)}
      }else dayPcm(chunk);
    };
    if(r.body&&r.body.getReader){
      const rd=r.body.getReader();
      for(;;){const{done,value}=await rd.read();if(done||d.tat||P!==p)break;await lay(value)}
    }else await lay(new Uint8Array(await r.arrayBuffer()));
    if(!daPhat){
      if(!d.tat&&P===p){GIONG_NHA.loiDoc=Date.now()+60000;ghi('giọng nhà trả rỗng')}
      return false;
    }
    if(doi.length&&!d.tat&&P===p)await Promise.all(doi);
    return true;
  }catch(e){
    if(d.tat||P!==p||e.name==='AbortError')return daPhat;
    if(!daPhat){GIONG_NHA.loiDoc=Date.now()+60000;ghi('giọng nhà không trả lời');return false}
    return true;
  }finally{d.huyDs=(d.huyDs||[]).filter(x=>x!==job.huy)}
}
async function moMicNha(p){
  if(!p.vao)p.vao=new AudioContext({sampleRate:16000});
  await moAm(p.vao,400);
  if(p.vao.state!=='running')throw Error('AudioContext chưa chạy');
  if(p.mic&&p.nutThu)return true;
  if(!p.mic)p.mic=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
  if(P!==p)return false;
  const u=URL.createObjectURL(new Blob([THU],{type:'text/javascript'}));
  await p.vao.audioWorklet.addModule(u);URL.revokeObjectURL(u);
  if(P!==p)return false;
  p.nutThu=new AudioWorkletNode(p.vao,'thu',{numberOfOutputs:0});
  p.vao.createMediaStreamSource(p.mic).connect(p.nutThu);
  return true;
}
function ngheNha(p,roi){
  if(P!==p||p.tai)return;
  const ma=(VAI[C.vai]||{}).ma,tieng=tiengCua(ma),n=nha();
  if(!n)return roi();
  let huy=false,daChot=false,dangNoi=false,im=0,khung=0,nen=0,nNen=0,soTieng=0,tien=[],ghiAm=[],ctrl=null,canhKhung=null,sr=16000,minBytes=16000;
  const tatCanh=()=>{if(canhKhung){clearTimeout(canhKhung);canhKhung=null}};
  const dungNghe=()=>{huy=true;tatCanh();if(ctrl)ctrl.abort();if(p.nutThu)p.nutThu.port.onmessage=null;
    if(P===p&&p.tai===tai){p.tai=null;if(!docBotGiuaChung(p)&&P===p)setTimeout(()=>nghe(p),300)}};
  const tai=p.tai={abort:dungNghe};
  const t0=Date.now();trangThai('noi_mang');noi('Đợi chút…');
  const veMic=()=>{if(P===p&&p.tai===tai&&document.body.dataset.s!=='nghe'){dem('mo_mic',Date.now()-t0);trangThai('nghe');noi('Nói đi, '+C.ten+' đang nghe…')}};
  const chotTrong=(cho=300)=>{
    tatCanh();
    if(P!==p||p.tai!==tai)return;p.tai=null;
    if(docBotGiuaChung(p))return;
    dem('nghe_trong');if(++p.trong>=3)return dung('','im lặng lâu');
    setTimeout(()=>nghe(p),cho);
  };
  const gui=async()=>{
    tatCanh();
    if(daChot||huy||P!==p||p.tai!==tai)return;daChot=true;
    if(p.nutThu)p.nutThu.port.onmessage=null;
    const tong=ghiAm.reduce((s,b)=>s+b.byteLength,0);
    if(tong<minBytes)return chotTrong();            // ngắn hơn 0,2 giây: bỏ
    const pcm=new Uint8Array(tong);let o=0;for(const b of ghiAm){pcm.set(new Uint8Array(b),o);o+=b.byteLength}
    trangThai('nghi');noi('Đang hiểu…');ctrl=new AbortController();
    const he=setTimeout(()=>ctrl&&ctrl.abort(),20000);
    try{
      const r=await fetch(n.dc+'/giong/nghe?tieng='+tieng,{method:'POST',signal:ctrl.signal,referrerPolicy:'no-referrer',
        headers:{'Content-Type':'audio/wav',Authorization:'Bearer '+n.khoa},body:taoWav(pcm,sr)});
      if(!r.ok){
        GIONG_NHA.loiNghe=Date.now()+(r.status===404||r.status===503?3600000:60000);
        ghi('nghe nhà lỗi '+r.status);if(P===p&&p.tai===tai){p.tai=null;roi()}return;
      }
      const j=await r.json(),cau=String(j.cau||'').trim();
      if(P!==p||p.tai!==tai)return;
      if(cau){GIONG_NHA.rong=0;p.tai=null;p.trong=0;p.loiNghe=0;noi('“'+cau.slice(-180)+'”');traLoi(p,cau,[])}
      else{
        ghi('nghe nhà rỗng');
        const nay=Date.now();
        GIONG_NHA.rong=(nay-(GIONG_NHA.lucRong||0)<120000?(GIONG_NHA.rong||0):0)+1;
        GIONG_NHA.lucRong=nay;
        if(GIONG_NHA.rong>=2){
          GIONG_NHA.rong=0;GIONG_NHA.loiNghe=nay+60000;
          ghi('nghe nhà rỗng liên tiếp, sang Chrome');
          p.tai=null;roi();return;
        }
        noi('Chưa nghe rõ, bạn nói lại nhé…');chotTrong(700);
      }
    }catch(e){
      if(huy||P!==p||p.tai!==tai)return;
      GIONG_NHA.loiNghe=Date.now()+60000;ghi('nghe nhà không trả lời');p.tai=null;roi();
    }finally{clearTimeout(he);ctrl=null}
  };
  moMicNha(p).then(ok=>{
    if(!ok||huy||P!==p||p.tai!==tai)return;
    sr=(p.vao&&p.vao.sampleRate)||16000;
    const msK=1600*1000/sr;
    const nBoDau=Math.max(1,Math.round(300/msK)),nTien=Math.max(3,Math.round(800/msK)),nNenMax=Math.max(2,Math.round(250/msK)),nIm=Math.max(3,Math.round(1100/msK)),nCho=Math.max(10,Math.round(6000/msK)),nToiDa=Math.max(20,Math.round(15000/msK));
    minBytes=Math.round(sr*2*0.5);
    veMic();
    canhKhung=setTimeout(()=>{
      if(huy||daChot||P!==p||p.tai!==tai||khung>0)return;
      daChot=true;if(p.nutThu)p.nutThu.port.onmessage=null;
      GIONG_NHA.loiNghe=Date.now()+60000;ghi('micro nhà không có tiếng, sang Chrome');p.tai=null;roi();
    },2000);
    p.nutThu.port.onmessage=e=>{
      if(huy||daChot||P!==p||p.tai!==tai)return;
      const b=e.data,s16=new Int16Array(b);let sum=0;for(let i=0;i<s16.length;i++){const v=s16[i]/32768;sum+=v*v}
      const rms=Math.sqrt(sum/Math.max(1,s16.length));khung++;if(khung===1)tatCanh();
      if(khung<=nBoDau)return;                      // bỏ ~300ms đầu (tiếng chạm màn hình)
      if(!dangNoi){
        tien.push(b);if(tien.length>nTien)tien.shift();
        if(nNen<nNenMax){nen+=Math.min(rms,0.015);nNen++;return}
        const nguongBat=Math.max(0.012,Math.min(0.033,(nen/nNen)*2.2));
        if(rms>=nguongBat){soTieng++;if(soTieng>=2){dangNoi=true;tai.coTieng=true;ghiAm=tien;tien=[];im=0;noi('Đang nghe…')}}
        else{soTieng=0;if(khung>nCho){daChot=true;if(p.nutThu)p.nutThu.port.onmessage=null;chotTrong()}}
      }else{
        ghiAm.push(b);
        const nguongBat=Math.max(0.012,Math.min(0.033,(nen/Math.max(1,nNen))*2.2));
        const nguongTat=Math.max(0.008,nguongBat*0.65);
        if(rms<nguongTat)im++;else im=0;
        if(im>=nIm||ghiAm.length>=nToiDa)gui();
      }
    };
  }).catch(e=>{
    tatCanh();
    if(huy||P!==p||p.tai!==tai)return;p.tai=null;
    if(e&&e.name==='NotAllowedError')return dung('Chưa được phép dùng micro. Hãy cho phép trong cài đặt trang của Chrome.');
    GIONG_NHA.loiNghe=Date.now()+60000;ghi('không mở được micro nhà, sang Chrome');roi();
  });
}
