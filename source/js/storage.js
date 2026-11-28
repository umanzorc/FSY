/* Persistencia: localStorage siempre, y la capacidad db cuando corre en claude.ai */
import { KEY, emptyState } from "./state.js";

let dbRef = null, timer = null;

export function loadLocal(){
  try{ const v = localStorage.getItem(KEY); if(v) return { ...emptyState(), ...JSON.parse(v) }; }catch(e){}
  return emptyState();
}

export function save(S, status){
  try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){}
  clearTimeout(timer);
  timer = setTimeout(async () => {
    if(!dbRef){ status("Guardado en este navegador."); return; }
    try{ await dbRef.set(JSON.parse(JSON.stringify(S))); status("Guardado en tu base de datos · " + new Date().toLocaleTimeString()); }
    catch(e){ status("No se pudo guardar en la base de datos; quedó en este navegador."); }
  }, 700);
}

export async function connect(){
  if(typeof window.claude === "undefined") return null;
  const db = await claude.use("db"), user = await claude.use("user");
  if(!db || !user) return null;
  const id = await user.id();
  dbRef = db.collection("data/users/" + id).doc("plan");
  const snap = await dbRef.get();
  return snap && (typeof snap.data === "function" ? snap.data() : (snap.data ?? snap));
}
