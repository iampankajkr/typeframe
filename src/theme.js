// Run before styles so the remembered palette is present on the first paint.
(()=>{
 const key='typeframe-theme',root=document.documentElement,media=window.matchMedia?.('(prefers-color-scheme: dark)');
 const valid=value=>value==='light'||value==='dark';let preference=null;
 try{const saved=window.localStorage.getItem(key);if(valid(saved))preference=saved}catch{}
 const effective=()=>preference||(media?.matches?'dark':'light');
 function apply(){const dark=effective()==='dark';root.dataset.theme=dark?'dark':'light';document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#17191c':'#f6f7f8');const button=document.getElementById('theme-toggle');if(button){button.setAttribute('aria-pressed',String(dark));button.setAttribute('title','Switch to '+(dark?'light':'dark')+' mode')}}
 function connect(){apply();document.getElementById('theme-toggle')?.addEventListener('click',()=>{preference=effective()==='dark'?'light':'dark';let saved=true;try{window.localStorage.setItem(key,preference)}catch{saved=false}apply();const status=document.getElementById('theme-status');if(status)status.textContent=(preference==='dark'?'Dark':'Light')+' mode enabled'+(saved?'.':' for this visit. Browser storage is unavailable.')})}
 apply();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',connect,{once:true});else connect();
 media?.addEventListener?.('change',()=>{if(!preference)apply()});window.addEventListener('storage',event=>{if(event.key===key||event.key===null){preference=valid(event.newValue)?event.newValue:null;apply()}});
})();
