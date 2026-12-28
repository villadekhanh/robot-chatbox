// Ước tính tiền Gemini Live.
'use strict';
// USD cho 1 triệu token, theo ai.google.dev/gemini-api/docs/pricing ngày 27/12/2026. Lượt miễn phí cũng tính thử, để biết nếu trả tiền thì tốn bao nhiêu.
const GIA={vao:{TEXT:.75,AUDIO:3,IMAGE:1,VIDEO:1},ra:{TEXT:4.5,AUDIO:12},nho:{'gemini-live-1':.05}};
let TIEN=LAY('chatbox-tien',{});                    // {'2026-12-27': {tra, thu}}: đã trả, và tính thử của lượt miễn phí
const homNay=()=>new Date().toLocaleDateString('sv-SE'),daTra=()=>(TIEN[homNay()]||{}).tra||0,conTien=()=>!!C.khoaTra&&daTra()<(Number(C.tran)||0);
function giaToken(u,mau){                            // tiền của một lần Google báo số token
  const so=x=>Math.max(0,Number(x)||0),gom=(ds,tong,loai)=>{const o={};let c=0;for(const d of ds||[]){const n=so(d.tokenCount);o[d.modality]=(o[d.modality]||0)+n;c+=n}if(so(tong)>c)o[loai]=(o[loai]||0)+so(tong)-c;return o};   // phần không ghi loại thì tính theo giá âm thanh
  const vao=gom(u.promptTokensDetails,u.promptTokenCount,'AUDIO'),nho=gom(u.cacheTokensDetails,u.cachedContentTokenCount,'TEXT'),ra=gom(u.responseTokensDetails,u.responseTokenCount,'AUDIO'),cu=gom(u.toolUsePromptTokensDetails,u.toolUsePromptTokenCount,'TEXT'),h=GIA.nho[mau]===undefined?1:GIA.nho[mau];
  let t=so(u.thoughtsTokenCount)*GIA.ra.TEXT;
  for(const k in vao)t+=(vao[k]-Math.min(vao[k],nho[k]||0)*(1-h))*(GIA.vao[k]||3);
  for(const k in cu)t+=cu[k]*(GIA.vao[k]||3);for(const k in ra)t+=ra[k]*(GIA.ra[k]||12);
  return t/1e6}
function congTien(p,t){
  if(!(t>0))return;const n=homNay(),x=TIEN[n]||(TIEN[n]={tra:0,thu:0}),k=p.tra?'tra':'thu';x[k]=(x[k]||0)+t;p.tien=(p.tien||0)+t;
  for(const d of Object.keys(TIEN).sort().slice(0,-62))delete TIEN[d];CAT('chatbox-tien',TIEN)}
function nhanToken(p,u){                             // trong một lượt Google có thể báo lại số lớn dần: thay số cũ; sau khi gọi công cụ là lần tính mới: cộng thêm
  const l=p.luotT||(p.luotT=[]),c=l[l.length-1];if(c&&c.promptTokenCount===u.promptTokenCount&&(Number(u.responseTokenCount)||0)>=(Number(c.responseTokenCount)||0))l[l.length-1]=u;else l.push(u);
  const t=l.reduce((s,x)=>s+giaToken(x,p.mau),0);congTien(p,t-(p.luotTien||0));p.luotTien=Math.max(t,p.luotTien||0)}
function chotLuot(p){                                // hết một lượt; Google không báo token thì tự ước theo số giây, để mức trần vẫn có tác dụng
  if(p.luotT){const u=p.luotT[p.luotT.length-1];ghi(`token vào ${u.promptTokenCount||0} (nhớ sẵn ${u.cachedContentTokenCount||0}) ra ${u.responseTokenCount||0}, ${p.luotT.length} lần, ${p.tra?'trả':'tính thử'} $${(p.luotTien||0).toFixed(4)}`)}
  else if(p.giayNoi>0)congTien(p,(p.giayNoi*25*GIA.ra.AUDIO+(p.giayCu||0)*25*GIA.vao.AUDIO+5000*GIA.vao.TEXT)/1e6);
  p.giayCu=(p.giayCu||0)+(p.giayNoi||0)+8;p.giayNoi=0;p.luotT=null;p.luotTien=0}
const usd=x=>'$'+(x<.1&&x>0?x.toFixed(3):x.toFixed(2));
function veTien(){
  const n=homNay(),th=n.slice(0,7),cong=(k,f)=>Object.entries(TIEN).filter(([d])=>f(d)).reduce((s,[,x])=>s+(x[k]||0),0),ng=Object.keys(TIEN).filter(d=>TIEN[d].tra+TIEN[d].thu>0),tb=ng.length?ng.reduce((s,d)=>s+TIEN[d].tra+TIEN[d].thu,0)/ng.length:0;
  $('tien').textContent=`Đã trả: hôm nay ${usd(cong('tra',d=>d===n))}, tháng này ${usd(cong('tra',d=>d.startsWith(th)))}.\nLượt miễn phí nếu phải trả: hôm nay ${usd(cong('thu',d=>d===n))}, tháng này ${usd(cong('thu',d=>d.startsWith(th)))}.`+(ng.length?`\nTính cả hai, mỗi ngày có dùng khoảng ${usd(tb)}, tức ${usd(tb*30)} một tháng.`:'')}
