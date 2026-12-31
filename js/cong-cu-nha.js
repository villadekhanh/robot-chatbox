// Công cụ của nhà: homelab khai danh sách, robot tự nhận, thêm dịch vụ mới không cần ra bản robot mới.
'use strict';
let NHA_CO=[];                                      // tên các công cụ đang mượn của homelab
function nhanCongCu(ds){
  for(const t of NHA_CO){delete CU[t];const i=CONG_CU.findIndex(f=>f.name===t);if(i>=0)CONG_CU.splice(i,1)}NHA_CO=[];
  for(const x of Array.isArray(ds)?ds.slice(0,30):[]){
    if(!x||!/^[a-z][a-z0-9_]{2,40}$/.test(x.ten)||Object.hasOwn(CU,x.ten)||typeof x.mo_ta!=='string')continue;
    const ts=x.tham_so&&Object.keys(x.tham_so).length?x.tham_so:null;
    congCu({chay:async(a,p)=>{const n=nha();if(!n)return{loi:'Chưa nối với homelab'};
      let r;try{r=await goiNha(n,'/cong-cu/'+x.ten,a||{},x.lau?45000:10000)}catch(e){return{loi:'Homelab không trả lời, có thể đang tắt'}}
      return r.ok?choDongY(p,await r.json()):{loi:'Homelab chưa làm được việc này'}},
      lau:!!x.lau,dap:(a,k)=>typeof k.doc==='string'?k.doc:''},x.ten,x.mo_ta.slice(0,500),ts,ts?(x.bat_buoc||[]):undefined);
    NHA_CO.push(x.ten)}
  if(!CU.dong_y_viec&&ds&&Array.isArray(ds)&&ds.some(x=>x&&x.xac_nhan&&NHA_CO.includes(x.ten))){
    congCu({chay:(a,p)=>{const c=p.choXN;if(!c)return{loi:'Không có việc nào đang chờ đồng ý'};
      return p.chu||!dongY(p.cauDay)?{loi:'Chưa nghe người dùng đồng ý rõ ràng, việc chưa được giao. Hỏi lại một câu ngắn'}:guiDongY(p)}},
      'dong_y_viec','Gọi ngay khi người dùng vừa đồng ý với câu hỏi xác nhận của robot');NHA_CO.push('dong_y_viec')}}
// ---------- việc phải được người dùng gật đầu: homelab giữ sẵn việc, mã nằm ở đây chứ không đưa cho AI ----------
const CO_Y=/(?:^| )(?:ừ|ừm|ờ|vâng|dạ|đúng|đồng ý|ok|okay|oke|ô kê|được|có|chuẩn|phải|chính xác|giao đi|làm đi|gửi đi|duyệt)(?= |$)/u,THUA_Y=new Set('ừ ừm ờ à vâng dạ đúng đồng ý ok okay oke ô kê được có chuẩn phải chính xác giao làm gửi duyệt đi rồi luôn nhé nha nhá ạ em anh chị vậy đó cứ thế'.split(' '));
const cauTron=t=>String(t||'').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const dongY=t=>{const x=cauTron(t);return CO_Y.test(x)&&x.split(' ').every(w=>THUA_Y.has(w))};   // cả câu chỉ gồm lời đồng ý; còn ý khác thì không tính
const tuChoi=t=>/^(?:thôi|không|khoan|hủy|đừng|bỏ)(?: (?:thôi|không|khoan|hủy|đừng|bỏ|đi|giao|làm|nữa|cần|đồng|ý|nhé|em|ạ|đã|rồi))*$/u.test(cauTron(t));
function choDongY(p,k){
  const x=k&&k.xac_nhan;if(!x||typeof x.ma!=='string'||typeof x.cau!=='string')return k;
  p.choXN={ma:x.ma,cau:x.cau,t:Date.now(),moi:true};return{chua_giao:true,doc_nguyen_van:x.cau,dan:'Đọc nguyên văn câu này rồi chờ người dùng trả lời. Việc chưa được giao; người dùng sửa ý thì gọi lại công cụ với nội dung mới'}}
const hoiDongY=p=>{const c=p.choXN;if(!c||!c.moi)return'';c.moi=false;return c.cau};   // robot tự đọc, không để AI nói lại theo ý nó
async function guiDongY(p){
  const c=p.choXN,n=nha();p.choXN=null;if(!n||Date.now()-c.t>120000)return{loi:'Việc này chờ lâu quá nên đã bỏ, nói lại giúp nhé.'};
  try{const r=await goiNha(n,'/xac-nhan',{ma:c.ma});if(!r.ok)throw 0;const k=await r.json();ghi('đồng ý việc của nhà');if(typeof k.ma==='number'){CAT('chatbox-viec-bot',[...LAY('chatbox-viec-bot',[]),{ma:k.ma,t:Date.now()}].slice(-20))}return k}
  catch(e){return{loi:'Homelab không trả lời, chưa rõ việc đã giao chưa. Hỏi lại xem bot đang làm gì nhé.'}}}
async function traLoiDongY(p,cau){                  // đường tiết kiệm: trả về câu robot nói, '' là để AI lo
  const c=p.choXN;if(!c)return'';
  if(dongY(cau)){const k=await guiDongY(p);return k.loi||k.noi||'Xong rồi nhé.'}
  p.choXN=null;return tuChoi(cau)&&Date.now()-c.t<120000?'Vâng, bỏ việc đó nhé.':''}
// ---------- bot làm xong thì robot tự đọc: lúc rảnh, không đọc ban đêm ----------
let dangXemBot=false,BOT_NOI=[],xemBotLuc=0;
async function xemViecBot(){
  const ds=LAY('chatbox-viec-bot',[]),n=nha();if(!n||!ds.length||dangXemBot||document.hidden)return;
  if(!ds.some(x=>Date.now()-x.t<180000)&&Date.now()-xemBotLuc<10000)return;xemBotLuc=Date.now();dangXemBot=true;   // việc vừa giao thì hỏi dày, việc lâu thì thưa
  try{const r=await goiNha(n,'/viec-bot',{ma:ds.map(x=>x.ma)});if(!r.ok)return;const kq=(await r.json()).viec||[],nho=x=>LAY('chatbox-viec-bot',[]).find(y=>y.ma===x.ma);
    BOT_NOI=kq.filter(x=>x.tt==='xong'||x.tt==='loi'||x.tt==='mat'||(x.tt==='duyet'&&!(nho(x)||{}).duyet));
    const het=BOT_NOI.filter(x=>!x.noi).map(x=>x.ma);if(het.length){CAT('chatbox-viec-bot',LAY('chatbox-viec-bot',[]).filter(x=>!het.includes(x.ma)));BOT_NOI=BOT_NOI.filter(x=>x.noi)}
    docViecBot()}catch(e){}finally{dangXemBot=false}}
function docViecBot(){
  if(!P&&sapBanTin())return;                         // để bản tin sáng đọc luôn một thể
  if(P&&BOT_NOI.length&&P.chu&&P.tai&&!P.tai.coTieng&&!P.choXN){try{P.tai.abort()}catch(e){}return}   // đang nghe mà chưa ai nói: ngừng nghe, docBotGiuaChung đọc rồi nghe tiếp
  const g=new Date().getHours();if(!BOT_NOI.length||P||dangTin||g<6||g>=22||document.hidden||!$('cai').hidden||!$('bao').hidden)return;
  docTo(layBotNoi(),'Bot có kết quả','hết kết quả của bot')}
function docBotGiuaChung(p){
  if(!BOT_NOI.length||p.choXN)return false;
  p.trong=0;const d=p.doc=taoDoc(p);d.phat(layBotNoi());d.het();return true}
let TIN_DA_DOC=[];                                  // các tin robot vừa tự đọc trong 2 giờ gần nhất, để hỏi lại được
const ghiDaDoc=nd=>{nd=String(nd||'').trim();if(!nd)return;TIN_DA_DOC=[...TIN_DA_DOC.filter(x=>Date.now()-x.t<7200000),{t:Date.now(),nd:nd.slice(0,220)}].slice(-5)};
function layBotNoi(){
  const ds=BOT_NOI;BOT_NOI=[];ghi('đọc kết quả của bot');
  CAT('chatbox-viec-bot',LAY('chatbox-viec-bot',[]).flatMap(y=>{const x=ds.find(z=>z.ma===y.ma);return!x?[y]:x.tt==='duyet'?[{...y,duyet:1}]:[]}));
  const kq=ds.map(x=>x.noi).join(' ');ghiDaDoc(kq);return kq}
// ---------- homelab có điều muốn báo: robot nhận rồi đọc, robot không nhận thì homelab gửi ra điện thoại ----------
let TIN_NHA=[],dangLayBao=false,nghiBao=0;
const raNoi=()=>{const g=new Date().getHours();return!P&&!dangTin&&g>=6&&g<22&&!document.hidden&&$('cai').hidden&&$('bao').hidden};
async function layBao(){                            // chỉ nhận khi đọc được ngay, vì nhận rồi thì không nơi nào báo nữa
  const n=C.saoNha&&DB_OK&&nha();if(!n||dangLayBao||Date.now()<nghiBao)return;dangLayBao=true;
  try{const r=await goiNha(n,'/bao',{may:MAY});if(r.status===404||r.status===403){nghiBao=Date.now()+36e5;return}
    if(r.ok)TIN_NHA.push(...((await r.json()).noi||[]).filter(x=>typeof x==='string'))}catch(e){}finally{dangLayBao=false}}
async function xemBao(){
  if(!raNoi()||sapBanTin())return;if(!TIN_NHA.length)await layBao();
  if(TIN_NHA.length&&raNoi()){const nd=TIN_NHA.splice(0).join(' ');ghiDaDoc(nd);docTo(`${C.goi[0].toUpperCase()+C.goi.slice(1)} ơi. `+nd,'Homelab có điều cần báo','hết tin homelab')}}
setInterval(xemBao,30000);
async function doiKhoa(){                           // đang dùng khóa chung của cổng thì xin khóa riêng, để mất máy chỉ phải bỏ một khóa
  const n=C.saoNha&&DB_OK&&nha();if(!n||P||!n.khoa||n.khoa.startsWith('tb-')||!$('cai').hidden)return;
  try{const r=await goiNha(n,'/thiet-bi',{may:MAY});if(!r.ok)return;const k=(await r.json()).khoa;if(!/^tb-[\w-]{20,}$/.test(k))return;
    const t=await fetch(n.dc+'/models',{headers:{Authorization:'Bearer '+k},referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(t.ok&&NAO.includes(n)&&$('cai').hidden){n.khoa=k;luuNao();ghi('đã đổi sang khóa riêng của robot')}}catch(e){}}
async function layCongCu(){
  const n=nha();if(!n){nhanCongCu([]);return}
  try{const r=await fetch(n.dc+'/cong-cu',{headers:{Authorization:'Bearer '+n.khoa},referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(r.status===404){CAT('chatbox-cong-cu',[]);nhanCongCu([]);return}if(!r.ok)return;
    const ds=(await r.json()).cong_cu;if(JSON.stringify(ds)===JSON.stringify(LAY('chatbox-cong-cu',[])))return;
    CAT('chatbox-cong-cu',ds);if(!P)nhanCongCu(ds)}catch(e){}}   // mất mạng thì giữ danh sách lần trước
nhanCongCu(LAY('chatbox-cong-cu',[]));setInterval(xemViecBot,2500);setInterval(()=>{if(!P){nhanCongCu(LAY('chatbox-cong-cu',[]));layCongCu();doiKhoa()}},3600000);setTimeout(doiKhoa,60000);
