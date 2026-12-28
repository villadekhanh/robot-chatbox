// Công cụ của nhà: homelab khai danh sách, robot tự nhận, thêm dịch vụ mới không cần ra bản robot mới.
'use strict';
let NHA_CO=[];                                      // tên các công cụ đang mượn của homelab
function nhanCongCu(ds){
  for(const t of NHA_CO){delete CU[t];const i=CONG_CU.findIndex(f=>f.name===t);if(i>=0)CONG_CU.splice(i,1)}NHA_CO=[];
  for(const x of Array.isArray(ds)?ds.slice(0,30):[]){
    if(!x||!/^[a-z][a-z0-9_]{2,40}$/.test(x.ten)||Object.hasOwn(CU,x.ten)||typeof x.mo_ta!=='string')continue;
    const ts=x.tham_so&&Object.keys(x.tham_so).length?x.tham_so:null;
    congCu({chay:async a=>{const n=nha();if(!n)return{loi:'Chưa nối với homelab'};
      let r;try{r=await goiNha(n,'/cong-cu/'+x.ten,a||{})}catch(e){return{loi:'Homelab không trả lời, có thể đang tắt'}}
      return r.ok?await r.json():{loi:'Homelab chưa làm được việc này'}}},x.ten,x.mo_ta.slice(0,500),ts,ts?(x.bat_buoc||[]):undefined);
    NHA_CO.push(x.ten)}}
async function layCongCu(){
  const n=nha();if(!n){nhanCongCu([]);return}
  try{const r=await fetch(n.dc+'/cong-cu',{headers:{Authorization:'Bearer '+n.khoa},referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(r.status===404){CAT('chatbox-cong-cu',[]);nhanCongCu([]);return}if(!r.ok)return;
    const ds=(await r.json()).cong_cu;if(JSON.stringify(ds)===JSON.stringify(LAY('chatbox-cong-cu',[])))return;
    CAT('chatbox-cong-cu',ds);if(!P)nhanCongCu(ds)}catch(e){}}   // mất mạng thì giữ danh sách lần trước
nhanCongCu(LAY('chatbox-cong-cu',[]));setInterval(()=>{if(!P){nhanCongCu(LAY('chatbox-cong-cu',[]));layCongCu()}},3600000);
