import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.json':'application/json'};
const server=createServer(async(req,res)=>{try{let u=new URL(req.url,'http://localhost'),rel=decodeURIComponent(u.pathname==='/ '||u.pathname==='/'?'/preview/index.html':u.pathname).replace(/^[/\\]+/,'');let p=path.resolve(root,rel);if(!p.startsWith(root))throw Error('bad path');if((await stat(p)).isDirectory())p=path.join(p,'index.html');res.writeHead(200,{'content-type':types[path.extname(p)]||'application/octet-stream','cache-control':'no-store'});res.end(await readFile(p));}catch{res.writeHead(404);res.end('Not found');}});
server.listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log(`Preview: http://127.0.0.1:${server.address().port}`));
