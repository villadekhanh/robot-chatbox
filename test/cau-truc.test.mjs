// Cách chia tệp: số phiên bản đồng bộ, không sót tệp, mỗi công cụ khai đúng một lần.
import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';
import {mo} from './khung.mjs';
const H=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('mọi tệp trong js/ đều có trang nạp, không trang nào nạp hai lần, cùng số với PHIEN_BAN',()=>{
  const v=/PHIEN_BAN=(\d+)/.exec(H)[1],D=readFileSync(new URL('../dien-thoai.html',import.meta.url),'utf8'),co=new Set();
  for(const T of[H,D]){const nap=[...T.matchAll(/src="js\/([\w-]+\.js)\?v=(\d+)"/g)];assert.equal(new Set(nap.map(x=>x[1])).size,nap.length);
    for(const x of nap){assert.equal(x[2],v,x[1]+' khác số phiên bản');co.add(x[1])}}
  assert.deepEqual([...co].sort(),readdirSync(new URL('../js/',import.meta.url)).sort())});
test('mỗi công cụ có đủ mô tả và cách chạy, không trùng tên',()=>{
  const r=mo();try{const t=r.lay('CONG_CU.map(f=>[f.name,f.description.length>5,typeof CU[f.name].chay])');
    assert.equal(new Set(t.map(x=>x[0])).size,t.length);for(const x of t)assert.deepEqual(x.slice(1),[true,'function'],x[0]);
    assert.throws(()=>r.e("congCu({chay(){}},'loa','x')"),/Trùng/)}finally{r.dong()}});
test('AI gọi tên lạ thì báo lỗi, không chạy gì',async()=>{const r=mo();try{for(const n of['xyz','constructor'])assert.ok((await r.e(`chay({},'${n}',{})`)).loi)}finally{r.dong()}});
