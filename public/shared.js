export const $=id=>document.getElementById(id);
export function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
export async function api(body){const r=await fetch('/api/festival',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});let data;try{data=await r.json();}catch{throw new Error('Server unavailable. Please try again.');}if(!r.ok){const e=new Error(data.error||'Request failed.');e.data=data;throw e;}return data;}
export const message=text=>{$('message').textContent=text||'';};
