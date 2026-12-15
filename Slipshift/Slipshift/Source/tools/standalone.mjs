// Assemble the game's small, acyclic set of ES modules and all static assets.
// Run "node tools/standalone.mjs [output.html]" from the source checkout.
import {readFileSync,writeFileSync} from 'node:fs';
import {Script} from 'node:vm';
import {resolve} from 'node:path';

const out=resolve(process.argv[2]||'Slipshift.html');
const dist=new URL('../dist/',import.meta.url);
const read=(path,encoding='utf8')=>readFileSync(new URL(path,dist),encoding);
function embedded(path){
  const type={png:'image/png',svg:'image/svg+xml',ttf:'font/ttf'}[path.split('.').at(-1)];
  if(!type)throw Error('Missing file type for '+path);
  return 'data:'+type+';base64,'+read(path,'base64');
}
const scenes=['bay','mesa','city','frost'];
const links=Object.fromEntries(scenes.map(name=>[name,embedded('art/'+name+'.png')]));
let html=read('index.html')
  .replace(/<link rel="(?:modulepreload|preload)" [^>]+>\s*/g,'')
  .replace(/(href|srcset|src)="(art\/[^"]+)"/g,(_,attr,url)=>attr+'="'+embedded(url)+'"')
  .replace(/<link rel="stylesheet" href="(\w+.css)">/g,(_,file)=>{
    const css=read(file).replace(/url\((art\/([\w-]+)\.\w+)\)/g,(_,path,name)=>
      links[name]?'var(--scene-'+name+')':'url('+embedded(path)+')');
    return '<style>'+css+'</style>';
  });
const code=['"use strict";','const modules={};'];
const included=new Map();
function include(file){
  if(included.has(file))return;
  const names=[];
  const body=read(file)
    .replace(/^import \{([^}]+)\} from '\.\/(\w+\.js)';/gm,(_,list,dep)=>{
      include(dep);
      for(const id of list.split(',')){
        if(!included.get(dep).includes(id.trim()))throw Error('Missing '+id+' from '+dep+' in '+file);
      }
      return 'const {'+list+'}=modules['+JSON.stringify(dep)+'];';
    })
    .replace(/^export ((?:async )?(?:class|function|const)) (\w+)/gm,(_,declaration,name)=>{
      names.push(name);
      return declaration+' '+name;
    })
    .replace(/url\(art\/'\+(.+?)\.art\+'\.png\)/g,"var(--scene-'+$1.art+')")
    .replace("'art/'+COURSES[scene].art+'.png'","panoramas[COURSES[scene].art]")
    .replace("'art/logo.svg'",JSON.stringify(embedded('art/logo.svg')));
  if(/(^import |^export |art\/)/m.test(body))throw Error('Unbundled reference in '+file);
  code.push('modules['+JSON.stringify(file)+']=(()=>{\n'+body+'\nreturn {'+names.join(',')+'};\n})();');
  included.set(file,names);
}
include('main.js');
const script=code.join('\n');
new Script(script);
const boot='const panoramas='+JSON.stringify(links)+';\n'+
  `for(const [key,src] of Object.entries(panoramas)){
    // Short blob URLs avoid stylesheet limits on multi-megabyte properties.
    const bytes=Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0));
    const url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));
    document.documentElement.style.setProperty('--scene-'+key,'url('+url+')');
  }
  `;
const inline='(()=>{\n"use strict";\n'+boot+script+'\n})();';
if(inline.toLowerCase().includes('</script'))throw Error('Unexpected script terminator');
html=html.replace('<script type="module" src="main.js"></script>',()=>'<script>'+inline+'</script>');
html=html.replace('</body>',()=>'<script type="text/plain" id="font-license">'+read('art/Montserrat-OFL.txt')+'</script>\n</body>');
if(/<script [^>]*src=|<link rel="stylesheet"|(?:src|href|srcset)="art\//.test(html))throw Error('Offline export contains file references');
writeFileSync(out,html);
console.log('Bundled '+included.size+' modules into '+out);
