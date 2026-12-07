// Removes anything executable from article HTML before it is shown or published.
const FORBIDDEN = "script,style,iframe,object,embed,form,meta,link,base,svg,math,template,noscript";
const LINKS = ["href", "src", "action", "formaction", "poster", "background"];

// Browsers ignore tabs and line breaks inside "java\tscript:", so they are
// removed before looking, and only known kinds of address are let through.
export function safeUrl(value) {
  const url = String(value).replace(/[\u0000-\u0020]/g, "");
  const scheme = url.match(/^([a-z][a-z0-9+.-]*):/i)?.[1].toLowerCase();
  return !scheme || ["http", "https", "mailto", "tel"].includes(scheme);
}

export function clean(html) {
  const doc = new DOMParser().parseFromString(String(html ?? ""), "text/html");
  doc.body.querySelectorAll(FORBIDDEN).forEach((el) => el.remove());
  for (const el of doc.body.querySelectorAll("*"))
    for (const { name, value } of [...el.attributes])
      if (name.startsWith("on") || name === "srcdoc" || (LINKS.includes(name) && !safeUrl(value)))
        el.removeAttribute(name);
  return doc.body.innerHTML;
}

// Cleans the HTML fields in place. Text already on the site is left byte for
// byte, so an untouched article never shows up as changed.
export function cleanContent(content, published = "") {
  const one = (item, key) => {
    if (item[key] && !published.includes(JSON.stringify(item[key]))) item[key] = clean(item[key]);
  };
  for (const article of content.news || []) one(article, "content");
  for (const row of content.about?.rows || []) one(row, "description");
  return content;
}
