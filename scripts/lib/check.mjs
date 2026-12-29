// Safety checks for generated SVGs and for the README that uses them.
const LIMIT = 200 * 1024;

export function checkSvg(name, svg) {
  const problems = [], open = [];
  if (!svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')) problems.push('does not start with an svg element');
  if (/NaN|undefined|Infinity|\[object/.test(svg)) problems.push('contains a broken value');
  if (/<script|<foreignObject|\son\w+=|@import|url\((?!#)|href=/i.test(svg)) problems.push('uses something GitHub blocks');
  if (!/<title id="t">[^<]+<\/title>/.test(svg)) problems.push('has no title');
  if (Buffer.byteLength(svg) > LIMIT) problems.push(`is larger than ${LIMIT / 1024} KB`);
  for (const [, close, tag, , self] of svg.matchAll(/<(\/?)([a-zA-Z]+)((?:"[^"]*"|[^">])*?)(\/?)>/g)) {
    if (self) continue;
    if (!close) open.push(tag); else if (open.pop() !== tag) { problems.push(`has a mismatched ${tag} tag`); break; }
  }
  if (open.length) problems.push(`leaves ${open.join(', ')} open`);
  return problems.map((p) => `${name} ${p}`);
}

export function checkReadme(readme, exists) {
  const problems = [];
  for (const [, file] of readme.matchAll(/(?:src|srcset)="(assets\/[^"]+)"/g)) if (!exists(file)) problems.push(`README.md points to missing ${file}`);
  for (const [tag] of readme.matchAll(/<img\b[^>]*>/g)) if (!/\balt="[^"]*"/.test(tag)) problems.push(`image without alt text: ${tag.slice(0, 80)}`);
  for (const tag of ['picture', 'a', 'p', 'details']) if ((readme.match(new RegExp(`<${tag}\\b`, 'g')) ?? []).length !== (readme.match(new RegExp(`</${tag}>`, 'g')) ?? []).length) problems.push(`unbalanced ${tag} tags in README.md`);
  return problems;
}
