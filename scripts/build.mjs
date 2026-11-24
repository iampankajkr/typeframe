import {cp,mkdir,rm,writeFile} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});await mkdir('dist');await cp('src','dist',{recursive:true});await cp('public','dist',{recursive:true});
await cp('LICENSE','dist/LICENSE');
await writeFile('dist/robots.txt','User-agent: *\nDisallow: /\n');console.log('Built static app to dist/');
