// Small ZIP writer: stored entries, UTF-8 paths; no dependency or network service.
export function zipFiles(files){
 const enc=new TextEncoder(),parts=[],central=[];let offset=0;
 const crc32=bytes=>{let crc=0xffffffff;for(const byte of bytes){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return (crc^0xffffffff)>>>0};
 const header=(size,fields)=>{const a=new Uint8Array(size),v=new DataView(a.buffer);for(const [pos,value,width] of fields){width===4?v.setUint32(pos,value,true):v.setUint16(pos,value,true)}return a};
 for(const [path,content] of files){const name=enc.encode(path),data=typeof content==='string'?enc.encode(content):content,crc=crc32(data);const local=header(30,[[0,0x04034b50,4],[4,20,2],[6,0x800,2],[14,crc,4],[18,data.length,4],[22,data.length,4],[26,name.length,2]]);parts.push(local,name,data);const record=header(46,[[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x800,2],[16,crc,4],[20,data.length,4],[24,data.length,4],[28,name.length,2],[42,offset,4]]);central.push(record,name);offset+=30+name.length+data.length}
 const centralSize=central.reduce((sum,a)=>sum+a.length,0);return new Blob([...parts,...central,header(22,[[0,0x06054b50,4],[8,files.length,2],[10,files.length,2],[12,centralSize,4],[16,offset,4]])],{type:'application/zip'});
}
