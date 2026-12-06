'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');

async function render(title, lines, paper, table) {
  let blob;
  const anchor={click(){},remove(){}};
  const ctx={window:{},TextEncoder,Blob,
    fetch:async()=>({ok:true,arrayBuffer:async()=>Uint8Array.from(fs.readFileSync('js/report-font.ttf')).buffer}),
    URL:{createObjectURL(value){blob=value;return 'blob:test'},revokeObjectURL(){}},
    document:{createElement(){return anchor},body:{appendChild(){}}},setTimeout(){}};
  vm.createContext(ctx);
  for(const source of ['report-font-map','pdf'])vm.runInContext(fs.readFileSync('js/'+source+'.js','utf8'),ctx);
  await ctx.window.ToolkitPDF.download(title,lines,'fixture.pdf',paper,table);
  assert.equal(blob.type,'application/pdf');
  return Buffer.from(await blob.arrayBuffer()).toString('latin1');
}

test('PDF handles supported Unicode and reports unsupported glyphs', async () => {
  assert.match(await render('Business Cost Report — café Ελληνικά Кириллица €',
    ['Café. Greek: Ελληνικά. Cyrillic: Кириллица. Currency: € ₹ J$. Non-BMP: 🙃.']),/^%PDF/);
  await assert.rejects(render('日本語',[]),/not supported/);
});

test('commercial PDF repeats the shaded table heading across pages in all approved geometries', async () => {
  const table={headers:['Description','Quantity','Unit price','Amount'],
    rows:Array.from({length:110},(_,i)=>['Item '+i,'1','USD 3.00','USD 3.00']),summary:['Total USD 330.00']};
  for(const [paper,w,h] of [['a4-portrait',595,842],['a4-landscape',842,595],['letter-portrait',612,792],
    ['letter-landscape',792,612],['legal-portrait',612,1008],['legal-landscape',1008,612]]) {
    const pdf=await render('Supplier purchase order',[],paper,table);
    assert((pdf.match(/0\.89 0\.93 0\.91 rg/g)||[]).length>1);
    assert(pdf.includes('/MediaBox [0 0 '+w+' '+h+']'));
  }
});

test('section-based report retains table columns and reading order in PDF', async () => {
 const sections=[{text:'Cost breakdown',heading:true},
  {headers:['Item','Purchased','Paid','Used','Batch cost'],rows:[['Botanical oil','4 bottles','USD 18.00','1 bottle','USD 4.50']]},
  {text:'Includes confirmed supplier costs.'},
  {headers:['Measure','Value'],rows:[['Total','USD 4.50']]}];
 const pdf=await render('Inventory costs',[],'legal-portrait',{sections});
 const map=new Map([...pdf.matchAll(/^<([0-9A-F]{4})> <([0-9A-F]+)>$/gm)].map(match=>[
  match[1],String.fromCharCode(...match[2].match(/.{4}/g).map(code=>parseInt(code,16)))
 ]));
 const content=[...pdf.matchAll(/<([0-9A-F]+)> Tj/g)].map(match=>
  match[1].match(/.{4}/g).map(cid=>map.get(cid)||'').join('')).join('|');
 assert.match(content,/Cost breakdown\|Item\|Purchased\|Paid\|Used\|Batch cost\|Botanical oil\|4 bottles\|USD 18\.00\|1 bottle\|USD 4\.50/);
 assert.match(content,/Includes confirmed supplier costs\.\|Measure\|Value\|Total\|USD 4\.50/);
});

test('all 19 implemented workflow report models preserve headings and monetary results on six formats', async ()=>{
 const window={BNTFinancialKernel:require('../../../js/financial-kernel')};
 vm.runInNewContext(fs.readFileSync('js/templates.js','utf8'),{window});
 function text(pdf){
  const glyphs=new Map([...pdf.matchAll(/^<([0-9A-F]{4})> <([0-9A-F]+)>$/gm)].map(match=>
   [match[1],String.fromCharCode(...match[2].match(/.{4}/g).map(char=>parseInt(char,16)))]));
  return [...pdf.matchAll(/<([0-9A-F]+)> Tj/g)].map(match=>match[1].match(/.{4}/g).map(char=>glyphs.get(char)||'').join('')).join(' ');
 }
 for(const [id,definition] of Object.entries(window.ToolkitIndustryWorkflows.spec)){
  const result=window.ToolkitIndustryWorkflows.calculate(id,definition[1].map(()=> '2'));
  const display=result.results.map(row=>[row.label,window.ToolkitIndustryResultText(row,'USD')]);
  const table={sections:[{text:'Calculated results',heading:true},{headers:['Measure','Value'],rows:display},{text:'Decision guidance',heading:true},{text:result.action}]};
  for(const [paper,w,h] of [['a4-portrait',595,842],['a4-landscape',842,595],['letter-portrait',612,792],
    ['letter-landscape',792,612],['legal-portrait',612,1008],['legal-landscape',1008,612]]){
   const pdf=await render(result.title,[],paper,table);
   assert(pdf.includes('/MediaBox [0 0 '+w+' '+h+']'),id+' '+paper);
   const contents=text(pdf);
   for(const [label,value] of display)assert(contents.includes(label)&&contents.includes(value),id+' '+paper+' '+label);
   assert(contents.includes('Decision guidance'),id+' '+paper);
  }
 }
});

test('paper preferences restore supported choices and leave a valid default for stale values',()=>{
 let saved='obsolete-landscape', onChange;
 const context={window:{},localStorage:{getItem:()=>saved,setItem:(_key,value)=>{saved=value;}}};
 vm.runInNewContext(fs.readFileSync('js/pdf.js','utf8'),context);
 const select={value:'a4-portrait',options:[{value:'a4-portrait'},{value:'legal-landscape'}],
  addEventListener:(type,callback)=>{assert.equal(type,'change');onChange=callback;}};
 const use=()=>context.window.ToolkitPDF.rememberPaper(select,'test-paper');
 use();
 assert.equal(select.value,'a4-portrait');
 select.value='legal-landscape';
 onChange();
 select.value='a4-portrait';
 use();
 assert.equal(select.value,'legal-landscape');
});
