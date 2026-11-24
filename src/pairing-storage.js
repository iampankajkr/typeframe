import {normalizePairing,migrateLegacy,nameKey} from './pairings.js';
export const PAIRINGS_KEY='typeframe-pairings-v2';
const LEGACY_KEY='typeframe-favourites';
const session='Browser storage is unavailable or full. Pairings last for this session only.';
function records(items){const values=items.map(normalizePairing);if(values.some(i=>!i)||new Set(values.map(i=>i.id)).size!==items.length||new Set(values.map(i=>nameKey(i.name))).size!==items.length)throw Error('records');return values}
function envelope(raw){const value=JSON.parse(raw);if(value?.version!==2||!Array.isArray(value.items))throw Error('schema');return records(value.items)}
const signature=value=>JSON.stringify(value?normalizePairing(value):null);
export function persistPairings(storage,items,{baseline=[],expectedRecord=null}={}){
 try{
  if(!storage)throw Error('storage');const raw=storage.getItem(PAIRINGS_KEY),remote=raw===null?[]:envelope(raw),local=records(items),base=records(baseline),remoteMap=new Map(remote.map(i=>[i.id,i])),baseMap=new Map(base.map(i=>[i.id,i])),localMap=new Map(local.map(i=>[i.id,i]));
  const conflict=warning=>({persistent:false,conflict:true,warning,items:remote});
  const changed='This pairing changed or was deleted in another tab. Your draft is kept. Save as new with another name, or open the latest saved pairing.';
  if(expectedRecord&&signature(remoteMap.get(expectedRecord.id))!==signature(expectedRecord)&&signature(remoteMap.get(expectedRecord.id))!==signature(localMap.get(expectedRecord.id)))return conflict(changed);
  for(const id of new Set([...baseMap.keys(),...localMap.keys()])){
   const before=baseMap.get(id),wanted=localMap.get(id),current=remoteMap.get(id);
   if(signature(before)===signature(wanted))continue;
   if(!wanted&&!current)continue;
   if(signature(current)!==signature(before)&&signature(current)!==signature(wanted))return conflict(changed);
   if(wanted)remoteMap.set(id,wanted);else remoteMap.delete(id);
  }
  const created=local.filter(i=>!baseMap.has(i.id)&&!remote.some(r=>r.id===i.id)),merged=[...created,...[...remoteMap.values()].filter(i=>!created.some(c=>c.id===i.id))];
  if(new Set(merged.map(i=>nameKey(i.name))).size!==merged.length)return conflict('A pairing with that name was saved in another tab. Choose another name; your draft is kept.');
  storage.setItem(PAIRINGS_KEY,JSON.stringify({version:2,items:merged}));return {persistent:true,conflict:false,warning:null,items:merged};
 }catch{return {persistent:false,conflict:false,warning:session+' Existing stored data is unchanged.',items}}
}
// Serializes the read/merge/write transaction across this origin's tabs.
// Without native coordination, keep session copies rather than risk durable data.
export async function coordinatedPersist(storage,items,options={},locks=globalThis.navigator?.locks){
 if(!locks?.request)return {persistent:false,conflict:false,warning:'This browser cannot coordinate saved writes safely. Pairings last for this session only.',items};
 try{return await locks.request(PAIRINGS_KEY,()=>persistPairings(storage,items,options))}catch{return {persistent:false,conflict:false,warning:session,items}}
}
export function loadPairings(storage){
 try{
  if(!storage)throw Error('storage');const modern=storage.getItem(PAIRINGS_KEY);
  if(modern!==null){try{return {items:envelope(modern),persistent:true,warning:null}}catch{return {items:[],persistent:false,warning:'Stored pairings could not be restored. Original data is preserved; new saves last for this session only.'}}}
  const legacy=storage.getItem(LEGACY_KEY);let result={items:[],invalidCount:0};
  if(legacy!==null){try{result=migrateLegacy(JSON.parse(legacy))}catch{result.invalidCount=1}}
  const note=result.invalidCount?result.invalidCount+' legacy '+(result.invalidCount===1?'entry could':'entries could')+' not be restored. Original data is preserved.':null;
  return {items:result.items,persistent:false,migration:true,warning:note};
 }catch{return {items:[],persistent:false,warning:session}}
}

// Initialization reads are harmless; only this exclusive transaction may migrate.
export async function coordinatedLoad(storage,locks=globalThis.navigator?.locks){
 if(!locks?.request){const result=loadPairings(storage);return result.migration?{...result,warning:[result.warning,'This browser cannot coordinate saved writes safely. Pairings last for this session only.'].filter(Boolean).join(' ')}:result}
 try{return await locks.request(PAIRINGS_KEY,()=>{const result=loadPairings(storage);if(!result.migration)return result;const saved=persistPairings(storage,result.items,{baseline:[]});return {...saved,warning:[result.warning,saved.warning].filter(Boolean).join(' ')||null}})}catch{const result=loadPairings(storage);return {...result,persistent:false,warning:[result.warning,session].filter(Boolean).join(' ')}}
}
