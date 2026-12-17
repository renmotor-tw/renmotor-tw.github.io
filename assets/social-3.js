const kitFallback=JSON.parse($('kitFallback').textContent);
const encoder=new TextEncoder();
const CRC=Uint32Array.from({length:256},(_,v)=>{let c=v;for(let n=0;n<8;n++)c=(c>>>1)^((c&1)?0xedb88320:0);return c>>>0;});
function crc32(bytes){let c=0xffffffff;for(const x of bytes)c=(c>>>8)^CRC[(c^x)&255];return (c^0xffffffff)>>>0;}
function zipStore(entries){
 const files=[],dir=[];let offset=0,dirLength=0;
 for(const [filename,bytes] of entries){
  const name=encoder.encode(filename),crc=crc32(bytes),local=new Uint8Array(30+name.length),central=new Uint8Array(46+name.length);
  const a=new DataView(local.buffer),c=new DataView(central.buffer);
  const u=(v,n,x)=>v.setUint16(n,x,true),w=(v,n,x)=>v.setUint32(n,x,true);
  w(a,0,0x04034b50);u(a,4,20);u(a,6,0x0800);u(a,12,33);w(a,14,crc);w(a,18,bytes.length);w(a,22,bytes.length);u(a,26,name.length);local.set(name,30);
  w(c,0,0x02014b50);u(c,4,20);u(c,6,20);u(c,8,0x0800);u(c,14,33);w(c,16,crc);w(c,20,bytes.length);w(c,24,bytes.length);u(c,28,name.length);w(c,42,offset);central.set(name,46);
  files.push(local,bytes);dir.push(central);dirLength+=central.length;offset+=local.length+bytes.length;
 }
 const end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,dirLength,true);v.setUint32(16,offset,true);
 return new Blob([...files,...dir,end],{type:'application/zip'});
}
const asText=s=>encoder.encode(String.fromCharCode(0xfeff)+s);
function save(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
function asBlob(canvas,type='image/png',quality){return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('圖檔未輸出')),type,quality))}
const cached=new Map();
async function loadPicture(b){
 const src=image(b);if(!src||!src.pathname.startsWith('/s/1336053/i/'))return null;
 const key=src.href;
 if(cached.has(key))return cached.get(key);
 const get=async()=>{try{
  let d;
  if(location.protocol==='file:'&&kitFallback[key]){
   const x=atob(kitFallback[key]);d=new Blob([Uint8Array.from(x,c=>c.charCodeAt(0))],{type:'image/jpeg'});
  }else{
   const cancel=new AbortController(),stop=setTimeout(()=>cancel.abort(),10500);
   try{
    const r=await fetch(src.href,{credentials:'omit',referrerPolicy:'no-referrer',signal:cancel.signal});
    if(!r.ok||!/^image\/(?:jpeg|png|webp|avif)(?:;|$)/i.test(r.headers.get('content-type')||''))return null;
    const size=Number(r.headers.get('content-length')); if(size>5000000)return null;
    d=await r.blob();if(d.size>5000000)return null;
   }finally{clearTimeout(stop)}
  }
  const bm=await createImageBitmap(d);const c=document.createElement('canvas');
  const ratio=Math.min(1,1400/Math.max(bm.width,bm.height));c.width=Math.max(1,Math.round(bm.width*ratio));c.height=Math.max(1,Math.round(bm.height*ratio));
  const g=c.getContext('2d');g.fillStyle='#161a16';g.fillRect(0,0,c.width,c.height);g.drawImage(bm,0,0,c.width,c.height);bm.close?.();
  const jf=await asBlob(c,'image/jpeg',.88);
  return {canvas:c,bytes:new Uint8Array(await jf.arrayBuffer())};
 }catch{return null}};
 const p=get();cached.set(key,p);p.then(x=>{if(!x&&cached.get(key)===p)cached.delete(key)});return p;
}
function fit(g,s,x,y,w,size,color='#f4f6ee',weight=720){
 let text=String(s??'');let font=size;g.fillStyle=color;
 while(font>24){g.font=weight+' '+font+'px system-ui, sans-serif';if(g.measureText(text).width<=w)break;font-=2;}
 g.fillText(text,x,y,w);
}
function crop(g,b,x,y,w,h){
 const r=Math.min(w/b.width,h/b.height),a=b.width*r,c=b.height*r;
 g.drawImage(b,x+(w-a)/2,y+(h-c)/2,a,c);
}
function story(g,plan,page,photos,loading=false){
 const count=Math.ceil(plan.chosen.length/2);
 g.fillStyle='#101710';g.fillRect(0,0,1080,1920);
 const grad=g.createLinearGradient(0,0,1080,630);grad.addColorStop(0,'#354821');grad.addColorStop(1,'#131a13');
 g.fillStyle=grad;g.fillRect(0,0,1080,450);
 g.fillStyle='#d9fc54';g.fillRect(60,185,100,8);
 fit(g,'阿人車庫 RenMotor',62,150,850,48,'#def963',780);
 fit(g,(RenMotorStores.label(plan.s.store)||'全台門市')+'｜'+PURPOSES[plan.s.purpose],62,286,956,77);
 fit(g,plan.s.budget?'NT$ '+fmt(plan.s.budget)+' 內':'不限預算',64,373,940,49,'#def963',740);
 for(let slot=0;slot<2;slot++){
  const i=page*2+slot,b=plan.chosen[i];if(!b)break;
  const y=448+slot*590;
  g.fillStyle='#233122';g.fillRect(58,y,964,552);g.fillStyle='#151e16';g.fillRect(68,y+10,944,376);
  const photo=photos[slot];if(photo)crop(g,photo.canvas,68,y+10,944,376);
  else fit(g,loading?'讀取車圖中…':'車圖未讀取，請看原車資料',105,y+214,860,37,'#bbcbb7',640);
  g.fillStyle='#d9fc54';g.fillRect(87,y+25,92,56);
  fit(g,String(i+1).padStart(2,'0'),107,y+65,65,34,'#15200b',850);
  fit(g,b.model,88,y+443,887,51);
  fit(g,'NT$ '+fmt(b.price),88,y+510,470,52,'#def963',800);
  fit(g,RenMotorStores.label(b.store)+(b.stock_number?'  #'+b.stock_number:''),601,y+506,380,34,'#dbebd6',650)
 }
 fit(g,'價格、庫存與車況請以門市確認為準',60,1793,890,36,'#d4e1d1',620);
 fit(g,'第 '+(page+1)+' / '+count,60,1853,890,31,'#def963',720);
}
let pageNo=0, storyToken=0, loadedKey='', pending=false;
function showStory(){
 if(customer||stale||!generated?.chosen?.length)return;
 const p=generated,page=pageNo,t=++storyToken, c=$('story'), g=c.getContext('2d');
 if(!g)return;
 const subset=p.chosen.slice(page*2,page*2+2);$('storyNo').textContent=(page+1)+' / '+Math.ceil(p.chosen.length/2);
 $('prevStory').disabled=page===0;$('nextStory').disabled=page+1>=Math.ceil(p.chosen.length/2);
 story(g,p,page,[],true);
 Promise.all(subset.map(loadPicture)).then(photos=>{if(stale||t!==storyToken)return;story(g,p,page,photos);});
}
function refreshKit(){
 const active=!customer&&!stale&&!!generated?.chosen?.length;
 $('kit').hidden=!active;if(!active){storyToken++;loadedKey='';return}
 const key=generated.s.budget+'|'+generated.s.purpose+'|'+generated.chosen.map(x=>x.source_url+'@'+x.price).join('|');
 if(key!==loadedKey){pageNo=0;loadedKey=key;$('kitStatus').textContent='車照讀不到會明示，不會用別台車替代。';}
 showStory()
}
async function fileStory(plan,index){
 const c=document.createElement('canvas');c.width=1080;c.height=1920;
 const photos=await Promise.all(plan.chosen.slice(index*2,index*2+2).map(loadPicture));
 story(c.getContext('2d'),plan,index,photos);
 return {bytes:new Uint8Array(await (await asBlob(c)).arrayBuffer()),missing:photos.filter(x=>!x).length};
}
async function makeFiles(kind){
 if(pending||stale||!generated?.chosen?.length)return;
 const plan=generated,pn=pageNo,copy=$('draft').value.trim(),link=$('includeLink').checked&&hosted;
 const buttons=[$('zipPost'),$('saveStory'),$('zipStory')];pending=true;buttons.forEach(x=>x.disabled=true);
 $('kitStatus').textContent='正在準備圖檔…';
 try{
  let missing=0, out,name;
  if(kind==='post'){
   const photos=await Promise.all(plan.chosen.map(loadPicture));
   const order=plan.chosen.map((b,i)=>String(i+1).padStart(2,'0')+'｜'+b.model+'｜NT$ '+fmt(b.price)+(photos[i]?'':'｜照片未讀取，請至原車頁查看')).join('\n');
   const entries=[['文案.txt',asText(copy+(link?'\n'+plan.url:''))],['照片順序.txt',asText(order)]];
   photos.forEach((im,i)=>{if(im)entries.push([String(i+1).padStart(2,'0')+'-'+String(plan.chosen[i].stock_number||'車款').replace(/[^0-9a-z\u3400-\u9fff-]/gi,'')+'.jpg',im.bytes]);else missing++;});
   out=zipStore(entries);name='RenMotor-發文包.zip';
  }else if(kind==='page'){
   const p=await fileStory(plan,pn);missing=p.missing;out=new Blob([p.bytes],{type:'image/png'});name='RenMotor-限動-'+String(pn+1).padStart(2,'0')+'.png';
  }else{
   const entries=[];
   for(let i=0;i<Math.ceil(plan.chosen.length/2);i++){
    const p=await fileStory(plan,i);missing+=p.missing;entries.push(['限動-'+String(i+1).padStart(2,'0')+'.png',p.bytes]);
   }
   out=zipStore(entries);name='RenMotor-全部限動圖.zip';
  }
  if(stale||generated!==plan){$('kitStatus').textContent='條件已變更，這次沒有下載，請重新產生。';return}
  save(out,name);$('kitStatus').textContent='已產生 '+name+(missing?'。有 '+missing+' 張照片讀不到，檔案內已註明。':'。未發文。');
 }catch{$('kitStatus').textContent='未能輸出，請再試一次。';}
 finally{pending=false;buttons.forEach(x=>x.disabled=false)}
}
if(!customer){$('prevStory').onclick=()=>{if(pageNo>0){pageNo--;showStory()}};$('nextStory').onclick=()=>{if(generated?.chosen&&pageNo+1<Math.ceil(generated.chosen.length/2)){pageNo++;showStory()}};$('zipPost').onclick=()=>makeFiles('post');$('saveStory').onclick=()=>makeFiles('page');$('zipStory').onclick=()=>makeFiles('story');refreshKit();}
