// Camera.
'use strict';
let CAM=null,huong='user';
async function moCam(){
  const p=P;if(!p)return{loi:'Chưa bắt đầu trò chuyện'};
  tatCam();const c=CAM={};
  try{c.luong=await navigator.mediaDevices.getUserMedia({video:{facingMode:huong,width:{ideal:640},height:{ideal:480}}})}
  catch(e){if(CAM===c)CAM=null;return{loi:e.name==='NotAllowedError'?'Người dùng chưa cho phép dùng camera':'Không mở được camera'}}
  if(P!==p||CAM!==c){c.luong.getTracks().forEach(t=>t.stop());return{loi:'Đã hủy'}}
  const v=$('hinh'),k=document.createElement('canvas');v.srcObject=c.luong;v.hidden=false;$('mayanh').classList.add('bat');
  await v.play().catch(()=>{});
  const gui=()=>{if(CAM!==c||!p.san||!v.videoWidth||p.ws.readyState!==1)return;k.width=640;k.height=Math.round(640*v.videoHeight/v.videoWidth);k.getContext('2d').drawImage(v,0,0,k.width,k.height);
    p.ws.send(JSON.stringify({realtimeInput:{video:{data:k.toDataURL('image/jpeg',.7).split(',')[1],mimeType:'image/jpeg'}}}))};
  await new Promise(x=>setTimeout(x,700));gui();c.nhip=setInterval(gui,1000);c.het=setTimeout(()=>{if(CAM===c)tatCam()},60000);
  return{ket_qua:'Camera đã mở. Hãy mô tả hình mới nhất.'};
}
function tatCam(){const c=CAM;CAM=null;if(c){clearInterval(c.nhip);clearTimeout(c.het);if(c.luong)c.luong.getTracks().forEach(t=>t.stop())}$('hinh').hidden=true;$('hinh').srcObject=null;$('mayanh').classList.remove('bat')}
$('mayanh').onclick=()=>{if(CAM)tatCam();else moCam().then(k=>{if(k.loi)noi(k.loi+'.')})};
$('hinh').onclick=()=>{huong=huong==='user'?'environment':'user';moCam()};

congCu({chay:()=>moCam()},
  'mo_camera','Mở camera để nhìn thứ người dùng đưa ra');
congCu({chay:()=>{tatCam();return{ket_qua:'Đã tắt'}}},
  'tat_camera','Tắt camera');
