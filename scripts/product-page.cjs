'use strict';

const fs = require('node:fs');
const path = require('node:path');
const repository = 'https://github.com/boomkalakasha/mee-yao';
const logo = 'assets/brand/boomkalakasha/watermark-auto.svg';
const requiredImages = [logo, 'assets/cover.jpg', 'docs/game/station-relay.png', 'docs/game/duel-board.png'];
const online = 'https://boomkalakasha.fun/';
const playable = repository + '/releases/latest/download/Mee-Yao.html';

function linksAndImages(markdown) {
  const links = new Set();
  const images = new Map();
  // Each visible fragment is scanned separately. Text on either side of a comment or code
  // sample cannot combine into a link that was absent from the document.
  const hidden = /<!--[\s\S]*?(?:-->|(?![\s\S]))|^```[^]*?^```|`[^`\n]*`/gm;
  for (const content of markdown.split(hidden)) {
    for (const m of content.matchAll(/(!?)\[([^\]]*)\]\(([^\s)]+)(?:\s+"[^"]*")?\)/g)) {
      if (m[1]) images.set(m[3].replace(/^\.\//, ''), m[2].trim());
      else links.add(m[3]);
    }
    for (const m of content.matchAll(/<(img|a)\b([^>]+)>/gi)) {
      const attrs = Object.fromEntries(Array.from(m[2].matchAll(/([\w-]+)\s*=\s*["']([^"']*)["']/g), a=>[a[1],a[2]]));
      if (m[1].toLowerCase()==='img' && attrs.src) images.set(attrs.src.replace(/^\.\//,''),(attrs.alt||'').trim());
      if (m[1].toLowerCase()==='a' && attrs.href) links.add(attrs.href);
    }
  }
  return {links,images};
}

function checkPage(name, markdown, version, exists) {
  const {links,images}=linksAndImages(markdown);
  const errors=[];
  for (const image of requiredImages) {
    if (!images.get(image) || !exists(image)) errors.push(name+' missing visible image or alternative text: '+image);
  }
  for (const link of [name==='README.md'?'README.en.md':'README.md',online,playable,repository+'/releases/latest',repository+'/releases']) {
    if (!links.has(link)) errors.push(name+' missing link: '+link);
  }
  const header=markdown.split(/^## /m)[0];
  const entryLinks=[...linksAndImages(header).links].filter(link=>link===online || link===playable);
  if (entryLinks[0]!==online || entryLinks[1]!==playable) errors.push(name+' must offer online play before the offline download');
  const allowedUrls = new Set([online, playable, repository+'/releases', repository+'/releases/latest',
    repository+'/issues', 'http://127.0.0.1:18982/', 'http://127.0.0.1:18741/', 'http://127.0.0.1:18982']);
  for (const asset of ['Mee-Yao-v'+version+'.zip','Mee-Yao-Rooms-v'+version+'-linux-amd64.tar','SHA256SUMS.txt']) {
    const downloads = [repository+'/releases/download/v'+version+'/'+asset, repository+'/releases/latest/download/'+asset];
    for (const url of downloads) allowedUrls.add(url);
    if (!downloads.some(url=>links.has(url))) errors.push(name+' missing release download: '+asset);
  }
  // Check raw text as well: examples, reference links and bare URLs ship in the source ZIP.
  const documentedUrls = markdown.match(/(?:(?:https?:)?\/\/|\bwww\.)[^\s<>"'`()\[\]]+/gi) || [];
  for (const url of new Set(documentedUrls)) {
    if (!allowedUrls.has(url)) errors.push(name+' unapproved documentation URL: '+url);
  }
  if (!markdown.includes('<!-- icarus-release-fact: dynamic -->')) errors.push(name+' missing release marker');
  return errors;
}

function checkTree(root) {
  const read=f=>fs.readFileSync(path.join(root,f),'utf8');
  const version=JSON.parse(read('package.json')).version;
  const errors=['README.md','README.en.md'].flatMap(name=>
    checkPage(name,read(name),version,f=>fs.existsSync(path.join(root,f))));
  const policy=read('.icarus-open-source.yml');
  if (!/^brand:\s*\n\s+mode: full\s*\n\s+profile: boomkalakasha\s*$/m.test(policy)) errors.push('game brand profile is disabled or mismatched');
  const left=requiredImages[2],right=requiredImages[3];
  if (fs.existsSync(path.join(root,left)) && fs.existsSync(path.join(root,right)) &&
      fs.readFileSync(path.join(root,left)).equals(fs.readFileSync(path.join(root,right)))) errors.push('gameplay screenshots must be distinct');
  return errors;
}
module.exports={checkPage,checkTree,logo,online,playable,requiredImages};
if(require.main===module){
 const errors=checkTree(path.resolve(__dirname,'..'));
 if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
 else console.log('Both product pages link the playable game, brand, screenshots and release assets.');
}
