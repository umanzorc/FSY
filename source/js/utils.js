/* Utilidades compartidas */
export const $ = s => document.querySelector(s);

export const esc = s => String(s).replace(/[&<>"']/g, c => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[c]));

/* **negrita** y *cursiva*, siempre después de escapar */
export const md = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
  .replace(/\*(.+?)\*/g, "<i>$1</i>");

/* Formato de guion: "## " subtítulo, "> " frase, "- " viñeta, resto párrafo */
export function renderScript(lines){
  let html = "", ul = false;
  const close = () => { if(ul){ html += "</ul>"; ul = false; } };
  for(const l of lines){
    if(l.startsWith("## ")){ close(); html += `<h4>${md(l.slice(3))}</h4>`; }
    else if(l.startsWith("> ")){ close(); html += `<p class="say"><b>Di:</b> ${md(l.slice(2))}</p>`; }
    else if(l.startsWith("- ")){ if(!ul){ html += "<ul>"; ul = true; } html += `<li>${md(l.slice(2))}</li>`; }
    else { close(); html += `<p>${md(l)}</p>`; }
  }
  close();
  return html;
}
