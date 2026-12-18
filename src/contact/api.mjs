import axios from "axios";
import {resolvePortfolioBase} from "../chatbot/api.mjs";

export const contactRules = {
  name: {min:2,max:120,label:"Name"},
  email: {min:1,max:254,label:"Email"},
  subject: {min:1,max:200,label:"Subject"},
  message: {min:10,max:5000,label:"Message"}
};
const emailPattern=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function validateContactField(field,value){
  const {min,max,label}=contactRules[field];
  if(typeof value!=="string"||!value.trim())return label+" is required";
  const clean=value.trim();
  if(clean.length<min)return label+" must have at least "+min+" characters";
  if(clean.length>max)return label+" must have at most "+max+" characters";
  if(field==="email"&&!emailPattern.test(clean))return "Invalid email";
  return true;
}
export async function submitContact({configured,development,data,request=axios.post,logger=console}){
  const endpoint="/visitor/visitor-message";
  let status=null;
  let phase="configuration";
  try{
    const base=resolvePortfolioBase(configured,development);
    if(!base)throw new Error("Unconfigured");
    phase="validation";
    const payload={};
    for(const key of Object.keys(contactRules)){
      if(validateContactField(key,data?.[key])!==true)throw new Error("Invalid field");
      payload[key]=data[key].trim();
    }
    phase="request";
    const response=await request(base+endpoint,payload,{timeout:15000});
    status=response.status;
    if(status!==200||response.data?.success!==true)throw new Error("Rejected");
    if(development)logger.info("[contact] submission succeeded",{status,endpoint});
    return {success:true,status};
  }catch(error){
    status=Number.isInteger(error?.response?.status)?error.response.status:status;
    const category=phase!=="request"?phase:status===429?"rate_limit":status===400?"validation":status===403?"origin_rejected":status>=500?"server":error?.code==="ECONNABORTED"?"timeout":status?"response":"network";
    // Never log the Axios error, response body, email, message, or other visitor data.
    logger.error("[contact] submission failed",{status,category,endpoint});
    return {success:false,status,category};
  }
}
