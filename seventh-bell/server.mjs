import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve(new URL('.',import.meta.url).pathname),types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.mp4':'video/mp4'};
http.createServer(async(req,res)=>{
 try{
  const p=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/\/$/,'/index.html'));
  if(!p.startsWith(root+sep)){res.writeHead(403).end();return;}
  const body=await readFile(p),media=extname(p)==='.mp4',headers={'Content-Type':types[extname(p)]||'application/octet-stream','Content-Length':body.length,'Cache-Control':/\/assets\/packed\/[^/]+-[a-f0-9]{16}\.(webp|png)$/.test(p)?'public, max-age=31536000, immutable':'no-cache'};
  if(media)headers['Accept-Ranges']='bytes';
  if(media&&req.headers.range){
   const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range),start=range?.[1]?Number(range[1]):Math.max(0,body.length-Number(range?.[2]||0)),end=range?.[1]&&range[2]?Math.min(body.length-1,Number(range[2])):body.length-1;
   if(!range||start>end||start>=body.length){res.writeHead(416,{'Content-Range':'bytes */'+body.length}).end();return;}
   res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${body.length}`,'Content-Length':end-start+1}).end(req.method==='HEAD'?undefined:body.subarray(start,end+1));return;
  }
  res.writeHead(200,headers).end(req.method==='HEAD'?undefined:body);
 }catch{res.writeHead(404).end('Not found');}
}).listen(Number(process.env.PORT||4191),'0.0.0.0',()=>console.log('Seventh Bell: http://localhost:'+(process.env.PORT||4191)));
