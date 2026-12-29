// Đồng bộ hai chiều nhắc việc, trí nhớ, tóm tắt, danh sách với homelab. Dùng chung cho robot và trang điện thoại.
'use strict';
/* Không chen vào chỗ đang ghi dữ liệu: mỗi lượt so kho hiện tại với "bóng" (bản đã khớp với homelab lần trước), khác thì gửi.
   Trang dùng tệp này phải khai: congDB() → {dc,khoa} hoặc null; baoDB() → có báo ra điện thoại không, undefined là không ý kiến; sauDB() vẽ lại dữ liệu; veDB() vẽ dòng trạng thái.
   Bóng: {doi: mã đời của homelab, tu: số thứ tự đã nhận, lech: giờ homelab trừ giờ máy, m: {mã: {l: loại, j: nội dung, luc}}} */
const LOI_DB={dc:0,luc:0,loi:''};                   // luc: lần khớp gần nhất, để hiện cho người dùng
let DB_OK=!!LAY('chatbox-bong',{}).doi;             // homelab này có đồng bộ được không
const TACH={
  nhac:()=>NHAC.map(x=>{const lap=x.lap?chuanLap(x.lap):null,n={nd:String(x.nd),t:x.t,...(lap&&typeof lap==='object'?{lap}:{})};return[x.u,n]}),
  nho:()=>NHO.map(x=>['h-'+bam(x),x]),
  tom:()=>TOM.map(x=>['t-'+x.t,{t:x.t,nd:x.nd}]),
  ds:()=>Object.entries(DSACH).flatMap(([k,d])=>d.map(x=>['d-'+bam(k+'\n'+x.toLowerCase()),{ds:k,muc:x}])),
  tu:()=>TU.map(x=>['w-'+bam(x),x])};
const laChu=(x,n)=>typeof x==='string'&&x.trim()?x.slice(0,n):null;
const GON={                                         // nội dung từ homelab về: chỉ nhận đúng dạng, null là bỏ qua
  nhac(n){const lap=n.lap?chuanLap(n.lap):null,nd=laChu(n.nd,120);return nd&&Number.isFinite(n.t)&&typeof lap!=='string'?{nd,t:n.t,...(lap?{lap}:{})}:null},
  nho:n=>laChu(n,200),
  tom(n){const nd=laChu(n.nd,400);return nd&&Number.isFinite(n.t)?{t:n.t,nd}:null},
  ds(n){const k=laChu(n.ds,40),m=laChu(n.muc,100);return k&&m?{ds:k,muc:m}:null},
  tu:n=>laChu(n,60)};
const BO={
  nhac(ma){NHAC=NHAC.filter(x=>x.u!==ma)},nho(ma){NHO=NHO.filter(x=>'h-'+bam(x)!==ma)},tom(ma){TOM=TOM.filter(x=>'t-'+x.t!==ma)},
  ds(ma){for(const k of Object.keys(DSACH)){const d=DSACH[k].filter(x=>'d-'+bam(k+'\n'+x.toLowerCase())!==ma);if(d.length)DSACH[k]=d;else delete DSACH[k]}},
  tu(ma){TU=TU.filter(x=>'w-'+bam(x)!==ma)}};
const THEM={
  nhac(ma,n){let x=NHAC.find(y=>y.u===ma);if(!x)NHAC.push(x={id:NHAC.reduce((m,y)=>Math.max(m,y.id),0)+1,u:ma});delete x.lap;Object.assign(x,n);NHAC.sort((a,b)=>a.t-b.t)},   // giữ nguyên đối tượng: chuông có thể đang reo việc này
  nho(ma,n){if(!NHO.includes(n))NHO.push(n)},
  tom(ma,n){BO.tom(ma);TOM.push(n);TOM.sort((a,b)=>a.t-b.t)},
  ds(ma,n){BO.ds(ma);(Object.hasOwn(DSACH,n.ds)?DSACH[n.ds]:DSACH[n.ds]=[]).push(n.muc)},
  tu(ma,n){if(!TU.includes(n))TU.push(n)}};
const catHet=()=>{CAT('chatbox-nhac',NHAC);CAT('chatbox-nho',NHO);CAT('chatbox-tom',TOM);CAT('chatbox-dsach',DSACH);CAT('chatbox-tu',TU)};
function napKho(){                                  // trang robot có thể mở ở hai thẻ: bản trong kho mới là bản đúng
  const cu=new Map(NHAC.map(x=>[x.id,x]));
  NHAC=LAY('chatbox-nhac',[]).map(x=>{const y=cu.get(x.id);if(!y||(y.u&&x.u&&y.u!==x.u))return x;for(const k of Object.keys(y))if(!(k in x))delete y[k];return Object.assign(y,x)});
  NHO=LAY('chatbox-nho',[]);TOM=LAY('chatbox-tom',[]);DSACH=LAY('chatbox-dsach',{});TU=LAY('chatbox-tu',[]);
  let gan=false;const co=new Set();for(const x of NHAC){if(!x.u||co.has(x.u)){x.u=maNhac(x);while(co.has(x.u))x.u+='-2';gan=true}co.add(x.u)}
  if(gan)CAT('chatbox-nhac',NHAC)}
function dangCo(){                                  // {mã → {l, n: nội dung, j: chuỗi để so}}
  const o=new Map();for(const l in TACH)for(const[ma,n]of TACH[l]())o.set(ma,{l,n,j:JSON.stringify(n)});return o}
function toiNhac(n){                                // ba lần nhắc tới, để homelab báo ra điện thoại khi robot tắt
  const o=[];let t=n.t;for(let i=0;i<(n.lap?3:1)&&t;i++){o.push({t,nd:ndNhac(n)});if(n.lap)t=lanKe(n.lap,t)}return{...n,toi:o}}
function matKho(b){                                 // một kho biến mất hẳn (không phải rỗng) là bị mất, không phải người dùng xóa: lấy lại từ homelab
  let mat=false;for(const k in KHO_DB)if(localStorage.getItem(k)===null){for(const ma in b.m)if(b.m[ma].l===KHO_DB[k]){delete b.m[ma];mat=true}}
  if(mat)b.tu=0}
let choDB=null;
async function motLuot(cho){                        // trả về true nếu còn việc phải làm ngay
  const n=congDB(),b={doi:null,tu:0,lech:0,m:{},...LAY('chatbox-bong',{})};
  matKho(b);napKho();
  const nhanL=b.loai||['nhac','nho','tom','ds'],co=dangCo(),gui=[],nay=Date.now()+b.lech;   // loại nào cổng này chưa biết thì giữ ở máy, gửi là hỏng cả lượt
  if(b.doi){
    for(const[ma,x]of co){const s=b.m[ma];if((!s||s.j!==x.j)&&nhanL.includes(x.l))gui.push({ma,loai:x.l,luc:Math.max(nay,s?s.luc+1:0),nd:x.l==='nhac'?toiNhac(x.n):x.n})}
    for(const ma in b.m)if(!co.has(ma)&&nhanL.includes(b.m[ma].l))gui.push({ma,loai:b.m[ma].l,luc:Math.max(nay,b.m[ma].luc+1),nd:null})}
  const dot=gui.slice(0,200),daGui=new Map(dot.map(x=>[x.ma,x.nd===null?null:co.get(x.ma).j])),bao=baoDB();
  let het=false;const c=new AbortController(),h=setTimeout(()=>{het=true;c.abort()},40000);if(!dot.length)choDB=c;
  let kq;try{
    const r=await fetch(n.dc+'/dong-bo',{method:'POST',signal:c.signal,referrerPolicy:'no-referrer',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+n.khoa},
      body:JSON.stringify({may:MAY,doi:b.doi,tu:b.tu,muc:dot,cho:dot.length||!b.doi?0:cho,...(bao===undefined?{}:{bao})})});
    if(!r.ok)throw Object.assign(Error('HTTP '+r.status),{ma:r.status});kq=await r.json();
    if(!Array.isArray(kq.muc)||typeof kq.doi!=='string')throw Error('homelab trả lời lạ')
  }catch(e){throw het?Error('chờ quá lâu'):e}
  finally{clearTimeout(h);choDB=null}
  napKho();const giu=dangCo();let ve=false;          // giu: kho lúc này, có thể vừa đổi trong khi chờ mạng
  if(kq.lai){                                        // homelab chưa nhận gì của lượt này
    daGui.clear();const con=new Set(kq.muc.map(x=>x.ma));
    for(const ma in b.m)if(!con.has(ma)){const s=b.m[ma];if(kq.lai==='cu'&&giu.has(ma)&&giu.get(ma).j===s.j){BO[s.l](ma);ve=true}delete b.m[ma]}}
  for(const x of kq.muc){
    if(!BO[x.loai])continue;                         // loại mới của bản sau: để yên
    const s=x.nd===null?null:GON[x.loai](x.nd);if(x.nd!==null&&s===null)continue;
    const j=s===null?null:JSON.stringify(s),g=giu.has(x.ma)?giu.get(x.ma).j:null,goc=daGui.has(x.ma)?daGui.get(x.ma):b.m[x.ma]?b.m[x.ma].j:null;
    if(g!==j&&g===goc){if(j===null)BO[x.loai](x.ma);else THEM[x.loai](x.ma,s);ve=true}   // g khác gốc: vừa sửa ở đây trong khi chờ, lượt sau gửi lên
    if(j===null)delete b.m[x.ma];else b.m[x.ma]={l:x.loai,j,luc:x.luc}}
  if(ve)catHet();
  const lech=kq.gio-Date.now();CAT('chatbox-bong',{doi:kq.doi,...(Array.isArray(kq.loai)?{loai:kq.loai}:{}),tu:kq.stt,lech:Math.abs(lech)>2000?lech:0,m:b.m});
  LOI_DB.luc=Date.now();LOI_DB.loi='';const moi=!DB_OK;DB_OK=true;if(ve||moi)sauDB(moi);
  return!!kq.lai||gui.length>dot.length}
const ngu=ms=>new Promise(r=>{const h=setTimeout(r,ms);ngu.day=()=>{clearTimeout(h);r()}});ngu.day=()=>{};
async function vongDB(){                            // chạy tới khi trang bị che; có thay đổi ở nhà là nhận ngay, có thay đổi ở đây là gửi ngay
  let hong=0,dau=true;                              // lượt đầu không chờ tin mới, để biết ngay là đã khớp
  for(;;){
    if(document.hidden)return;
    if(!congDB()){await ngu(5000);continue}
    try{const con=await motLuot(dau?0:25);hong=0;dau=false;veDB();if(!con)await ngu(150)}
    catch(e){
      if(e.name==='AbortError')continue;             // có thay đổi ở đây nên thôi chờ
      if(e.ma===404){if(DB_OK){DB_OK=false;CAT('chatbox-bong',{});sauDB(true)}LOI_DB.loi='Cổng homelab chưa có đồng bộ';await ngu(600000);continue}
      LOI_DB.loi=e.ma===401||e.ma===403?'Khóa không đúng hoặc đã bị bỏ':e.ma?'Homelab báo lỗi '+e.ma:'Chưa nối được với homelab';
      if(!hong&&typeof ghi==='function')ghi('chưa đồng bộ được: '+(e.message||e));sauDB(false);
      await ngu(Math.min(5000*2**hong++,60000))}}}
function chayDB(){                                  // nhiều thẻ cùng mở thì chỉ thẻ đang xem đồng bộ. Thẻ bị che phải nhả khóa ngay, kẻo thẻ đang xem chờ mãi
  if(!navigator.locks)return;
  let dang=false;const giu=()=>{if(dang||document.hidden)return;dang=true;navigator.locks.request('chatbox-dong-bo-2',vongDB).catch(()=>{}).then(()=>{dang=false;setTimeout(giu,500)})};
  coDoi=()=>{if(choDB)choDB.abort()};
  addEventListener('storage',e=>{if(KHO_DB[e.key]){napKho();coDoi();sauDB(false)}});
  addEventListener('online',()=>ngu.day());document.addEventListener('visibilitychange',()=>{if(document.hidden)coDoi();ngu.day();giu()});
  giu()}
