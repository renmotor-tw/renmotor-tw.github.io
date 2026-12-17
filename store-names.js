(function(root){'use strict';
 const id='新北新莊店';
 const labels={'zh-Hant':'新莊三重門市',en:'Xinzhuang–Sanchong store',vi:'Cửa hàng Tân Trang – Tam Trọng'};
 const aliases=['新北新莊店','新北新莊門市','新莊店','新莊門市','新莊三重店','新莊三重門市','新北新莊三重店','新北新莊三重門市'];
 const clean=v=>String(v??'').trim();
 const key=v=>aliases.includes(clean(v).normalize('NFKC').replace(/\s/g,''))?id:clean(v);
 const label=(v,lang)=>key(v)===id?(labels[lang]||labels['zh-Hant']):clean(v);
 const tags=new RegExp('(?:【(?:'+aliases.join('|')+')】(?:\\s*(?=【(?:'+aliases.join('|')+')】))?)+','g');
 const title=v=>clean(v).replace(tags,'【'+labels['zh-Hant']+'】');
 function stripPrefix(v,store){
  const value=title(v), prefix='【'+label(store)+'】';
  return value.startsWith(prefix)?value.slice(prefix.length).trim():value;
 }
 function keywords(v){return key(v)===id?[...aliases,'新北','新北新莊','新莊','新莊三重','三重']:[]}
 root.RenMotorStores=Object.freeze({key,label,title,stripPrefix,keywords});
})(globalThis);
