import test from 'node:test';import assert from 'node:assert/strict';import {mo} from './khung.mjs';
test('lắc đầu, gật đầu đúng lúc',()=>{const r=mo();r.g.__t='';const d=t=>{r.g.__t=t;return r.e('dongTac(window.__t)')};
  for(const[t,k]of[['Không, mình chưa thấy.','lac'],['Chưa có nhắc việc nào.','lac'],['Dạ, không phải đâu.','lac'],['Đúng rồi!','gat'],['Có chứ!','gat'],['Vâng, mình nhớ rồi.','gat'],
    ['lắc đầu đi','lac'],['Bống ơi gật đầu xem nào','gat'],['Mình lắc đầu nè.','lac'],['đừng lắc đầu nữa',''],
    ['Không khí hôm nay trong lành.',''],['Không gian rộng quá.',''],['Không chỉ vậy đâu.',''],['Không',''],['Trời không mưa.',''],['Được',''],['Đứng lên nào.',''],['Mai trời nắng.','']])assert.equal(d(t),k,t);
  assert.equal(r.e("lacGat('lac')"),true);assert.equal(r.e("lacGat('lac')"),false);assert.equal(r.e("lacGat('')"),false);r.dong()});
test('Gemini Live: chữ tới dần, mỗi lượt chỉ lắc một lần',()=>{const r=mo();r.e("window.__k=[];$('mat').classList={add:k=>window.__k.push(k),remove(){}};window.__p={nguon:new Set(),san:true,xongLuot:true}");
  const out=t=>{r.g.__t=t;r.e('nhan(window.__p,{serverContent:{outputTranscription:{text:window.__t}}})')};
  out('Không');assert.deepEqual(r.lay("window.__k"),[]);out(' phải đâu');out(' nhé. Không đúng.');r.e('dauXong=0');out(' Hết.');assert.deepEqual(r.lay("window.__k"),['lac']);
  r.e("dauXong=0;nhan(window.__p,{serverContent:{inputTranscription:{text:'gật '}}});nhan(window.__p,{serverContent:{inputTranscription:{text:'đầu đi'}}})");assert.deepEqual(r.lay("window.__k"),['lac','gat']);r.dong()});
