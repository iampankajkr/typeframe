import {systems,fonts,getFont,normalizeConfig,defaultConfig} from './engine.js';
export const nameKey=name=>name.trim().normalize('NFC').toLowerCase();
const safeConfig=value=>{try{return normalizeConfig(value)}catch{return null}};
export const clone=value=>JSON.parse(JSON.stringify(value));
export const presetsForGoal=goal=>systems.filter(s=>s.template===goal);
export const pairingName=config=>getFont(config.roles.heading).name+' + '+getFont(config.roles.body).name;
export function presetConfig(id){const preset=systems.find(s=>s.id===id);return preset?normalizeConfig({...defaultConfig(),systemId:preset.id,template:preset.template,roles:{...preset.roles},locks:{heading:false,body:false,numbers:false}}):null}
export function normalizePairing(value){
 if(!value||typeof value!=='object'||typeof value.id!=='string'||!value.id||typeof value.name!=='string'||!value.name.trim()||value.name.length>80||!['marketing','trading'].includes(value.goal))return null;
 const config=safeConfig(value.config);if(!config||config.template!==value.goal)return null;
 return {id:value.id,name:value.name.trim(),sourcePresetId:systems.some(s=>s.id===value.sourcePresetId)?value.sourcePresetId:null,goal:value.goal,config:{...config,preferred:''}};
}
export function savePairing(items,draft,name,{id,replaceId}={}){
 const label=String(name??'').trim(),reject=error=>({items,record:null,error});
 if(!label||label.length>80)return reject('Use a name between 1 and 80 characters.');
 if(replaceId&&!items.some(item=>item.id===replaceId))return reject('This saved pairing no longer exists. Save as new instead.');
 if(items.some(item=>item.id!==replaceId&&nameKey(item.name)===nameKey(label)))return reject('A pairing already uses that name. Choose another name.');
 const key=replaceId||id;if(!key||(!replaceId&&items.some(item=>item.id===key)))return reject('Could not create a unique pairing. Try again.');
 const record=normalizePairing({id:key,name:label,sourcePresetId:draft.sourcePresetId,goal:draft.goal,config:draft.config});
 if(!record)return reject('These font settings cannot be saved.');
 return {items:replaceId?items.map(item=>item.id===replaceId?record:item):[record,...items],record,error:null};
}
export function migrateLegacy(values){
 const items=[],names=new Set();let invalidCount=0;
 if(!Array.isArray(values))return {items,invalidCount:1};
 values.forEach((value,index)=>{const config=safeConfig(value);if(!config){invalidCount++;return}const base=pairingName(config);let name=base,n=2;while(names.has(nameKey(name)))name=base+' ('+n+++')';names.add(nameKey(name));items.push({id:'legacy-'+index,name,sourcePresetId:systems.some(s=>s.id===value.systemId)?value.systemId:null,goal:config.template,config:{...config,preferred:''}})});
 return {items,invalidCount};
}
export function supportedFonts(language){return fonts.filter(font=>font.license==='OFL-1.1'&&font.languages.includes(language))}
