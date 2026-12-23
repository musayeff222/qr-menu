import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {siteSlug, languages,home,guides} from "../siteCopy.js";
import {renderPage,domainMap,sitemap} from "../sitePages.js";
const html=readFileSync("index.html","utf8");
test("Restaurant slugs preserve Azerbaijani names in Latin URLs",()=>{
  assert.equal(siteSlug("Şəhər • İşıq Çörək"),"seher-isiq-corek");
  assert.equal(siteSlug("☀"),"restoran");
});
test("Public languages expose unique canonical URLs and alternate languages",()=>{
  for(const l of languages){
    const p=home(l),doc=renderPage(html,p);
    assert.ok(doc.includes('<html lang="'+l+'">'));
    assert.ok(doc.includes('rel="canonical" href="https://menugo.az'+p+'"'));
    assert.equal(doc.match(/hreflang=/g)?.length,5);
    assert.equal(doc.match(/<h1>/g)?.length,1);
    assert.equal(doc.match(/<title>/g)?.length,1);
  }
});
test("Guides are available without JavaScript and present in the sitemap",()=>{
  for(const [p,[title]] of Object.entries(guides)){
    const doc=renderPage(html,"/"+p);
    assert.ok(doc.includes("<h1>"+title+"</h1>"));
    assert.ok(!doc.includes('type="module"'));
    assert.ok(sitemap.includes("https://menugo.az/"+p+"<"));
  }
  assert.equal(sitemap.replace(/>\s+</g,"><"),readFileSync("public/sitemap.xml","utf8").trim().replace(/>\s+</g,"><"));
});
test("Custom domain shares restaurant URL, escapes content, and previews are private",()=>{
  const site={id:1,name:'Sahil </script><img onerror="x">',slug:"sahil"};
  const doc=renderPage(html,"/",site);
  assert.ok(!doc.includes('<img onerror='));
  assert.ok(doc.includes('data-site="sahil"'));
  assert.ok(doc.includes('rel="canonical" href="https://menugo.az/r/sahil"'));
  assert.match(renderPage(html,"/r/sahil",site,true),/noindex/);
  assert.match(renderPage(html,"/register"),/noindex/);
  assert.throws(()=>domainMap('{"www.menugo.az":1}'));
  assert.throws(()=>domainMap('{"*.example.org":1}'));
  assert.equal(domainMap('{"sahil.example":9}').get("sahil.example"),9);
});
