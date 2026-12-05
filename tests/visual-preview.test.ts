import {test} from 'node:test';
import assert from 'node:assert/strict';
import {escapeText,previewTag,previewDocument,staticHtml} from '../src/lib/visual-preview.ts';
test('preview text cannot introduce markup',()=>assert.equal(escapeText('<script>&"\''),'&lt;script&gt;&amp;&quot;&#39;'));
test('active and external resource tags are discarded',()=>{for(const tag of ['script','iframe','style','svg','object','link','template','meta'])assert.equal(previewTag(tag),'discard');assert.equal(previewTag('h1'),'keep');assert.equal(previewTag('a'),'unwrap');});
test('preview document applies deny-all resource policy',()=>assert.ok(previewDocument('<p>Example</p>').includes("default-src 'none'")));

test('HTML decoder rejects NULs and accepts full HTML beyond the short source preview',()=>{
  const enc=new TextEncoder();
  assert.equal(staticHtml(enc.encode('a\u0000b'),'text/html'),undefined);
  const html='<p>'+ 'x'.repeat(13000)+'</p>';
  assert.equal(staticHtml(enc.encode(html),'TEXT/HTML; charset=UTF-8'),html);
});
