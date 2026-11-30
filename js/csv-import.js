'use strict';
window.ToolkitCSV=(()=>{
 const fields=[
  {id:'name',label:'Activity name',required:true,aliases:['name','activity name','product name','product','service','job','recipe']},
  {id:'activityType',label:'Activity type',aliases:['activity type','business type','type']},
  {id:'saleUnit',label:'Sale unit',aliases:['sale unit','unit','unit of sale','selling unit']},
  {id:'yield',label:'Batch yield',aliases:['batch yield','yield','quantity','batch quantity']},
  {id:'price',label:'Selling price per unit',aliases:['selling price per unit','selling price','price','unit price']},
  {id:'materialsTotal',label:'Materials / ingredients total',aliases:['materials total','material total','ingredients total','materials cost','ingredients cost']},
  {id:'packagingTotal',label:'Packaging / supplies total',aliases:['packaging total','packaging cost','supplies total','supplies cost']},
  {id:'hours',label:'Labor hours',aliases:['labor hours','labour hours','hours']},
  {id:'rate',label:'Hourly rate',aliases:['hourly rate','labor rate','labour rate','rate']},
  {id:'other',label:'Other batch costs',aliases:['other batch costs','other costs','other cost']},
  {id:'wastePercent',label:'Waste percentage',aliases:['waste percentage','waste percent','waste (%)','waste']},
  {id:'overhead',label:'Allocated overhead total',aliases:['allocated overhead total','overhead total','overhead cost','overhead']}
 ];
 function parse(text,maxRows=5000){
  if(typeof text!=='string')throw Error('The file could not be read as text.');
  const input=text.replace(/^\uFEFF/,'');const rows=[];let row=[],field='',quoted=false,closedQuote=false;
  for(let i=0;i<input.length;i++){
   const c=input[i];
   if(quoted){if(c==='"'){if(input[i+1]==='"'){field+='"';i++}else{quoted=false;closedQuote=true}}else field+=c;continue}
   if(closedQuote&&c!==','&&c!=='\r'&&c!=='\n'&&c!==' '&&c!=='\t')throw Error(`Unexpected character after a quoted field near row ${rows.length+1}.`);
   if(c==='"'){if(field.trim())throw Error(`Unexpected quote in an unquoted field near row ${rows.length+1}.`);field='';quoted=true;closedQuote=false}
   else if(c===','){row.push(field);field='';closedQuote=false}
   else if(c==='\n'||c==='\r'){if(c==='\r'&&input[i+1]==='\n')i++;row.push(field);field='';closedQuote=false;if(row.some(x=>String(x).trim()!==''))rows.push(row);row=[];if(rows.length>maxRows+1)throw Error(`This file has more than ${maxRows} data rows.`)}
   else{field+=c;if(c!==' '&&c!=='\t')closedQuote=false}
  }
  if(quoted)throw Error('The CSV ends inside a quoted field. Check the spreadsheet export and try again.');
  row.push(field);if(row.some(x=>String(x).trim()!==''))rows.push(row);
  if(rows.length>maxRows+1)throw Error(`This file has more than ${maxRows} data rows.`);
  if(rows.length<2)throw Error('The CSV needs a header row and at least one data row.');
  const headers=rows.shift().map(x=>String(x).trim());
  if(headers.some(x=>!x))throw Error('Every column needs a heading in the first row.');
  const seen=new Set();for(const h of headers){const k=h.toLocaleLowerCase();if(seen.has(k))throw Error(`The column heading “${h}” appears more than once.`);seen.add(k)}
  if(headers.length>100)throw Error('The CSV has too many columns.');
  return {headers,rows:rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h,String(r[i]??'').trim()])))};
 }
 const key=s=>String(s||'').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 function suggestMapping(headers){return Object.fromEntries(fields.map(f=>{const aliases=new Set([f.id,...f.aliases].map(key));const ix=headers.findIndex(h=>aliases.has(key(h)));return [f.id,ix<0?'':headers[ix]]}))}
 function numeric(value,label,{required=false,min=0,max=Infinity,integer=false}={}){
  const raw=String(value??'').trim();if(!raw&&!required)return 0;
  const cleaned=raw.replace(/[$£€¥₦₹,\s]/g,'').replace(/%$/,'');
  const n=Number(cleaned);
  if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw Error(label+' is invalid.');
  return n;
 }
 function preview(parsed,mapping,{existingRecords=[],activityTypes=['maker','food','services','professional','trades','retail','education','custom'],includeDuplicates=false}={}){
  if(!parsed||!Array.isArray(parsed.rows)||!Array.isArray(parsed.headers))throw Error('No parsed CSV is available.');
  const valid=[],invalid=[],duplicates=[],seen=new Set(existingRecords.map(r=>key(r.name)));
  parsed.rows.forEach((row,index)=>{
   const rowNumber=index+2;const value=id=>mapping[id]?row[mapping[id]]||'':'';
   try{
    const name=String(value('name')).trim();if(!name)throw Error('Activity name is required.');
    const activityType=String(value('activityType')||'maker').trim().toLowerCase();if(!activityTypes.includes(activityType))throw Error('Activity type is not supported.');
    const yieldCount=numeric(value('yield'),'Batch yield',{required:true,min:Number.MIN_VALUE});
    const price=numeric(value('price'),'Selling price',{min:0});
    const materials=numeric(value('materialsTotal'),'Materials subtotal',{min:0});
    const packaging=numeric(value('packagingTotal'),'Packaging subtotal',{min:0});
    const hours=numeric(value('hours'),'Labor hours',{min:0});
    const rate=numeric(value('rate'),'Hourly rate',{min:0});
    const other=numeric(value('other'),'Other costs',{min:0});
    const wastePercent=numeric(value('wastePercent'),'Waste percentage',{min:0,max:99});
    const overhead=numeric(value('overhead'),'Overhead',{min:0});
    if(materials+packaging+hours*rate+other+overhead<=0)throw Error('At least one positive cost is required.');
    const record={id:'csv-'+Date.now().toString(36)+'-'+index.toString(36)+'-'+Math.random().toString(36).slice(2),name,activityType,saleUnit:String(value('saleUnit')||'unit').trim()||'unit',yield:yieldCount,price,hours,rate,other,materials:materials?[{name:'Imported materials subtotal',buyQty:1,buyUnit:'unit',paid:materials,used:1,useUnit:'unit'}]:[],packaging:packaging?[{name:'Imported packaging subtotal',buyQty:1,buyUnit:'unit',paid:packaging,used:1,useUnit:'unit'}]:[],customCosts:[],wastePercent,overhead,importedFrom:'csv'};
    if(seen.has(key(name))&&!includeDuplicates){duplicates.push({rowNumber,name,reason:'A saved activity already has this name.'});return}
    seen.add(key(name));valid.push({rowNumber,record});
   }catch(e){invalid.push({rowNumber,name:String(value('name')||'').trim(),reason:e.message})}
  });
  return {valid:valid.map(x=>x.record),validRows:valid,invalid,duplicates};
 }
 return {fields,parse,suggestMapping,preview};
})();
