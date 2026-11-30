const test=require("node:test"),assert=require("node:assert/strict");
for(const [moduleName,fn] of [["financial-kernel","margin"],["planning-kernel","breakEven"],["industry-kernel","noi"],["startup-resource-kernel","tipShare"]])test(moduleName+" absent dependencies",()=>assert.equal(require("./"+moduleName)[fn]({}).status,"notCalculable"));
