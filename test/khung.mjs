// Chạy các tệp mã mà index.html nạp, đúng thứ tự, trong Node với trình duyệt giả. Không gọi mạng thật.
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const HTML=readFileSync(new URL('../index.html',import.meta.url),'utf8');
export const MA=[...HTML.matchAll(/<script(?: src="([^"?]+)\?v=\d+")?>([\s\S]*?)<\/script>/g)].map(([,u,ma])=>[u||'index.html',u?readFileSync(new URL('../'+u,import.meta.url),'utf8'):ma]);

class El{
  constructor(){this.hidden=true;this.style={};this.dataset={};this.con=[];this.value='';this.textContent='';this.options=[];
    this.classList={add(){},remove(){},toggle(){}}}
  add(o){this.options.push(o)} append(...x){this.con.push(...x)} replaceChildren(...x){this.con=x}
  addEventListener(){} setAttribute(){} click(){this.onclick&&this.onclick({})} focus(){} scrollIntoView(){}
}
export function mo({luu={},traLoi,that}={}){          // that: đồng hồ chạy thật, để hỏi AI thật
  const kho=new Map(Object.entries(luu).map(([k,v])=>[k,typeof v==='string'?v:JSON.stringify(v)]));
  const els={},hen=new Set(),goi=[];let dongRoi=false;const doc=[];
  const el=i=>els[i]||(els[i]=new El());
  const nhanh=ms=>that?ms:ms>=1000?ms/50:Math.min(ms,5);          // tua nhanh các khoảng chờ
  const g={console,URL,Blob,TextDecoder,TextEncoder,AbortController,AbortSignal,Uint8Array,Int16Array,btoa,atob,confirm:()=>true,
    localStorage:{getItem:k=>kho.has(k)?kho.get(k):null,setItem:(k,v)=>kho.set(k,String(v)),removeItem:k=>kho.delete(k)},
    document:{getElementById:el,createElement:()=>new El(),body:new El(),addEventListener(){},hidden:false},
    navigator:{onLine:true},location:{pathname:'/',search:'',replace(){}},addEventListener(){},
    setTimeout:(f,ms=0,...a)=>{if(dongRoi)return 0;const t=setTimeout(()=>{hen.delete(t);f(...a)},nhanh(ms));hen.add(t);return t},
    clearTimeout:t=>{clearTimeout(t);hen.delete(t)},setInterval:()=>0,clearInterval(){},
    Option:class{constructor(t,v){this.text=t;this.value=v}},
    AudioContext:class{resume(){}},
    SpeechSynthesisUtterance:class{constructor(t){this.text=t}},
    fetch:async(u,o={})=>{
      if(o.method!=='POST'&&!/\/models$/.test(u))throw Error('không có mạng');
      const q={url:u,headers:o.headers||{},body:o.body?JSON.parse(o.body):null};goi.push(q);
      return await new Promise((ok,ko)=>{
        const huy=()=>{const e=Error('hủy');e.name='AbortError';ko(e)};
        if(o.signal){if(o.signal.aborted)return huy();o.signal.addEventListener('abort',huy)}
        Promise.resolve().then(()=>traLoi(q,goi.length-1,o)).then(ok,ko)})}};
  // giọng đọc giả: đọc lần lượt, hủy được
  let hang=[],dang=null;
  const tiep=()=>{if(dang||!hang.length)return;const u=dang=hang.shift();const t=setTimeout(()=>{if(dang!==u)return;u.onstart&&u.onstart();doc.push(u.text);
    const t2=setTimeout(()=>{if(dang!==u)return;dang=null;u.onend&&u.onend();tiep()},2);hen.add(t2)},1);hen.add(t)};
  g.speechSynthesis={speak(u){hang.push(u);tiep()},cancel(){const c=dang?[dang,...hang]:hang;dang=null;hang=[];c.forEach(u=>u.onerror&&u.onerror({error:'canceled'}))}};
  g.SpeechRecognition=class{start(){} abort(){}};
  g.window=g;g.globalThis=g;
  vm.createContext(g);for(const[ten,ma]of MA)vm.runInContext(ma,g,{filename:ten});vm.runInContext('window.__e=s=>eval(s)',g);
  const e=g.__e;
  return{e,els,goi,doc,kho,g,
    batDau(){e("P={chu:true,san:true,nguon:new Set(),lich:[],trong:0,loiNghe:0,cu:Date.now(),phu:'',xongLuot:true,ws:{readyState:1,close(){}}}")},
    async hoi(c){if(!e('P'))this.batDau();g.__c=c;await e('traLoi(P,window.__c)');for(let i=0;i<400&&e('P&&P.nguon.size');i++)await new Promise(r=>setTimeout(r,2))},
    lay:x=>JSON.parse(JSON.stringify(e(x)??null)),
    dong(){dongRoi=true;hen.forEach(clearTimeout);hen.clear()}};
}
export const json=(j,status=200)=>new Response(JSON.stringify(j),{status,headers:{'content-type':'application/json'}});
export const gemini=(...parts)=>json({candidates:[{content:{role:'model',parts}}]});
