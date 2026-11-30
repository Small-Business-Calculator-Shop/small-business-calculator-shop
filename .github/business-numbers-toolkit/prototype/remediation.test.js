const test=require("node:test"),assert=require("node:assert/strict");
for(const [moduleName,fn] of [["financial-kernel","margin"],["planning-kernel","breakEven"],["industry-kernel","noi"],["startup-resource-kernel","tipShare"]])test(moduleName+" absent dependencies",()=>assert.equal(require("./"+moduleName)[fn]({}).status,"notCalculable"));

const k=require("./financial-kernel.js"),expenses=require("./expense-purchasing.js");
test("omitted expected cost is incomplete",()=>assert.equal(k.cost({materials:{status:"actual",value:"6"}},["materials","overhead"]).status,"incomplete"));
test("omitted expense record is incomplete",()=>assert.equal(expenses.classify([],"USD",["rent"]).status,"incomplete"));
test("half even ties",()=>{assert.deepEqual(k.settle(k.Q.parse("1.005"),2).exact(),{numerator:"1",denominator:"1"});assert.deepEqual(k.settle(k.Q.parse("1.015"),2).exact(),{numerator:"51",denominator:"50"});});
test("negative half away",()=>assert.deepEqual(k.settle(k.Q.parse("-1.005"),2,"halfAway").exact(),{numerator:"-101",denominator:"100"}));
test("zero minor units",()=>assert.deepEqual(k.settle(k.Q.parse("2.6"),0).exact(),{numerator:"3",denominator:"1"}));
