/* Estado del consejero */
export const KEY = "fsy-consejero-v1";
export const MODE_KEY = "fsy-mode";

export const emptyState = () => ({ choices:{}, custom:{}, notes:{}, done:{}, general:"" });

export function readMode(){
  try{ return localStorage.getItem(MODE_KEY) || "c"; }catch(e){ return "c"; }
}
export function writeMode(m){
  try{ localStorage.setItem(MODE_KEY, m); }catch(e){}
}
