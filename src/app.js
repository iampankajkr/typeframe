import {canvasGeometry} from './canvas.js';
import {fonts,getFont,systems,weightFor,faceFor,fallbackFor,exportCSS,exportPrompt,swapRole} from './engine.js';
import {renderPreview,escapeHTML as esc} from './previews.js?v=font-ready-20261016';
import {createFontLoader,configFontRequests} from './font-loading.js?v=font-ready-20261016';
import {zipFiles} from './zip.js';
import {presetsForGoal,presetConfig,pairingName,savePairing,supportedFonts,clone} from './pairings.js';
import {loadPairings,coordinatedLoad,coordinatedPersist} from './pairing-storage.js';
import {createWorkbench,transition,fontLabel,nextShuffle,restartShuffle,resolveComparison,comparisonLayout} from './workbench.js';
const $=id=>document.getElementById(id),uid=()=>crypto.randomUUID();
let menuRole='heading';
let storage;try{storage=window.localStorage}catch{storage=null}
let persistence=await coordinatedLoad(storage),state=createWorkbench(persistence.items),config=presetConfig('chapter'),mobile=window.innerWidth<700,exportMode='css',loadGeneration=0,toastTimer,fontObserver=null,galleryScroll=0,galleryFocus=null;
let storedBaseline=clone(persistence.items),saveBusy=false;
const fontLoader=createFontLoader();let sampleGeneration=0,canvasZoom='width',previewExpanded=false,expandedContext=null;

function notify(message){const target=$('export-dialog').open?$('export-status'):$('save-dialog').open?$('save-status'):$('font-dialog').open?$('font-menu-status'):null;if(target){target.textContent=message;return}$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4200)}
function assignments(value){return ['heading','body','numbers'].map(role=>'<div class="font-assignment"><span>'+({heading:'Headings',body:'Body',numbers:'Numbers'})[role]+'</span><strong>'+esc(getFont(value.roles[role]).name)+'</strong></div>').join('')}
function dispatch(action){state=transition(state,action);render()}
function goalName(goal){return goal==='marketing'?'Website':goal==='trading'?'Dashboard':'Custom'}
const sampleRequests=group=>[...group.querySelectorAll('[data-sample-font]')].map(node=>({id:node.dataset.sampleFont,weight:weightFor(node.dataset.sampleFont,node.dataset.sampleRole==='heading'?600:400)}));
function sampleState(group,value){group.dataset.fontState=value;group.setAttribute('aria-busy',String(value==='pending'));group.querySelectorAll('.font-ink').forEach(node=>node.setAttribute('aria-hidden',String(value!=='ready')))}
function observeSamples(root,{retry=false}={}){
 fontObserver?.disconnect();const generation=++sampleGeneration,groups=[...root.querySelectorAll('[data-font-group]')],started=new Set(),dialog=root.closest('dialog'),viewport=dialog?root:$('gallery-view');
 const current=()=>generation===sampleGeneration&&root.isConnected&&(dialog?state.view==='editor'&&dialog.open:state.view==='gallery');
 const status=(message,error=false)=>{if(!current())return;(dialog?$('font-menu-status'):$('font-status')).textContent=message;(dialog?$('retry-samples'):$('retry-fonts')).hidden=!error};
 const report=()=>{const failed=[...started].some(group=>group.dataset.fontState==='error'),pending=[...started].some(group=>group.dataset.fontState==='pending');status(failed?'Some font previews could not load. Retry fonts to try again.':pending?'Preparing font previews…':'Font previews ready.',failed)};
 if(!groups.length){if(!dialog)status('Fonts hosted locally.');else $('retry-samples').hidden=true;return}
 const start=async batch=>{if(!current())return;batch=batch.filter(group=>!started.has(group));if(!batch.length)return;batch.forEach(group=>{started.add(group);sampleState(group,fontLoader.isReady(sampleRequests(group))?'ready':'pending')});
  if(batch.every(group=>group.dataset.fontState==='ready')){report();return}
  status('Preparing font previews…');await fontLoader.prepare(batch.flatMap(sampleRequests),{retry});if(!current())return;
  batch.forEach(group=>sampleState(group,fontLoader.isReady(sampleRequests(group))?'ready':'error'));
  report();
 };
 const visible=()=>{const box=viewport.getBoundingClientRect();if(box.height&&box.width)return groups.filter(group=>{const r=group.getBoundingClientRect();return r.height&&r.bottom>box.top&&r.top<box.bottom&&r.right>box.left&&r.left<box.right});const columns=dialog?(window.innerWidth>700?2:1):(window.innerWidth>1100?3:window.innerWidth>520?2:1),rows=Math.max(1,Math.ceil((dialog?window.innerHeight*.48:window.innerHeight-160)/(dialog?110:300)));return groups.slice(0,columns*rows)};
 groups.forEach(group=>sampleState(group,fontLoader.isReady(sampleRequests(group))?'ready':'pending'));start(visible());
 if(window.IntersectionObserver){fontObserver=new window.IntersectionObserver(entries=>{const batch=entries.filter(entry=>entry.isIntersecting).map(entry=>entry.target);batch.forEach(group=>fontObserver.unobserve(group));start(batch)},{root:viewport,rootMargin:'0px'});groups.forEach(group=>fontObserver.observe(group))}
 else{const onScroll=()=>start(visible());viewport.addEventListener('scroll',onScroll,{passive:true});fontObserver={disconnect:()=>viewport.removeEventListener('scroll',onScroll)}}
}
function card(config,index,{presetId,record}={}){
 const h=getFont(config.roles.heading),b=getFont(config.roles.body),n=getFont(config.roles.numbers),attr=record?'data-saved="'+esc(record.id)+'"':'data-preset="'+presetId+'"';
 return '<article class="card-wrap"><button class="pairing-card" data-font-group data-font-state="pending" aria-busy="true" '+attr+' aria-label="Open '+esc(record?record.name:pairingName(config))+'">'+(record?'<span class="saved-name">'+esc(record.name)+'</span>':'<span class="card-number">'+String(index+1).padStart(2,'0')+' / '+goalName(config.template).toUpperCase()+'</span>')+'<span class="card-heading" data-sample-font="'+h.id+'" data-sample-role="heading" style="font-family:'+esc("'"+h.name+"',"+fallbackFor(h.id))+';font-weight:'+weightFor(h.id,600)+'"><span class="font-ink" aria-hidden="true">'+esc(record?config.headingCopy:config.template==='marketing'?'Make room for your ideas.':'A clearer view of the market.')+'</span></span><span class="card-body" data-sample-font="'+b.id+'" style="font-family:'+esc("'"+b.name+"',"+fallbackFor(b.id))+'"><span class="font-ink" aria-hidden="true">'+esc(record?config.bodyCopy:config.template==='marketing'?'Thoughtful type. A little more space for good work.':'Follow what matters. Bring the whole picture into focus.')+'</span></span><span class="card-fonts"><span><small>HEADINGS</small><strong>'+h.name+'</strong></span><span><small>BODY</small><strong>'+b.name+'</strong></span></span><span class="card-numbers"><span>Numbers · '+n.name+'</span><span class="card-arrow" aria-hidden="true">↗</span></span></button>'+(record?'<button class="remove-pairing" data-remove="'+esc(record.id)+'" aria-label="Delete '+esc(record.name)+'">×</button>':'')+'</article>';
}
function renderGallery(){
 $('gallery-title').textContent=state.collection==='saved'?'My pairings':goalName(state.collection)+' pairings';
 const items=state.collection==='saved'?state.savedItems:presetsForGoal(state.collection);
 $('gallery-grid').innerHTML=items.length?items.map((item,i)=>card(state.collection==='saved'?item.config:presetConfig(item.id),i,state.collection==='saved'?{record:item}:{presetId:item.id})).join(''):'<div class="gallery-empty"><h2>A place for your own type.</h2><p>Save a pairing to see it here.</p><button class="outline-button" data-browse>Browse collections</button></div>';
 $('storage-status').textContent=persistence.warning||(state.collection==='saved'?(persistence.persistent?'Saved in this browser. Clearing browser data removes pairings.':'Pairings last for this session only.'):'');
 $('resume-button').hidden=![...state.drafts.values()].some(d=>d.dirty);observeSamples($('gallery-grid'));
}
function renderPreviewOnly(){
 if(state.view!=='editor'||!state.activeDraft)return;config=clone(state.activeDraft.config);
 $('primary-preview').style.setProperty('--frame-width',(mobile?390:1120)+'px');stagePreview($('primary-preview'),config);layoutCanvas();loadActive();

}
function layoutCanvas(){
 if(state.view!=='editor')return;const stage=$('canvas-scroll'),frame=$('primary-preview'),style=window.getComputedStyle(stage),padX=(parseFloat(style.paddingLeft)||0)+(parseFloat(style.paddingRight)||0),padY=(parseFloat(style.paddingTop)||0)+(parseFloat(style.paddingBottom)||0);
 const pageWidth=mobile?390:1120,pageHeight=frame.offsetHeight||frame.scrollHeight||900,g=canvasGeometry({width:(stage.clientWidth||window.innerWidth)-padX,height:(stage.clientHeight||window.innerHeight-120)-padY,pageWidth,pageHeight,zoom:canvasZoom});
 frame.style.transform='scale('+g.scale+')';$('canvas-sizer').style.width=g.width+'px';$('canvas-sizer').style.height=g.height+'px';$('frame-width').textContent=(mobile?'Mobile · 390':'Desktop · 1120')+'px · '+Math.round(g.scale*100)+'%';
}
function renderPairingPicker(){
 const d=state.activeDraft,option=(value,label)=>'<option value="'+esc(value)+'">'+esc(label)+'</option>';
 $('pairing-picker').innerHTML='<optgroup label="Current pairing">'+option('current',d.dirty?'Unsaved · '+pairingName(d.config):d.savedId?d.name:pairingName(d.config))+'</optgroup>'+['marketing','trading'].map(goal=>'<optgroup label="'+goalName(goal)+' presets">'+presetsForGoal(goal).map(p=>option('preset:'+p.id,pairingName(presetConfig(p.id)))).join('')+'</optgroup>').join('')+'<optgroup label="My pairings">'+state.savedItems.map(p=>option('saved:'+p.id,p.name)).join('')+'</optgroup><optgroup label="Retained drafts">'+[...state.drafts.values()].filter(p=>p.dirty&&p.id!==d.id).map(p=>option('draft:'+p.id,'Unsaved · '+pairingName(p.config))).join('')+'</optgroup>';$('pairing-picker').value='current';
}
function mountFeedback(){const expandedComparison=state.view==='compare'&&state.comparison.expanded;const target=expandedComparison?$('comparison-status-mount'):state.view==='editor'&&$('editor-view').classList.contains('settings-open')?$('editor-sidebar'):document.body;target.append(document.querySelector('.app-footer'))}
function setSettings(open){open=open&&window.innerWidth<=760;$('preview-stage').inert=open;document.querySelector('.topbar').inert=open;$('editor-view').classList.toggle('settings-open',open);$('open-settings').setAttribute('aria-expanded',String(open));mountFeedback();if(open)$('close-settings').focus();else $(window.innerWidth<=760?'open-settings':'pairing-picker').focus()}
function expandPreview(open){
 if(open){expandedContext={zoom:canvasZoom,top:$('canvas-scroll').scrollTop,left:$('canvas-scroll').scrollLeft};previewExpanded=true}else{previewExpanded=false;if(expandedContext)canvasZoom=expandedContext.zoom}
 $('preview-stage').classList.toggle('preview-expanded',open);$('expand-preview').textContent=open?'Close preview ×':'Expand ↗';$('expand-preview').setAttribute('aria-label',open?'Close expanded preview':'Expand preview only');$('expand-preview').setAttribute('aria-pressed',String(open));document.querySelector('.topbar').inert=open;$('editor-sidebar').inert=open;$('canvas-zoom').value=canvasZoom;layoutCanvas();
 if(!open&&expandedContext){$('canvas-scroll').scrollTop=expandedContext.top;$('canvas-scroll').scrollLeft=expandedContext.left}$('expand-preview').focus({preventScroll:true});
}
$('pairing-picker').addEventListener('change',event=>{const [kind,id]=event.target.value.split(':');if(kind==='preset')dispatch({type:'open-preset',presetId:id,draftId:uid()});else if(kind==='saved')dispatch({type:'open-saved',savedId:id,draftId:uid()});else if(kind==='draft')dispatch({type:'resume-draft',draftId:id});$('canvas-scroll').scrollTop=0});
$('canvas-zoom').addEventListener('change',event=>{canvasZoom=event.target.value;layoutCanvas()});
$('expand-preview').addEventListener('click',()=>expandPreview(!previewExpanded));
$('open-settings').addEventListener('click',()=>setSettings(true));$('close-settings').addEventListener('click',()=>setSettings(false));
$('editor-sidebar').addEventListener('keydown',event=>{if(event.key==='Tab'&&$('editor-view').classList.contains('settings-open')&&!document.querySelector('dialog[open]')){const buttons=[...$('editor-sidebar').querySelectorAll('button:not([disabled]),input,select,textarea,summary')].filter(n=>!n.hidden&&!n.closest('details:not([open]) .advanced-panel'));const first=buttons[0],last=buttons.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}}});
document.addEventListener('keydown',event=>{if(previewExpanded&&event.key==='Tab'){const first=$('canvas-zoom'),last=$('retry-fonts').hidden?$('canvas-scroll'):$('retry-fonts');if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}}if(event.key==='Escape'&&!document.querySelector('dialog[open]')){if(previewExpanded){event.preventDefault();expandPreview(false)}else if($('editor-view').classList.contains('settings-open')){event.preventDefault();setSettings(false)}}});
function renderEditor(){
 const d=state.activeDraft;renderPairingPicker();config=clone(d.config);$('editor-title').textContent=d.savedId?d.name:d.dirty?'Unsaved pairing':goalName(d.goal)+' pairing';$('draft-status').textContent=d.dirty?'Unsaved · Save to keep this pairing':d.savedId?'Custom pairing':'Preset · '+pairingName(config);
 for(const role of ['heading','body']){const button=$(role+'-font');button.dataset.font=config.roles[role];button.querySelector('strong').textContent=getFont(config.roles[role]).name;button.classList.toggle('pinned',config.locks[role]);button.setAttribute('aria-label',({heading:'Headings',body:'Body'})[role]+' · '+getFont(config.roles[role]).name+(config.locks[role]?' · Pinned':''))}
 $('undo-button').disabled=!state.undoDraft;renderShuffle();
 $('role-numbers').innerHTML=supportedFonts(config.language).map(f=>'<option value="'+f.id+'">'+f.name+'</option>').join('');$('role-numbers').value=config.roles.numbers;
 for(const [id,value] of [['language',config.language],['density',config.density],['heading-size',config.headingSize],['body-size',config.bodySize],['line-height',config.lineHeight],['heading-copy',config.headingCopy],['body-copy',config.bodyCopy]])$(id).value=value;
 for(const [id,key] of [['heading','headingSize'],['body','bodySize']]){$(id+'-value').textContent=config[key]+'px';$(id+'-size').setAttribute('aria-valuetext',config[key]+' pixels')}
 $('line-height-value').textContent=config.lineHeight.toFixed(2);$('line-height').setAttribute('aria-valuetext',config.lineHeight.toFixed(2)+' times body size');
 $('desktop-button').setAttribute('aria-pressed',String(!mobile));$('mobile-button').setAttribute('aria-pressed',String(mobile));renderPreviewOnly();
}
function render(){
 document.body.dataset.view=state.view;if(state.view!=='editor'){$('editor-view').classList.remove('settings-open');$('preview-stage').inert=false;$('open-settings').setAttribute('aria-expanded','false')}
 fontObserver?.disconnect();sampleGeneration++;loadGeneration++;$('gallery-view').hidden=state.view!=='gallery';$('editor-view').hidden=state.view!=='editor';$('comparison-view').hidden=state.view!=='compare';$('export-button').hidden=state.view!=='editor';$('saved-count').textContent=state.savedItems.length;
 document.querySelectorAll('[data-collection]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.collection===state.collection)));
 if(state.view==='gallery'){renderGallery()}else if(state.view==='editor')renderEditor();else if(state.view==='compare')renderComparison();
 const expanded=(state.view==='compare'&&state.comparison.expanded)||previewExpanded||$('editor-view').classList.contains('settings-open');document.querySelector('.topbar').inert=expanded;mountFeedback();
}
function stagePreview(target,value){const ready=fontLoader.isReady(configFontRequests(value));target.dataset.fontState=ready?'ready':'pending';target.setAttribute('aria-busy',String(!ready));target.innerHTML='<div class="preview-ink" aria-hidden="'+!ready+'">'+renderPreview(value)+'</div><div class="preview-loading"'+(ready?' hidden':'')+'><span>Preparing font preview…</span></div>'}
async function loadActive(configs=[config],{retry=false}={}){
 const generation=++loadGeneration,snapshots=configs.map(clone),targets=state.view==='compare'?[$('compare-left-preview'),$('compare-right-preview')]:[$('primary-preview')],requests=snapshots.flatMap(configFontRequests);
 const reveal=()=>{let failed=false;targets.forEach((target,index)=>{const ready=fontLoader.isReady(configFontRequests(snapshots[index]));failed||=!ready;target.dataset.fontState=ready?'ready':'error';target.setAttribute('aria-busy','false');target.querySelector('.preview-ink')?.setAttribute('aria-hidden',String(!ready));const loading=target.querySelector('.preview-loading');if(loading){loading.hidden=ready;loading.textContent='Font preview could not load. Use Retry fonts to try again.'}});$('retry-fonts').hidden=!failed;$('font-status').textContent=failed?'Font preview unavailable. Your settings are kept. Retry fonts to try again.':snapshots.some(snapshot=>!faceFor(snapshot.roles.numbers,weightFor(snapshot.roles.numbers,500)).rupee)?'Fonts ready · ₹ uses system fallback.':'Self-hosted fonts ready.'};
 if(fontLoader.isReady(requests)){reveal();return}
 targets.forEach(target=>{target.dataset.fontState='pending';target.setAttribute('aria-busy','true');target.querySelector('.preview-ink')?.setAttribute('aria-hidden','true');const loading=target.querySelector('.preview-loading');if(loading){loading.hidden=false;loading.textContent='Preparing font preview…'}});$('font-status').textContent='Preparing font preview…';$('retry-fonts').hidden=true;
 await fontLoader.prepare(requests,{retry});if(generation===loadGeneration)reveal();
}

function openEditor(action){galleryScroll=$('gallery-view').scrollTop;galleryFocus=action.savedId?{saved:action.savedId}:{preset:action.presetId};$('advanced-settings').open=false;dispatch(action);$('canvas-scroll').scrollTop=0;$(window.innerWidth<=760?'pairing-picker':'heading-font').focus({preventScroll:true})}
function refreshSaved(){if(!persistence.persistent)return;const fresh=loadPairings(storage);if(fresh.persistent){storedBaseline=clone(fresh.items);state.savedItems=clone(fresh.items)}else persistence.warning=fresh.warning}
for(const button of document.querySelectorAll('[data-collection]'))button.addEventListener('click',()=>{if(button.dataset.collection==='saved')refreshSaved();galleryScroll=0;dispatch({type:'show-gallery',goal:button.dataset.collection});$('gallery-view').scrollTop=0});
$('brand-button').addEventListener('click',()=>dispatch({type:'show-gallery',goal:'marketing'}));
$('gallery-grid').addEventListener('click',event=>{const preset=event.target.closest('[data-preset]'),saved=event.target.closest('[data-saved]');if(preset)openEditor({type:'open-preset',presetId:preset.dataset.preset,draftId:uid()});else if(saved)openEditor({type:'open-saved',savedId:saved.dataset.saved,draftId:uid()});else if(event.target.closest('[data-browse]'))dispatch({type:'show-gallery',goal:'marketing'})});
$('back-button').addEventListener('click',()=>{dispatch({type:'show-gallery'});$('gallery-view').scrollTop=galleryScroll;const target=[...document.querySelectorAll('[data-preset],[data-saved]')].find(b=>galleryFocus?.preset?b.dataset.preset===galleryFocus.preset:b.dataset.saved===galleryFocus?.saved);(target||$('gallery-title')).focus({preventScroll:true});if([...state.drafts.values()].some(d=>d.dirty))notify('Unsaved drafts stay here until you reload. Save a pairing to keep it.')});
$('resume-button').addEventListener('click',()=>{const drafts=[...state.drafts.values()].filter(d=>d.dirty);if(drafts.length===1){dispatch({type:'resume-draft',draftId:drafts[0].id});$(window.innerWidth<=760?'pairing-picker':'heading-font').focus({preventScroll:true})}else{$('draft-list').innerHTML=drafts.map(d=>'<button class="draft-item" data-resume="'+esc(d.id)+'"><strong>'+esc(d.savedId?d.name:pairingName(d.config))+'</strong><small>'+goalName(d.goal)+' · Unsaved</small></button>').join('');$('draft-dialog').showModal()}});
$('draft-list').addEventListener('click',event=>{const button=event.target.closest('[data-resume]');if(button){$('draft-dialog').close();dispatch({type:'resume-draft',draftId:button.dataset.resume});$(window.innerWidth<=760?'pairing-picker':'heading-font').focus({preventScroll:true})}});
$('desktop-button').addEventListener('click',()=>{mobile=false;renderEditor()});$('mobile-button').addEventListener('click',()=>{mobile=true;renderEditor()});
$('retry-fonts').addEventListener('click',()=>{if(state.view==='gallery')observeSamples($('gallery-grid'),{retry:true});else if(state.view==='compare'){const r=resolveComparison(state);loadActive([r.left,r.right],{retry:true})}else loadActive([config],{retry:true})});
window.addEventListener('resize',()=>{if(state.view==='editor'&&window.innerWidth>760&&$('editor-view').classList.contains('settings-open'))setSettings(false);else if(state.view==='editor'&&window.innerWidth<=760&&!$('editor-view').classList.contains('settings-open')&&$('editor-sidebar').contains(document.activeElement))$('open-settings').focus();if(state.view==='compare')renderComparison();else layoutCanvas()});if(window.ResizeObserver){const observer=new window.ResizeObserver(layoutCanvas);observer.observe($('canvas-scroll'));observer.observe($('primary-preview'))}
const refValue=ref=>JSON.stringify(ref);
function refLabel(ref){if(ref.kind==='preset')return pairingName(presetConfig(ref.id));if(ref.kind==='saved')return state.savedItems.find(p=>p.id===ref.id)?.name||'Unavailable pairing';const d=state.drafts.get(ref.id);return d?(d.dirty?'Unsaved · '+pairingName(d.config):d.name):'Unavailable draft'}
function renderComparison(){
 const result=resolveComparison(state);if(!result)return;const cmp=state.comparison;
 $('comparison-view').classList.toggle('expanded',cmp.expanded);$('expand-comparison').textContent=cmp.expanded?'Reduce':'Expand';$('expand-comparison').setAttribute('aria-pressed',String(cmp.expanded));
 $('compare-left').innerHTML=['marketing','trading'].map(goal=>'<optgroup label="'+goalName(goal)+' pairings">'+presetsForGoal(goal).map(p=>'<option value="'+esc(refValue({kind:'preset',id:p.id}))+'">'+esc(pairingName(presetConfig(p.id)))+'</option>').join('')+'</optgroup>').join('');$('compare-left').value=refValue(cmp.left);
 const draftRef={kind:'draft',id:state.activeDraft.id};$('compare-right').innerHTML='<optgroup label="Current editor"><option value="'+esc(refValue(draftRef))+'">'+esc(refLabel(draftRef))+'</option></optgroup><optgroup label="Saved pairings">'+state.savedItems.map(p=>'<option value="'+esc(refValue({kind:'saved',id:p.id}))+'">'+esc(p.name)+'</option>').join('')+'</optgroup>';$('compare-right').value=refValue(cmp.right);
 const style=window.getComputedStyle($('comparison-stage')),available=($('comparison-stage').clientWidth||window.innerWidth)-(parseFloat(style.paddingLeft)||24)-(parseFloat(style.paddingRight)||24),layout=comparisonLayout(available,cmp.context.mobile);
 $('comparison-stage').classList.toggle('single',!layout.sideBySide);$('compare-left-pane').hidden=!layout.sideBySide&&cmp.view==='right';$('compare-right-pane').hidden=!layout.sideBySide&&cmp.view==='left';$('comparison-switch').hidden=layout.sideBySide;
 const measured=layout.sideBySide?Math.min($('compare-left-scroll').clientWidth||layout.width,$('compare-right-scroll').clientWidth||layout.width):($(cmp.view==='left'?'compare-left-scroll':'compare-right-scroll').clientWidth||layout.width),width=Math.min(layout.width,measured);
 for(const side of ['left','right']){const value=result[side];$('compare-'+side+'-preview').style.setProperty('--frame-width',width+'px');stagePreview($('compare-'+side+'-preview'),value);$('compare-'+side+'-fonts').innerHTML=assignments(value);$('compare-'+side+'-size').textContent=value.headingSize+'/'+value.bodySize+'px · '+value.lineHeight.toFixed(2)+' line height · '+value.density;$('show-compare-'+side).setAttribute('aria-pressed',String(cmp.view===side))}
 $('comparison-context').textContent='Same content · '+goalName(result.context.template)+' · '+Math.round(width)+'px each';$('comparison-desktop').setAttribute('aria-pressed',String(!cmp.context.mobile));$('comparison-mobile').setAttribute('aria-pressed',String(cmp.context.mobile));loadActive([result.left,result.right]);
}
$('compare-button').addEventListener('click',()=>{dispatch({type:'open-compare',returnContext:{focusId:'compare-button',scrollTop:$('canvas-scroll').scrollTop,scrollLeft:$('canvas-scroll').scrollLeft,mobile,settingsOpen:$('editor-view').classList.contains('settings-open'),advanced:$('advanced-settings').open}});$('compare-left').focus({preventScroll:true})});
for(const side of ['left','right'])$('compare-'+side).addEventListener('change',event=>{try{dispatch({type:'set-compare',side,ref:JSON.parse(event.target.value)})}catch{notify('Choose an available pairing.')}});
$('expand-comparison').addEventListener('click',()=>dispatch({type:'expand-compare',expanded:!state.comparison.expanded}));
function closeComparison(){const context=clone(state.returnContext);if(!context)return;mobile=context.mobile;dispatch({type:'close-compare'});$('advanced-settings').open=context.advanced;if(window.innerWidth<=760&&(context.settingsOpen||$('editor-sidebar').contains($(context.focusId))))setSettings(true);$('canvas-scroll').scrollTop=context.scrollTop||0;$('canvas-scroll').scrollLeft=context.scrollLeft||0;$(context.focusId)?.focus({preventScroll:true})}
$('close-comparison').addEventListener('click',closeComparison);
for(const [id,value] of [['comparison-desktop',false],['comparison-mobile',true]])$(id).addEventListener('click',()=>dispatch({type:'compare-context',mobile:value}));
for(const view of ['left','right'])$('show-compare-'+view).addEventListener('click',()=>dispatch({type:'compare-context',view}));
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&state.view==='compare'&&!document.querySelector('dialog[open]')){event.preventDefault();closeComparison()}});
function renderShuffle(){
 const result=nextShuffle(state.activeDraft,state.shuffleHistory),messages={'all-pinned':'Unpin a font to shuffle.','no-alternative':'No alternatives with these fonts pinned.','exhausted':'You’ve seen these pairings.'};
 $('shuffle-button').disabled=result.status!=='changed';$('shuffle-note').hidden=result.status==='changed';$('shuffle-note').textContent=messages[result.status]||'';$('restart-shuffle').hidden=result.status!=='exhausted';$('unpin-fonts').hidden=!['all-pinned','no-alternative'].includes(result.status);$('shuffle-button').setAttribute('aria-describedby','shuffle-note');
}
function performShuffle(){
 const before=clone(state.activeDraft.config),result=nextShuffle(state.activeDraft,state.shuffleHistory);if(result.status!=='changed'){renderShuffle();return}
 dispatch({type:'shuffle-result',draft:result.draft,history:result.history});for(const role of ['heading','body'])if(before.roles[role]!==config.roles[role]){const button=$(role+'-font');button.classList.add('changed');setTimeout(()=>button.classList.remove('changed'),650)}notify('Shuffled · '+pairingName(config));
}
$('shuffle-button').addEventListener('click',performShuffle);
$('restart-shuffle').addEventListener('click',()=>{const probe=nextShuffle(state.activeDraft,state.shuffleHistory);state.shuffleHistory=restartShuffle(probe.history);performShuffle()});
$('unpin-fonts').addEventListener('click',()=>dispatch({type:'edit-config',config:{...config,locks:{...config.locks,heading:false,body:false}}}));
function renderFontMenu(){
 const query=$('font-search').value.trim().toLowerCase(),choices=supportedFonts(config.language).filter(f=>f.name.toLowerCase().includes(query)),selected=config.roles[menuRole];
 $('font-dialog-title').textContent='Replace '+(menuRole==='heading'?'heading':'body')+' font';$('pin-font').textContent=config.locks[menuRole]?'Unpin font':'Pin font';$('pin-font').setAttribute('aria-pressed',String(config.locks[menuRole]));$('pin-font').setAttribute('aria-label',(config.locks[menuRole]?'Unpin ':'Pin ')+menuRole+' font');
 $('font-options').innerHTML=choices.map((font,index)=>'<button class="font-option" data-font-group data-font-state="pending" aria-busy="true" role="option" aria-selected="'+(font.id===selected)+'" tabindex="'+(font.id===selected||(!choices.some(f=>f.id===selected)&&index===0)?0:-1)+'" data-font-choice="'+font.id+'"><span class="family">'+font.name+'</span><span class="sample" data-sample-font="'+font.id+'" data-sample-role="'+menuRole+'" style="'+esc("font-family:'"+font.name+"',"+fallbackFor(font.id))+';font-weight:'+weightFor(font.id,menuRole==='heading'?600:400)+'"><span class="font-ink" aria-hidden="true">'+(menuRole==='heading'?'A fresh perspective.':'A little room for good work.')+'</span></span></button>').join('');
 $('font-menu-status').textContent=choices.length?'':'No fonts match this search. Try another name.';if($('font-dialog').open)observeSamples($('font-options'));
}
for(const role of ['heading','body'])$(role+'-font').addEventListener('click',()=>{menuRole=role;$('font-search').value='';renderFontMenu();$('font-dialog').showModal();observeSamples($('font-options'));$('font-search').focus()});
$('font-search').addEventListener('input',renderFontMenu);
$('retry-samples').addEventListener('click',()=>observeSamples($('font-options'),{retry:true}));
$('font-options').addEventListener('click',event=>{const button=event.target.closest('[data-font-choice]');if(!button)return;const next=swapRole(config,menuRole,button.dataset.fontChoice);if(next){dispatch({type:'edit-config',config:next});$('font-dialog').close();$(menuRole+'-font').focus({preventScroll:true})}});
$('pin-font').addEventListener('click',()=>{dispatch({type:'edit-config',config:{...config,locks:{...config.locks,[menuRole]:!config.locks[menuRole]}}});renderFontMenu();$('pin-font').focus({preventScroll:true})});
$('font-dialog').addEventListener('close',()=>{if(state.view==='editor')$(menuRole+'-font').focus({preventScroll:true})});
$('font-search').addEventListener('keydown',event=>{if(event.key==='ArrowDown'){event.preventDefault();$('font-options').querySelector('[data-font-choice]')?.focus()}});
$('font-options').addEventListener('keydown',event=>{const buttons=[...$('font-options').querySelectorAll('[data-font-choice]')],index=buttons.indexOf(document.activeElement);if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End'].includes(event.key)&&buttons.length){event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowUp'||event.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length;buttons.forEach((b,i)=>b.tabIndex=i===next?0:-1);buttons[next].focus()}});
$('undo-button').addEventListener('click',()=>{dispatch({type:'undo'});notify('Previous pairing restored.')});
$('save-button').addEventListener('click',()=>{$('pairing-name').value=state.activeDraft.savedId?state.activeDraft.name:pairingName(config);$('confirm-save').textContent=state.activeDraft.savedId?'Save changes':'Save pairing';$('save-as-new').hidden=!state.activeDraft.savedId;$('save-status').textContent='';$('save-dialog').showModal();$('pairing-name').focus();$('pairing-name').select()});
function savePending(value){saveBusy=value;$('confirm-save').disabled=value;$('save-as-new').disabled=value}
async function commitSave(asNew=false){
 if(saveBusy)return;const d=clone(state.activeDraft),result=savePairing(state.savedItems,d,$('pairing-name').value,{id:uid(),replaceId:asNew?null:d.savedId});if(result.error){notify(result.error);return}
 savePending(true);const saved=await coordinatedPersist(storage,result.items,{baseline:clone(storedBaseline),expectedRecord:asNew?null:d.savedBase});savePending(false);
 if(saved.conflict){notify(saved.warning);return}
 persistence=saved;if(saved.persistent)storedBaseline=clone(saved.items);
 state=transition(state,{type:'saved',items:saved.items,draftId:d.id,savedConfig:d.config,savedBase:saved.persistent?result.record:null,savedId:result.record.id,name:result.record.name});$('save-dialog').close();render();if(state.view==='editor')$('save-button').focus({preventScroll:true});notify(saved.persistent?'Pairing saved.':saved.warning);
}
$('save-form').addEventListener('submit',event=>{event.preventDefault();commitSave(false)});$('save-as-new').addEventListener('click',()=>commitSave(true));$('save-dialog').addEventListener('close',()=>{if(state.view==='editor')$('save-button').focus({preventScroll:true})});
$('gallery-grid').addEventListener('click',async event=>{
 const button=event.target.closest('[data-remove]');if(!button||button.disabled)return;const id=button.dataset.remove,record=clone(state.savedItems.find(item=>item.id===id)),index=[...document.querySelectorAll('[data-remove]')].indexOf(button);button.disabled=true;
 const result=await coordinatedPersist(storage,state.savedItems.filter(item=>item.id!==id),{baseline:clone(storedBaseline),expectedRecord:record});if(result.conflict){button.disabled=false;notify(result.warning);return}
 persistence=result;if(result.persistent)storedBaseline=clone(result.items);state.savedItems=clone(result.items);state=transition(state,{type:'delete-saved',id});render();if(state.view==='gallery'){const remaining=[...document.querySelectorAll('[data-saved]')];(remaining[Math.min(index,remaining.length-1)]||document.querySelector('[data-browse]')||$('saved-button')).focus({preventScroll:true})}notify(result.persistent?'Pairing deleted.':result.warning);
});
for(const [id,key] of [['heading-size','headingSize'],['body-size','bodySize'],['line-height','lineHeight']])$(id).addEventListener('input',event=>dispatch({type:'edit-config',config:{...config,[key]:Number(event.target.value)}}));
for(const [id,key] of [['heading-copy','headingCopy'],['body-copy','bodyCopy']])$(id).addEventListener('input',event=>dispatch({type:'edit-config',config:{...config,[key]:event.target.value}}));
for(const [id,key] of [['language','language'],['density','density']])$(id).addEventListener('change',event=>{dispatch({type:'edit-config',config:{...config,[key]:event.target.value}})});
$('role-numbers').addEventListener('change',event=>{const next=swapRole(config,'numbers',event.target.value);if(next)dispatch({type:'edit-config',config:next})});
function renderExport(){$('export-summary').innerHTML=assignments(config);$('export-status').textContent='';const css=exportMode==='css';$('export-code').textContent=css?exportCSS(config):exportPrompt(config);$('css-tab').setAttribute('aria-selected',String(css));$('prompt-tab').setAttribute('aria-selected',String(!css));$('css-tab').tabIndex=css?0:-1;$('prompt-tab').tabIndex=css?-1:0;$('copy-export').textContent=css?'Copy CSS':'Copy prompt';$('export-code').setAttribute('aria-labelledby',css?'css-tab':'prompt-tab');$('export-sources').innerHTML=[...new Set(Object.values(config.roles))].map(id=>{const f=getFont(id);return `<span>${f.name} <a href="${f.source}" target="_blank" rel="noopener">Source ↗</a> <a href="${f.licenseUrl}" target="_blank" rel="noopener">OFL ↗</a></span>`}).join('')}
$('export-button').addEventListener('click',()=>{renderExport();clearTimeout(toastTimer);$('toast').hidden=true;$('export-dialog').showModal()});
for(const mode of ['css','prompt'])$(mode+'-tab').addEventListener('click',()=>{exportMode=mode;renderExport()});
document.querySelector('.export-tabs').addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();exportMode=e.key==='Home'?'css':e.key==='End'?'prompt':exportMode==='css'?'prompt':'css';renderExport();$(exportMode+'-tab').focus()}});
$('copy-export').addEventListener('click',async()=>{const text=exportMode==='css'?exportCSS(config):exportPrompt(config);try{await navigator.clipboard.writeText(text);notify('Copied. Ready for your next build.')}catch{const r=document.createRange();r.selectNodeContents($('export-code'));window.getSelection().removeAllRanges();window.getSelection().addRange(r);notify('Select the text above and copy it. Clipboard access is unavailable.')}});
$('download-kit').addEventListener('click',async()=>{
 const button=$('download-kit');button.disabled=true;button.textContent='Preparing kit…';
 try{const selected=[...new Set(Object.values(config.roles))].map(getFont);const files=[['typeframe.css',exportCSS(config)],['implementation-prompt.txt',exportPrompt(config)],['README.txt','TYPEFRAME FONT KIT\nPut typeframe.css beside fonts/ and licenses/, then link it in your HTML. Apply .numeric to financial numbers. CSS custom properties define all role assignments.\nUse local hosting; opening a CSS file directly may be blocked by browser security. All included fonts use OFL-1.1. Preserve the notices. The application has no runtime AI or external API dependencies.\n\n'+selected.map(f=>`${f.name}\n${f.source}\n${f.licenseUrl}`).join('\n\n')]];
 for(const f of selected)for(const path of [...f.faces.map(x=>x.file),f.licenseFile]){const res=await fetch(new URL(path,location.href));if(!res.ok)throw Error('asset unavailable');files.push([path,new Uint8Array(await res.arrayBuffer())])}
 const url=URL.createObjectURL(zipFiles(files));const a=document.createElement('a');a.href=url;a.download='typeframe-font-kit.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);notify('Font kit downloaded. Fonts and license notices included.');
 }catch{notify('Could not assemble the kit. Retry the download, or copy CSS and use the source links.')}finally{button.disabled=false;button.textContent='Download font kit ↓'}
});
$('catalog-list').innerHTML=fonts.map(f=>`<div class="catalog-row"><div><strong>${f.name}</strong><p>${f.kind} · ${f.faces.map(x=>x.weights[0]===x.weights[1]?x.weights[0]:x.weights.join('–')).join(', ')}</p></div><div><span class="feature-pill">${f.tabular?'Equal-width digits':'Proportional digits'}</span><small>${f.languages.map(x=>x.toUpperCase()).sort().join(' / ')} · OFL-1.1</small></div><div class="source-links"><a href="${f.source}" target="_blank" rel="noopener">Source ↗</a><a href="${f.licenseUrl}" target="_blank" rel="noopener">License ↗</a></div></div>`).join('');
$('catalog-button').addEventListener('click',()=>$('catalog-dialog').showModal());
for(const d of document.querySelectorAll('dialog')){d.querySelector('[data-close]')?.addEventListener('click',()=>d.close());d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})}
render();
