const {chromium,firefox,webkit}=require("playwright");
const fs=require("node:fs");
const fixture=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
(async()=>{
 const evidence=[];
 for(const [name,engine] of Object.entries({chromium,firefox,webkit})){
   let browser;
   try{
     browser=await engine.launch({headless:true});
     const context=await browser.newContext();
     const page=await context.newPage();
     await page.goto("http://127.0.0.1:8765/.github/business-numbers-toolkit/tests/northstar/index.html");
     await page.waitForFunction(()=>typeof window.runNorthstarFixture==="function");
     await context.setOffline(true);
     const checks=await page.evaluate(f=>window.runNorthstarFixture(f),fixture);
     const expected=["canonical","valid","wrong-business","unlicensed","local-perpetual","retired","missing-state","workspace-binding","imported-entitlements-denied","wrong-package-business","wrong-workspace-business","workspace-revision-race"];
     if(JSON.stringify(checks)!==JSON.stringify(expected))throw Error("Unexpected checkpoint identities");
     evidence.push({engine:name,version:browser.version(),checks,offline:true});
   }finally{if(browser)await browser.close()}
 }
 fs.writeFileSync(process.argv[3],JSON.stringify({provider:"a5a93572db2032a2c2a0dd7e7b3fc8aab7370d28",consumer:process.env.CONSUMER_SHA,evidence},null,2));
 console.log(JSON.stringify(evidence));
})().catch(e=>{console.error(e);process.exitCode=1});
