// Kho lưu trong trình duyệt, dùng chung cho robot và trang điện thoại.
'use strict';
const LAY=(k,m)=>{try{return JSON.parse(localStorage.getItem(k))||m}catch(e){return m}};
const CAT=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}if(KHO_DB[k])coDoi()};
const KHO_DB={'chatbox-nhac':'nhac','chatbox-nho':'nho','chatbox-tom':'tom','chatbox-dsach':'ds','chatbox-tu':'tu'};   // các kho được đồng bộ
let coDoi=()=>{};                                   // js/dong-bo.js thay bằng việc gọi đồng bộ ngay
let NHAC=LAY('chatbox-nhac',[]),NHO=LAY('chatbox-nho',[]);   // nhắc việc [{id,t,nd,lap,u}], điều đã nhớ [câu]
let TOM=LAY('chatbox-tom',[]),DSACH=LAY('chatbox-dsach',{});   // tóm tắt các lần nói chuyện [{t,nd}], và các danh sách {tên:[mục]}
let TU=LAY('chatbox-tu',[]);                          // tên riêng, từ riêng của nhà mà máy hay nghe nhầm [chữ]
let MAY=LAY('chatbox-may','');if(!MAY){MAY='m'+Array.from({length:4},()=>Math.random().toString(36).slice(2,6)).join('');CAT('chatbox-may',MAY)}
function bam(s){                                    // băm ngắn để nhận ra cùng một nội dung ở hai máy; không dùng cho bảo mật
  const n=h2=>{let a=0xdeadbeef^h2,b=0x41c6ce57^h2;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
    a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)};
  return n(1)+n(2)}
const maNhac=x=>'n-'+bam(JSON.stringify([x.nd,x.lap?chuanLap(x.lap):x.t]));   // hai máy cùng đặt một việc thì ra cùng một mã
