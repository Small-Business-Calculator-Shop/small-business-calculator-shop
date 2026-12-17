(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const {Q, decimal, stockInputQuantity, money, allocateSettlement, discountAmount, taxOnBase, settle} = node ? require('./financial-kernel.js') : root.BNTFinancialKernel;
  const zero = Q.parse('0');
  const text = (value, label) => {
    if (typeof value !== 'string' || !value.trim() || value.length > 500)
      throw Error('Invalid ' + label);
    return value.trim();
  };
  function number(value, field, positive = false) {
    const result = Q.parse(value);
    if (result.n < 0n || (positive && !result.n)) throw Error('Invalid ' + field);
    return result;
  }
  function date(value) {
    if (!/^\d{4}-\d\d-\d\d$/.test(value) || !Number.isFinite(Date.parse(value)) ||
        new Date(value).toISOString().slice(0, 10) !== value) throw Error('Invalid commercial document date');
    return value;
  }
  function pinPerformancePlans(command,prices){
    if(!['customerPO','revisePO','supplierPO'].includes(command.type)||!Array.isArray(command.lines))return command;
    return {...command,lines:command.lines.map(row=>{
      const {performancePlan,...line}=row;
      if(!row.pricingPlanId)return line;
      if(command.type==='supplierPO')throw Error('Pricing plans apply to customer orders.');
      const matches=prices.filter(item=>item.id===row.pricingPlanId);
      const plan=matches[0],basis=plan?.costBasis;
      if(matches.length!==1||basis?.version!==1||basis.activityId!==plan.recordId||
         plan.currency!==command.currency||basis.currency!==command.currency||!basis.saleUnit)
        throw Error('Choose one saved pricing decision with a costing basis and sale unit in this currency.');
      const amount=value=>{
        const numeric=Number(value);
        if(!Number.isFinite(numeric)||numeric<0||value===null||value==='')throw Error('Saved price or cost is invalid.');
        return number(typeof value==='string'?value:String(numeric),'saved pricing amount').exact();
      };
      return {...line,performancePlan:{pricingId:plan.id,activityId:basis.activityId,currency:plan.currency,
        unit:basis.saleUnit,price:amount(plan.target),cost:amount(basis.unitCost)}};
    })};
  }

  function capture(cmd, work, quoteOnly=false) {
    const supplier = cmd.type === 'supplierPO', party = text(cmd.party, 'contact ID');
    const reference = supplier&&cmd.autoNumber&&!cmd.reference
      ?nextNumber('PO',work.commercial.filter(o=>o.supplier).map(o=>o.reference),cmd.numberPrefix)
      :text(cmd.reference, 'PO number');
    const identity = JSON.stringify([supplier, party, reference.toUpperCase()]);
    if (!/^[A-Z]{3}$/.test(cmd.currency) || !Array.isArray(cmd.lines) || !cmd.lines.length || cmd.lines.length > 50)
      throw Error('Enter a currency and between 1 and 50 order lines');
    if (work.commercial.some(o => o.identity === identity)) throw Error('Duplicate purchase order number');
    const skus = new Set();
    const lines = cmd.lines.map((row, index) => {
      const sku = row.sku ? text(row.sku, 'SKU') : null;
      const item = work.items.find(x => x.sku === sku);
      if ((sku && (!item || item.currency !== cmd.currency || skus.has(sku))) || (supplier && !item))
        throw Error('Select unique stock items in the PO currency');
      if (sku) skus.add(sku);
      const description = text(row.description || item?.name, 'description');
      const unit = item?.unit ?? text(row.unit, 'unit');
      const pack = number(row.pack || '1', 'pack quantity', true);
      const required = supplier && row.required ? number(row.required, 'shopping requirement', true) : null;
      const ratio = required?.div(pack);
      const quantity = required && !row.quantity ? pack.mul(new Q((ratio.n + ratio.d - 1n) / ratio.d))
        : number(row.quantity, 'quantity', true);
      if (required && quantity.sub(required).n < 0n) throw Error('Ordered quantity is below the shopping requirement');
      const price = supplier && row.packPrice ? number(row.packPrice,'pack price').div(pack) : number(row.price, 'unit price');
      const gross=quantity.mul(price);
      const percent=(value,field)=>{
        const rate=number(value,field), hundred=new Q(100n);
        if(rate.sub(hundred).n>0n)throw Error(field+' cannot exceed 100');
        return rate.div(hundred);
      };
      const minor=new Intl.NumberFormat('en',{style:'currency',currency:cmd.currency}).resolvedOptions().maximumFractionDigits;
      if(row.discountRate&&row.discount)throw Error('Enter a fixed discount or a discount rate');
      if([row.tax,row.taxRate,row.taxRates].filter(Boolean).length>1)throw Error('Choose one tax entry method');
      const discount=row.discountRate?settle(discountAmount(gross,percent(row.discountRate,'discount rate')),minor):number(row.discount||'0','discount');
      if (supplier && quantity.div(pack).d !== 1n) throw Error('Supplier quantity must be a whole number of packs');
      const subtotal = gross.sub(discount);
      if (subtotal.n < 0n) throw Error('Discount exceeds line cost');
      let tax, taxDetails, net=subtotal;
      if(row.taxRates){
        if(typeof row.taxRates!=='string'||row.taxRates.length>160||
            !['exclusive','inclusive'].includes(row.taxBasis))
          throw Error('Select a price basis and enter the ordered tax rates');
        const tokens=row.taxRates.split(',').map(rate=>rate.trim());
        if(tokens.length>8||tokens.some(rate=>!/^\d+(?:\.\d+)?\+?$/.test(rate))||tokens[0].endsWith('+'))
          throw Error('Enter up to eight tax percentages. Add + only to a later rate that includes earlier taxes.');
        if(settle(subtotal,minor).sub(subtotal).n)throw Error('The discounted line amount must reconcile to currency minor units');
        const inclusive=row.taxBasis==='inclusive';
        const rates=tokens.map(rate=>percent(rate.replace(/\+$/,''),'tax rate'));
        const result=taxOnBase(subtotal,rates,{minorUnits:minor,inclusive,compound:tokens.map(rate=>rate.endsWith('+'))});
        tax=result.totalTax;
        net=result.net;
        taxDetails={source:'operator-entered',basis:row.taxBasis,rates:tokens,shares:result.shares.map(value=>value.exact())};
      }else{
        if(row.taxBasis)throw Error('Enter ordered tax rates for the selected price basis');
        tax=row.taxRate?taxOnBase(subtotal,[percent(row.taxRate,'tax rate')],{minorUnits:minor}).totalTax:number(row.tax||'0','tax');
      }
      const plan=row.performancePlan;
      if(plan&&(supplier||plan.currency!==cmd.currency||plan.unit!==unit||
          rational(plan.price).n<0n||rational(plan.cost).n<0n))
        throw Error('The saved pricing basis must match the customer line currency and sale unit.');
      return {id: String(index + 1), sku, description, unit, quantity, price, discount, tax, pack, required,
        subtotal:net,received:zero,...(plan?{performancePlan:plan}:{}),...(taxDetails?{taxDetails}:{})};
    });
    const shipping = number(cmd.shipping || '0', 'shipping'), duties = number(cmd.duties || '0', 'duties');
    const total = lines.reduce((sum, line) => sum.add(line.subtotal).add(line.tax), shipping.add(duties));
    if (!quoteOnly && total.sub(number(cmd.expectedTotal, 'declared total')).n) throw Error('Declared PO total does not match calculated total');
    const attachment = cmd.attachment ?? null;
    if (attachment && (typeof attachment.data !== 'string' || attachment.data.length > 2800000 ||
        !/^data:(application\/pdf|image\/(png|jpeg|webp));base64,[A-Za-z0-9+/]+=*$/.test(attachment.data)))
      throw Error('Invalid or oversized PO attachment');
    const deposit=cmd.depositAmount?number(cmd.depositAmount,'deposit'):null;
    if(deposit&&deposit.sub(total).n>0n)throw Error('Deposit cannot exceed the order total');
    const paymentInterval=cmd.paymentInterval?number(cmd.paymentInterval,'installment interval',true):null;
    if(paymentInterval&&(paymentInterval.d!==1n||paymentInterval.n>365n))throw Error('Installment interval must be 1 through 365 days');
    const installments=cmd.installmentCount?number(cmd.installmentCount,'installment count',true):null;
    if(installments&&(installments.d!==1n||installments.n>120n))throw Error('Enter a whole installment count from 1 through 120');
    const fields = Object.fromEntries(['partyName','billing','shippingAddress','terms','notes'].map(key =>
      [key, cmd[key] ? text(cmd[key], key) : '']));
    return {id: cmd.id, identity, supplier, party, reference, currency: cmd.currency,
      issuedOn: date(cmd.issuedOn), ...(cmd.workflowVersion?{dueOn:dueDate(fields.terms,cmd.issuedOn)}:{}), receivedOn: cmd.receivedOn ? date(cmd.receivedOn) : null,
      requestedOn: cmd.requestedOn ? date(cmd.requestedOn) : null,
      lines, shipping, duties, total, attachment: attachment && {name: text(attachment.name, 'attachment name'), data: attachment.data},
      ...fields, ...(cmd.customTerms ? {customTerms:text(cmd.customTerms,'custom terms')} : {}),
      ...(deposit ? {depositAmount:deposit.exact()} : {}),
      ...(cmd.paymentStart?{paymentStart:date(cmd.paymentStart)}:{}),
      ...(paymentInterval?{paymentInterval:String(paymentInterval.n)}:{}), ...(installments ? {installmentCount:String(installments.n)} : {}),
      ...(cmd.deliveryMethod ? {deliveryMethod:text(cmd.deliveryMethod,'delivery method')} : {}),
      ...(cmd.deliveryInstructions ? {deliveryInstructions:text(cmd.deliveryInstructions,'delivery instructions')} : {}),
      ...(cmd.deliveryProvider ? {deliveryProvider:text(cmd.deliveryProvider,'delivery provider')} : {}),
      ...(cmd.deliveryArrangement ? {deliveryArrangement:text(cmd.deliveryArrangement,'delivery arrangement')} : {}),
      ...(cmd.actualDeliveryCost != null && cmd.actualDeliveryCost !== ''
        ? {actualDeliveryCost:number(cmd.actualDeliveryCost,'actual delivery cost').exact()} : {}),
      ...(cmd.workflowVersion ? {internalDeliveryCost:cmd.actualDeliveryCost||cmd.estimatedDeliveryCost
        ?number(cmd.actualDeliveryCost||cmd.estimatedDeliveryCost,'internal delivery cost').exact():null} : {}), state: supplier ? 'draft' : 'captured', documents: [], receipts: [], returns: [], invoices: [], payments: [], revisions: []};
  }
  const customerKinds = ['quotation', 'order confirmation', 'pro forma invoice', 'invoice', 'packing slip', 'delivery note', 'payment receipt', 'credit note', 'internal picking list', 'internal profitability report'];
  const rational = x => new Q(BigInt(x.numerator), BigInt(x.denominator));

  const documentPrefixes = {'supplier purchase order':'PO',quotation:'QUO','order confirmation':'OC','pro forma invoice':'PF',
      invoice:'INV','packing slip':'PK','delivery note':'DN','payment receipt':'RC','credit note':'CN',
      'internal picking list':'PICK','internal profitability report':'PROFIT'};
  function nextNumber(prefix, existing, configured) {
    if(configured){
      const normalized=configured.trim().toUpperCase();
      if(!/^[A-Z][A-Z0-9]{0,11}$/.test(normalized))throw Error('Number prefix must start with a letter and contain at most 12 letters or digits');
      prefix=normalized;
    }
    const used = new Set(existing.map(value => value.normalize('NFKC').toUpperCase()));
    for (let index = 1; index <= used.size + 1; index++) {
      const candidate = prefix + '-' + String(index).padStart(5,'0');
      if (!used.has(candidate)) return candidate;
    }
  }

  function paymentSchedule(order, payments=order.payments, start=order.issuedOn){
    const digits=new Intl.NumberFormat('en',{style:'currency',currency:order.currency}).resolvedOptions().maximumFractionDigits;
    const one=new Q(1n), total=settle(order.total,digits);
    const count=Number(order.installmentCount||1), deposit=order.depositAmount?settle(rational(order.depositAmount),digits):zero;
    const amounts=allocateSettlement(total.sub(deposit),Array.from({length:count},()=>one),digits);
    const basis=order.paymentStart||dueDate(order.terms,start)||order.dueOn||start;
    const due=(base,days)=>{
      const day=new Date(date(base)+'T00:00:00Z');
      day.setUTCDate(day.getUTCDate()+days);
      return day.toISOString().slice(0,10);
    };
    const first=order.terms==='Payment on delivery'||order.terms==='Payment on collection' ? order.requestedOn||basis : basis;
    const dates=amounts.map((_,i)=>due(first,i*Number(order.paymentInterval||30)));
    if(deposit.n){amounts.unshift(deposit);dates.unshift(start);}
    let paid=settle(payments.filter(p=>!p.reversedBy).reduce((sum,p)=>sum.add(rational(p.amount)),zero),digits);
    const schedule=amounts.map((amount,index)=>{
      const applied=paid.sub(amount).n<0n?paid:amount;
      paid=paid.sub(applied);
      return {dueOn:dates[index],amount:amount.exact(),paid:applied.exact(),outstanding:amount.sub(applied).exact()};
    });
    return {schedule,unapplied:paid.exact()};
  }

  function dueDate(terms,issuedOn){
    const net=/^Net (7|15|30|45|60|90) days$/.exec(terms);
    if(!net)return '';
    const result=new Date(issuedOn+'T00:00:00Z');
    result.setUTCDate(result.getUTCDate()+Number(net[1]));
    return result.toISOString().slice(0,10);
  }
  const quotationReports={
    catering:{id:'RPT-I-003-004',title:'Catering quotation'},
    professional:{id:'RPT-I-005-012',title:'Professional services quotation'},
    trades:{id:'RPT-I-006-009',title:'Trades quotation'},
    education:{id:'RPT-I-008-005',title:'Education quotation'}
  };
  function quotationReport(key,doc){
    const definition=Object.hasOwn(quotationReports,key)?quotationReports[key]:null;
    if(!definition||doc?.kind!=='quotation'||doc.quotationClass!==key||doc.internal)
      throw Error('Choose an issued quotation in this classification.');
    const cash=value=>money(value,doc.currency);
    const amounts=[doc.shipping,doc.duties,...doc.lines.map(line=>line.total)].map(rational);
    const total=amounts.reduce((sum,value)=>sum.add(value),zero);
    const digits=new Intl.NumberFormat('en',{style:'currency',currency:doc.currency}).resolvedOptions().maximumFractionDigits;
    const difference=settle(total,digits).sub(amounts.reduce((sum,value)=>sum.add(settle(value,digits)),zero));
    return {title:definition.title,sections:[
      {text:definition.id},{text:doc.businessName},{text:doc.id+' · Issued '+doc.issuedAt},
      {text:'Order '+doc.reference},{text:doc.party},
      ...[['Billing address',doc.billing],['Delivery address',doc.shippingAddress],['Terms',doc.terms],
       ['Delivery method',doc.deliveryMethod],['Requested delivery',doc.requestedOn]].filter(([,value])=>value)
       .map(([label,value])=>({text:label+' · '+value})),
      {headers:['Description','Quantity','Unit price','Amount'],rows:doc.lines.map(line=>
       [line.description,decimal(rational(line.quantity))+' '+line.unit,cash(line.unitPrice),cash(line.total)])},
      ...doc.lines.filter(line=>line.taxDetails).map(line=>({text:line.description+' · Tax '+cash(line.taxDetails.tax)})),
      {text:'Shipping '+cash(doc.shipping)},{text:'Duties '+cash(doc.duties)},
      ...(difference.n?[{text:'Rounding adjustment '+cash(difference)}]:[]),
      {text:'Total '+cash(total)}
    ]};
  }
  const merchandiseSalesReports = {
    retail:{id:'RPT-I-007-002',title:'Recorded retail merchandise contribution'},
    wholesale:{id:'RPT-I-007-003',title:'Recorded wholesale merchandise contribution'},
    clearance:{id:'RPT-I-007-008',title:'Recorded clearance merchandise contribution'}
  };
  function documentSnapshot(cmd, order, work, kind) {
    if(cmd.merchandiseSalesClass){
      if(kind!=='internal profitability report'||cmd.profitabilityVersion!==1||
        !Object.hasOwn(merchandiseSalesReports,cmd.merchandiseSalesClass))
        throw Error('Choose a supported internal merchandise sales classification.');
      if(!order.lines.length||order.lines.some(line=>!work.items.some(item=>item.sku===line.sku&&item.kind==='merchandise')))
        throw Error('Classify only merchandise-only orders.');
      if(order.documents.some(doc=>doc.merchandiseSalesClass&&doc.merchandiseSalesClass!==cmd.merchandiseSalesClass))
        throw Error('The order already has a different recorded merchandise sales classification.');
    }

    if(cmd.quotationClass&&(kind!=='quotation'||!Object.hasOwn(quotationReports,cmd.quotationClass)))
      throw Error('Choose a supported quotation classification.');
    const id = cmd.autoNumber && !cmd.documentNumber
      ? nextNumber(documentPrefixes[kind],work.commercial.flatMap(o=>o.documents.map(d=>d.id)),cmd.numberPrefix)
      : text(cmd.documentNumber, 'document number');
    if (work.commercial.some(o => o.documents.some(d => cmd.numberingVersion === 1
      ? d.id.normalize('NFKC').toUpperCase() === id.normalize('NFKC').toUpperCase() : d.id === id))) throw Error('Document number already issued');
    const stockOnly = ['packing slip','delivery note','internal picking list'].includes(kind);
    const fulfills = ['packing slip','delivery note','invoice'].includes(kind);
    const orderBasis = cmd.documentBasis === 'order' && kind === 'invoice';
    const completionBasis = cmd.documentBasis === 'completed' && kind === 'invoice';
    const packingBasis = cmd.documentBasis === 'ready' && kind === 'packing slip';
    const prior = order.documents.filter(doc => doc.kind === kind);
    const contributionModel=kind==='internal profitability report'&&cmd.profitabilityVersion===1;
    const money = !stockOnly;
    const rows = order.lines.map(line => {
      const linked = work.orders.find(o => o.customer === order.party && o.reference === order.salesRef && o.sku === line.sku);
      const already = prior.flatMap(doc => doc.lines).filter(row => row.lineId === line.id)
        .reduce((sum, row) => sum.add(new Q(BigInt(row.quantity.numerator), BigInt(row.quantity.denominator))), zero);
      const available = kind === 'internal picking list' ? linked?.reserved ?? zero
        : orderBasis ? line.quantity
        : completionBasis && !line.sku
          ? (order.serviceFulfillments??[]).filter(row=>row.lineId===line.id&&!row.replacedBy)
            .reduce((total,row)=>total.add(rational(row.quantity)),zero)
        : packingBasis ? (linked?.fulfilled ?? zero).add(linked?.reserved ?? zero)
        : (fulfills || kind === 'internal profitability report') && line.sku ? linked?.fulfilled ?? zero : line.quantity;
      const returned = kind === 'internal profitability report' ? order.returns.filter(r => r.lineId === line.id)
        .reduce((sum,row) => sum.add(rational(row.quantity)),zero) : zero;
      const quantity = fulfills ? available.sub(already) : available.sub(returned);
      if (quantity.n < 0n) throw Error('Previously issued quantities exceed fulfilled quantities. Reconcile the affected document first.');
      const fraction=quantity.div(line.quantity);
      let total=line.subtotal.add(contributionModel?zero:line.tax).mul(fraction);
      let taxDetails;
      if(line.taxDetails&&!stockOnly&&!kind.startsWith('internal ')){
        const minor=new Intl.NumberFormat('en',{style:'currency',currency:order.currency}).resolvedOptions().maximumFractionDigits;
        const priorShare=fulfills?already.div(line.quantity):zero;
        const apportioned=amount=>settle(amount.mul(priorShare.add(fraction)),minor).sub(settle(amount.mul(priorShare),minor));
        const net=apportioned(line.subtotal);
        const shares=line.taxDetails.shares.map(value=>apportioned(rational(value)));
        const tax=shares.reduce((sum,share)=>sum.add(share),zero);
        total=net.add(tax);
        taxDetails={...line.taxDetails,shares:shares.map(value=>value.exact()),net:net.exact(),tax:tax.exact()};
      }
      return {lineId: line.id, sku: line.sku, description: line.description, unit: line.unit, quantity: quantity.exact(),
        ...(stockOnly ? {} : {unitPrice: line.price.exact(),total:total.exact(),...(taxDetails?{taxDetails}:{})})};
    }).filter(row => row.quantity.numerator !== '0' && (!stockOnly || row.sku));
    if (fulfills && !rows.length) throw Error(packingBasis ? 'Reserve stock before preparing a packing slip' : 'No fulfilled lines to document');
    const internal = kind.startsWith('internal ');
    const stockCosts = kind === 'internal profitability report' ? work.movements.filter(m => m.type === 'fulfill' &&
      order.lines.some(line => m.orderId === JSON.stringify([order.party,order.salesRef,line.sku]))) : [];
    const returnedCost = order.returns.reduce((sum,entry) => entry.cost ? sum.add(rational(entry.cost)) : sum, zero);
    const cost = stockCosts.reduce((sum,m) => sum.add(rational(m.knownCost)), zero).sub(returnedCost);
    const revenue = rows.reduce((sum,row) => sum.add(row.total ? rational(row.total) : zero), zero);
    const deliveryComplete=['delivered','collected'].includes(order.deliveryState);
    const deliveryRevenue=contributionModel&&deliveryComplete?order.shipping:zero;
    const deliveryCost=contributionModel&&deliveryComplete&&order.internalDeliveryCost?rational(order.internalDeliveryCost):null;
    const deliveryMissing=contributionModel&&deliveryComplete&&!deliveryCost
      &&(order.shipping.n||!['Customer collection','Not applicable','Digital delivery'].includes(order.deliveryMethod));
    const knownContribution=revenue.add(deliveryRevenue).sub(cost).sub(deliveryCost??zero);
    const profitability = kind === 'internal profitability report' ? {
      knownStockCost: cost.exact(), contribution: (stockCosts.some(m => !m.totalCost) || order.returns.some(r => !r.cost)||deliveryMissing) ? null : knownContribution.exact(),
      estimated: stockCosts.some(m => m.estimated),
      ...(contributionModel?{itemRevenue:revenue.exact(),deliveryRevenue:deliveryRevenue.exact(),deliveryCost:deliveryCost?.exact()??null,
        deliveryIncomplete:Boolean(deliveryMissing),creditNotesExcluded:true,...(deliveryCost?{deliveryContribution:deliveryRevenue.sub(deliveryCost).exact()}:{})}
        :order.internalDeliveryCost?{deliveryContribution:order.shipping.sub(rational(order.internalDeliveryCost)).exact()}:{})
    } : undefined;
    return {id, kind, ...(orderBasis ? {basis:'order'} : completionBasis ? {basis:'completed'} : packingBasis ? {basis:'ready'} : {}), issuedAt: cmd.effectiveAt, businessName: text(cmd.businessName, 'issuing business name'),
      reference: order.salesRef ?? order.reference, ...(cmd.merchandiseSalesClass?{merchandiseSalesClass:cmd.merchandiseSalesClass}:{}), ...(cmd.quotationClass?{quotationClass:cmd.quotationClass}:{}), ...(internal ? {internal:true} : {}), ...(profitability ? {profitability} : {}), party: order.partyName || order.party,
      billing: order.billing, shippingAddress: order.shippingAddress, terms: order.customTerms||order.terms,
      ...(!stockOnly&&order.depositAmount ? {depositAmount:order.depositAmount} : {}),
      ...(!stockOnly&&order.installmentCount ? {installmentCount:order.installmentCount} : {}),
      ...(!stockOnly&&!internal&&cmd.scheduleVersion===1&&(orderBasis||['pro forma invoice','order confirmation'].includes(kind))
        ? {paymentSchedule:paymentSchedule(order,[],cmd.effectiveAt.slice(0,10)).schedule} : {}),
      ...(order.dueOn ? {dueOn:cmd.scheduleVersion===1&&orderBasis ? dueDate(order.terms,cmd.effectiveAt.slice(0,10))||order.dueOn : order.dueOn} : {}), ...(order.deliveryMethod ? {deliveryMethod:order.deliveryMethod} : {}),
      ...(order.deliveryProvider ? {deliveryProvider:order.deliveryProvider} : {}),
      ...(order.deliveryInstructions ? {deliveryInstructions:order.deliveryInstructions} : {}),
      ...(kind==='delivery note'&&order.deliveryReference?{deliveryReference:order.deliveryReference,deliveryState:order.deliveryState}:{}), ...(order.requestedOn ? cmd.documentBasis && {requestedOn:order.requestedOn} : {}), currency: order.currency, lines: rows,
      ...(money ? {shipping: (contributionModel?deliveryRevenue:fulfills&&prior.length?zero:order.shipping).exact(),
        duties: (contributionModel||fulfills&&prior.length?zero:order.duties).exact()} : {})};
  }
  function invoiceCreditAllocations(order,invoice,credits,{useCorrections=false}={}){
    const digits=new Intl.NumberFormat('en',{style:'currency',currency:invoice.currency}).resolvedOptions().maximumFractionDigits;
    const rows=new Map(invoice.lines.map(line=>{
      const original=order.lines.find(entry=>entry.id===line.lineId);
      const tax=line.taxDetails?rational(line.taxDetails.tax)
        :original.tax.mul(rational(line.quantity).div(original.quantity));
      return [line.lineId,{tax,gross:settle(rational(line.total),digits),credited:zero,allocated:zero}];
    }));
    const noCharges=!rational(invoice.shipping).n&&!rational(invoice.duties).n;
    const corrections=useCorrections?new Map((order.creditAllocationEvidence??[]).map(row=>[row.creditId,row])):new Map();
    const taxable=[...rows.values()].some(row=>row.tax.n);
    return credits.map(credit=>{
      const returned=order.returns.find(entry=>entry.id===credit.returnId);
      const correction=corrections.get(credit.id);
      const lineId=credit.creditTax?.lineId||credit.creditLineId||returned?.lineId||correction?.lineId||
        (noCharges&&invoice.lines.length===1?invoice.lines[0].lineId:undefined);
      const row=rows.get(lineId),amount=rational(credit.amount);
      if(row)row.credited=row.credited.add(amount);
      if(credit.creditTax){
        if(correction&&!credit.creditTax.lineId&&row){
          row.allocated=row.allocated.add(rational(credit.creditTax.tax));
          return {...credit.creditTax,lineId,correctionId:correction.id,evidence:correction.evidence};
        }
        if(row)row.allocated=row.allocated.add(rational(credit.creditTax.tax));
        return credit.creditTax;
      }
      if(row&&row.credited.sub(row.gross).n>0n)return null;
      const provenance=correction?{correctionId:correction.id,evidence:correction.evidence}:{};

      if(!row)return null;
      if(!taxable)return {...provenance,lineId,method:'no issued invoice tax',tax:zero.exact(),net:amount.exact()};
      if(!row.tax.n)return {...provenance,lineId,method:'proportional issued line',tax:zero.exact(),net:amount.exact()};
      if(!row.gross.n||row.credited.sub(row.gross).n>0n)return null;
      const cumulative=settle(row.tax.mul(row.credited.div(row.gross)),digits);
      const tax=cumulative.sub(row.allocated);
      if(tax.n<0n||tax.sub(amount).n>0n)return null;
      row.allocated=cumulative;
      return {...provenance,lineId,method:'proportional issued line',tax:tax.exact(),net:amount.sub(tax).exact()};
    });
  }

  function recordCreditAllocation(order,cmd){
    const credit=order.documents.find(doc=>doc.kind==='credit note'&&doc.id===cmd.creditId);
    const invoice=credit&&order.documents.find(doc=>doc.kind==='invoice'&&doc.id===credit.invoice);
    if(order.supplier||!invoice||credit.returnId||credit.creditLineId||credit.creditTax?.lineId||
      !invoice.lines.some(line=>line.lineId===cmd.creditLineId))
      throw Error('Choose an unallocated historical credit and a line on its issued invoice.');
    const entries=order.creditAllocationEvidence??[];
    if(entries.some(row=>row.creditId===credit.id))throw Error('This credit already has recorded allocation evidence.');
    const evidence=text(cmd.creditEvidence,'credit allocation source reference');
    if(entries.some(row=>row.evidence.normalize('NFKC').toUpperCase()===evidence.normalize('NFKC').toUpperCase()))
      throw Error('This credit allocation source is already recorded.');
    const correction={id:cmd.id,creditId:credit.id,lineId:cmd.creditLineId,evidence,
      actorId:cmd.actorId,effectiveAt:cmd.effectiveAt,reason:text(cmd.reason,'allocation reason')};
    const credits=order.documents.filter(doc=>doc.kind==='credit note'&&doc.invoice===invoice.id);
    const revised={...order,creditAllocationEvidence:[...entries,correction]};
    const allocations=invoiceCreditAllocations(revised,invoice,credits,{useCorrections:true});
    const resolved=allocations[credits.indexOf(credit)];
    const line=invoice.lines.find(row=>row.lineId===correction.lineId);
    const digits=new Intl.NumberFormat('en',{style:'currency',currency:invoice.currency}).resolvedOptions().maximumFractionDigits;
    const allocatedGross=credits.reduce((total,doc,index)=>allocations[index]?.lineId===line.lineId
      ?total.add(rational(doc.amount)):total,zero);
    const original=order.lines.find(row=>row.id===line.lineId);
    const issuedTax=line.taxDetails?rational(line.taxDetails.tax):original.tax.mul(rational(line.quantity).div(original.quantity));
    const allocatedTax=allocations.reduce((total,row)=>row?.lineId===line.lineId?total.add(rational(row.tax)):total,zero);
    const incomplete=credits.some((doc,index)=>{
      if(allocations[index])return false;
      const returned=order.returns.find(row=>row.id===doc.returnId);
      const assigned=doc.creditLineId||returned?.lineId||revised.creditAllocationEvidence.find(row=>row.creditId===doc.id)?.lineId;
      return assigned===line.lineId;
    });
    if(!resolved?.lineId||incomplete||allocatedGross.sub(settle(rational(line.total),digits)).n>0n||
       allocatedTax.sub(settle(issuedTax,digits)).n>0n)
      throw Error('The evidence cannot be allocated within the issued line and tax balances.');
    order.creditAllocationEvidence=revised.creditAllocationEvidence;
  }

  function recordSalesOverhead(work,cmd){
    if(!/^[A-Z]{3}$/.test(cmd.currency))throw Error('Enter the overhead source currency');
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(cmd.costPeriod)||cmd.costPeriod>cmd.effectiveAt.slice(0,7))
      throw Error('Enter an overhead month through the transaction month');
    const source=text(cmd.overheadSource,'overhead source'),evidence=text(cmd.overheadEvidence,'overhead evidence');
    const driver=text(cmd.overheadDriver,'allocation driver');
    const amount=number(cmd.amount,'actual overhead amount'),totalDriver=number(cmd.totalDriver,'total driver');
    const digits=new Intl.NumberFormat('en',{style:'currency',currency:cmd.currency}).resolvedOptions().maximumFractionDigits;
    if(settle(amount,digits).sub(amount).n)throw Error('Enter actual overhead in currency minor units');
    const previous=work.salesOverhead.find(row=>row.source.toUpperCase()===source.toUpperCase());
    if(previous&&(previous.id!==cmd.replaces||previous.currency!==cmd.currency||previous.period!==cmd.costPeriod))
      throw Error('Overhead source is already recorded. Reference its active entry to correct it.');
    if(cmd.replaces&&!previous)throw Error('Choose an active overhead allocation to replace');
    const reason=previous?text(cmd.reason,'overhead correction reason'):undefined;
    if(!Array.isArray(cmd.overheadOrders)||cmd.overheadOrders.length>100)
      throw Error('Enter no more than 100 order allocations');
    const seen=new Set();
    const rows=cmd.overheadOrders.map(row=>{
      const order=work.commercial.find(entry=>entry.salesRef===row.salesRef&&entry.currency===cmd.currency);
      if(!order||order.supplier||seen.has(order.id)||!order.documents.some(doc=>doc.kind==='invoice'&&doc.issuedAt.slice(0,7)===cmd.costPeriod))
        throw Error('Choose distinct customer orders invoiced in the source month and currency');
      seen.add(order.id);
      return {orderId:order.id,salesRef:order.salesRef,weight:number(row.weight,'order driver quantity',true)};
    });
    const remaining=totalDriver.sub(rows.reduce((total,row)=>total.add(row.weight),zero));
    if(remaining.n<0n)throw Error('Order quantities exceed the source driver total');
    const shares=rows.length?allocateSettlement(amount,[...rows.map(row=>row.weight),remaining],digits):[amount];
    const allocations=rows.map((row,index)=>({...row,weight:row.weight.exact(),amount:shares[index].exact()}));
    work.salesOverhead=work.salesOverhead.filter(row=>row!==previous);
    work.salesOverhead.push({id:cmd.id,source,evidence,driver,period:cmd.costPeriod,currency:cmd.currency,
      total:amount.exact(),totalDriver:totalDriver.exact(),unallocated:shares.at(-1).exact(),allocations,
      ...(previous?{replaces:previous.id,reason}:{})});
  }

  function recordExpenseControl(work,cmd){
    if(!/^[A-Z]{3}$/.test(cmd.currency)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(cmd.costPeriod)||
       cmd.costPeriod>cmd.effectiveAt.slice(0,7))throw Error('Enter a currency and an expense month through the transaction month');
    const amount=number(cmd.amount,'expense control total');
    const digits=new Intl.NumberFormat('en',{style:'currency',currency:cmd.currency}).resolvedOptions().maximumFractionDigits;
    if(settle(amount,digits).sub(amount).n)throw Error('Enter the expense control in currency minor units');
    if(!/^\d{1,6}$/.test(cmd.expenseSourceCount))throw Error('Enter the number of overhead sources in the control statement');
    const evidence=text(cmd.overheadEvidence,'expense statement reference');
    const previous=work.expenseControls.find(row=>row.period===cmd.costPeriod&&row.currency===cmd.currency);
    if((previous?.id??'')!==(cmd.replaces||''))throw Error('Reference the active control transaction when correcting an expense period');
    const reason=previous?text(cmd.reason,'expense control correction reason'):undefined;
    let statementLines;
    if(cmd.expenseStatement!==undefined){
      if(!Array.isArray(cmd.expenseStatement)||cmd.expenseStatement.length!==Number(cmd.expenseSourceCount)||
         cmd.expenseStatement.length>5000)throw Error('Statement lines must match the stated source count');
      const seen=new Set();
      statementLines=cmd.expenseStatement.map(row=>{
        const source=text(row.source,'statement line source');
        const key=source.toUpperCase();
        if(seen.has(key))throw Error('Statement source references must be distinct');
        seen.add(key);
        const value=number(row.amount,'statement line amount');
        if(settle(value,digits).sub(value).n)throw Error('Enter statement lines in currency minor units');
        return {source,amount:value.exact()};
      });
      if(statementLines.reduce((sum,row)=>sum.add(rational(row.amount)),zero).sub(amount).n)
        throw Error('Statement lines do not sum to the control total');
    }
    const sources=work.salesOverhead.filter(row=>row.period===cmd.costPeriod&&row.currency===cmd.currency).map(row=>row.id);
    work.expenseControls=work.expenseControls.filter(row=>row!==previous);
    work.expenseControls.push({id:cmd.id,period:cmd.costPeriod,currency:cmd.currency,amount:amount.exact(),
      count:Number(cmd.expenseSourceCount),evidence,sources,...(statementLines?{statementLines}:{}),...(previous?{replaces:previous.id,reason}:{})});
  }
  function apply(work, cmd, post) {
    const {type, id, effectiveAt} = cmd;
    if(type==='recordExpenseControl'){recordExpenseControl(work,cmd);return;}
    if(type==='recordSalesOverhead'){recordSalesOverhead(work,cmd);return;}
    if(type==='saveFormulation'){
      const product=work.items.find(item=>item.sku===cmd.sku);
      if(!product||!['finished good','merchandise'].includes(product.kind))
        throw Error('Choose a finished good or purchased merchandise SKU');
      const yieldQuantity=number(cmd.yieldQuantity,'production yield',true);
      if(!Array.isArray(cmd.materials)||!cmd.materials.length||cmd.materials.length>50)
        throw Error('Enter between 1 and 50 material or packaging lines');
      const seen=new Set();
      const materials=cmd.materials.map(row=>{
        const item=work.items.find(item=>item.sku===row.sku);
        if(!item||!['raw material','packaging'].includes(item.kind)||item.currency!==product.currency||seen.has(row.sku))
          throw Error('Use distinct material and packaging SKUs in the product currency');
        seen.add(row.sku);
        const conversion=stockInputQuantity(row,item.unit);
        return {sku:item.sku,quantity:conversion.quantity.exact(),...(row.unit&&row.unit!=='stock'?{enteredQuantity:row.quantity,enteredUnit:row.unit,estimated:conversion.estimated,...(conversion.estimated?{dropsPerMl:conversion.dropsPerMl,...(conversion.conversionReference?{conversionReference:conversion.conversionReference}:{})}:{})}:{})};
      });
      work.formulations=work.formulations.filter(formula=>formula.sku!==product.sku);
      work.formulations.push({id,sku:product.sku,yieldQuantity:yieldQuantity.exact(),materials});
      return;
    }
    if (type === 'supplierPO' || type === 'customerPO') {
      work.commercial.push(capture(cmd, work));
      return;
    }
    const order = work.commercial.find(o => o.id === cmd.poId);
    if (!order) throw Error('Purchase order does not exist');
    const line = order.lines.find(l => l.id === cmd.lineId);
    if (type === 'revisePO') {
      if (!['captured', 'draft'].includes(order.state)) throw Error('Only unissued, unconverted purchase orders can be revised');
      const reason = text(cmd.reason, 'revision reason');
      const revised = capture({...cmd, id: order.id, party: order.party, reference: order.reference,
        type: order.supplier ? 'supplierPO' : 'customerPO'}, {...work, commercial: work.commercial.filter(o => o !== order)});
      revised.revisions = [...order.revisions, {id, effectiveAt, reason}];
      work.commercial[work.commercial.indexOf(order)] = revised;
    } else if (type === 'issueSupplierPO') {
      if (!order.supplier || order.state !== 'draft') throw Error('Only a draft supplier PO can be issued');
      order.documents.push(documentSnapshot(cmd, order, work, 'supplier purchase order'));
      order.state = 'issued';
    } else if (type === 'receiveSupplierPO') {
      if (!order.supplier || !['issued', 'partially received'].includes(order.state) || !line)
        throw Error('Select a line from an outstanding supplier PO');
      const delivery = text(cmd.delivery, 'delivery reference');
      if (order.receipts.some(r => r.delivery === delivery && r.lineId === line.id)) throw Error('Duplicate delivery for this line');
      const quantity = number(cmd.quantity, 'received quantity', true);
      if (line.received.add(quantity).sub(line.quantity).n > 0n) throw Error('Receipt exceeds outstanding quantity');
      const allUnits = order.lines.reduce((sum, row) => sum.add(row.subtotal), zero);
      const freight = order.shipping.add(order.duties);
      if (freight.n && !allUnits.n && order.lines.length > 1) throw Error('Landed cost allocation needs nonzero line prices');
      const allocated = order.lines.length === 1 ? freight : allUnits.n ? freight.mul(line.subtotal.div(allUnits)) : zero;
      const cost = line.subtotal.add(allocated).add(cmd.includeTax === true ? line.tax : zero).div(line.quantity);
      post({id, type: 'receive', sku: line.sku, location: cmd.location, quantity: cmd.quantity, effectiveAt,
        status: 'actual'}, cost);
      line.received = line.received.add(quantity);
      order.receipts.push({id, delivery, lineId: line.id, quantity: quantity.exact(), date: effectiveAt,
        cost: cost.mul(quantity).exact(), invoice: cmd.invoice ? text(cmd.invoice, 'supplier invoice') : null});
      order.state = order.lines.every(l => !l.quantity.sub(l.received).n) ? 'received' : 'partially received';
    } else if (type === 'cancelSupplierPO') {
      if (!order.supplier || !['draft', 'issued', 'partially received'].includes(order.state)) throw Error('Supplier PO cannot be cancelled');
      order.cancelReason = text(cmd.reason, 'cancellation reason');
      order.state = 'cancelled';
    } else if (type === 'convertCustomerPO') {
      if (order.supplier || order.state !== 'captured') throw Error('Customer PO was already converted or has the wrong type');
      const reference = cmd.autoNumber && !cmd.salesRef
        ? nextNumber('SO',work.commercial.map(o=>o.salesRef).filter(Boolean),cmd.numberPrefix)
        : text(cmd.salesRef, 'sales order number');
      if (work.commercial.some(o => o.salesRef === reference)) throw Error('Sales order number is already used');
      for (const line of order.lines.filter(l => l.sku)) post({id, type: 'order', sku: line.sku, effectiveAt,
        customer: order.party, order: reference, orderedQuantity: line.quantity.exact()});
      if (cmd.reserveAvailable === true) {
        for (const line of order.lines.filter(l => l.sku)) {
          let remaining = line.quantity;
          for (const [index,balance] of work.ledger.balances().entries()) {
            if (balance.sku !== line.sku || !remaining.n) continue;
            const available = rational(balance.available), amount = available.sub(remaining).n < 0n ? available : remaining;
            if (!amount.n) continue;
            post({id:id + ':reserve:' + line.id + ':' + index,type:'reserve',sku:line.sku,location:balance.location,
              quantity:decimal(amount),effectiveAt,customer:order.party,order:reference});
            remaining = remaining.sub(amount);
          }
        }
      }
      order.salesRef = reference;
      order.state = 'converted';
    } else if(type==='cancelCustomerSO'){
      if(order.supplier||order.state!=='converted')throw Error('Select an open sales order');
      if(order.payments.some(payment=>!payment.reversedBy)||order.documents.some(doc=>['invoice','packing slip','delivery note'].includes(doc.kind)))
        throw Error('Resolve issued documents and payments before cancelling this sales order');
      if(order.serviceFulfillments?.some(row=>!row.replacedBy&&rational(row.quantity).n>0n))throw Error('Resolve recorded service completions before cancelling the sales order');
      order.cancelReason=text(cmd.reason,'cancellation reason');
      for(const line of order.lines.filter(line=>line.sku)){
        const identity=JSON.stringify([order.party,order.salesRef,line.sku]);
        const reservations=work.ledger.balances(true).reservations.filter(row=>row.orderId===identity);
        for(const [index,row] of reservations.entries())post({id:id+':release:'+line.id+':'+index,
          type:'release',sku:line.sku,location:row.location,quantity:decimal(rational(row.quantity)),
          effectiveAt,customer:order.party,order:order.salesRef});
        post({id,type:'cancelStockOrder',sku:line.sku,customer:order.party,order:order.salesRef,effectiveAt});
      }
      order.state='cancelled';
    } else if(type==='recordDelivery'){
      if(order.supplier||order.state!=='converted')throw Error('Select an open customer order');
      const allowed={planned:['dispatched','delivered','collected','cancelled'],dispatched:['delivered','cancelled'],
        delivered:[],collected:[],cancelled:[]};
      const previous=order.deliveryState||'planned';
      if(!allowed[previous]?.includes(cmd.deliveryState))throw Error('This delivery status change is not allowed');
      if(['dispatched','delivered','collected'].includes(cmd.deliveryState)){
        const unfulfilled=order.lines.filter(line=>line.sku).some(line=>{
          const shipped=work.orders.find(stock=>stock.customer===order.party&&stock.reference===order.salesRef&&stock.sku===line.sku);
          return !shipped||!shipped.fulfilled.n;
        });
        if(unfulfilled)throw Error('Record stock fulfillment before marking delivery or dispatch.');
      }
      order.deliveryState=cmd.deliveryState;
      order.deliveryReference=text(cmd.delivery,'delivery reference');
      order.deliveryRecordedOn=effectiveAt.slice(0,10);
      if(cmd.actualDeliveryCost!==undefined&&cmd.actualDeliveryCost!==''){
        order.actualDeliveryCost=number(cmd.actualDeliveryCost,'actual delivery cost').exact();
        order.internalDeliveryCost=order.actualDeliveryCost;
      }
    } else if (type === 'customerReturn') {
      if (order.supplier || order.state !== 'converted' || !line?.sku) throw Error('Select a stock line from a converted order');
      const fulfillment = work.movements.find(m => m.id === cmd.fulfillmentId && m.type === 'fulfill' &&
        m.orderId === JSON.stringify([order.party,order.salesRef,line.sku]) && !m.reverses);
      if (!fulfillment || work.movements.some(m => m.reverses === fulfillment.id))
        throw Error('Select an unreversed fulfillment for the same sales order line');
      const reason = text(cmd.reason, 'return reason'), reference = text(cmd.delivery, 'return reference');
      if (order.returns.some(r => r.reference === reference && r.lineId === line.id)) throw Error('Duplicate customer return');
      const quantity = number(cmd.quantity, 'return quantity', true);
      const prior = order.returns.filter(r => r.fulfillmentId === fulfillment.id)
        .reduce((sum,r) => sum.add(rational(r.quantity)),zero);
      const fulfilled = rational(fulfillment.quantity);
      if (prior.add(quantity).sub(fulfilled).n > 0n) throw Error('Return exceeds original fulfillment');
      const cost = fulfillment.totalCost ? rational(fulfillment.totalCost).div(fulfilled) : null;
      post({id,type:'receive',sku:line.sku,location:cmd.location,quantity:cmd.quantity,effectiveAt,
        status:cost ? fulfillment.estimated ? 'estimated' : 'actual' : 'missing',unitCost:null},cost ?? undefined);
      order.returns.push({id,reference,reason,lineId:line.id,fulfillmentId:fulfillment.id,quantity:quantity.exact(),cost:cost?.mul(quantity).exact() ?? null,estimated:Boolean(cost&&fulfillment.estimated),effectiveAt});
    } else if (type === 'supplierInvoice') {
      if (!order.supplier || !order.receipts.length) throw Error('A supplier invoice requires recorded receiving');
      const receipt = order.receipts.find(r => r.id === cmd.receiptId && !r.reversedBy);
      if (!receipt) throw Error('Select an active receipt for this supplier order');
      const reference = text(cmd.invoice, 'supplier invoice reference');
      if (work.commercial.some(o => o.supplier && o.party === order.party && o.invoices.some(inv =>
          inv.reference.toUpperCase() === reference.toUpperCase() && (o !== order || inv.receiptId === receipt.id) &&
          (!inv.reversedBy || !cmd.replaces))))
        throw Error('Duplicate supplier invoice or invoice line for this receipt');
      const quantity = number(cmd.quantity, 'invoiced quantity', true), amount = number(cmd.amount,'invoiced amount');
      if (cmd.replaces && !order.invoices.some(i => i.id === cmd.replaces && i.reversedBy &&
          i.reference.toUpperCase() === reference.toUpperCase() && i.receiptId === receipt.id &&
          !order.invoices.some(replacement => replacement.replaces === i.id)))
        throw Error('Replacement must reference an unreplaced reversed invoice line');
      const matched = order.invoices.filter(i => i.receiptId === receipt.id && !i.reversedBy)
        .reduce((sum,i) => sum.add(rational(i.quantity)),zero);
      const received = rational(receipt.quantity);
      if (matched.add(quantity).sub(received).n > 0n) throw Error('Invoiced quantity exceeds unmatched receiving');
      const booked = rational(receipt.cost).mul(quantity.div(received));
      order.invoices.push({id,receiptId:receipt.id,reference,quantity:quantity.exact(),amount:amount.exact(),
        inventoryCost:booked.exact(),variance:amount.sub(booked).exact(),effectiveAt, ...(cmd.replaces ? {replaces:cmd.replaces} : {})});
    } else if (type === 'recordServiceFulfillment') {
      if(order.supplier||order.state!=='converted'||!line||line.sku)
        throw Error('Choose a service line on a converted customer order');
      const completed=number(cmd.quantity,'completed service quantity'),cost=number(cmd.amount,'actual service cost');
      const evidence=text(cmd.serviceEvidence,'service completion and cost reference');
      const digits=new Intl.NumberFormat('en',{style:'currency',currency:order.currency}).resolvedOptions().maximumFractionDigits;
      if(settle(cost,digits).sub(cost).n)throw Error('Enter actual service cost in currency minor units');
      const hasLabor=cmd.serviceLabor!==undefined&&cmd.serviceLabor!==null&&cmd.serviceLabor!=='';
      const hasMaterials=cmd.serviceMaterials!==undefined&&cmd.serviceMaterials!==null&&cmd.serviceMaterials!=='';
      if(cmd.serviceCostVersion!==undefined&&cmd.serviceCostVersion!==2)throw Error('Unsupported service cost classification version');
      // Unversioned journal entries retain their recorded arithmetic, including the legacy implied zero.
      // New entries preserve supplied categories independently; absent fields are not zero.
      const breakdown=cmd.serviceCostVersion===2?{
        ...(hasLabor?{labor:number(cmd.serviceLabor,'actual service labor')} : {}),
        ...(hasMaterials?{materials:number(cmd.serviceMaterials,'actual service materials')} : {})
      }:cmd.serviceLabor||cmd.serviceMaterials?{
        labor:number(cmd.serviceLabor||'0','actual service labor'),
        materials:number(cmd.serviceMaterials||'0','actual service materials')
      }:{};
      if(Object.values(breakdown).reduce((total,value)=>total.add(value),zero).sub(cost).n>0n||
         Object.values(breakdown).some(value=>settle(value,digits).sub(value).n))
        throw Error('Service labor and materials must use minor units and fit within the recorded actual cost.');
      const entries=order.serviceFulfillments??(order.serviceFulfillments=[]);
      const prior=cmd.replaces?entries.find(row=>row.id===cmd.replaces&&row.lineId===line.id&&!row.replacedBy):null;
      if(cmd.replaces&&!prior)throw Error('Choose an active service completion on this line to correct');
      if(!completed.n&&(!prior||cost.n))throw Error('A zero quantity requires an active completion correction and zero actual cost');
      const lineage=new Set();
      for(let source=prior;source;source=entries.find(row=>row.id===source.replaces))lineage.add(source.id);
      if(work.commercial.some(other=>other.serviceFulfillments?.some(row=>
       !lineage.has(row.id)&&row.evidence.toUpperCase()===evidence.toUpperCase())))
        throw Error('Service completion and cost reference is already recorded');
      const total=entries.filter(row=>row.lineId===line.id&&!row.replacedBy&&row!==prior)
        .reduce((sum,row)=>sum.add(rational(row.quantity)),completed);
      if(total.sub(line.quantity).n>0n)throw Error('Service completion exceeds the ordered quantity');
      const reason=prior?text(cmd.reason,'service completion correction reason'):undefined;
      if(prior)prior.replacedBy=id;
      entries.push({id,lineId:line.id,quantity:completed.exact(),cost:cost.exact(),evidence,effectiveAt,
        ...Object.fromEntries(Object.entries(breakdown).map(([category,value])=>[category,value.exact()])),
        ...(cmd.serviceCostVersion===2?{classificationVersion:2}:Object.keys(breakdown).length&&(!hasLabor||!hasMaterials)
          ?{legacyImpliedZero:!hasLabor?'labor':'materials'}:{}),
        ...(prior?{replaces:prior.id,reason}:{})});
    } else if(type==='recordCreditAllocation'){
      recordCreditAllocation(order,cmd);
    } else if (type === 'customerRefund') {
      if(order.supplier||order.state!=='converted')throw Error('Choose a converted customer order');
      const credit=order.documents.find(doc=>doc.id===cmd.creditId&&refundableCustomerCredit(order,doc));
      if(!credit)throw Error('Choose an issued credit linked to a stock return or allocated service line');
      const reference=text(cmd.paymentRef,'cash refund reference');
      if(work.commercial.some(other=>!other.supplier&&other.party===order.party&&
          other.refunds?.some(row=>row.reference.toUpperCase()===reference.toUpperCase())))
        throw Error('Duplicate cash refund reference for this customer');
      const amount=number(cmd.amount,'refund amount',true);
      const digits=new Intl.NumberFormat('en',{style:'currency',currency:order.currency}).resolvedOptions().maximumFractionDigits;
      if(settle(amount,digits).sub(amount).n)throw Error('Enter a refund in currency minor units');
      const refunds=order.refunds??(order.refunds=[]);
      const paid=order.payments.reduce((sum,row)=>sum.add(rational(row.amount)),zero);
      const refunded=refunds.reduce((sum,row)=>sum.add(rational(row.amount)),zero);
      const creditRefunded=refunds.filter(row=>row.creditId===credit.id).reduce((sum,row)=>sum.add(rational(row.amount)),zero);
      if(creditRefunded.add(amount).sub(rational(credit.amount)).n>0n)throw Error('Refund exceeds the issued credit balance');
      if(refunded.add(amount).sub(paid).n>0n)throw Error('Refund exceeds recorded customer payments');
      refunds.push({id,creditId:credit.id,reference,effectiveAt,amount:amount.exact(),reason:text(cmd.reason,'refund reason')});
    } else if (type === 'commercialPayment') {
      if (!['converted','issued','partially received','received'].includes(order.state)) throw Error('Order must be issued before recording payment');
      const reference = text(cmd.paymentRef, 'payment reference');
      const sameReference = value => [1,2].includes(cmd.paymentVersion)
        ? value.toUpperCase() === reference.toUpperCase() : value === reference;
      if ([1,2].includes(cmd.paymentVersion) && order.supplier && work.commercial.some(other =>
          other !== order && other.supplier && other.party === order.party &&
          other.payments.some(payment => sameReference(payment.reference))))
        throw Error('Payment reference is already booked on another order for this supplier');
      const previous = order.payments.filter(p => sameReference(p.reference));
      if (previous.length && (!cmd.replaces || previous.some(p => !p.reversedBy))) throw Error('Duplicate payment reference');
      if (cmd.replaces && (!order.supplier || !previous.some(p => p.id === cmd.replaces && p.reversedBy &&
          !previous.some(replacement => replacement.replaces === p.id))))
        throw Error('Replacement payment must reference an unreplaced reversed supplier payment');
      const amount = number(cmd.amount, 'payment amount', true);
      if(cmd.paymentVersion===2){
        const digits=new Intl.NumberFormat('en',{style:'currency',currency:order.currency}).resolvedOptions().maximumFractionDigits;
        if(settle(amount,digits).sub(amount).n)throw Error('Enter a payment in currency minor units');
      }
      const invoice = cmd.invoice ? text(cmd.invoice, 'invoice reference') : null;
      if (invoice) {
        if (!order.supplier) throw Error('Supplier invoice matching requires a supplier order');
        const lines = order.invoices.filter(i => i.reference === invoice && !i.reversedBy);
        if (!lines.length) throw Error('Supplier invoice is not recorded');
        const invoiced = lines.reduce((sum,i) => sum.add(rational(i.amount)),zero);
        const paid = order.payments.filter(p => p.invoice === invoice && !p.reversedBy).reduce((sum,p) => sum.add(rational(p.amount)),zero);
        if (paid.add(amount).sub(invoiced).n > 0n) throw Error('Payment exceeds the invoice balance');
      }
      order.payments.push({id, reference, invoice, amount: amount.exact(), effectiveAt, ...(cmd.replaces ? {replaces:cmd.replaces} : {})});
    } else if (type === 'reverseSupplierPayment' || type === 'reverseSupplierInvoice') {
      if (!order.supplier) throw Error('This correction requires a supplier order');
      const payment = type === 'reverseSupplierPayment';
      const reason = text(cmd.reason, 'reversal reason');
      const source = (payment ? order.payments : order.invoices).find(entry => entry.id === cmd.reverses);
      if (!source || source.reversedBy) throw Error('Choose an unreversed booking from this supplier order');
      if (!payment && order.payments.some(entry => entry.invoice === source.reference && !entry.reversedBy))
        throw Error('Reverse associated payments before reversing the invoice');
      source.reversedBy = id;
      source.reversal = {id, effectiveAt, reason, amount:zero.sub(rational(source.amount)).exact()};

    } else if (type === 'issueCustomerDocument') {
      const kind = cmd.documentKind;
      if (order.supplier || (order.state !== 'converted' && kind !== 'quotation') || !customerKinds.includes(kind))
        throw Error('Choose a supported customer document for this order');
      if (kind === 'payment receipt') {
        const payment = order.payments.find(p => p.reference === cmd.paymentRef);
        if (!payment || order.documents.some(d => d.kind === kind && d.paymentRef === payment.reference))
          throw Error('Choose a payment without an issued receipt');
        const document = documentSnapshot(cmd, order, work, kind);
        order.documents.push({...document, lines: [], paymentRef: payment.reference, amount: payment.amount});
      } else if (kind === 'credit note') {
        const invoice = order.documents.find(d => d.kind === 'invoice' && d.id === cmd.invoice);
        if (!invoice) throw Error('Credit note requires an issued invoice');
        const amount = number(cmd.amount, 'credit amount', true);
        const asQ = x => new Q(BigInt(x.numerator), BigInt(x.denominator));
        const invoiced = invoice.lines.reduce((sum, row) => sum.add(asQ(row.total)),
          asQ(invoice.shipping).add(asQ(invoice.duties)));
        const credited = order.documents.filter(d => d.invoice === invoice.id)
          .reduce((sum, doc) => sum.add(asQ(doc.amount)), zero);
        if (amount.add(credited).sub(invoiced).n > 0n) throw Error('Credit exceeds invoice balance');
        let creditTax;
        if(cmd.returnId){
          const returned=order.returns.find(entry=>entry.id===cmd.returnId);
          const line=returned&&invoice.lines.find(row=>row.lineId===returned.lineId);
          if(!line)throw Error('Choose a documented return for a line on this invoice');
          const linked=order.documents.filter(doc=>doc.returnId===returned.id);
          if(linked.some(doc=>doc.invoice!==invoice.id))throw Error('A return already linked to one invoice cannot be credited on another');
          const invoiceQuantity=asQ(line.quantity),returnedQuantity=asQ(returned.quantity);
          const eligibleQuantity=returnedQuantity.sub(invoiceQuantity).n>0n?invoiceQuantity:returnedQuantity;
          const digits=new Intl.NumberFormat('en',{style:'currency',currency:invoice.currency}).resolvedOptions().maximumFractionDigits;
          const limit=settle(asQ(line.total).mul(eligibleQuantity.div(invoiceQuantity)),digits);
          const prior=linked.reduce((sum,doc)=>sum.add(asQ(doc.amount)),zero);
          if(amount.add(prior).sub(limit).n>0n)throw Error('Credit exceeds the invoiced amount for the returned quantity');
          if(cmd.creditTaxVersion===1){
            if(settle(amount,digits).sub(amount).n)throw Error('Enter a credit in currency minor units');
            const gross=settle(asQ(line.total),digits);
            const priorCredits=order.documents.filter(doc=>doc.kind==='credit note'&&doc.invoice===invoice.id);
            const sameLine=priorCredits.filter(doc=>doc.creditTax?.lineId===line.lineId);
            const already=sameLine.reduce((sum,doc)=>sum.add(asQ(doc.amount)),zero);
            if(already.add(amount).sub(gross).n>0n)throw Error('Credits exceed the issued line amount');
            const sourceLine=order.lines.find(row=>row.id===line.lineId);
            const issuedTax=line.taxDetails?asQ(line.taxDetails.tax)
              :sourceLine.tax.mul(invoiceQuantity.div(sourceLine.quantity));
            const priorUnallocated=priorCredits.some(doc=>!doc.creditTax);
            // A legacy, unclassified credit can already have used some of the original tax.
            if(!issuedTax.n||!priorUnallocated){
              const cumulative=issuedTax.n?settle(issuedTax.mul(already.add(amount).div(gross)),digits):zero;
              const previous=sameLine.reduce((sum,doc)=>sum.add(asQ(doc.creditTax.tax)),zero);
              const tax=cumulative.sub(previous);
              if(tax.n<0n||tax.sub(amount).n>0n)throw Error('Cannot allocate credit tax to this amount');
              creditTax={lineId:line.lineId,method:'proportional issued line',tax:tax.exact(),net:amount.sub(tax).exact()};
            }
          }
        }
        if([2,3].includes(cmd.creditTaxVersion)){
          const digits=new Intl.NumberFormat('en',{style:'currency',currency:invoice.currency}).resolvedOptions().maximumFractionDigits;
          if(settle(amount,digits).sub(amount).n)throw Error('Enter a credit in currency minor units');
          if(cmd.creditLineId&&(cmd.returnId||!invoice.lines.some(line=>line.lineId===cmd.creditLineId)))
            throw Error('Choose a line from the issued invoice for a general credit');
          const prior=order.documents.filter(doc=>doc.kind==='credit note'&&doc.invoice===invoice.id);
          const proposed={amount:amount.exact(),returnId:cmd.returnId,creditLineId:cmd.creditLineId};
          const allocated=invoiceCreditAllocations(order,invoice,[...prior,proposed],{useCorrections:cmd.creditTaxVersion===3});
          const allocation=allocated.at(-1);
          if(cmd.creditTaxVersion===3&&allocated.slice(0,-1).some(row=>!row?.lineId))
            throw Error('Reconcile earlier unallocated credits before issuing another line credit.');
          if(cmd.creditLineId&&!allocation)throw Error('Credit exceeds the available line allocation or prior credits are unallocated');
          if(cmd.creditTaxVersion===3&&!allocation?.lineId)
            throw Error('Choose an issued invoice line or documented return with an available allocation.');
          creditTax=allocation;
        }
        const document = documentSnapshot(cmd, order, work, kind);
        order.documents.push({...document, lines: [], invoice: invoice.id, amount: amount.exact(),
          ...([2,3].includes(cmd.creditTaxVersion)&&cmd.creditLineId?{creditLineId:cmd.creditLineId}:{}),
          ...(cmd.returnId?{returnId:cmd.returnId}:{}),...(creditTax?{creditTax}:{}),
          reason: text(cmd.reason, 'credit reason')});
      } else order.documents.push(documentSnapshot(cmd, order, work, kind));
    } else throw Error('Unsupported commercial transaction');
  }
  function reverseReceipt(work, target, correction) {
    const order = work.commercial.find(o => o.receipts.some(receipt => receipt.id === target));
    if (!order) throw Error('Original supplier receipt is unavailable');
    const receipt = order.receipts.find(r => r.id === target);
    if (receipt.reversedBy) throw Error('Supplier receipt was already reversed');
    if (order.invoices.some(invoice => invoice.receiptId === target && !invoice.reversedBy))
      throw Error('Reconcile linked supplier invoices before reversing this receipt');
    const line = order.lines.find(l => l.id === receipt.lineId);
    line.received = line.received.sub(new Q(BigInt(receipt.quantity.numerator), BigInt(receipt.quantity.denominator)));
    receipt.reversedBy = correction;
    if (order.state !== 'cancelled') order.state = order.lines.some(l => l.received.n) ? 'partially received' : 'issued';
  }
  function purchasePlan(stock, {requirements, offers, currency, budget, funds, location}) {
    if (!/^[A-Z]{3}$/.test(currency) || !requirements.length || requirements.length > 500 || offers.length > 500)
      throw Error('Enter a currency and 1 to 500 purchasing requirements');
    const availableFunds = number(funds,'available funds'), purchaseBudget = number(budget,'budget');
    const required = new Map(), seen = new Set(), suppliers = new Map(), manufacturing = new Map(), production=[];
    const availableAt=sku=>stock.balances.filter(b=>b.sku===sku&&(!location||b.location===location))
      .reduce((sum,b)=>sum.add(rational(b.available)),zero);
    const add=(sku,quantity)=>required.set(sku,(required.get(sku)??zero).add(quantity));
    const orderKey=row=>JSON.stringify([row.customer,row.order,row.orderSku]);
    const automatic=new Set(requirements.filter(row=>row.useFormulation).map(orderKey));
    for (const row of requirements) {
      const order = stock.orders.find(o => o.customer === row.customer && o.reference === row.order && o.sku === row.orderSku);
      if(!order||order.cancelled)throw Error('Select an open stock order');
      const remaining=order.requested.sub(order.fulfilled).sub(order.reserved);
      if(row.useFormulation){
        const formula=stock.formulations?.find(f=>f.sku===order.sku);
        const product=stock.items.find(i=>i.sku===order.sku&&i.currency===currency);
        if(!formula||!product)throw Error('Save a formulation for this order SKU in the planning currency');
        if(seen.has(order.id))throw Error('Saved formulation is already selected for this order');
        seen.add(order.id);
        manufacturing.set(order.sku,(manufacturing.get(order.sku)??zero).add(remaining));
        continue;
      }
      if(automatic.has(orderKey(row)))throw Error('Choose saved or manual material requirements for each order');
      const item=stock.items.find(i=>i.sku===row.sku&&i.currency===currency);
      if(!item)throw Error('Choose an item in the planning currency');
      const identity = JSON.stringify([order.id,item.sku]);
      if (seen.has(identity)) throw Error('Duplicate material for an order line');
      seen.add(identity);
      const perUnit = number(row.perUnit,'material per outstanding unit',true);
      if (order.sku === item.sku && perUnit.sub(new Q(1n)).n) throw Error('Direct stock demand must use one stock unit per order unit');
      add(item.sku,remaining.mul(perUnit));
    }
    for(const [sku,demand] of manufacturing){
      const formula=stock.formulations.find(f=>f.sku===sku), free=availableAt(sku);
      const direct=required.get(sku)??zero, leftover=free.sub(direct);
      const net=demand.sub(leftover.n>0n?leftover:zero);
      const yieldQuantity=rational(formula.yieldQuantity), ratio=net.n>0n?net.div(yieldQuantity):zero;
      const batches=new Q((ratio.n+ratio.d-1n)/ratio.d);
      production.push({sku,demand,available:free,batches,yieldQuantity});
      if(batches.n)for(const material of formula.materials)add(material.sku,batches.mul(rational(material.quantity)));
    }
    for(const offer of offers){
      const alternatives=suppliers.get(offer.sku)??[];
      const supplier=text(offer.supplier,'supplier ID');
      if(!stock.items.some(item=>item.sku===offer.sku&&item.currency===currency))
        throw Error('Choose a supplier offer in the planning currency');
      if(alternatives.some(row=>row.supplier===supplier))throw Error('Enter one offer per item and supplier');
      alternatives.push({supplier,pack:number(offer.pack,'pack quantity',true),price:number(offer.price,'price per pack'),
        freight:number(offer.freight||'0','freight per pack'),duties:number(offer.duties||'0','duties per pack')});
      suppliers.set(offer.sku,alternatives);
    }
    let total = zero;
    const lines = [], missing = [];
    for (const [sku,gross] of required) {
      const available = stock.balances.filter(b => b.sku === sku && (!location || b.location === location))
        .reduce((qty,b) => qty.add(rational(b.available)),zero);
      const net = gross.sub(available), shortage = net.n > 0n ? net : zero;
      if (!shortage.n) { lines.push({sku,gross,available,shortage}); continue; }
      const choices=suppliers.get(sku)??[];
      if(!choices.length){missing.push(sku);lines.push({sku,gross,available,shortage});continue;}
      const alternatives=choices.map(offer=>{
        const ratio=shortage.div(offer.pack),packs=new Q((ratio.n+ratio.d-1n)/ratio.d);
        const quantity=packs.mul(offer.pack),extended=packs.mul(offer.price.add(offer.freight).add(offer.duties));
        return {...offer,packs,quantity,extended};
      }).sort((a,b)=>{
        const comparison=a.extended.sub(b.extended).n||a.quantity.sub(b.quantity).n;
        return comparison<0n?-1:comparison>0n?1:a.supplier.localeCompare(b.supplier);
      });
      const selected=alternatives[0];
      total=total.add(selected.extended);
      lines.push({sku,gross,available,shortage,...selected,alternatives,expectedRemaining:available.add(selected.quantity).sub(gross)});
    }
    const gap = amount => total.sub(amount).n > 0n ? total.sub(amount) : zero;
    return {currency,lines,production,missing,total,budgetGap:gap(purchaseBudget),fundingGap:gap(availableFunds)};
  }

  function orderTotals(work, cmd, supplier) {
    const order=capture({...cmd,id:'preview',type:supplier?'supplierPO':'customerPO',party:'preview',reference:'preview',
      issuedOn:'2000-01-01'}, {...work,commercial:[]},true);
    return {total:order.total.exact(),lines:order.lines.map(line=>line.subtotal.add(line.tax).exact())};
  }

  function prepareNumber(command,registry){
    const candidate={...command};
    if(!registry||!command.autoNumber)return candidate;
    const config={convertCustomerPO:['sales','salesRef','SO'],
      issueSupplierPO:['documents','documentNumber','PO'],
      issueCustomerDocument:['documents','documentNumber',documentPrefixes[command.documentKind]]};
    const detail=config[command.type]??(command.type==='supplierPO'&&!command.reference?['supplier','reference','PO']:null);
    if(!detail||!detail[2])return candidate;
    const [family,field,prefix]=detail, used=registry[family]??[];
    if(candidate[field]&&used.some(value=>value.normalize('NFKC').toUpperCase()===candidate[field].trim().normalize('NFKC').toUpperCase()))
      throw Error('This number has already been used');
    if(!candidate[field])candidate[field]=nextNumber(prefix,used,command.numberPrefix);
    if(family==='supplier')candidate.generatedSupplierNumber=true;
    return candidate;
  }

  function customerPrice(contact,sku,currency,quantity){
    let requested;
    try{requested=number(quantity||'0','quantity');}catch{return '';}
    let best;
    for(const entry of Array.isArray(contact?.priceList)?contact.priceList:[]){
      if(entry?.sku!==sku||entry.currency!==currency)continue;
      try{
        const minimum=number(entry.minimum||'0','minimum quantity');
        number(entry.price,'unit price');
        if(minimum.sub(requested).n<=0n&&(!best||minimum.sub(best.minimum).n>0n))best={minimum,price:entry.price};
      }catch{continue;}
    }
    return best?.price??(contact?.priceSku===sku&&contact.priceCurrency===currency?contact.unitPrice:'')??'';
  }

  function unbilledSupplierReceipts(order){
    const matched=new Map();
    for(const invoice of order.invoices){
      if(!invoice.reversedBy)matched.set(invoice.receiptId,(matched.get(invoice.receiptId)??zero).add(rational(invoice.quantity)));
    }
    return order.receipts.filter(receipt=>!receipt.reversedBy).flatMap(receipt=>{
      const received=rational(receipt.quantity);
      const quantity=received.sub(matched.get(receipt.id)??zero);
      return quantity.n>0n?[{receipt,quantity,value:rational(receipt.cost).mul(quantity.div(received))}]:[];
    });
  }

  function supplierPosition(order){
    const active=rows=>rows.filter(row=>!row.reversedBy);
    const sum=(rows,field)=>rows.reduce((total,row)=>total.add(rational(row[field])),zero);
    const invoices=active(order.invoices),payments=active(order.payments);
    const invoiceReferences=new Set(invoices.map(row=>row.reference));
    const applied=payments.filter(row=>invoiceReferences.has(row.invoice));
    const undelivered=['issued','partially received'].includes(order.state)
      ?order.lines.reduce((total,line)=>total.add(line.subtotal.add(line.tax)
        .mul(line.quantity.sub(line.received).div(line.quantity))),zero):zero;
    const billed=sum(invoices,'amount'),paid=sum(applied,'amount');
    return {undelivered,billed,paid,unapplied:sum(payments,'amount').sub(paid),
      payable:billed.sub(paid),matchedCost:sum(invoices,'inventoryCost'),variance:sum(invoices,'variance')};
  }

  const supplierReportTitles={supplier:'Supplier commitments and settlement',variance:'Supplier invoice cost variance'};
  function supplierReport(type,orders,{asOf,recordedAsOf}={}){
    if(!Object.hasOwn(supplierReportTitles,type))throw Error('Unknown supplier report');
    const variance=type==='variance';
    const sections=[
      {text:(variance?'RPT-U-017':'RPT-U-016')},
      {text:'Internal. Each row uses the purchase order currency.'},
      {text:'Effective through '+(asOf||'all effective entries')},
      {text:'Recorded through '+(recordedAsOf||'all recorded entries')},
      {text:variance?'Active and reversed supplier invoice bookings':'Supplier order commitments and settlement',heading:true}
    ];
    const groups=new Map();
    for(const order of orders.filter(order=>order.supplier)){
      if(!groups.has(order.currency))groups.set(order.currency,[]);
      groups.get(order.currency).push(order);
    }
    for(const [currency,list] of groups){
      const cash=value=>money(value,currency);
      const orderLabel=order=>(order.partyName||order.party)+' · '+order.reference;
      const positions=list.map(order=>({order,position:supplierPosition(order)}));
      const total=field=>positions.reduce((sum,row)=>sum.add(row.position[field]),zero);
      const outstanding=list.flatMap(order=>unbilledSupplierReceipts(order).map(record=>({order,...record})));
      sections.push({text:currency,heading:true});
      if(variance){
        const rows=list.flatMap(order=>order.invoices.map(invoice=>[orderLabel(order),invoice.reference+' · '+invoice.id,
          invoice.reversedBy?'Reversed':'Active',cash(invoice.inventoryCost),cash(invoice.amount),cash(invoice.variance)]));
        if(rows.length)sections.push({headers:['Supplier and PO','Invoice and booking','Status','Matched receipt cost','Booked amount','Variance'],rows});
        else sections.push({text:'No supplier invoice bookings in this currency.'});
        sections.push({text:'Active booked variance '+cash(total('variance'))},
          {text:positions.some(({order})=>order.invoices.some(invoice=>!invoice.reversedBy&&rational(invoice.variance).n))
            ?'Review nonzero active bookings against their receipts before approving settlement.'
            :'Review any outstanding receipts awaiting invoices. No nonzero active variance is recorded.'});
      }else{
        const table=(headers,fields,showState=false)=>{
          const rows=positions.map(({order,position})=>[orderLabel(order),...(showState?[order.state]:[]),
            ...fields.map(field=>cash(position[field]))]);
          rows.push(['Currency subtotal',...(showState?['']:[]),...fields.map(field=>cash(total(field)))]);
          sections.push({headers,rows});
        };
        table(['Supplier and PO','State','Undelivered lines','Booked outstanding'],['undelivered','payable'],true);
        table(['Supplier and PO','Booked','Applied payments','Unapplied payments'],['billed','paid','unapplied']);
        if(total('unapplied').n)sections.push({text:'Reconcile unapplied payments against supplier statements before recording another payment.'});
        if(positions.some(({position})=>position.payable.n>0n))sections.push({text:'Review outstanding bookings and verify payment due dates.'});
        if(total('undelivered').n)sections.push({text:'Check expected delivery dates before committing additional funds.'});
      }
      if(outstanding.length){
        const value=outstanding.reduce((sum,row)=>sum.add(row.value),zero);
        sections.push({headers:['Supplier and PO','Receipt','Unbilled quantity','Unbilled receipt cost'],
          rows:outstanding.map(row=>[orderLabel(row.order),row.receipt.id,decimal(row.quantity),cash(row.value)])},
          {text:'Unbilled receipt cost '+cash(value)},
          {text:'Unbilled receipt cost is the unmatched portion of recorded receiving. Compare it with supplier statements before booking an invoice.'});
      }
    }
    if(!groups.size)sections.push({text:'No supplier orders recorded for this selection and cutoff. Check the filters or capture a supplier purchase order.'});
    sections.push({text:variance
      ?'Variance equals booked amount less matched receipt cost. Reversed bookings are disclosed and excluded from the active total.'
      :'Undelivered line commitments exclude order-level freight and duties. Unapplied payments do not reduce booked outstanding. No cross-currency total is calculated.'});
    return {title:supplierReportTitles[type],sections};
  }

  function refundableCustomerCredit(order,credit){
    if(order.supplier||credit.kind!=='credit note')return false;
    if(credit.returnId)return true;
    // An explicitly allocated service credit can settle in cash without a stock return.
    return Boolean(credit.creditLineId&&credit.creditTax&&
      order.lines.some(line=>line.id===credit.creditLineId&&!line.sku));
  }

  const types = ['recordExpenseControl','recordSalesOverhead','saveFormulation','supplierPO','customerPO','revisePO','issueSupplierPO','receiveSupplierPO','cancelSupplierPO',
    'convertCustomerPO','cancelCustomerSO','recordDelivery','customerReturn','recordServiceFulfillment','recordCreditAllocation','customerRefund','supplierInvoice','commercialPayment','reverseSupplierInvoice','reverseSupplierPayment','issueCustomerDocument'];
  const api = {apply, pinPerformancePlans, refundableCustomerCredit, types, customerKinds, reverseReceipt, purchasePlan, orderTotals, dueDate, prepareNumber, paymentSchedule, customerPrice, supplierPosition, supplierReport, unbilledSupplierReceipts, quotationReports, quotationReport, merchandiseSalesReports, invoiceCreditAllocations};
  if (node) module.exports = api;
  else root.ToolkitInventoryCommerce = api;
})(globalThis);
