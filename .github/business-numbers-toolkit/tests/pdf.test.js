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
