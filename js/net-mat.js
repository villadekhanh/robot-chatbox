// Nét mặt, lắc đầu, gật đầu.
'use strict';
const MAT=[['nhay',/nháy mắt|đùa thôi|đùa đấy|bí mật nhé/i],['nguong',/ngượng|ngại quá|mắc cỡ|xấu hổ/i],['tim',/thả tim|mắt (?:trái |hình )?tim|yêu \p{L}+ (?:lắm|nhiều|quá|nhất)|thương \p{L}+ lắm/iu],['buon',/buồn|tiếc quá|xin lỗi|chia buồn|thương quá/i],['ngac',/\bwow\b|(?<!\p{L})(?:ồ|ôi)(?!\p{L})|bất ngờ|ngạc nhiên|thật sao|không ngờ|amazing/iu],['buonngu',/ngủ ngon|buồn ngủ|mệt rồi|đi ngủ/i],['vui',/haha|hihi|hehe|tuyệt|vui|chúc mừng|giỏi|thích|cười|great|good job/i]];
// ---------- lắc đầu, gật đầu ----------
const HET_TU='(?=[,.!?…]|\\s+(?!khí|gian|quân|những|chỉ)\\p{L}+[\\s,.!?…])',DAU='^[^\\p{L}]*(?:(?:dạ|à|ồ|ừm)[\\s,.!]+)?';
const LAC=new RegExp(DAU+'(?:không|chưa|đừng|no|nope)'+HET_TU,'iu'),GAT=new RegExp(DAU+'(?:đúng|vâng|ừ|dạ|có chứ|được|đồng ý|chính xác|yes|ok|okay)'+HET_TU,'iu');
const BAO=/(đừng\s+)?(lắc|gật)(?:\s+(?:cái|cả))?\s+đầu/iu;       // được bảo làm, hoặc robot nói là đang làm
function dongTac(t){const b=BAO.exec(t);return b?(b[1]?'':/lắc/i.test(b[2])?'lac':'gat'):LAC.test(t)?'lac':GAT.test(t)?'gat':''}
let henDau,dauXong=0;
function lacGat(k){                                 // trả về true nếu đã làm; vừa làm xong thì thôi, kẻo lắc mãi
  if(!k||Date.now()<dauXong)return false;
  dauXong=Date.now()+3500;const m=$('mat').classList;m.remove('lac','gat');m.add(k);clearTimeout(henDau);henDau=setTimeout(()=>m.remove('lac','gat'),1400);return true}
const SAI=/(đừng\s+)?(?:nháy mắt|thả tim|mắt (?:trái |hình )?tim|(?:làm )?mặt (?:ngượng|buồn ngủ|buồn|vui|ngạc nhiên)|mắc cỡ đi|ngượng đi|cười (?:lên|đi|cái))/iu;
function ngheSai(t){                                // người dùng bảo làm động tác hay nét mặt
  if(BAO.test(t))lacGat(dongTac(t));const m=SAI.exec(t);if(m&&!m[1])netMat(m[0].replace(/ngạc nhiên/i,'bất ngờ'));return BAO.test(t)||!!m}
let henMat;function netMat(t){let tot=null,o=-1;const d=t.slice(-70);for(const[k,re]of MAT){const i=d.search(re);if(i>o){o=i;tot=k}}if(tot==='buon'&&/buồn ngủ|buồn cười/i.test(d))tot=/buồn cười/i.test(d)?'vui':'buonngu';if(tot){document.body.dataset.m=tot;clearTimeout(henMat);henMat=setTimeout(()=>delete document.body.dataset.m,5000)}}
function camXuc(t){                                 // ánh xạ nét mặt sang sắc thái giọng của vina-tts-micro
  let tot=null,o=-1;const d=String(t||'').slice(-120);
  for(const[k,re]of MAT){const i=d.search(re);if(i>o){o=i;tot=k}}
  if(tot==='buon'&&/buồn ngủ|buồn cười/i.test(d))tot=/buồn cười/i.test(d)?'vui':'buonngu';
  return tot==='vui'||tot==='nhay'?'vui':tot==='buon'?'buồn':tot==='ngac'?'ngạc nhiên':tot==='tim'||tot==='nguong'||tot==='buonngu'?'dịu dàng':''}
