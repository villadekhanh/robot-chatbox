// Nền chung: cài đặt, các bộ não AI, lưu trữ, nhật ký, trạng thái.
'use strict';
const CAC_MAU=['gemini-4-live','gemini-live-1'];      // dùng lần lượt: hết lượt mẫu này thì sang mẫu kia
const MAU_CHU=['gemini-3.5-flash-lite','gemini-3.1-flash-lite'];   // đường tiết kiệm: máy tự nghe, tự đọc
let HET={};try{HET=JSON.parse(localStorage.getItem('chatbox-het')||'{}')}catch(e){}
const danhHet=(m,ms)=>{HET[m]=Date.now()+ms;CAT('chatbox-het',HET)};
const MAU_TRA=['gemini-live-1','gemini-4-live'];      // khóa trả phí: mẫu có giảm giá phần nói lại đứng trước
// Đường giọng hay: khóa miễn phí trước, hết lượt thì khóa trả phí nếu chưa chạm mức trần trong ngày. {m: mẫu, tra, id: tên trong HET}
function chonMau(){
  const con=id=>!(HET[id]>Date.now()),m=C.khoa&&CAC_MAU.find(con);if(m)return{m,tra:false,id:m};
  const t=conTien()&&MAU_TRA.find(x=>con('tra|'+x));return t?{m:t,tra:true,id:'tra|'+t}:null}
const DIA_CHI='wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';
const DEM=.3;                    // giây âm thanh để dành trước khi phát, chống đứt tiếng
const IM_LANG=90000;             // không ai nói gì thì tự nghỉ, để đỡ tốn lượt dùng
const $=i=>document.getElementById(i);
const MAC={khoa:'',ten:'Bống',goi:'bạn',xung:'mình',tinh:'Vui vẻ, thân thiện, hơi hài hước, trả lời ngắn gọn.',giong:'Kore',tim:true,ngat:false,sang:true,noi:'hcm',vai:'chinh',duong:'tudong',tinBat:true,tinGio:'06:15',loa:'',loaNho:true,nhoChuyen:true,saoNha:true,khoaTra:'',tran:'0.5',gopY:true};
const GIONG={Kore:'Kore',Puck:'Puck',Charon:'Charon',Aoede:'Aoede',Fenrir:'Fenrir',Zephyr:'Zephyr'};
let C={...MAC};try{C={...MAC,...JSON.parse(localStorage.getItem('chatbox')||'{}')}}catch(e){}
const VAI={
  chinh:{ten:'Mặc định'},
  tienganh:{ten:'Bạn học tiếng Anh',ma:'en-US',vai:'Bạn đang đóng vai người bạn luyện tiếng Anh. Nói tiếng Anh đơn giản, chậm, rõ, mỗi lượt một câu hỏi ngắn. Khi người học sai, sửa nhẹ nhàng và giải thích thật ngắn bằng tiếng Việt, rồi mời nói lại.'},
  kechuyen:{ten:'Người kể chuyện',vai:'Bạn đang đóng vai người kể chuyện cho trẻ nhỏ. Kể từng đoạn ngắn, giọng ấm áp, giàu hình ảnh, nội dung lành mạnh, thỉnh thoảng hỏi bé muốn chuyện đi tiếp thế nào.'},
  daubep:{ten:'Đầu bếp',vai:'Bạn đang đóng vai đầu bếp gia đình Việt. Gợi ý món từ nguyên liệu sẵn có, hướng dẫn từng bước một rồi đợi người nấu nói "xong" mới sang bước sau. Chủ động đề nghị hẹn giờ khi cần đun hoặc hầm.'}};
const LAY=(k,m)=>{try{return JSON.parse(localStorage.getItem(k))||m}catch(e){return m}},CAT=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let NHAC=LAY('chatbox-nhac',[]),NHO=LAY('chatbox-nho',[]);
let TOM=LAY('chatbox-tom',[]),DSACH=LAY('chatbox-dsach',{});   // tóm tắt các lần nói chuyện [{t,nd}], và các danh sách {tên:[mục]}
// các bộ não AI cho đường tiết kiệm, dùng lần lượt từ trên xuống. Mục "gemini" dùng khóa C.khoa và MAU_CHU
const HANG={openai:['OpenAI','https://api.openai.com/v1'],openrouter:['OpenRouter','https://openrouter.ai/api/v1'],groq:['Groq','https://api.groq.com/openai/v1'],deepseek:['DeepSeek','https://api.deepseek.com'],mistral:['Mistral','https://api.mistral.ai/v1'],xai:['xAI','https://api.x.ai/v1'],khac:['Tự nhập','']};
const dcDung=d=>{try{const u=new URL(d);return !u.username&&!u.search&&!u.hash&&(u.protocol==='https:'||(u.protocol==='http:'&&/^(localhost|127\.0\.0\.1)$/.test(u.hostname)))}catch(e){return false}};
function chuanNao(ds){
  const id=new Set(),o=[];
  for(const n of Array.isArray(ds)?ds:[]){
    if(!n||!n.id||id.has(String(n.id)))continue;
    if(n.id==='gemini')o.push({id:'gemini',loai:'gemini',ten:'Gemini'});
    else if(typeof n.dc==='string'&&dcDung(n.dc)&&typeof n.mau==='string'&&n.mau.trim())o.push({id:String(n.id),loai:'openai',ten:String(n.ten||'AI').slice(0,40),dc:n.dc.replace(/\/+$/,''),khoa:typeof n.khoa==='string'?n.khoa.trim():'',mau:n.mau.trim(),hinh:!!n.hinh,...(n.nhac?{nhac:true}:{})});
    else continue;
    id.add(String(n.id));
  }
  if(!id.has('gemini'))o.unshift({id:'gemini',loai:'gemini',ten:'Gemini'});
  return o;
}
let NAO=chuanNao(LAY('chatbox-nao',[]));
const naoDung=()=>NAO.filter(n=>n.loai!=='gemini'||C.khoa),khoaNao=n=>n.loai==='gemini'?'gemini':n.id+'|'+n.mau;
for(const v in VAI)$('vai').add(new Option(VAI[v].ten,v));
for(const g in GIONG)$('giong').add(new Option(GIONG[g],g));

let NK=[];try{NK=JSON.parse(localStorage.getItem('chatbox-nk')||'[]')}catch(e){}
const che=(t,...them)=>{t=String(t);for(const k of [C.khoa,C.khoaTra,...NAO.map(n=>n.khoa),...them])if(k&&k.length>5)t=t.split(k).join('***');return t.replace(/AIza[\w-]+|key=[^&\s]+|\b(sk|gsk|xai)-[\w*.-]+|\bgsk_[\w*.-]+/g,'***')};
const ghi=t=>{NK.push(new Date().toLocaleTimeString('vi-VN')+' '+che(t));NK=NK.slice(-40);try{localStorage.setItem('chatbox-nk',JSON.stringify(NK))}catch(e){}};
let P=null;                      // phiên đang chạy
let khoaMan=null,hen;
const trangThai=s=>{document.body.dataset.s=s};
const noi=t=>{$('chu').textContent=t};
