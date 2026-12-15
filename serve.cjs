'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const port=Number(process.argv[2]||18741);
if(!Number.isInteger(port)||port<1||port>65535){process.stderr.write('Invalid port\n');process.exit(2);}
const staticFiles={'/':'index.html','/index.html':'index.html','/sw.js':'sw.js'};
http.createServer((req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'}).end();return;}
 const name=staticFiles[(req.url||'/').split('?')[0]];
 if(typeof name!=='string'){res.writeHead(404).end();return;}
 fs.readFile(path.join(__dirname,name),(err,data)=>{
  if(err){res.writeHead(500).end('Build the game first.');return;}
  res.writeHead(200,{'Content-Type':name.endsWith('.js')?'application/javascript; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:data);
 });
}).on('error',e=>{console.error('Local server:',e.message);process.exitCode=1;}).listen(port,'127.0.0.1',()=>console.log('Mee-Yao is ready at http://127.0.0.1:'+port+'/   (Ctrl+C to stop)'));

