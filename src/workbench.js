import {normalizeConfig,matchSystems,roles,getFont,swapRole,applySystem,systems} from './engine.js';

export const roleNames={heading:'Headings',body:'Body text',numbers:'Numbers'};
export const sameFonts=(a,b)=>roles.every(role=>a.roles[role]===b.roles[role]);
export const cleanConfig=config=>normalizeConfig({...config,preferred:''});
export const recommendations=config=>matchSystems({...config,preferred:''});
export const alternatives=config=>matchSystems({...config,preferred:''},systems.length).filter(choice=>!sameFonts(config,choice));
export const fontLabel=config=>roles.map(role=>`${roleNames[role]}: ${getFont(config.roles[role]).name}`).join(' · ');

export function startWithFont(config,role,id){
 const assigned=swapRole(cleanConfig(config),role,id);if(!assigned)return null;
 assigned.locks[role]=true;
 const suggestion=recommendations(assigned)[0];
 return suggestion?applySystem(assigned,suggestion):assigned;
}

export function changeSetting(config,key,value){
 if(!['template','tone','density','language'].includes(key))return null;
 return cleanConfig({...config,[key]:value});
}

export function frameLayout(available,mobile,comparing){
 const room=Math.max(240,available);
 const width=mobile?Math.min(390,room):Math.max(640,Math.min(1120,room));
 return {width,sideBySide:comparing&&room>=width*2+24};
}

import {presetConfig,pairingName,clone} from './pairings.js';
export function createWorkbench(items=[]){return {view:'gallery',collection:'marketing',drafts:new Map(),activeDraft:null,savedItems:clone(items),undoDraft:null,shuffleHistory:{buckets:{}},comparison:null,returnContext:null}}
export function transition(state,action){
 const s=structuredClone(state),remember=()=>{if(s.activeDraft)s.drafts.set(s.activeDraft.id,s.activeDraft)};
 if(action.type==='open-preset'){
  const config=presetConfig(action.presetId);if(!config)return state;
  s.activeDraft={id:action.draftId,sourcePresetId:action.presetId,goal:config.template,savedId:null,savedBase:null,name:pairingName(config),config,dirty:false};s.view='editor';s.collection=config.template;s.undoDraft=null;remember();
 }else if(action.type==='open-saved'){
  const record=s.savedItems.find(item=>item.id===action.savedId);if(!record)return state;
  s.activeDraft={id:action.draftId,sourcePresetId:record.sourcePresetId,goal:record.goal,savedId:record.id,savedBase:clone(record),name:record.name,config:clone(record.config),dirty:false};s.view='editor';s.collection='saved';s.undoDraft=null;remember();
 }else if(action.type==='show-gallery'){s.view='gallery';s.collection=action.goal??s.collection}
 else if(action.type==='resume-draft'){const draft=s.drafts.get(action.draftId);if(!draft)return state;s.activeDraft=draft;s.view='editor';s.undoDraft=null}
 else if(action.type==='edit-config'&&s.activeDraft){const config=cleanConfig(action.config);if(!config)return state;s.undoDraft=clone(s.activeDraft);s.activeDraft={...s.activeDraft,config,dirty:true};remember()}
 else if(action.type==='shuffle-result'&&s.activeDraft){s.undoDraft=clone(s.activeDraft);s.activeDraft=clone(action.draft);s.shuffleHistory=clone(action.history);remember()}
 else if(action.type==='undo'&&s.undoDraft){s.activeDraft=clone(s.undoDraft);s.undoDraft=null;remember()}
 else if(action.type==='saved'){
  s.savedItems=clone(action.items);const id=action.draftId||s.activeDraft?.id,draft=s.drafts.get(id);if(draft){const dirty=action.savedConfig?JSON.stringify(draft.config)!==JSON.stringify(action.savedConfig):false,updated={...draft,savedId:action.savedId,savedBase:clone(action.savedBase||null),name:action.name,dirty};s.drafts.set(id,updated);if(s.activeDraft?.id===id){s.activeDraft=updated;if(!dirty)s.undoDraft=null}}
 }
 else if(action.type==='open-compare'&&s.activeDraft){
  const c=s.activeDraft.config,source=systems.find(p=>p.id===s.activeDraft.sourcePresetId)||systems.find(p=>p.template===s.activeDraft.goal);
  s.returnContext={...clone(action.returnContext||{}),draft:clone(s.activeDraft),undoDraft:clone(s.undoDraft)};
  s.comparison={left:{kind:'preset',id:source.id},right:{kind:'draft',id:s.activeDraft.id},expanded:false,view:'left',context:{template:c.template,headingCopy:c.headingCopy,bodyCopy:c.bodyCopy,language:c.language,mobile:!!action.returnContext?.mobile}};s.view='compare';
 }else if(action.type==='set-compare'&&s.comparison){if(['left','right'].includes(action.side)&&((action.side==='left'&&action.ref.kind==='preset')||(action.side==='right'&&['saved','draft'].includes(action.ref.kind)))&&comparisonSource(s,action.ref))s.comparison[action.side]=clone(action.ref)}
 else if(action.type==='compare-context'&&s.comparison){if(typeof action.mobile==='boolean')s.comparison.context.mobile=action.mobile;if(['left','right'].includes(action.view))s.comparison.view=action.view}
 else if(action.type==='expand-compare'&&s.comparison)s.comparison.expanded=!!action.expanded;
 else if(action.type==='close-compare'&&s.returnContext){s.activeDraft=clone(s.returnContext.draft);s.undoDraft=clone(s.returnContext.undoDraft);s.view='editor';s.comparison=null;s.returnContext=null;remember()}
 else if(action.type==='delete-saved'){s.savedItems=s.savedItems.filter(item=>item.id!==action.id);for(const [id,draft] of s.drafts){if(draft.savedId===action.id)s.drafts.set(id,{...draft,savedId:null,savedBase:null,dirty:true})}if(s.activeDraft?.savedId===action.id)s.activeDraft=s.drafts.get(s.activeDraft.id)}
 return s;
}
const pairKey=c=>c.roles.heading+'/'+c.roles.body;
export function nextShuffle(draft,history={buckets:{}}){
 const h=clone(history),c=draft.config;h.buckets??={};
 const context=[draft.goal,c.language,c.locks.heading?c.roles.heading:'*',c.locks.body?c.roles.body:'*'].join('|');h.activeContext=context;
 const unchanged=status=>({draft,history:h,status});if(c.locks.heading&&c.locks.body)return unchanged('all-pinned');
 const pool=new Map();for(const preset of systems.filter(s=>s.template===draft.goal)){
  const roles={...c.roles,heading:c.locks.heading?c.roles.heading:preset.roles.heading,body:c.locks.body?c.roles.body:preset.roles.body};
  if(!Object.values(roles).every(id=>getFont(id)?.license==='OFL-1.1'&&getFont(id).languages.includes(c.language)))continue;
  const config=cleanConfig({...c,roles});if(config)pool.set(pairKey(config),config);
 }
 const current=pairKey(c),candidates=[...pool.values()].filter(config=>pairKey(config)!==current);
 if(!candidates.length)return unchanged('no-alternative');
 const bucket=h.buckets[context]??{seen:[],cycle:0},seen=new Set([...bucket.seen,current]);
 const hash=[...context].reduce((sum,char)=>sum+char.charCodeAt(0),0),offset=(hash+bucket.cycle)%candidates.length;
 const order=[...candidates.slice(offset),...candidates.slice(0,offset)],config=order.find(candidate=>!seen.has(pairKey(candidate)));
 h.buckets[context]={...bucket,seen:[...seen]};if(!config)return unchanged('exhausted');
 seen.add(pairKey(config));h.buckets[context]={...bucket,seen:[...seen]};return {draft:{...clone(draft),config,dirty:true},history:h,status:'changed'};
}
export function restartShuffle(history){const h=clone(history),keys=h.activeContext?[h.activeContext]:Object.keys(h.buckets??{});for(const key of keys)if(h.buckets[key])h.buckets[key]={seen:[],cycle:h.buckets[key].cycle+1};return h}

export function comparisonSource(state,ref){
 if(ref?.kind==='preset')return presetConfig(ref.id);
 if(ref?.kind==='saved')return state.savedItems.find(p=>p.id===ref.id)?.config||null;
 if(ref?.kind==='draft')return state.drafts.get(ref.id)?.config||null;
 return null;
}
export function resolveComparison(state){
 if(!state.comparison||!state.activeDraft)return null;const context=clone(state.comparison.context);
 const shared={template:context.template,headingCopy:context.headingCopy,bodyCopy:context.bodyCopy,language:context.language};
 const left=comparisonSource(state,state.comparison.left)||presetConfig(systems.find(p=>p.template===state.activeDraft.goal).id),right=comparisonSource(state,state.comparison.right)||state.activeDraft.config;
 return {left:{...clone(left),...shared},right:{...clone(right),...shared},context};
}
export function comparisonLayout(available,mobile){const room=Math.max(240,available),sideBySide=room>=900;return {width:Math.min(mobile?390:1120,sideBySide?(room-24)/2:room),sideBySide}}
