// Âm lịch và nhắc lặp lại: chỉ tính toán, không đụng màn hình. Dùng chung cho robot và trang điện thoại.
'use strict';
const luc=t=>new Date(t).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',...(new Date(t).toDateString()===new Date().toDateString()?{}:{day:'2-digit',month:'2-digit'})});
// ---------- âm lịch và nhắc lặp lại ----------
// Mỗi năm âm 2024-2070 một số: (số ngày từ 1/1 tới Tết)<<17 | tháng đủ 30 ngày <<4 | tháng nhuận. Tính theo giờ Việt Nam (UTC+7).
const AM_DAU=2024,AM_BANG='34yzk 27y3a 3onyo 2tos0 1zc6t 3d7lc 2id9s 1qrab 386n4 2ebsb 3uo80 2zqds 265rq 3jbo0 2nxe8 1tfp1 3ahn4 2g42o 1pe76 35kbk 2c11z 3p6xc 2u1jk 201qt 3g0v4 2ihjk 1r06b 38hb4 2gd9k 3s4kw 2zwps 24rc6 3jbu8 2nzj4 1tkd0 3azio 2ijds 1lgs3 32hps 28ipj 3ohps 2r99s 203vp 3g334 2lphs 1rulg 38ckg'.split(' ').map(x=>parseInt(x,36));
const soNgay=d=>Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5),tuNgay=n=>{const u=new Date(n*864e5);return new Date(u.getUTCFullYear(),u.getUTCMonth(),u.getUTCDate())};
function thangAm(y){                                // các tháng của năm âm: [tháng, nhuận, ngày đầu, số ngày]
  const v=AM_BANG[y-AM_DAU];if(v===undefined)return[];
  const nh=v&15,o=[];let n=Date.UTC(y,0,1)/864e5+Math.floor(v/131072);
  for(let i=0;i<(nh?13:12);i++){const dai=29+(v>>(4+i)&1);o.push([nh&&i>=nh?i:i+1,nh&&i===nh?1:0,n,dai]);n+=dai}
  return o}
function amLich(d){                                 // {d,m,y,nhuan,dai}, hoặc null khi ngoài bảng
  const n=soNgay(d);for(const y of[d.getFullYear(),d.getFullYear()-1])for(const[m,nh,dau,dai]of thangAm(y))if(n>=dau&&n<dau+dai)return{d:n-dau+1,m,y,nhuan:nh,dai};
  return null}
const amNoi=a=>`${a.d===15?'rằm':a.d===1?'mùng một':'ngày '+a.d} tháng ${a.m===1?'giêng':a.m===12?'chạp':a.m}${a.nhuan?' nhuận':''}`;
const TEN_THU=['chủ nhật','thứ hai','thứ ba','thứ tư','thứ năm','thứ sáu','thứ bảy'],GIO_=/^([01]?\d|2[0-3]):([0-5]\d)$/;
function chuanLap(x){                               // kiểm tra kiểu lặp do AI hoặc tệp sao lưu đưa vào; sai thì trả về chuỗi lỗi
  if(!x||!['ngay','tuan','thang','nam'].includes(x.k))return'Kiểu lặp không hợp lệ';
  const so=(v,a,b)=>[...new Set((Array.isArray(v)?v:v===undefined||v===null?[]:[v]).map(Number))].filter(n=>Number.isInteger(n)&&n>=a&&n<=b).sort((p,q)=>p-q);
  const g=GIO_.exec(x.gio),l={k:x.k,gio:g?g[1].padStart(2,'0')+':'+g[2]:'',truoc:so(x.truoc,0,30)[0]||0};
  if(!g)return'Thiếu giờ nhắc, dạng HH:mm. Hãy hỏi lại người dùng';
  if(x.k==='tuan'){l.thu=so(x.thu,0,6);if(!l.thu.length)return'Thiếu thứ trong tuần'}
  if(x.k==='thang'||x.k==='nam'){l.am=!!x.am;l.d=so(x.d,1,l.am?30:31);if(!l.d.length)return'Thiếu ngày trong tháng'}
  if(x.k==='nam'){l.m=so(x.m,1,12)[0];if(!l.m)return'Thiếu tháng';if(!l.am&&l.d[0]>new Date(2024,l.m,0).getDate())return'Không có ngày này'}
  return l}
function dungNgay(l,n){                             // ngày n (đếm từ 1970) có đúng lịch lặp không. Tháng thiếu ngày thì tính vào ngày cuối tháng
  if(l.k==='ngay')return true;
  const d=tuNgay(n);if(l.k==='tuan')return l.thu.includes(d.getDay());
  const a=l.am?amLich(d):{d:d.getDate(),m:d.getMonth()+1,dai:new Date(d.getFullYear(),d.getMonth()+1,0).getDate()};
  return!!a&&(l.k==='thang'||(a.m===l.m&&!a.nhuan))&&(l.d.includes(a.d)||(a.d===a.dai&&l.d.some(x=>x>a.dai)))}
function lanKe(l,sau){                              // lần nhắc đầu tiên sau thời điểm này, 0 là không còn
  const[h,m]=l.gio.split(':').map(Number),n0=soNgay(new Date(sau));
  for(let i=0;i<800;i++)if(dungNgay(l,n0+i+l.truoc)){const t=tuNgay(n0+i).setHours(h,m,0,0);if(t>sau)return t}
  return 0}
function lapNoi(l){                                 // "mỗi ngày", "thứ hai đến thứ sáu hằng tuần"…
  const nt=a=>a.length>1?a.slice(0,-1).join(', ')+' và '+a[a.length-1]:a[0],tr=l.truoc?`, báo trước ${l.truoc} ngày`:'';
  if(l.k==='ngay'||(l.k==='tuan'&&l.thu.length===7))return'mỗi ngày';
  if(l.k==='tuan')return(l.thu.join()==='1,2,3,4,5'?'thứ hai đến thứ sáu':nt([...l.thu].sort((a,b)=>(a||7)-(b||7)).map(x=>TEN_THU[x])))+' hằng tuần'+tr;
  if(l.k==='thang')return(l.am?nt(l.d.map(x=>x===1?'mùng một':x===15?'rằm':'ngày '+x))+' âm lịch':'ngày '+nt(l.d))+' hằng tháng'+tr;
  return'ngày '+nt(l.d)+' tháng '+l.m+(l.am?' âm lịch':'')+' hằng năm'+tr}
const ndNhac=x=>(x.lap&&x.lap.truoc?(x.lap.truoc===1?'Ngày mai':x.lap.truoc+' ngày nữa')+': ':'')+x.nd;
