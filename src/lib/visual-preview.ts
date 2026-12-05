/** Static document reconstruction. No source attributes, scripts, forms or URLs survive. */
const allowed = new Set('article section main header footer nav div span p h1 h2 h3 h4 h5 h6 ul ol li dl dt dd blockquote pre code strong b em i small hr br table thead tbody tfoot tr th td figure figcaption'.split(' '));
const discarded = new Set('script style link meta base title head iframe frame frameset object embed svg math template noscript canvas audio video source track input textarea select option'.split(' '));
export function escapeText(s: string): string {
  return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
}
/** Compatibility export for receipt-review's markup-escaping tests. */
export const escapeMarkup = escapeText;

/** Decode only complete, bounded UTF-8 HTML; never execute or attach these bytes. */
export function staticHtml(bytes: Uint8Array, contentType: string): string | undefined {
  const mime = contentType.split(';')[0].trim().toLowerCase();
  if (mime !== 'text/html' || bytes.byteLength > 262144) return undefined;
  try {
    const html = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return html.includes('\u0000') ? undefined : html;
  } catch { return undefined; }
}

export function previewTag(name: string): 'keep'|'discard'|'unwrap' {
  name=name.toLowerCase(); return discarded.has(name)?'discard':allowed.has(name)?'keep':'unwrap';
}
export function reconstructDocument(html: string): { markup: string; truncated: boolean } {
  // Template contents are inert; never attach the parsed source to the active document.
  const template=document.createElement('template'); template.innerHTML=html;
  let nodes=0, truncated=false;
  function walk(n: Node, depth: number): string {
    if (++nodes>3500 || depth>40) { truncated=true; return ''; }
    if(n.nodeType===3) return escapeText(n.textContent||'');
    if(n.nodeType!==1) return '';
    const tag=(n as Element).localName.toLowerCase();
    if(previewTag(tag)==='discard') return '';
    if(tag==='img') return '<span>[Image omitted]</span>';
    const children=Array.from(n.childNodes).map(c=>walk(c,depth+1)).join('');
    if(tag==='a'||tag==='button') return '<span>'+children+'</span>';
    if(previewTag(tag)==='unwrap') return children;
    if(tag==='br'||tag==='hr') return '<'+tag+'>';
    return '<'+tag+'>'+children+'</'+tag+'>';
  }
  return {markup:Array.from(template.content.childNodes).map(n=>walk(n,0)).join(''),truncated};
}
export function previewDocument(markup:string):string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><style>body{font:15px/1.65 system-ui,sans-serif;color:#0d1210;background:#fff;margin:24px;overflow-wrap:anywhere}h1,h2,h3{line-height:1.2;letter-spacing:-.03em}h1{font-size:30px}h2{font-size:24px}pre{white-space:pre-wrap;background:#f7f8f6;padding:12px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #e2e6e2;padding:6px}hr{border:0;border-top:1px solid #e2e6e2}blockquote{border-left:3px solid #009e60;padding-left:12px}</style></head><body>${markup}</body></html>`;
}
