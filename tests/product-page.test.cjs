'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {checkTree,checkPage,logo,online,playable,requiredImages}=require('../scripts/product-page.cjs');
const root=path.resolve(__dirname,'..');
const version=require('../package.json').version;
test('both reader entry points include the approved visible brand, actual game assets and downloads',()=>{
  assert.deepEqual(checkTree(root),[]);
});
for(const name of ['README.md','README.en.md']){
 test(name+' catches removed brand, hidden experience link, missing screenshot and stale distribution links',()=>{
   const source=fs.readFileSync(path.join(root,name),'utf8');
   const check=(s,missing='')=>checkPage(name,s,version,p=>p!==missing);
   assert(check(source.replaceAll(online,'https://example.org/')).some(s=>s.includes(online)));
   for (const extra of ['[Second play page](https://example.org/play)', '<a href="//example.org/">alternate</a>',
                        '![preview](https://example.org/art.png)', 'https://example.org/', '`https://example.org/test`',
                        '[play]: https://example.org/reference', 'www.example.org']) {
     assert(check(source+'\n'+extra).some(error=>error.includes('unapproved documentation URL')));
   }
   assert(check(source.replaceAll(logo,'missing-logo.svg')).some(s=>s.includes(logo)));
   assert(check(source.replaceAll(playable,'https://example.org/source')+'\n<!-- [play]('+playable+') -->').some(s=>s.includes(playable)));
   const hidden='\n<!--\n[Online game]('+online+')\n-->\n';
   assert(check(source.replaceAll(online,'#online')+hidden).some(s=>s.includes(online)));
   assert(check(source.replaceAll(online,'#online')+'\n```md\n[Online game]('+online+')\n```').some(s=>s.includes(online)));
   assert(check(source,requiredImages[2]).some(s=>s.includes(requiredImages[2])));
   assert(check(source.replaceAll('Mee-Yao-v'+version+'.zip','old.zip')).some(s=>s.includes('.zip')));
   assert(check(source.replaceAll('SHA256SUMS.txt','absent.txt')).some(s=>s.includes('SHA256SUMS')));
 });
}
