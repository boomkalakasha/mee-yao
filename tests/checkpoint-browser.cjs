'use strict';
const {assert,browser,report}=require('./harness.cjs');
const {createRoomServer}=require('../server/start.cjs');

async function main() {
  const service=createRoomServer();
  await new Promise(resolve=>service.server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+service.server.address().port+'/';
  const br=await browser();
  const events=[],errors=[];
  const mark=s=>{events.push(s);console.log('PASS',s);};
  try {
    const ctx=await br.newContext();
    const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    let creation;
    page.on('websocket',ws=>ws.on('framesent',frame=>{
      const msg=JSON.parse(String(frame.payload));
      if (msg.type==='create') creation=msg;
    }));
    await page.goto(url);
    const backup={version:1,unlocked:1,run:{room:1,results:[{time:31,damage:0,rescues:0,firstTrain:false,localNote:'solo only'}]},
      records:[{time:31,damage:0,rescues:0,firstTrain:false,wins:1,clean:true,saved:false},null,null],
      journeys:0,lastTicket:null,prefs:{volume:.63,mute:false,reduced:true,touch:false}};
    const mainKey='mee-yao.save.v1',copyKey='mee-yao.coop-solo.v1';
    const raw=key=>page.evaluate(k=>localStorage.getItem(k),key);
    await page.locator('#prefs').click();
    await page.locator('#load-file').setInputFiles({name:'station.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
    await page.getByRole('button',{name:'恢复备份',exact:true}).click();
    const original=await raw(mainKey);
    assert.equal(JSON.parse(original).run.room,1);
    await page.locator('#online-start').click();
    await page.locator('#net-origin').selectOption('solo');
    await page.locator('#net-create').click();
    await page.getByRole('heading',{name:/检票夹层/}).waitFor();
    assert.equal(creation.checkpoint.room,1);
    assert.deepEqual(Object.keys(creation.checkpoint).sort(),['results','room','version']);
    assert.deepEqual(Object.keys(creation.checkpoint.results[0]).sort(),['damage','firstTrain','rescues','reservation','time']);
    assert.equal(await raw(mainKey),original);
    assert.equal(await raw(copyKey),null);
    mark('solo station entry opens a real room and sends only prior game tickets');

    const code=(await page.locator('#net-station').textContent()).split(' ').at(-1);
    const guestCtx=await br.newContext();
    const guest=await guestCtx.newPage();
    await guest.goto(url);
    await guest.locator('#online-start').click();await guest.locator('#net-code').fill(code);await guest.locator('#net-join').click();
    await guest.getByRole('heading',{name:/检票夹层/}).waitFor();
    await page.locator('#net-tools-btn').click();
    assert(await page.getByRole('button',{name:'跟随',exact:true}).isVisible());
    await page.locator('#net-close').click();
    await guest.locator('#net-tools-btn').click();
    assert.equal(await guest.locator('.net-orders button').count(),0);
    mark('empty AI control is offered to the host and hidden from a guest');

    await page.locator('#net-back').click();
    await page.getByRole('button',{name:'从联机检查点转入单人'}).click();
    await page.getByRole('button',{name:'取消',exact:true}).click();
    assert.equal(await raw(copyKey),null);
    await page.getByRole('button',{name:'从联机检查点转入单人'}).click();
    await page.getByRole('button',{name:'确认复制并进入单人'}).click();
    await page.locator('#modal [data-act=go]').waitFor();
    assert.equal(await page.locator('#room-name').textContent(),'暖灯检票夹层');
    assert.equal(JSON.parse(await raw(copyKey)).run.room,1);
    assert.equal(await raw(mainKey),original);
    await guest.getByRole('button',{name:'跟随',exact:true}).first().waitFor();
    await guestCtx.close();
    mark('cancel leaves both slots untouched; confirmation starts a distinct solo copy and transfers room leadership');

    await page.reload();
    await page.getByRole('button',{name:'切到联机副本'}).click();
    assert.match(await page.locator('#resume-note').innerText(),/联机副本.*检票夹层/);
    await page.getByRole('button',{name:'切回单人原档'}).click();
    assert.equal(await raw(mainKey),original);
    await page.locator('#online-start').click();
    await page.locator('#net-import').click();
    await page.locator('#net-copy-cancel').click();
    assert.equal(await raw(mainKey),original);
    await page.locator('#net-origin').selectOption('coop');
    await page.locator('#net-create').click();
    await page.getByRole('heading',{name:/检票夹层/}).waitFor();
    assert.notEqual((await page.locator('#net-station').textContent()).split(' ').at(-1),code);
    assert.equal(creation.checkpoint.results[0].time,31);
    assert.equal(await raw(mainKey),original);
    mark('after reload both local slots survive and the durable cooperative entry creates a different room');

    assert.deepEqual(errors,[]);
    report('checkpoint-browser.json',{events,errors});
  } finally {await br.close();await service.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
