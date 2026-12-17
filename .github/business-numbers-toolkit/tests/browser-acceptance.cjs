'use strict';
const {assertReportGeometry}=require('./report-pdf-evidence.cjs');
const assert = require('node:assert/strict');
const fs=require('node:fs');
const {chromium, firefox, webkit} = require('playwright');
const axe = require.resolve('axe-core/axe.min.js');
const base = process.env.BNT_TEST_ORIGIN || 'http://127.0.0.1:8765';
const engines = {chromium, firefox, webkit};

async function verify(name, engine) {
  const browser = await engine.launch();
  try {
    let context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
    let page = await context.newPage();
    await page.goto(base + '/.github/business-numbers-toolkit/tests/browser-smoke.html?disposable' + (name === 'firefox' ? '&legacy=2' : ''));
    const result = page.locator('#result');
    await page.waitForFunction(() => /^(PASS|FAIL)/.test(document.querySelector('#result').textContent));
    const outcome = await result.textContent();
    assert.match(outcome, /^PASS /);
    const {checks,cleanFixture}=await page.evaluate(()=>({checks:window.inventoryBrowserChecks,cleanFixture:window.preIssuanceHoldFixture}));
    assert(cleanFixture&&!cleanFixture.issuanceRecoveryHold);
    // First prove the negative browser path in the original held context.
    await page.goto(base + '/index.html');
    await page.getByRole('button',{name:'Settings',exact:true}).click();
    await page.evaluate(()=>storageStartup);
    const held=await page.evaluate(()=>ToolkitStorage.readActive());
    assert.equal(held.data.issuanceRecoveryHold,true);
    let unexpectedDownload=false;
    page.on('download',()=>{unexpectedDownload=true;});
    await page.locator('#migrationSourceExport').click();
    await page.locator('#exportStatus').getByText(/Migration export is paused until the historical issuing sequence is verified/).waitFor();
    assert.equal(unexpectedDownload,false);
    assert.deepEqual(await page.evaluate(()=>ToolkitStorage.readActive()),held);
    checks.push('migration source download fails closed without changing the held workspace');

    // Continue the positive engineering scenario in a fresh disposable context
    // seeded with the exact pre-HOLD synthetic fixture, never a repaired or
    // modified copy of a held workspace. No production restore is asserted.
    await context.close();
    context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
    page=await context.newPage();
    await page.goto(base + '/index.html');
    await page.evaluate(async fixture=>{
      await storageStartup;
      const active=await ToolkitStorage.readActive();
      if(!active||active.data.issuanceRecoveryHold||fixture.issuanceRecoveryHold)throw Error('Clean test fixture required');
      const saved=await ToolkitStorage.save(fixture,active.revision);
      if(saved.data.issuanceRecoveryHold)throw Error('Fixture unexpectedly held');
    },cleanFixture);
    await page.reload();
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
    const reservationPolicy=page.locator('#commercial-reservation-default');
    const reserve=page.locator('#inventory-commerce [name="reserveAvailable"]');
    assert(await reserve.isChecked());
    await reservationPolicy.selectOption('manual');
    assert.equal(await reserve.isChecked(),false);
    await page.reload();
    await page.getByRole('button',{name:'Inventory',exact:true}).click();
    assert.equal(await reservationPolicy.inputValue(),'manual');
    await page.locator('#inventory-commerce [name="type"]').selectOption('convertCustomerPO');
    assert.equal(await reserve.isChecked(),false);
    await reserve.check();
    assert.equal(await reservationPolicy.inputValue(),'manual');
    checks.push('reservation default survives reload and allows a per-order override');
    const initialBusinessId=await page.evaluate(async()=> (await ToolkitStorage.readActive()).data.profile.businessId);
    assert.match(initialBusinessId,/^[0-9a-f-]{36}$/);
    await page.getByRole('button',{name:'Settings',exact:true}).click();
    const otherBusiness={
      format:'fyscalos-toolkit-transfer',schemaVersion:1,business:{name:'Separate test business',businessId:'611ec61c-0fcf-4ee4-94bf-a1182bbf7298'},
      activities:[],pricingDecisions:[],sellingDecisions:[],planningScenarios:[]
    };
    await page.locator('#transferImport').setInputFiles({name:'foreign-business.json',mimeType:'application/json',
      buffer:Buffer.from(JSON.stringify(otherBusiness))});
    await page.locator('#exportStatus').getByText(/belongs to a different business/).waitFor();
    assert.equal(await page.evaluate(async()=> (await ToolkitStorage.readActive()).data.profile.businessId),initialBusinessId);
    checks.push('business identity is persisted and foreign transfers leave existing data intact');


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
      const inputs=page.locator('[data-industry-input]');
      const toggles=page.locator('#industry-inputs .help-toggle');
      assert.equal(await inputs.count(),await toggles.count());
      await toggles.first().click();
      assert((await page.locator('#industry-inputs .field-explanation:visible').textContent()).length>30);
      for(const input of await inputs.all())await input.fill('2');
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
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    await context.setOffline(true);
    for(let reload=0;reload<2;reload++){
      await page.reload();
      await page.getByRole('button',{name:'Industry',exact:true}).waitFor();
      assert.equal(await page.evaluate(()=>navigator.onLine),false);
      assert(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller)));
    }
    await page.getByRole('button',{name:'Industry',exact:true}).click();
    await page.locator('#industry-saved').selectOption(saved);
    assert(await page.locator('#industry-report').getByText('Decision guidance',{exact:true}).isVisible());

    await page.evaluate(() => {
      const click=HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click=function(){
        if(/^RPT-[IU]-[0-9-]+\.pdf$/.test(this.download)&&this.href.startsWith('blob:')){
          window.registeredPDF=fetch(this.href).then(response=>response.text());
        }else click.call(this);
      };
    });
    await page.locator('#industry-form select[name="mode"]').selectOption('registered');
    await page.addScriptTag({path:axe});
    const industryAccessibility=await page.evaluate(()=>window.axe.run('#app',{
      runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
    }));
    assert.deepEqual(industryAccessibility.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[]);
    const independent=require('./report-financial-fixtures.cjs');
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    await context.setOffline(true);
    const normalizeText=text=>text.replace(/\s+/g,' ');
    const paperSizes={a4:[595,842],letter:[612,792],legal:[612,1008]};
    await page.locator('#industry-period-start').fill('2026-01-01');
    await page.locator('#industry-period-end').fill('2026-03-31');
    const testedReports=[];
    for(const id of industryIds){
      await selector.selectOption(id);
      const options=await page.locator('#industry-form select[name="report"] option').evaluateAll(nodes=>nodes.map(node=>node.value));
      for(const reportId of options){
        testedReports.push(reportId);
        await page.locator('#industry-form select[name="report"]').selectOption(reportId);
        const [inputs,values,formats]=independent[reportId];
        const fields=await page.locator('[data-industry-input]').all();
        assert.equal(fields.length,inputs.length,reportId);
        for(const [index,input] of fields.entries())await input.fill(inputs[index]);
        await page.getByRole('button',{name:'Calculate',exact:true}).click();
        const visible=page.locator('#industry-report');
        await visible.getByText(reportId+' · Internal',{exact:true}).waitFor();
        assert(await visible.getByText('Reporting period 2026-01-01 through 2026-03-31',{exact:true}).isVisible());
        const financial=values.map((value,index)=>{
          const style={m:'currency',q:'decimal',p:'percent'}[formats[index]];
          return normalizeText(new Intl.NumberFormat('en-US',{style,currency:'USD',currencyDisplay:'code',maximumFractionDigits:style==='currency'?2:4}).format(Number(value)));
        });
        const onscreen=await visible.locator('table').last().locator('tbody td').allTextContents();
        assert.deepEqual(onscreen.map(normalizeText),financial,reportId+' expected independent financial results');
        checks.push(reportId+'/independent-financial-result');
        const expected=await visible.locator('h2, h3, thead th, tbody td, tbody th').allTextContents();
        const notes=await visible.locator('p').allTextContents();
        for(const [size,points] of Object.entries(paperSizes)){
          for(const direction of ['portrait','landscape']){
            await page.locator('#industry-paper').selectOption(size+'-'+direction);
            await page.evaluate(()=>{window.registeredPDF=null;});
            await page.locator('#industry-download').click();
            await page.waitForFunction(()=>window.registeredPDF!==null);
            const pdf=await page.evaluate(()=>window.registeredPDF);
            const dimensions=direction==='landscape'?[...points].reverse():points;
            assertReportGeometry(pdf,dimensions,reportId+' '+size+' '+direction);
            const mapping=new Map([...pdf.matchAll(/^<([0-9A-F]{4})> <([0-9A-F]+)>$/gm)].map(([,cid,value])=>[
              cid,String.fromCharCode(...value.match(/.{4}/g).map(code=>parseInt(code,16)))
            ]));
            const lines=[...pdf.matchAll(/<([0-9A-F]+)> Tj/g)].map(([,value])=>value.match(/.{4}/g).map(cid=>mapping.get(cid)).join(''));
            const continuous=lines.join(' ').replace(/\s+/g,' ');
            for(const result of financial)assert(lines.map(normalizeText).includes(result),reportId+' independent PDF financial result '+result);
            for(const entry of expected)assert(lines.includes(entry),reportId+' '+size+' '+direction+' '+entry);
            for(const note of notes)assert(continuous.includes(note.replace(/\s+/g,' ')),reportId+' '+size+' '+direction+' '+note);
            checks.push(reportId+'/'+size+'-'+direction+'/pdf-content-and-geometry');
          }
        }
      }
    }
    const ledger=fs.readFileSync(require('node:path').join(__dirname,'../docs/BNT-REPORT-BINDINGS.md'),'utf8');
    const expectedReportIds=[...ledger.matchAll(/^\| (RPT-[IU]-[\d-]+) \| [^|]+ \| Bound \|/gm)].map(([,id])=>id);
    assert.deepEqual(testedReports.sort(),expectedReportIds.sort());
    checks.push('all bound industry reports reconcile onscreen and PDF results in all six formats',
      'all bound reports match independent financial fixtures onscreen and in offline PDFs');
    const registeredText=await page.locator('#industry-report').innerText();
    const registeredSaved=page.locator('#industry-saved');
    await page.getByRole('button',{name:'Save analysis snapshot',exact:true}).click();
    await page.getByText('Analysis snapshot saved.',{exact:true}).waitFor();
    const registeredSnapshot=await registeredSaved.inputValue();
    await page.reload();
    await page.getByRole('button',{name:'Industry',exact:true}).click();
    await registeredSaved.selectOption(registeredSnapshot);
    assert.equal(await page.locator('#industry-report').innerText(),registeredText);
    checks.push('registered industry report preserves its full saved snapshot');
    const tableRegion=page.locator('#industry-report .report-table-scroll').first();
    await tableRegion.focus();
    assert(await tableRegion.evaluate(node=>document.activeElement===node));
    assert.equal(await tableRegion.getAttribute('role'),'region');
    assert.match(await tableRegion.getAttribute('aria-label'),/table 1$/);
    assert(await tableRegion.getByRole('columnheader').count()>0);
    checks.push('saved report table has a labeled keyboard scroll region');

    await page.locator('#industry-form select[name="mode"]').selectOption('registered');
    const draftInputs=page.locator('[data-industry-input]');
    for(const input of await draftInputs.all())await input.fill('3');
    await page.getByRole('button',{name:'Calculate',exact:true}).click();
    assert(await page.locator('#industry-download').isVisible());
    await draftInputs.first().fill('4');
    assert(!(await page.locator('#industry-download').isVisible()));
    assert(await page.getByText('Inputs changed. Calculate again to update the report.').isVisible());
    checks.push('changing industry inputs invalidates the unsaved export');




    checks.push('all 19 industry measures render through the app','keyboard and axe checks at two viewport widths');
    assert.equal(await page.evaluate(()=>navigator.onLine),false);
    await page.getByRole('button',{name:'Help',exact:true}).click();
    await page.locator('#supportSearch').fill('postharvest losses');
    await page.locator('#support-industry-agriculture').waitFor();
    await page.locator('#support-industry-agriculture summary').click();
    await page.locator('#support-industry-agriculture').getByText(/900 saleable units/).waitFor();
    await page.locator('#supportSearch').fill('discount rate');
    await page.locator('#support-field-discountRate').waitFor();
    await page.locator('#support-field-discountRate summary').click();
    await page.locator('#support-field-discountRate').getByText(/USD 20.00 to USD 18.00/).waitFor();
    checks.push('industry field controls and searchable worked examples are available offline');
    await page.locator('#supportSearch').fill('reverse linked payments');
    await page.locator('#support-transaction-reverseSupplierInvoice').waitFor();
    await page.locator('#support-transaction-reverseSupplierInvoice summary').click();
    await page.locator('#support-transaction-reverseSupplierInvoice').getByText(/Reverse linked payments/).waitFor();
    checks.push('transaction instructions share the searchable offline help registry');


    await page.getByRole('button', {name:'Inventory',exact:true}).click();
    const actorHelp=page.locator('#inventory-command label[data-field="actorId"] .help-toggle');
    await actorHelp.focus();
    await page.keyboard.press('Enter');
    const actorExplanation=page.locator('#'+await actorHelp.getAttribute('aria-controls'));
    assert(await actorExplanation.isVisible());
    assert.match(await actorExplanation.textContent(),/audit.*date and reference/);
    assert.equal(await actorHelp.getAttribute('aria-expanded'),'true');
    await page.keyboard.press('Space');
    assert(!(await actorExplanation.isVisible()));
    assert.equal(await actorHelp.getAttribute('aria-expanded'),'false');
    assert(await actorHelp.evaluate(element=>document.activeElement===element));
    checks.push('HELP/actorId/inventory-keyboard-offline');
    await page.locator('#inventory-report').getByText('Partially fulfilled').first().waitFor();
    const persisted = await page.evaluate(async () => {
      const active = await ToolkitStorage.readActive();
      const result = await ToolkitStorage.inventoryTransaction({id:'offline-acceptance',type:'receive',sku:'A',
        location:'Home',quantity:'0.25',unitCost:'4',status:'actual',actorId:'tester',confirmed:true}, active.revision);
      return (await ToolkitStorage.readActive()).revision === result.revision;
    });
    assert.equal(persisted, true);
    checks.push('offline browser reload and transaction persistence');
    const appendEvidence=await page.evaluate(async()=>{
      const active=await ToolkitStorage.readActive();
      const scenario={id:'append-atomic-probe',recordId:'fixture'};
      const saved=await ToolkitStorage.appendRecord('scenarios',scenario,active.revision);
      let duplicate=false,stale=false;
      try{await ToolkitStorage.appendRecord('scenarios',scenario,saved.revision);}catch(error){duplicate=/already exists/.test(error.message);}
      try{await ToolkitStorage.appendRecord('scenarios',{id:'stale-probe'},active.revision);}catch(error){stale=/another tab/.test(error.message);}
      const current=await ToolkitStorage.readActive();
      return duplicate&&stale&&current.revision===saved.revision&&
        current.data.scenarios.filter(row=>row.id===scenario.id).length===1;
    });
    assert(appendEvidence);
    checks.push('offline record append rejects duplicate and stale writes without changing the active revision');
    const workspaceSaveEvidence=await page.evaluate(async()=>{
      const before=await ToolkitStorage.readActive();
      const appended=await ToolkitStorage.appendRecord('scenarios',{id:'workspace-save-probe',recordId:'fixture'},before.revision);
      const saved=await ToolkitStorage.saveWorkspace({...before.data,profile:{...before.data.profile,name:'Queued profile'}},appended.revision);
      return saved.data.profile.name==='Queued profile'&&
        saved.data.scenarios.some(row=>row.id==='workspace-save-probe')&&
        JSON.stringify(saved.data.inventory)===JSON.stringify(appended.data.inventory);
    });
    assert(workspaceSaveEvidence);
    checks.push('queued workspace save retains newer journal and appended records');


    await page.evaluate(async()=>{
      const {data,revision}=await ToolkitStorage.readActive();
      const record={id:'source-activity',name:'Fixture batch',currency:'USD',yield:2,price:10,hours:2,rate:3,other:0,
        materials:[],packaging:[],customCosts:[{amount:4,quantity:1}],overhead:2,wastePercent:0,date:'2026-12-01'};
      let inventory,sequence=0;
      function post(type,input){
        const id='report-journal-'+(++sequence);
        inventory=ToolkitInventory.record(inventory,{id,type,actorId:'test operator',confirmed:true,...input},
          '2026-12-01T00:00:'+String(sequence).padStart(2,'0')+'Z');
        return id;
      }
      post('item',{sku:'p',name:'Report stock',kind:'merchandise',category:'Hardware',currency:'USD',unit:'each',policy:'FIFO'});
      const poId=post('supplierPO',{party:'Report vendor',reference:'REPORT-PO',currency:'USD',issuedOn:'2026-12-01',
        expectedTotal:'20',lines:[{sku:'p',quantity:'2',price:'10'}]});
      post('issueSupplierPO',{poId,documentNumber:'REPORT-ISSUED',businessName:'Fixture'});
      const receiptId=post('receiveSupplierPO',{poId,lineId:'1',delivery:'report delivery',quantity:'1',location:'Main'});
      post('supplierInvoice',{poId,receiptId,invoice:'REPORT-BILL',quantity:'1',amount:'12'});
      const customerId=post('customerPO',{party:'Fixture customer',reference:'RET-PO',currency:'USD',issuedOn:'2026-12-01',
        expectedTotal:'20',deliveryMethod:'Customer collection',lines:[{sku:'p',quantity:'2',price:'10'}]});
      post('convertCustomerPO',{poId:customerId,salesRef:'RET-SO'});
      const shipment={sku:'p',location:'Main',customer:'Fixture customer',order:'RET-SO',quantity:'1'};
      post('reserve',shipment);
      const fulfillmentId=post('fulfill',shipment);
      const returnId=post('customerReturn',{poId:customerId,lineId:'1',fulfillmentId,delivery:'RET-1',quantity:'1',location:'Main',reason:'Fixture'});
      post('issueCustomerDocument',{poId:customerId,documentKind:'invoice',documentNumber:'RET-INV',businessName:'Fixture'});
      post('issueCustomerDocument',{poId:customerId,documentKind:'credit note',documentNumber:'RET-CN',businessName:'Fixture',
        invoice:'RET-INV',amount:'5',reason:'Verified return',returnId});
      post('commercialPayment',{poId:customerId,paymentRef:'RET-PAY',amount:'10'});
      post('customerRefund',{poId:customerId,creditId:'RET-CN',paymentRef:'RET-CASH',amount:'3',reason:'Cash paid'});
      post('item',{sku:'Kit',name:'Kit',kind:'finished good',currency:'USD',unit:'each',policy:'FIFO'});
      post('item',{sku:'Box',name:'Box',kind:'packaging',currency:'USD',unit:'each',policy:'FIFO'});
      post('item',{sku:'Oil',name:'Batch oil',kind:'raw material',currency:'USD',unit:'mL',policy:'weightedAverage'});
      post('saveFormulation',{sku:'Kit',yieldQuantity:'4',materials:[{sku:'Box',quantity:'4'},{
        sku:'Oil',quantity:'20',unit:'drop',dropsPerMl:'20',conversionReference:'Fixture dropper'
      }]});
      post('order',{sku:'Kit',customer:'Fixture buyer',order:'MAT-1',orderedQuantity:'5'});
      for(const key of ['catering','professional','trades','education']){
        post('issueCustomerDocument',{poId:customerId,documentKind:'quotation',documentNumber:'Q-'+key,
          businessName:'Fixture',quotationClass:key});
      }
      for(const channel of ['retail','wholesale','clearance']){
        const poId=post('customerPO',{party:'Fixture customer',reference:'REPORT-'+channel,currency:'USD',issuedOn:'2026-12-01',
          expectedTotal:'10',lines:[{sku:'p',quantity:'1',price:'10'}]});
        post('convertCustomerPO',{poId,salesRef:'SO-'+channel});
        post('issueCustomerDocument',{poId,documentKind:'internal profitability report',documentNumber:'CONTRIB-'+channel,
          businessName:'Fixture',profitabilityVersion:1,merchandiseSalesClass:channel});
        post('cancelCustomerSO',{poId,reason:'Closed fixture order'});
      }
      post('issueCustomerDocument',{poId:customerId,documentKind:'internal profitability report',documentNumber:'CONTRIB-RETURN',
        businessName:'Fixture',profitabilityVersion:1,merchandiseSalesClass:'retail'});
      post('issueCustomerDocument',{poId:customerId,documentKind:'credit note',documentNumber:'RET-PRICE-CREDIT',
        businessName:'Fixture',invoice:'RET-INV',creditLineId:'1',amount:'1',reason:'Price adjustment'});
      const legacyCredit=inventory.transactions.at(-1);
      delete legacyCredit.creditTaxVersion;
      delete legacyCredit.creditLineId;
      delete legacyCredit.issuedSnapshot.creditLineId;
      delete legacyCredit.issuedSnapshot.creditTax;

      const depositPO=post('customerPO',{party:'Fixture deposit customer',reference:'DEP-PO',currency:'USD',issuedOn:'2026-12-01',
        expectedTotal:'10',lines:[{sku:'p',quantity:'1',price:'10'}]});
      post('convertCustomerPO',{poId:depositPO,salesRef:'DEP-SO'});
      post('commercialPayment',{poId:depositPO,paymentRef:'DEP-CASH',amount:'2'});
      const pricingPlan={id:'source-pricing',recordId:record.id,currency:'USD',target:'12',
        costBasis:{version:1,activityId:record.id,currency:'USD',saleUnit:'hour',unitCost:6}};
      const servicePO=post('customerPO',ToolkitInventoryCommerce.pinPerformancePlans({
        type:'customerPO',party:'Fixture service customer',reference:'SERVICE-PO',currency:'USD',issuedOn:'2026-12-01',
        expectedTotal:'8',deliveryMethod:'Not applicable',lines:[
          {description:'Consultation',unit:'hour',quantity:'1',price:'8',pricingPlanId:pricingPlan.id}
        ]},[pricingPlan]));
      post('convertCustomerPO',{poId:servicePO,salesRef:'SERVICE-SO'});
      post('issueCustomerDocument',{poId:servicePO,documentKind:'invoice',documentNumber:'SERVICE-INV',businessName:'Fixture'});
      post('recordSalesOverhead',{currency:'USD',costPeriod:'2026-12',amount:'1',overheadSource:'UTIL-DEC',
        overheadEvidence:'December utilities',overheadDriver:'Unallocated period expense',totalDriver:'0',overheadOrders:[]});
      post('commercialPayment',{poId,invoice:'REPORT-BILL',paymentRef:'REPORT-PAY',amount:'2'});
      const industryReports=[
        ['RPT-I-018-002',['500','2500','1500','3000','750']],
        ['RPT-I-018-004',['8000','6000']],
        ['RPT-I-018-006',['3000','500','-1000, -1500, -300']],
        ['RPT-U-013',['1350','900']]
      ].map(([reportId,inputs])=>ToolkitIndustryReports.snapshot({
        id:'saved-'+reportId,date:'2026-12-01T00:00:00Z',industry:ToolkitRegisteredIndustryReports.definition(reportId).industry,mode:'registered',
        reportId,currency:'USD',businessName:'Fixture',inputs,periodStart:'2026-12-01',periodEnd:reportId==='RPT-I-018-006'?'2027-02-28':'2026-12-31'
      }));
      await ToolkitStorage.save({...data,inventory,industryReports,profile:{...data.profile,currency:'EUR'},records:[record,{...record,id:'legacy-report',currency:undefined},{...record,id:'labor-only',yield:0,hours:'3',rate:'12.345'}],
        prices:[{id:'source-pricing',recordId:record.id,productName:record.name,currency:'USD',margin:50,target:'12',regularPrice:'9',date:'2026-12-01',costBasis:{version:1,activityId:record.id,
           currency:'USD',activityType:'Service',yield:2,unitCost:6,components:{labor:12}}},
          {id:'source-pricing-missing',recordId:record.id,currency:'USD',target:'12'}],
        scenarios:[{id:'source-scenario',recordId:record.id,productName:record.name,currency:'USD',costChange:0,priceChange:-20,volume:2,
          current:8,next:4,difference:-4,date:'2026-12-01'}]},revision);
    });
    await page.reload();
    await page.getByRole('button',{name:'Inventory',exact:true}).click();
    const overheadForm=page.locator('#inventory-commerce');
    await overheadForm.locator('[name="type"]').selectOption('recordCreditAllocation');
    await overheadForm.locator('[name="poId"]').selectOption({label:'RET-PO · Fixture customer · converted'});
    await overheadForm.locator('[name="creditId"]').selectOption('RET-PRICE-CREDIT');
    await overheadForm.locator('[name="creditLineId"]').selectOption('1');
    for(const [name,value] of Object.entries({creditEvidence:'Credit worksheet CW-52',reason:'Verified price adjustment',actorId:'Fixture'}))
      await overheadForm.locator('[name="'+name+'"]').fill(value);
    await overheadForm.locator('[name="confirmed"]').check();
    await overheadForm.getByRole('button',{name:'Save commercial transaction'}).click();
    await page.locator('#commercial-status').getByText('Transaction recorded.',{exact:true}).waitFor();
    await page.waitForFunction(action=>document.querySelector('#inventory-commerce [name=type]').value!==action,'recordCreditAllocation');

    await overheadForm.locator('[name="type"]').selectOption('recordServiceFulfillment');
    await overheadForm.locator('[name="poId"]').selectOption({label:'SERVICE-PO · Fixture service customer · converted'});
    for(const [name,value] of Object.entries({quantity:'1',amount:'3',serviceLabor:'2',serviceEvidence:'Service ticket 44',actorId:'Fixture'}))
      await overheadForm.locator('[name="'+name+'"]').fill(value);
    await overheadForm.locator('[name="confirmed"]').check();
    await overheadForm.getByRole('button',{name:'Save commercial transaction'}).click();
    await page.locator('#commercial-status').getByText('Transaction recorded.',{exact:true}).waitFor();
    await page.waitForFunction(action=>document.querySelector('#inventory-commerce [name=type]').value!==action,'recordServiceFulfillment');
    await overheadForm.locator('[name="type"]').selectOption('recordSalesOverhead');
    for(const [name,value] of Object.entries({currency:'USD',costPeriod:'2026-12',amount:'3',overheadSource:'RENT-DEC',
      overheadEvidence:'December rent ledger',overheadDriver:'job hours',totalDriver:'2',overheadOrders:'RET-SO, 1\nSERVICE-SO, 1',actorId:'Fixture'}))
      await overheadForm.locator('[name="'+name+'"]').fill(value);
    await overheadForm.locator('[name="confirmed"]').check();
    await overheadForm.getByRole('button',{name:'Save commercial transaction'}).click();
    await page.locator('#commercial-status').getByText('Transaction recorded.',{exact:true}).waitFor();
    await page.waitForFunction(action=>document.querySelector('#inventory-commerce [name=type]').value!==action,'recordSalesOverhead');
    await page.waitForFunction(async()=> (await ToolkitStorage.readActive()).data.inventory.transactions.some(row=>row.overheadSource==='RENT-DEC'));
    await page.reload();
    await page.getByRole('button',{name:'Inventory',exact:true}).click();
    await overheadForm.locator('[name="type"]').selectOption('recordExpenseControl');
    for(const [name,value] of Object.entries({currency:'USD',costPeriod:'2026-12',amount:'4',expenseSourceCount:'2',expenseStatement:'UTIL-DEC, 1\nRENT-DEC, 3',
      overheadEvidence:'December reconciled expense statement',actorId:'Fixture'}))
      await overheadForm.locator('[name="'+name+'"]').fill(value);
    await overheadForm.locator('[name="confirmed"]').check();
    await overheadForm.getByRole('button',{name:'Save commercial transaction'}).click();
    await page.locator('#commercial-status').getByText('Transaction recorded.',{exact:true}).waitFor();
    await page.waitForFunction(action=>document.querySelector('#inventory-commerce [name=type]').value!==action,'recordExpenseControl');
    await page.waitForFunction(async()=> (await ToolkitStorage.readActive()).data.inventory.transactions.some(row=>row.type==='recordExpenseControl'));
    await page.getByRole('button',{name:'Settings',exact:true}).click();
    assert.notEqual(await page.evaluate(async()=> (await ToolkitStorage.readActive()).data.issuanceRecoveryHold),true);
    const sourceDownload=page.waitForEvent('download');
    await page.locator('#migrationSourceExport').click();
    const sourceFile=await sourceDownload;
    assert.equal(sourceFile.suggestedFilename(),'business-numbers-toolkit-migration-source-v1.json');
    const migrationRaw=fs.readFileSync(await sourceFile.path(),'utf8');
    const migration=JSON.parse(migrationRaw);
    assert.equal(migrationRaw,JSON.stringify(migration));
    assert.equal(migration.format,'bnt-migration-source');
    assert(migration.source.workspace.inventory.transactions.some(entry=>entry.issuedSnapshot?.id==='RET-INV'));
    assert(migration.source.workspace.inventory.transactions.some(entry=>entry.overheadSource==='UTIL-DEC'));
    assert.equal(migration.sha256,require('node:crypto').createHash('sha256').update(JSON.stringify(migration.source)).digest('hex'));
    await page.getByRole('button',{name:'Business Health',exact:true}).click();
    await page.locator('#selected').selectOption('source-activity');
    await page.locator('#healthFixed').fill('9');
    await page.locator('#healthGoal').fill('4');
    await page.locator('#healthCapacity').fill('2');
    await page.locator('#runHealth').click();
    await page.getByRole('button',{name:'Save planning forecast'}).click();
    await page.getByText('Check the fixed cost basis before saving.').waitFor();
    await page.locator('#healthCostConfirmed').check();
    await page.getByRole('button',{name:'Save planning forecast'}).click();
    await page.getByText('Forecast saved.').waitFor();
    await page.reload();
    await page.getByRole('button',{name:'Reports',exact:true}).click();
    await page.evaluate(()=>{
      const click=HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click=function(){
        if(this.download.endsWith('.pdf')&&this.href.startsWith('blob:')){
          window.sourcePDF=fetch(this.href).then(response=>response.text());
        }else click.call(this);
      };
    });
    function pdfLines(pdf){
      const charMap=new Map([...pdf.matchAll(/^<([0-9A-F]{4})> <([0-9A-F]+)>$/gm)].map(([,cid,hex])=>[
        cid,String.fromCharCode(...hex.match(/.{4}/g).map(code=>parseInt(code,16)))
      ]));
      return [...pdf.matchAll(/<([0-9A-F]+)> Tj/g)].map(([,hex])=>hex.match(/.{4}/g).map(cid=>charMap.get(cid)).join(''));
    }
    for(const [kind,id,value] of [
      ['cost','RPT-U-006','USD 12.00'],['price','RPT-U-007','USD 12.00'],
      ['labor','RPT-U-011','USD 6.00'],['plan','RPT-U-018','-USD 4.00'],
      ['supplier','RPT-U-016','USD 12.00'],['variance','RPT-U-017','Active booked variance USD 2.00'],
      ['breakEven','RPT-U-009','3'],['health','RPT-U-021','USD 5.00'],
      ['startupCapital','RPT-U-002','USD 8,250.00'],['startupFunding','RPT-U-003','USD 2,000.00'],['startupRunway','RPT-U-005','USD 200.00']
    ]){
      await page.locator('#reportType').selectOption(kind);
      const supplierReport=['supplier','variance'].includes(kind),forecastReport=['breakEven','health'].includes(kind);
      const startupReport=kind.startsWith('startup');
      await page.locator('#reportRecord').selectOption(supplierReport?'report-journal-2':{index:1});
      if(kind==='startupFunding')await page.locator('#fundingCapital').selectOption('saved-RPT-I-018-002');
      const planningValues={
        startupCapital:'-USD 250.00',startupFunding:'USD 2,350.00',startupRunway:'Toolkit journal',
        breakEven:'USD 14.00',health:'USD 14.00'
      };
      if(planningValues[kind]){
        const saved=await page.evaluate(()=>ToolkitStorage.readActive());
        const business=saved.data.profile.businessId||saved.data.profile.name;
        await page.locator('#planningStart').fill('2026-12-01');
        await page.locator('#planningEnd').fill(kind==='startupRunway'?'2027-02-28':'2026-12-31');
        await page.locator('#planningCutoff').fill('2026-12-15');
        const rows={
          startupCapital:[['Asset A','capital-purchases','8000','','','invoice-a','8000']],
          startupFunding:[['Facility A','funding-confirmed','5900','','','facility-a','5900']],
          startupRunway:[['Forecast Dec','cash-payment','1000','','','','','','2026-12-22','estimated'],
            ['Forecast Jan','cash-payment','1500','','','','','','2027-01-15','estimated'],
            ['Forecast Feb','cash-payment','300','','','','','','2027-02-15','estimated']],
          breakEven:[['Rent','fixed-expense','10'],['Price','sale-price','20','','Jobs'],
            ['Cost','variable-cost','8','','Jobs'],['Demand','demand','','2','Jobs'],['Capacity','capacity','','3','Jobs']]
        };
        const data=rows[kind]??rows.breakEven;
        await page.locator('#planningRows').fill('source,business,date,currency,component,basis,amount,quantity,activity,identity,limit,resource\n'+
          data.map(([source,component,amount,quantity='',activity='',identity='',limit='',resource='',date='2026-12-01',basis='actual'])=>
            [source,'"'+business.replace(/"/g,'""')+'"',date,'USD',component,basis,amount,quantity,activity,identity,limit,resource].join(',')).join('\n'));
        if(kind==='startupRunway')await page.locator('#planningJournal').check();
      }

      await page.locator('#runReport').click();
      const report=page.locator('#printReport');
      assert(await report.getByText(id,{exact:true}).isVisible(),id);
      assert(await report.getByText(value,{exact:true}).first().isVisible(),id);
      assert(!(await report.innerText()).includes('EUR'),id);
      if(kind==='startupFunding')assert(await report.getByText('USD 2,250.00',{exact:true}).isVisible());
      if(planningValues[kind]){
        assert(await report.getByText('Source reconciliation · Internal',{exact:true}).isVisible());
        assert(await report.getByText(planningValues[kind],{exact:kind!=='startupRunway'}).first().isVisible());
      }

      if(kind==='startupCapital'){
        assert(await report.getByText('-USD 250.00',{exact:true}).isVisible());
        await page.getByRole('button',{name:'Save reconciliation snapshot'}).click();
        await page.locator('#planningEvidenceStatus').getByText(/Reconciliation snapshot saved/).waitFor();
        const stored=await page.evaluate(async()=> (await ToolkitStorage.readActive()).data.industryReports.at(-1));
        assert.equal(stored.source.snapshotId,'saved-RPT-I-018-002');
        assert.equal(stored.source.rows[0].amount,'8000');
      }

      if(startupReport){
        assert(await report.getByText('Internal planning snapshot · Original currency USD',{exact:true}).isVisible());
        assert(await report.getByText(/Source RPT-I-018-/).isVisible());
        checks.push(id+'/saved-startup-result');
      }
      if(forecastReport){
        assert(await report.getByText(/required number of sales exceeds/).isVisible());
        assert(await report.getByText('Source activity source-activity',{exact:true}).isVisible());
        checks.push(id+'/saved-forecast-result');
      }
      if(['cost','price'].includes(kind)){
        const scoped=report.getByRole('table').filter({has:page.getByRole('columnheader',{name:'Recorded direct cost',exact:true})});
        assert(await scoped.getByText('USD 3.00',{exact:true}).isVisible());
      }
      if(kind==='price'){
        assert(await report.getByText('The saved regular price falls below the target.',{exact:false}).isVisible());
        assert(await report.getByText('Cost basis at decision time',{exact:true}).isVisible());
        assert(await report.getByText('USD 6.00',{exact:true}).first().isVisible());
      }
      for(const [size,points] of Object.entries(paperSizes)){
        for(const direction of ['portrait','landscape']){
          await page.locator('#report-paper').selectOption(size+'-'+direction);
          await page.evaluate(()=>{window.sourcePDF=null;});
          await page.locator('#downloadPDF').click();
          await page.waitForFunction(()=>window.sourcePDF!==null);
          const pdf=await page.evaluate(()=>window.sourcePDF);
          const dimensions=direction==='landscape'?[...points].reverse():points;
          assert(pdf.includes('/MediaBox [0 0 '+dimensions.join(' ')+']'),id);
          const lines=pdfLines(pdf);
          assert(lines.includes(id)&&lines.includes(value),id+' independent value in '+size+' '+direction);
          if(kind==='price')assert(lines.includes('USD 6.00'),id+' preserved costing basis');
          if(['cost','price'].includes(kind))assert(lines.join('').replace(/\s+/g,'').includes('Recordeddirectcost')&&lines.includes('USD 3.00'),id+' journal cost evidence');
          if(startupReport||forecastReport)assertReportGeometry(pdf,dimensions,id+' '+size+' '+direction);
          if(kind==='startupFunding')assert(lines.includes('USD 2,250.00'),id+' capital-linked funding gap');
          if(planningValues[kind]){
            const normalize=value=>value.replace(/\s+/g,'');
            const combined=normalize(lines.join(''));
            assert(combined.includes(normalize('Source reconciliation · Internal')),id+' source evidence heading');
            assert(combined.includes(normalize(planningValues[kind])),id+' source-register outcome');
          }
          if(forecastReport)checks.push(id+'/'+size+'-'+direction+'/saved-forecast-pdf');
          if(startupReport)checks.push(id+'/'+size+'-'+direction+'/saved-startup-pdf');
        }
      }
    }
    checks.push('two supplier journal reports preserve independently reconciled totals in six offline PDF formats');
    await page.locator('#reportType').selectOption('variance');
    await page.locator('#reportRecord').selectOption('report-journal-2');
    await page.locator('#supplierRecorded').fill('2026-12-01T00:00:04');
    await page.locator('#supplierEffective').fill('2026-12-01T00:00:05');
    await page.locator('#runReport').click();
    const historical=page.locator('#printReport');
    assert(await historical.getByText('Active booked variance USD 0.00',{exact:true}).isVisible());
    assert(await historical.getByText('Unbilled receipt cost USD 10.00',{exact:true}).isVisible());
    assert(await historical.getByText('Recorded through 2026-12-01T00:00:04Z',{exact:true}).isVisible());
    await page.locator('#supplierRecorded').fill('2026-12-01T00:00:05');
    await page.locator('#runReport').click();
    assert(await historical.getByText('Active booked variance USD 2.00',{exact:true}).isVisible());
    assert.equal(await historical.getByText('Unbilled receipt cost USD 10.00',{exact:true}).count(),0);
    checks.push('RPT-U-017/historical-cutoffs');

    await page.locator('#reportType').selectOption('price');
    await page.locator('#reportRecord').selectOption('1');
    await page.locator('#runReport').click();
    assert(await page.locator('#printReport').getByText('Record both prices before comparing',{exact:false}).isVisible());
    checks.push('saved pricing guidance compares decimal prices numerically and identifies missing prices');
    await page.locator('#reportType').selectOption('cost');
    await page.locator('#reportRecord').selectOption('1');
    await page.locator('#runReport').click();
    const legacyReport=await page.locator('#printReport').innerText();
    assert(legacyReport.includes('Currency was not recorded')&&!legacyReport.includes('EUR'));
    await page.locator('#reportType').selectOption('labor');
    await page.locator('#reportRecord').selectOption('2');
    await page.locator('#runReport').click();
    assert(await page.locator('#printReport').getByText('USD 37.04',{exact:true}).isVisible());
    checks.push('labor reporting preserves exact inputs independently of unavailable yield');
    checks.push('saved activity and decision reports preserve source currency and reconcile six offline PDF formats');

    await page.getByText('Property period register',{exact:true}).click();
    const propertyForm=page.locator('#property-period-form');
    for(const [kind,id] of [['shortStay','RPT-I-010-018'],['residential','RPT-I-011-016'],['commercial','RPT-I-012-013']]){
      await propertyForm.locator('[name="kind"]').selectOption(kind);
      for(const [name,value] of Object.entries({property:'Orchid',month:'2026-12',currency:'USD',reference:'Offline source',
        earnedRevenue:'100',operatingExpense:'30',receipts:'90',paidExpenses:'20',debtPaid:'10',capitalPaid:'10'}))
        await propertyForm.locator('[name="'+name+'"]').fill(value);
      await propertyForm.getByRole('button',{name:'Save property period'}).click();
      await propertyForm.getByText('Property period saved.',{exact:true}).waitFor();
      await page.locator('#reportType').selectOption('property-'+kind);
      await page.locator('#propertyReportMonth').fill('2026-12');
      await page.locator('#runReport').click();
      const output=page.locator('#printReport');
      assert(await output.getByText(id,{exact:true}).isVisible());
      assert(await output.getByText('USD 70.00',{exact:true}).first().isVisible());
      assert(await output.getByText('USD 50.00',{exact:true}).first().isVisible());
      assert(await output.getByText('Offline source',{exact:true}).isVisible());
      assert(await output.getByRole('columnheader',{name:'Recorded at (UTC)',exact:true}).isVisible());
      assert(await output.getByRole('columnheader',{name:'Recorded amount (USD)',exact:true}).isVisible());
      checks.push(id+'/property-period-result');
      for(const [size,points] of Object.entries(paperSizes)){
        for(const direction of ['portrait','landscape']){
          await page.locator('#report-paper').selectOption(size+'-'+direction);
          await page.evaluate(()=>{window.sourcePDF=null;});
          await page.locator('#downloadPDF').click();
          await page.waitForFunction(()=>window.sourcePDF!==null);
          const pdf=await page.evaluate(()=>window.sourcePDF);
          const dimensions=direction==='landscape'?[...points].reverse():points;
          assert(pdf.includes('/MediaBox [0 0 '+dimensions.join(' ')+']'),id);
          const lines=pdfLines(pdf);
          for(const expected of [id,'USD 70.00','USD 50.00','Offline source','Recorded calculation inputs'])assert(lines.includes(expected),id+' '+expected);
          checks.push(id+'/'+size+'-'+direction+'/property-period-pdf');
        }
      }

    }

    for(const [key,id,expected] of [
      ['shortStayIncome','RPT-I-010-011','USD 70.00'],['shortStayCash','RPT-I-010-014','USD 50.00'],
      ['residentialIncome','RPT-I-011-006','USD 70.00'],['residentialCash','RPT-I-011-011','USD 50.00'],
      ['commercialIncome','RPT-I-012-011','USD 70.00']
    ]){
      await page.locator('#reportType').selectOption('property-'+key);
      await page.locator('#runReport').click();
      const output=page.locator('#printReport');
      assert(await output.getByText(id,{exact:true}).isVisible());
      assert(await output.getByText(expected,{exact:true}).first().isVisible());
      assert(await output.getByText('Offline source',{exact:true}).isVisible());
      for(const format of ['a4','letter','legal'].flatMap(size=>['portrait','landscape'].map(direction=>size+'-'+direction))){
        await page.locator('#report-paper').selectOption(format);
        await page.evaluate(()=>{window.sourcePDF=null;});
        await page.locator('#downloadPDF').click();
        await page.waitForFunction(()=>window.sourcePDF!==null);
        const lines=pdfLines(await page.evaluate(()=>window.sourcePDF));
        for(const value of [id,expected,'Offline source'])assert(lines.includes(value),id+' '+format+' '+value);
      }
      checks.push(id+'/saved-property-reconciliation');
    }

    await page.locator('#reportType').selectOption('retailInvestment');
    await page.locator('#supplierEffective').fill('2026-12-01T00:00:04');
    await page.locator('#supplierRecorded').fill('2026-12-01T00:00:04');
    await page.locator('#runReport').click();
    const investment=page.locator('#printReport');
    assert(await investment.getByText('RPT-I-007-004',{exact:true}).isVisible());
    assert(await investment.getByText('Carrying value USD 10.00',{exact:true}).isVisible());
    checks.push('RPT-I-007-004/merchandise-result');
    for(const [size,points] of Object.entries(paperSizes)){
      for(const direction of ['portrait','landscape']){
        const format=size+'-'+direction;
        await page.locator('#report-paper').selectOption(format);
        await page.evaluate(()=>{window.sourcePDF=null;});
        await page.locator('#downloadPDF').click();
        await page.waitForFunction(()=>window.sourcePDF!==null);
        const pdf=await page.evaluate(()=>window.sourcePDF);
        const dimensions=direction==='landscape'?[...points].reverse():points;
        assert(pdf.includes('/MediaBox [0 0 '+dimensions.join(' ')+']'));
        assert(pdfLines(pdf).includes('RPT-I-007-004'));
        assert(pdfLines(pdf).includes('USD 10.00'));
        checks.push('RPT-I-007-004/'+format+'/merchandise-pdf');
      }
    }
    await page.locator('#reportType').selectOption('retailReturns');
    await page.locator('#runReport').click();
    const returns=page.locator('#printReport');
    assert(await returns.getByText('No documented merchandise returns match these cutoffs.',{exact:true}).isVisible());
    await page.locator('#supplierEffective').fill('');
    await page.locator('#supplierRecorded').fill('');
    await page.locator('#runReport').click();
    assert(await returns.getByText('RPT-I-007-009',{exact:true}).isVisible());
    assert(await returns.getByRole('cell',{name:'RET-1',exact:true}).isVisible());
    assert(await returns.getByText('USD 10.00',{exact:true}).isVisible());
    assert(await returns.getByText('RET-CN',{exact:true}).first().isVisible());
    assert(await returns.getByText('USD 5.00',{exact:true}).isVisible());
    assert(await returns.getByText('RET-CASH',{exact:true}).isVisible());
    assert(await returns.getByText('USD 3.00',{exact:true}).isVisible());
    checks.push('RPT-I-007-009/return-result');
    for(const [size,points] of Object.entries(paperSizes)){
      for(const direction of ['portrait','landscape']){
        const format=size+'-'+direction;
        await page.locator('#report-paper').selectOption(format);
        await page.evaluate(()=>{window.sourcePDF=null;});
        await page.locator('#downloadPDF').click();
        await page.waitForFunction(()=>window.sourcePDF!==null);
        const pdf=await page.evaluate(()=>window.sourcePDF);
        const dimensions=direction==='landscape'?[...points].reverse():points;
        assert(pdf.includes('/MediaBox [0 0 '+dimensions.join(' ')+']'));
        const lines=pdfLines(pdf);
        for(const value of ['RPT-I-007-009','RET-1','USD 10.00','RET-CN','USD 5.00','RET-CASH','USD 3.00'])assert(lines.includes(value));
        checks.push('RPT-I-007-009/'+format+'/return-pdf');
      }
    }
    for(const [selection,id,result,amount] of [
      ['retailSupplier','RPT-I-007-012','Booked invoices USD 12.00','USD 12.00'],
      ['retailDuty','RPT-I-007-013','Active issued duty USD 0.00','USD 0.00']
    ]){
      await page.locator('#reportType').selectOption(selection);
      await page.locator('#runReport').click();
      const output=page.locator('#printReport');
      assert(await output.getByText(id,{exact:true}).isVisible());
      if(selection==='retailSupplier')for(const text of ['Matched merchandise payments USD 2.00','Known merchandise outstanding USD 10.00'])
        assert(await output.getByText(text,{exact:true}).isVisible(),text);
      assert(await output.getByText(result,{exact:true}).isVisible());
      checks.push(id+'/retail-supplier-result');
      for(const [size,points] of Object.entries(paperSizes)){
        for(const direction of ['portrait','landscape']){
          const format=size+'-'+direction;
          await page.locator('#report-paper').selectOption(format);
          await page.evaluate(()=>{window.sourcePDF=null;});
          await page.locator('#downloadPDF').click();
          await page.waitForFunction(()=>window.sourcePDF!==null);
          const pdf=await page.evaluate(()=>window.sourcePDF);
          const dimensions=direction==='landscape'?[...points].reverse():points;
          assert(pdf.includes('/MediaBox [0 0 '+dimensions.join(' ')+']'));
          const extracted=pdfLines(pdf).join('').replace(/\s/g,'');
          for(const value of [id,'REPORT-PO',amount])assert(extracted.includes(value.replace(/\s/g,'')),id+' '+format+' '+value);
          if(selection==='retailSupplier')for(const value of ['Matched merchandise payments USD 2.00','Known merchandise outstanding USD 10.00'])
            assert(extracted.includes(value.replace(/\s/g,'')),id+' '+format+' '+value);
          checks.push(id+'/'+format+'/retail-supplier-pdf');
        }
      }
    }
    await page.locator('#reportType').selectOption('materialRequirements');
    await page.locator('#runReport').click();
    const materials=page.locator('#printReport');
    assert(await materials.getByText('RPT-I-001-004',{exact:true}).isVisible());
    const box=materials.getByRole('row').filter({has:page.getByRole('rowheader',{name:'Box',exact:true})});
    assert.deepEqual(await box.getByRole('cell').allTextContents(),['each','8','0','8']);
    const oil=materials.getByRole('row').filter({has:page.getByRole('rowheader',{name:'Oil',exact:true})});
    assert.deepEqual(await oil.getByRole('cell').allTextContents(),['mL','2','0','2']);
    assert(await materials.getByText('Estimated · 20 drops/mL · Fixture dropper',{exact:true}).isVisible());
    checks.push('RPT-I-001-004/saved-formulation-result');
    for(const [size,points] of Object.entries(paperSizes)){
      for(const direction of ['portrait','landscape']){
        const format=size+'-'+direction;
        await page.locator('#report-paper').selectOption(format);
        await page.evaluate(()=>{window.sourcePDF=null;});
        await page.locator('#downloadPDF').click();
        await page.waitForFunction(()=>window.sourcePDF!==null);
        const pdf=await page.evaluate(()=>window.sourcePDF);
        const dimensions=direction==='landscape'?[...points].reverse():points;
        assert(pdf.includes('/MediaBox [0 0 '+dimensions.join(' ')+']'));
        const lines=pdfLines(pdf);
        for(const value of ['RPT-I-001-004','Kit','Box','8','Oil','2','20 drops','1 mL'])
          assert(lines.includes(value),format+' '+value);
        assert(lines.join(' ').includes('Fixture dropper'),format+' conversion provenance');
        checks.push('RPT-I-001-004/'+format+'/saved-formulation-pdf');
      }
    }
    for(const [key,id] of [['catering','RPT-I-003-004'],['professional','RPT-I-005-012'],
      ['trades','RPT-I-006-009'],['education','RPT-I-008-005']]){
      await page.locator('#reportType').selectOption('quote-'+key);
      await page.locator('#reportRecord').selectOption('0');
      await page.locator('#runReport').click();
      const output=page.locator('#printReport');
      assert(await output.getByText(id,{exact:true}).isVisible());
      assert(await output.getByText('Total USD 20.00',{exact:true}).isVisible());
      assert((await output.innerText()).includes('Q-'+key));
      checks.push(id+'/issued-quotation-result');
      for(const [size,points] of Object.entries(paperSizes)){
        for(const direction of ['portrait','landscape']){
          const format=size+'-'+direction;
          await page.locator('#report-paper').selectOption(format);
          await page.evaluate(()=>{window.sourcePDF=null;});
          await page.locator('#downloadPDF').click();
          await page.waitForFunction(()=>window.sourcePDF!==null);
          const pdf=await page.evaluate(()=>window.sourcePDF);
          const dimensions=direction==='landscape'?[...points].reverse():points;
          assert(pdf.includes('/MediaBox [0 0 '+dimensions.join(' ')+']'));
          const lines=pdfLines(pdf);
          assert(lines.includes(id)&&lines.includes('Total USD 20.00'),id+' '+format);
          assert(lines.join(' ').includes('Q-'+key),id+' '+format);
          checks.push(id+'/'+format+'/issued-quotation-pdf');
        }
      }
    }
    for(const [selection,id,evidence] of [
      ['liveLandedCost','RPT-I-007-001','Recorded landed cost USD 10.00'],
      ['liveReplenishment','RPT-I-007-006','Unreserved demand'],
      ['merchandiseCatalog','RPT-I-007-007','Hardware'],
      ['merchandiseCategories','RPT-I-007-014','Hardware'],
      ['tradePurchasing','RPT-I-006-003','Job order reference MAT-1'],
      ['mixedShopping','RPT-I-017-005','Box'],
      ['startupReadiness','RPT-I-018-012','Startup capital'],
      ['expansionReadiness','RPT-I-019-014','No saved analysis for RPT-I-019-001.'],
      ['liveWorkingCapital','RPT-U-004','Net customer receivables'],
      ['consolidatedRecords','RPT-U-024','Planning evidence · USD'],
      ['merchandise-sales-all','RPT-U-008','Net cash USD 9.00'],
      ['merchandise-sales-retail','RPT-I-007-002','CONTRIB-retail'],
      ['merchandise-sales-wholesale','RPT-I-007-003','CONTRIB-wholesale'],
      ['merchandise-sales-clearance','RPT-I-007-008','CONTRIB-clearance'],
      ['liveTurnover','RPT-I-007-005','2']
    ]){
      await page.locator('#reportType').selectOption(selection);
      if(selection==='liveTurnover'){
        await page.locator('#turnoverStart').fill('2026-12-01T00:00:04');
        await page.locator('#supplierEffective').fill('2026-12-01T00:00:09');
      }
      if(selection==='tradePurchasing')await page.locator('#tradeJobReference').fill('MAT-1');
      await page.locator('#runReport').click();
      const output=page.locator('#printReport');
      assert(await output.getByText(id,{exact:true}).isVisible());
      if(selection==='liveTurnover'){
        const row=output.getByRole('row').filter({has:page.getByRole('cell',{name:'USD 10.00',exact:true})});
        assert.deepEqual(await row.locator('th,td').allTextContents(),['USD 10.00','USD 0.00','USD 5.00','USD 10.00','2','Recorded']);
      }else{
        assert(await output.getByText(evidence,{exact:true}).first().isVisible());
        if(selection==='liveWorkingCapital'){
          for(const [label,amount] of [['Net customer receivables','USD 8.00'],['Pre-invoice customer advances','USD 2.00'],
            ['Invoiced order excess cash','USD 3.00'],['Booked supplier payables','USD 10.00']]){
            const total=output.getByRole('row').filter({has:page.getByRole('rowheader',{name:label,exact:true})});
            assert.deepEqual(await total.locator('th,td').allTextContents(),[label,amount]);
          }
        }else if(selection==='consolidatedRecords'){
          const table=output.getByRole('table').filter({has:page.getByRole('columnheader',{name:'Reconciled issued orders',exact:true})});
          assert.deepEqual(await table.getByRole('row').last().locator('th,td').allTextContents(),
            ['USD','USD 12.00','USD 9.00','USD 4.00','USD 5.00','2 of 2']);
          const exposures=output.getByRole('row').filter({has:page.getByRole('rowheader',{name:'Net customer receivables',exact:true})});
          assert.deepEqual(await exposures.locator('th,td').allTextContents(),['Net customer receivables','USD 8.00']);
          assert(await output.getByText('Recorded statement lines matched',{exact:true}).isVisible());

        }else if(selection==='merchandise-sales-all'){
          for(const text of ['Net billed USD 12.00','Billed less cash USD 3.00','No issued invoice','Direct cost per unit',
            'Contribution after recorded overhead USD 6.00 · 2 of 3 orders','Operating result after all recorded overhead USD 5.00','Sources matched'])
            assert(await output.getByText(text,{exact:true}).isVisible(),text);
          const serviceUnits=output.getByRole('table').filter({has:page.getByRole('columnheader',{name:'Direct cost per unit',exact:true})});
          assert(await serviceUnits.getByText('Service ticket 44',{exact:true}).isVisible());
          assert(await serviceUnits.getByText('USD 3.00',{exact:true}).isVisible());
          assert.equal(await output.getByText('Unclassified',{exact:true}).count(),2);
        }else if(selection.startsWith('merchandise-sales-')){
          const trading=output.getByRole('table').filter({has:page.getByRole('columnheader',{name:'Contribution',exact:true})});
          assert.deepEqual(await trading.getByRole('row').filter({has:page.getByRole('rowheader',{name:evidence,exact:true})}).locator('th,td').allTextContents(),
            [evidence,'USD 0.00','USD 0.00','USD 0.00','Recorded basis']);
          if(selection==='merchandise-sales-retail'){
            const cells=heading=>output.getByRole('table').filter({has:page.getByRole('columnheader',{name:heading,exact:true})})
              .getByRole('row').filter({has:page.getByRole('rowheader',{name:'CONTRIB-RETURN',exact:true})})
              .locator('th,td').allTextContents();
            assert.deepEqual(await cells('Net billed'),['CONTRIB-RETURN','USD 10.00','USD 4.00','RET-INV']);
            assert.deepEqual(await cells('Net cash'),['CONTRIB-RETURN','USD 10.00','USD 7.00','-USD 3.00']);
            assert.deepEqual(await cells('Invoiced contribution'),['CONTRIB-RETURN','USD 0.00','USD 0.00','USD 4.00','Reconciled · historical credit tax reconstructed']);
            assert(await output.getByText('Reconciled invoiced contribution USD 4.00 · 1 of 2 orders',{exact:true}).isVisible());
            assert.deepEqual(await cells('After recorded overhead'),['CONTRIB-RETURN','USD 1.50','USD 2.50','RENT-DEC']);
            assert(await output.getByText('Contribution after recorded overhead USD 2.50 · 1 of 2 orders',{exact:true}).isVisible());
          }
        }
      }
      if(['merchandise-sales-all','consolidatedRecords'].includes(selection)){
        const classifications=output.getByRole('table').filter({has:page.getByRole('columnheader',{name:'Direct cost not classified as labor or materials',exact:true})});
        assert.deepEqual(await classifications.getByRole('row').filter({has:page.getByRole('rowheader',{name:'SERVICE-SO',exact:true})}).locator('th,td').allTextContents(),
          ['SERVICE-SO','USD 2.00','Unavailable','USD 1.00']);
      }
      checks.push(id+'/source-review-result');
      for(const [size,points] of Object.entries(paperSizes)){
        for(const direction of ['portrait','landscape']){
          const format=size+'-'+direction;
          await page.locator('#report-paper').selectOption(format);
          await page.evaluate(()=>{window.sourcePDF=null;});
          await page.locator('#downloadPDF').click();
          await page.waitForFunction(()=>window.sourcePDF!==null);
          const pdf=await page.evaluate(()=>window.sourcePDF);
          const dimensions=direction==='landscape'?[...points].reverse():points;
          assert(pdf.includes('/MediaBox [0 0 '+dimensions.join(' ')+']'));
          const lines=pdfLines(pdf);
          assert(lines.includes(id)&&lines.join('').replace(/\s/g,'').includes(evidence.replace(/\s/g,'')),id+' '+format);
          if(selection==='liveTurnover')assert(lines.includes('2'),id+' '+format+' turns');
          if(selection==='liveWorkingCapital')for(const value of ['USD 8.00','USD 2.00','USD 3.00','USD 10.00'])
            assert(lines.includes(value),id+' '+format+' '+value);
          if(selection==='consolidatedRecords')for(const value of ['USD 12.00','USD 9.00','USD 4.00','USD 5.00','2 of 2','USD 8.00','Product','Service'])
            assert(lines.includes(value),id+' '+format+' '+value);
          if(selection.startsWith('merchandise-sales-')&&selection!=='merchandise-sales-all')assert(lines.includes('Snapshot contribution USD 0.00'),id+' '+format+' contribution');
          if(selection==='merchandise-sales-all')for(const value of ['DEP-SO','Unclassified','Net billed USD 12.00','Net cash USD 9.00','Billed less cash USD 3.00','Service ticket 44','USD 3.50'])
            assert(lines.includes(value),id+' '+format+' '+value);
          if(['merchandise-sales-all','consolidatedRecords'].includes(selection))
            assert(lines.join('').replace(/\s/g,'').includes('CreditworksheetCW-52'),id+' '+format+' historical allocation evidence');
          if(['merchandise-sales-all','consolidatedRecords'].includes(selection))
            assert(lines.join('').replace(/\s/g,'').includes('Directcostnotclassifiedaslaborormaterials')&&lines.includes('USD 1.00'),id+' '+format+' service classification');
          if(selection==='merchandise-sales-all')assert(lines.join('').replace(/\s/g,'').includes('Directcostperunit'),id+' '+format+' service costing');
          if(selection==='merchandise-sales-all')assert(lines.join('').replace(/\s/g,'').includes('UTIL-DEC')&&lines.join('').replace(/\s/g,'').includes('Sourcesmatched'),id+' '+format+' expense coverage');
          if(selection==='merchandise-sales-retail')for(const value of ['CONTRIB-RETURN','RET-INV','USD 4.00','USD 7.00','-USD 3.00','RENT-DEC','USD 1.50','USD 2.50'])
            assert(lines.includes(value),id+' '+format+' '+value);
          checks.push(id+'/'+format+'/source-review-pdf');
        }
      }
    }
    await page.locator('#reportType').selectOption('savedUniversal013');
    await page.locator('#reportRecord').selectOption('saved-RPT-U-013');
    await page.locator('#runReport').click();
    const savedMarketing=page.locator('#printReport');
    assert(await savedMarketing.getByText('RPT-U-013',{exact:true}).isVisible());
    assert(await savedMarketing.getByText('50%',{exact:true}).isVisible());
    assert(await savedMarketing.getByText(/Source RPT-U-013 · saved-RPT-U-013/).isVisible());
    assert(!(await savedMarketing.innerText()).includes('EUR'));
    checks.push('RPT-U-013/persisted-planning-source');
    await page.locator('#reportType').selectOption('dataQuality');
    await page.locator('#runReport').click();
    const dataQuality=page.locator('#printReport');
    for(const expected of ['RPT-U-023','Original currency missing or invalid','Positive sellable yield missing'])
      assert(await dataQuality.getByText(expected,{exact:true}).isVisible());
    checks.push('RPT-U-023/data-quality-result');
    for(const [size,points] of Object.entries(paperSizes)){
      for(const direction of ['portrait','landscape']){
        const format=size+'-'+direction;
        await page.locator('#report-paper').selectOption(format);
        await page.evaluate(()=>{window.sourcePDF=null;});
        await page.locator('#downloadPDF').click();
        await page.waitForFunction(()=>window.sourcePDF!==null);
        const pdf=await page.evaluate(()=>window.sourcePDF);
        const dimensions=direction==='landscape'?[...points].reverse():points;
        assert(pdf.includes('/MediaBox [0 0 '+dimensions.join(' ')+']'));
        assert(pdfLines(pdf).includes('RPT-U-023'));
        const sourceCells=pdfLines(pdf).join('');
        for(const expected of ['legacy-report','labor-only'])assert(sourceCells.includes(expected));
        checks.push('RPT-U-023/'+format+'/data-quality-pdf');
      }
    }
    for(const [selection,id,kind] of [['residentialCoverage','RPT-I-011-012','residential'],['commercialCoverage','RPT-I-012-012','commercial']]){
      await page.locator('#reportType').selectOption('property-'+selection);
      await page.locator('#runReport').click();
      const output=page.locator('#printReport');
      assert(await output.getByText(id,{exact:true}).isVisible());
      assert(await output.getByText('Unavailable',{exact:true}).first().isVisible());
      checks.push(id+'/missing-scheduled-debt');
      await propertyForm.locator('[name="kind"]').selectOption(kind);
      await propertyForm.locator('[name="correct"]').check();
      await propertyForm.locator('[name="reference"]').fill('Loan ref');
      await propertyForm.locator('[name="debtScheduled"]').fill('35');
      await propertyForm.getByRole('button',{name:'Save property period'}).click();
      await output.getByText('2×',{exact:true}).first().waitFor();
      for(const format of ['a4','letter','legal'].flatMap(size=>['portrait','landscape'].map(direction=>size+'-'+direction))){
        await page.locator('#report-paper').selectOption(format);
        await page.evaluate(()=>{window.sourcePDF=null;});
        await page.locator('#downloadPDF').click();
        await page.waitForFunction(()=>window.sourcePDF!==null);
        const lines=pdfLines(await page.evaluate(()=>window.sourcePDF));
        for(const expected of [id,'2×','USD 35.00','Loan ref'])assert(lines.includes(expected),id+' '+format+' '+expected);
      }
      checks.push(id+'/scheduled-debt-coverage');
    }
    const replacementRace=await page.evaluate(async()=>{
      const original=await ToolkitStorage.readActive();
      const append=queueWrite(()=>ToolkitStorage.appendRecord('scenarios',{id:'replacement-race'},revision));
      const stale=commitReplacement(original.data,original.revision);
      const staleResult=await stale.then(()=>false,error=>/another tab/.test(error.message));
      const committed=await append;
      const replacement=commitReplacement(committed.data,committed.revision);
      const following=queueWrite(()=>ToolkitStorage.appendRecord('scenarios',{id:'pre-replacement-intent'},revision));
      const followingResult=await following.then(()=>false,error=>/workspace was replaced/.test(error.message));
      await replacement;
      const active=await ToolkitStorage.readActive();
      return staleResult&&followingResult&&active.data.scenarios.some(row=>row.id==='replacement-race')&&
        !active.data.scenarios.some(row=>row.id==='pre-replacement-intent');
    });
    assert(replacementRace);
    checks.push('workspace replacement rejects stale intent and pre-replacement queued operations');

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
  const checks=Object.fromEntries(results.map((result,index)=>[names[index],result.status==='fulfilled'?result.value.checks:[]]));
  if(process.env.BNT_BROWSER_EVIDENCE)fs.writeFileSync(process.env.BNT_BROWSER_EVIDENCE,JSON.stringify(checks,null,2));
  for (const [index, result] of results.entries()) {
    if (result.status === 'fulfilled') console.log(result.value.summary);
    else { console.error(names[index] + ': ' + (result.reason.stack || result.reason.message)); process.exitCode = 1; }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
