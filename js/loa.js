// Nhạc trong nhà, qua cổng robot-cong.
'use strict';
async function goiLoa(d){
  const n=nha();if(!n)return{loi:'Chưa nối với homelab nên chưa mở nhạc được'};
  let r;try{r=await goiNha(n,'/loa',{...d,loa:d.loa||C.loa})}catch(e){return{loi:'Homelab không trả lời'}}
  if(r.status===404)return{loi:'Cổng homelab chưa có phần nhạc, cần cập nhật'};
  return r.ok?await r.json():{loi:'Homelab báo lỗi '+r.status}}
async function dungLoa(p,a){                        // công cụ loa
  const d={lenh:a.lenh};for(const k of['tim','loai','loa'])if(a[k])d[k]=String(a[k]).slice(0,200);for(const k of['muc','thay_doi','phut'])if(a[k]!==undefined&&a[k]!==null&&a[k]!=='')d[k]=Number(a[k]);
  const k=await goiLoa(d);if(k.loi)return k;
  CAT('chatbox-loa-luc',Date.now());
  if(a.lenh==='phat'||a.lenh==='tiep_tuc'){p.vi='mở nhạc';p.ketThuc=true;if(!p.chu)setTimeout(()=>{if(P===p&&!p.nguon.size)dung('','mở nhạc')},8000)}   // nhạc đang phát mà còn nghe thì robot sẽ tưởng lời bài hát là người nói
  return k}
let daNho=false,hangLoa=Promise.resolve();
function nhacNho(nho){                              // vặn nhỏ nhạc khi robot nghe, nói hoặc reo chuông; cổng tự trả lại nếu robot quên
  if(nho?!(C.loaNho&&nha()&&Date.now()-LAY('chatbox-loa-luc',0)<432e5):!daNho)return;
  daNho=nho;hangLoa=hangLoa.then(()=>goiLoa({lenh:nho?'vat_nho':'tra_lai'}))}
setInterval(()=>{if(daNho)nhacNho(true)},60000);
function loaNoi(a,k){                               // câu trả lời ngay cho lệnh nhạc đơn giản, khỏi hỏi AI lượt nữa; '' là để AI nói
  if(k.loi)return'';
  switch(a.lenh){
    case'phat':return k.da_mo?`Mở ${deDoc(k.da_mo)} ở loa ${k.loa} nhé.`:'Phát tiếp nhé.';
    case'tam_dung':return'Dừng nhạc rồi nhé.';case'tiep_tuc':return'Phát tiếp nhé.';
    case'am_luong':return`Âm lượng ${k.am_luong} phần trăm.`;
    case'bai_sau':case'bai_truoc':return k.bai?`Đang phát ${deDoc(k.bai)}.`:'';
    case'hen_tat':return k.tat_sau_phut?`Nhạc sẽ tự tắt sau ${k.tat_sau_phut} phút.`:'';
  }return''}
function veLoa(){                                   // danh sách loa lấy từ homelab, chưa có thì vẫn giữ tên đã chọn
  const u=$('loa'),ve=ds=>{const v=u.value||C.loa;u.replaceChildren(new Option('Tự chọn',''),...[...new Set([...ds,...(C.loa?[C.loa]:[])])].map(x=>new Option(x,x)));u.value=v};ve([]);
  const n=nha();if(n)fetch(n.dc+'/loa',{headers:{Authorization:'Bearer '+n.khoa},referrerPolicy:'no-referrer',cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&Array.isArray(j.loa))ve(j.loa.map(String))}).catch(()=>{})}

congCu({chay:(a,p)=>dungLoa(p,a),
  dap:(a,k,cau)=>/(?:^|\s)(?:mấy giờ|thời tiết|là gì|vì sao|tại sao|thế nào|nhắc)(?=[\s,.?!]|$)/iu.test(cau)?'':loaNoi(a,k)},
  'loa','Điều khiển nhạc phát ra loa trong nhà từ kho nhạc riêng: chủ yếu là nhạc cổ điển và một ít nhạc Việt',{
    lenh:{type:'STRING',enum:['phat','tam_dung','tiep_tuc','bai_sau','bai_truoc','am_luong','dang_phat','hen_tat'],description:'phat: mở nhạc; am_luong: chỉnh to nhỏ; hen_tat: tự tắt sau một lúc; dang_phat: hỏi bài đang phát'},
    tim:chu_('Cho phat: tên bài, album, nghệ sĩ hoặc thể loại. Tên nước ngoài viết đúng chính tả gốc, giao hưởng là Symphony No., ví dụ "Beethoven Symphony No. 9". Bỏ trống là phát ngẫu nhiên'),
    loai:{type:'STRING',enum:['bai','album','nghe_si','the_loai'],description:'Chỉ điền khi người dùng nói rõ'},loa:chu_('Tên loa, chỉ khi người dùng nói rõ'),
    muc:{type:'INTEGER',description:'Âm lượng 0 đến 100'},thay_doi:{type:'INTEGER',description:'Tăng giảm âm lượng, ví dụ 10 hoặc -10'},phut:{type:'INTEGER',description:'Cho hen_tat: số phút, 0 là bỏ hẹn'}},['lenh']);
