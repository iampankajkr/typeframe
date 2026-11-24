import {getFont,weightFor,faceFor} from './engine.js';
export function configFontRequests(config){return [
 {id:config.roles.heading,weight:weightFor(config.roles.heading,600)},
 {id:config.roles.body,weight:weightFor(config.roles.body,400)},
 {id:config.roles.body,weight:weightFor(config.roles.body,500)},
 {id:config.roles.numbers,weight:weightFor(config.roles.numbers,500)}
]}
// A face joins the document only after it is loaded. Hidden failed previews
// therefore cannot swap to a late font without a new explicit readiness check.
export function createFontLoader({Face=globalThis.FontFace,fontSet=globalThis.document?.fonts,timeoutMs=5000}={}){
 const cache=new Map(),key=request=>faceFor(request.id,request.weight).file;
 const unique=requests=>[...new Map(requests.map(r=>[key(r),r])).values()];
 const isReady=requests=>requests.every(request=>cache.get(key(request))?.status==='ready');
 function start(request,retry){
  const file=key(request),old=cache.get(file);if(old&&(!retry||old.status==='ready'))return old.promise;
  const record={status:'pending'};cache.set(file,record);
  record.promise=(async()=>{try{
   if(!Face||!fontSet?.add)throw Error('Font loading unavailable');const info=faceFor(request.id,request.weight);
   const face=new Face(getFont(request.id).name,'url("./'+file+'")',{weight:info.weights[0]===info.weights[1]?String(info.weights[0]):info.weights.join(' '),style:'normal',display:'block'});
   const loaded=await face.load();if(cache.get(file)===record){fontSet.add(loaded);record.status='ready'}return true;
  }catch{record.status='error';return false}})();
  return record.promise;
 }
 async function prepare(requests,{retry=false}={}){
  const wanted=unique(requests);if(isReady(wanted))return {ready:true,timedOut:false};
  let timer;const finished=Promise.all(wanted.map(request=>start(request,retry))).then(()=>false);
  const timedOut=await Promise.race([finished,new Promise(resolve=>timer=setTimeout(()=>resolve(true),timeoutMs))]);clearTimeout(timer);
  return {ready:isReady(wanted),timedOut};
 }
 return {prepare,isReady};
}
