// Zoom changes the canvas presentation, never its logical layout width.
export function canvasGeometry({width,height,pageWidth,pageHeight,zoom}){
 const fitWidth=Math.max(1,width)/pageWidth,fitPage=Math.min(fitWidth,Math.max(1,height)/Math.max(1,pageHeight));
 const scale=zoom==='fit'?Math.min(1,fitPage):zoom==='width'?Math.min(1,fitWidth):Math.max(.1,Math.min(2,Number(zoom)/100||1));
 return {scale,width:pageWidth*scale,height:pageHeight*scale};
}
