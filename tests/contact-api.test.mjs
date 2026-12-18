import test from "node:test";
import assert from "node:assert/strict";
import {validateContactField,submitContact} from "../src/contact/api.mjs";

const data={name:" Test Visitor ",email:"visitor@example.com",subject:" Project enquiry ",message:"Build a project for me."};
const endpoint="/visitor/visitor-message";
function logs(){const entries=[];return {entries,info:(...args)=>entries.push(args),error:(...args)=>entries.push(args)};}
test("subject required and limits match backend",()=>{
 assert.equal(validateContactField("subject",""),"Subject is required");
 assert.notEqual(validateContactField("subject","x".repeat(201)),true);
 assert.notEqual(validateContactField("email","bad"),true);
 assert.notEqual(validateContactField("message","short"),true);
 for(const [field,value] of Object.entries(data))assert.equal(validateContactField(field,value),true);
});
test("contact submits trimmed fields and logs only safe status in dev",async()=>{
 const logger=logs();
 const result=await submitContact({development:true,data,logger,request:async(url,body,options)=>{
  assert.equal(url,"http://localhost:4001"+endpoint);assert.deepEqual(body,{...data,name:"Test Visitor",subject:"Project enquiry"});
  assert.equal(options.timeout,15000);return {status:200,data:{success:true}};
 }});
 assert.deepEqual(result,{success:true,status:200});
 assert.deepEqual(logger.entries,[["[contact] submission succeeded",{status:200,endpoint}]]);
});
test("validation and configuration errors never send requests",async()=>{
 for(const [input,category] of [[{development:true,data:{...data,subject:" "}},"validation"],[{development:false,data},"configuration"]]){
  const logger=logs();let calls=0;
  const result=await submitContact({...input,logger,request:async()=>{calls++;}});
  assert.equal(calls,0);assert.equal(result.category,category);
 }
});
test("errors log status/category without personal details and reject false success",async()=>{
 for(const [status,category] of [[400,"validation"],[403,"origin_rejected"],[429,"rate_limit"],[500,"server"]]){
  const logger=logs();
  const result=await submitContact({configured:"https://example.com",data,logger,request:async()=>{throw {response:{status,data},config:{data}};}});
  assert.deepEqual(result,{success:false,status,category});
  assert.deepEqual(logger.entries,[["[contact] submission failed",{status,category,endpoint}]]);
 }
 const result=await submitContact({development:true,data,logger:logs(),request:async()=>({status:200,data:{success:false}})});
 assert.equal(result.success,false);
});
