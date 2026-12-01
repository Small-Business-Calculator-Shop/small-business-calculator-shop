'use strict';
const assert = require('node:assert/strict');
const fs=require('node:fs');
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
    const checks=await page.evaluate(()=>window.inventoryBrowserChecks);
    await page.goto(base + '/index.html');
    const tab = page.getByRole('button', {name:'Inventory',exact:true});
    await tab.focus();
    await page.keyboard.press('Enter');
    await page.locator('#inventory-command button[type=submit]').waitFor();
    await page.addScriptTag({path:axe});
    for (const viewport of [{width:390,height:844},{width:1280,height:800}]) {
      await page.setViewportSize(viewport);
      const accessibility = await page.evaluate(() => window.axe.run('#app', {
        runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
      }));
      assert.deepEqual(accessibility.violations.map(v => ({id:v.id, nodes:v.nodes.map(n=>n.target)})), []);
    }
    assert.equal(await page.locator('#inventory-command').isVisible(), true);
    await page.getByRole('button',{name:'Industry',exact:true}).click();
    const selector=page.locator('#industry-form select[name=industry]');
    const industryIds=await selector.locator('option').evaluateAll(nodes=>nodes.map(node=>node.value));
    assert.equal(industryIds.length,19);
    for(const id of industryIds){
      await selector.selectOption(id);
      for(const input of await page.locator('[data-industry-input]').all())await input.fill('2');
      await page.getByRole('button',{name:'Calculate',exact:true}).first().click();
      assert.equal(await page.locator('#industry-download').isVisible(),true);
    }
    await page.locator('#industry-form select[name="mode"]').selectOption('workflow');
    for(const id of industryIds){
      await selector.selectOption(id);
      for(const input of await page.locator('[data-industry-input]').all())await input.fill('2');
      await page.getByRole('button',{name:'Calculate',exact:true}).first().click();
      assert.equal(await page.locator('#industry-report').getByText('Decision guidance',{exact:true}).isVisible(),true);
    }
    checks.push('all 19 industry workflow reports render from dependent results');
    await page.getByRole('button',{name:'Save analysis snapshot',exact:true}).click();
    await page.locator('#industry-status').getByText('Analysis snapshot saved.').waitFor();
    const saved=await page.locator('#industry-saved').inputValue();
    await page.reload();
    await page.getByRole('button',{name:'Industry',exact:true}).click();
    await page.locator('#industry-saved').selectOption(saved);
    assert(await page.locator('#industry-report').getByText('Decision guidance',{exact:true}).isVisible());
    checks.push('industry workflow snapshot survives reload and keeps report sections');

    checks.push('all 19 industry measures render through the app','keyboard and axe checks at two viewport widths');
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
    checks.push('offline browser reload and transaction persistence');
    return {checks, summary:name + ' ' + browser.version() + ': ' + outcome + '; keyboard, axe WCAG, industry UI and offline read/write passed'};
  } finally { await browser.close(); }
}

(async () => {
  const selected = process.argv.slice(2);
  const names = selected.length ? selected : Object.keys(engines);
  const results = await Promise.allSettled(names.map(name => {
    if (!engines[name]) throw Error('Unknown browser engine: ' + name);
    return verify(name, engines[name]);
  }));
  if(process.env.BNT_BROWSER_EVIDENCE)fs.writeFileSync(process.env.BNT_BROWSER_EVIDENCE,JSON.stringify(
    Object.fromEntries(results.map((result,index)=>[names[index],result.status==='fulfilled'?result.value.checks:[]])),null,2));
  for (const [index, result] of results.entries()) {
    if (result.status === 'fulfilled') console.log(result.value.summary);
    else { console.error(names[index] + ': ' + result.reason.message); process.exitCode = 1; }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
