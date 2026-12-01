'use strict';
const assert = require('node:assert/strict');
const {chromium, firefox, webkit} = require('playwright');
const axe = require.resolve('axe-core/axe.min.js');
const base = process.env.BNT_TEST_ORIGIN || 'http://127.0.0.1:8765';
const engines = {chromium, firefox, webkit};

async function verify(name, engine) {
  const browser = await engine.launch();
  try {
    const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
    const page = await context.newPage();
    await page.goto(base + '/.github/business-numbers-toolkit/tests/browser-smoke.html?disposable' + (name === 'firefox' ? '&legacy=2' : ''));
    const result = page.locator('#result');
    await page.waitForFunction(() => /^(PASS|FAIL)/.test(document.querySelector('#result').textContent));
    const outcome = await result.textContent();
    assert.match(outcome, /^PASS /);
    await page.goto(base + '/index.html');
    const tab = page.getByRole('button', {name:'Inventory',exact:true});
    await tab.focus();
    await page.keyboard.press('Enter');
    await page.locator('#inventory-command button').waitFor();
    await page.addScriptTag({path:axe});
    for (const viewport of [{width:390,height:844},{width:1280,height:800}]) {
      await page.setViewportSize(viewport);
      const accessibility = await page.evaluate(() => window.axe.run('#app', {
        runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
      }));
      assert.deepEqual(accessibility.violations.map(v => ({id:v.id, nodes:v.nodes.map(n=>n.target)})), []);
    }
    assert.equal(await page.locator('#inventory-command').isVisible(), true);
    await context.setOffline(true);
    await page.reload();
    await page.getByRole('button', {name:'Inventory',exact:true}).click();
    await page.locator('#inventory-report').getByText('Partially fulfilled').first().waitFor();
    const persisted = await page.evaluate(async () => {
      const active = await ToolkitStorage.readActive();
      const result = await ToolkitStorage.inventoryTransaction({id:'offline-acceptance',type:'receive',sku:'A',
        location:'Home',quantity:'0.25',unitCost:'4',status:'actual',actorId:'tester',confirmed:true}, active.revision);
      return (await ToolkitStorage.readActive()).revision === result.revision;
    });
    assert.equal(persisted, true);
    return name + ' ' + browser.version() + ': ' + outcome + '; keyboard, axe WCAG and offline read/write passed';
  } finally { await browser.close(); }
}

(async () => {
  const selected = process.argv.slice(2);
  const names = selected.length ? selected : Object.keys(engines);
  const results = await Promise.allSettled(names.map(name => {
    if (!engines[name]) throw Error('Unknown browser engine: ' + name);
    return verify(name, engines[name]);
  }));
  for (const [index, result] of results.entries()) {
    if (result.status === 'fulfilled') console.log(result.value);
    else { console.error(names[index] + ': ' + result.reason.message); process.exitCode = 1; }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
