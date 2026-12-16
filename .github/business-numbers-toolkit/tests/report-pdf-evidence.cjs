'use strict';
const assert=require('node:assert/strict');

// Read emitted page streams and CID advance widths independently of the layout code.
function assertReportGeometry(pdf,[width,height],label){
 const widths=new Map(Array.from(pdf.matchAll(/(\d+) \[(\d+)\]/g),([,id,advance])=>[Number(id),Number(advance)]));
 const pages=[...pdf.matchAll(/(?:^|\n)(\d+) 0 obj\n<< \/Type \/Page .*?\/MediaBox \[0 0 (\d+) (\d+)\].*?\/Contents (\d+) 0 R/g)];
 assert(pages.length,label+' has pages');
 for(const [,page,pageWidth,pageHeight,content] of pages){
  assert.deepEqual([Number(pageWidth),Number(pageHeight)],[width,height],label+' page '+page);
  const marker=new RegExp('(?:^|\\n)'+content+' 0 obj\\n[^\\n]*\\nstream\\n');
  const start=pdf.match(marker);
  assert(start,label+' missing content stream');
  const offset=start.index+start[0].length;
  const stream=pdf.slice(offset,pdf.indexOf('\nendstream',offset));
  const runs=[...stream.matchAll(/BT \/F1 ([\d.]+) Tf .*? ([\d.-]+) ([\d.-]+) Tm <([\dA-F]*)> Tj ET/g)];
  assert(runs.length>1,label+' page '+page+' contains body text and a footer');
  for(const [,font,x,y,glyphs] of runs){
   const size=Number(font),left=Number(x),baseline=Number(y);
   let advance=0;
   for(const cid of glyphs.match(/.{4}/g)??[]){
    const glyphWidth=widths.get(parseInt(cid,16));
    assert(Number.isFinite(glyphWidth),label+' missing glyph width');
    advance+=glyphWidth;
   }
   assert(left>=53.99&&left+advance*size/1000<=width-53.99,label+' text exceeds horizontal margins');
   assert(baseline>=39&&baseline+size<=height-45,label+' text exceeds vertical margins');
  }
 }
}
module.exports={assertReportGeometry};
