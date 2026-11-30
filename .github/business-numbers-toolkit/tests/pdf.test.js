'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let blob;const anchor={click(){},remove(){}};
const ctx={window:{},TextEncoder,Blob,fetch:async()=>({ok:true,arrayBuffer:async()=>Uint8Array.from(fs.readFileSync('js/report-font.ttf')).buffer}),URL:{createObjectURL(b){blob=b;return 'blob:test'},revokeObjectURL(){}},document:{createElement(){return anchor},body:{appendChild(){}}},setTimeout(){}};
vm.createContext(ctx);for(const f of ['report-font-map','pdf'])vm.runInContext(fs.readFileSync('js/'+f+'.js','utf8'),ctx);
(async()=>{await ctx.window.ToolkitPDF.download('Business Cost Report — café Ελληνικά Кириллица €',Array.from({length:75},(_,i)=>`Cost line ${i+1}: $25.00`),'test.pdf');assert(blob);fs.writeFileSync('/tmp/bnt-test.pdf',Buffer.from(await blob.arrayBuffer()));await assert.rejects(ctx.window.ToolkitPDF.download('😀',[],'test.pdf'),/not supported/);console.log('PASS: PDF generation and unsupported character rejection')})().catch(e=>{console.error(e);process.exitCode=1});
