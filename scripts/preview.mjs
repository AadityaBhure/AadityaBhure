// Writes .preview/index.html: README.md rendered by GitHub's own Markdown service,
// inside a page that copies the width and type of a GitHub profile.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './build.mjs';

const token = process.env.GITHUB_TOKEN;
const response = await fetch('https://api.github.com/markdown', { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 'profile-preview', ...(token && { authorization: `bearer ${token}` }) }, body: JSON.stringify({ mode: 'markdown', text: fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8') }) });
if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
const body = (await response.text()).replace(/((?:src|srcset)=")assets\//g, '$1../assets/');
const page = `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Profile preview</title><style>
:root{--bg:#fff;--bar:#f6f8fa;--line:#d1d9e0;--text:#1f2328;--link:#0969da;--row:#f6f8fa}:root[data-theme=dark]{--bg:#0d1117;--bar:#161b22;--line:#3d444d;--text:#f0f6fc;--link:#4493f8;--row:#151b23}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif}
nav{display:flex;gap:12px;align-items:center;padding:10px 16px;background:var(--bar);border-bottom:1px solid var(--line);font-size:14px}nav button{font:inherit;color:inherit;background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:5px 12px;cursor:pointer;margin-left:auto}
main{max-width:896px;margin:24px auto;border:1px solid var(--line);border-radius:6px;padding:24px}@media(max-width:767px){main{margin:16px;padding:16px}}
main>:first-child,main>div>:first-child{margin-top:0}img{max-width:100%;height:auto;vertical-align:middle}img[height]{height:auto}a{color:var(--link);text-decoration:none}a:hover{text-decoration:underline}p{margin:0 0 16px}
h2{font-size:24px;font-weight:600;line-height:1.25;margin:24px 0 16px;padding-bottom:.3em;border-bottom:1px solid var(--line)}
table{display:block;width:max-content;max-width:100%;overflow:auto;border-spacing:0;border-collapse:collapse;margin:0 0 16px}th,td{padding:6px 13px;border:1px solid var(--line)}th{font-weight:600}tr:nth-child(2n){background:var(--row)}sub{font-size:75%;line-height:0;position:relative;bottom:-.25em}
</style><nav>Preview, not published<button></button></nav><main class="markdown-body">${body}</main><script>
// The stand-alone service moves images out of <picture>; github.com does not. Put them back.
for(const p of document.querySelectorAll('picture')){if(p.querySelector(':scope > img'))continue;let link=p.querySelector('a');if(!link){let box=p.closest('themed-picture')??p;while(!box.nextElementSibling)box=box.parentElement;link=box.nextElementSibling}const img=link.querySelector('img');p.append(img);link.remove()}
const sources=[...document.querySelectorAll('source')].map(s=>[s,s.media]),button=document.querySelector('button');
function show(theme){document.documentElement.dataset.theme=theme;button.textContent='Switch to '+(theme==='dark'?'light':'dark');for(const [s,m] of sources)s.media=m.replace('(prefers-color-scheme: dark)',theme==='dark'?'(min-width: 0px)':'(max-width: 0px)')}
button.onclick=()=>show(document.documentElement.dataset.theme==='dark'?'light':'dark');show(new URLSearchParams(location.search).get('theme')??(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
</script></html>`;
fs.mkdirSync(path.join(ROOT, '.preview'), { recursive: true });
fs.writeFileSync(path.join(ROOT, '.preview/index.html'), page);
console.log('Open .preview/index.html');
