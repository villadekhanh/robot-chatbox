import test from 'node:test';import assert from 'node:assert/strict';import {mo} from './khung.mjs';
test('chỉ báo đang nghe khi micro mở thật',()=>{const r=mo();try{
  r.e("window.SpeechRecognition=class{start(){window.__t=this}abort(){}};P={chu:true,nguon:new Set(),lich:[],trong:0,loiNghe:0};nghe(P)");
  assert.equal(r.e('document.body.dataset.s'),'noi_mang');assert.match(r.els.chu.textContent,/Đợi/);
  r.e('__t.onaudiostart()');assert.equal(r.e('document.body.dataset.s'),'nghe');assert.match(r.els.chu.textContent,/Nói đi/);
  r.e("__t.onresult({results:[Object.assign([{transcript:'rằm'}],{isFinal:false})]});__t.onspeechstart()");assert.match(r.els.chu.textContent,/rằm/)}finally{r.dong()}});
test('micro mở muộn sau khi đã dừng thì không đổi mặt',()=>{const r=mo();try{
  r.e("window.SpeechRecognition=class{start(){window.__t=this}abort(){}};P={chu:true,nguon:new Set(),lich:[],trong:0,loiNghe:0};nghe(P);P=null;trangThai('ngu');__t.onaudiostart()");
  assert.equal(r.e('document.body.dataset.s'),'ngu')}finally{r.dong()}});
