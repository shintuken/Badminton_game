import {LAB_BALANCE, LAB_FIELDS} from './gd-config.mjs'
export {LAB_BALANCE, LAB_FIELDS} from './gd-config.mjs'

export function labProfile(overrides={}){
 return Object.fromEntries(Object.entries(LAB_BALANCE).map(([key,def])=>{
  const [,lo,hi]=LAB_FIELDS[key],v=overrides?.[key];
  return [key,Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):def];
 }));
}
