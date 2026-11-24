// Deterministic FontFace boundary for DOM checks; this does not verify pixels
// or network timing. qa-font-loading.mjs supplies controlled cold/failure faces.
export function readyFontAPI(window){window.document.fonts.add=()=>{};globalThis.FontFace=window.FontFace=class{constructor(family,source,options){Object.assign(this,{family,source,...options})}async load(){return this}}}
