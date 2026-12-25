// Joins everything into one file that opens without internet: dist/case-desk-demo.html
import fs from 'node:fs'; const R = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), F = f => fs.readFileSync(new URL('vendor/' + f, import.meta.url)).toString('base64');
const js = ['engine', 'seed', 'app'].map(n => { const s = R(`src/${n}.js`).replace(/^import [^;]*;\n/gm, '').replace(/^export (?=const|function|class)/gm, ''); return n === 'app' ? s : `const ${n.toUpperCase()} = (() => {\n${n === 'seed' ? names(R('src/seed.js'), 'ENGINE') : ''}${s}\nreturn { ${exportsOf(R(`src/${n}.js`)).join(', ')} };\n})();` });
function exportsOf(s) { return [...s.matchAll(/^export (?:const|function|class) (\w+)(.*)$/gm)].flatMap(m => m[1] === 'MIN' ? ['MIN', 'H', 'DAY'] : [m[1]]) }
function names(s, from) { return `const { ${/^import \{([^}]*)\}/m.exec(s)[1].replace(/ as /g, ': ')} } = ${from};\n` }
const app = R('src/app.js'), imp = [...app.matchAll(/^import \{([^}]*)\} from '\.\/(\w+)\.js'/gm)].map(m => `const { ${m[1].replace(/ as /g, ': ')} } = ${m[2].toUpperCase()};`).join('\n');
const code = `{\n${js[0]}\n${js[1]}\n${imp}\n${js[2]}\n}`, safe = s => s.replace(/<\/script/gi, '<\\/script');
const font = (n, f) => `@font-face{font-family:"${n}";src:url(data:font/woff2;base64,${F(f)}) format("woff2");font-weight:100 900;font-display:swap}`;
let h = R('src/index.html'); for (const [k, v] of [['/*STYLE*/', font('Inter Variable', 'inter-latin-wght-normal.woff2') + font('Space Grotesk Variable', 'space-grotesk-latin-wght-normal.woff2') + R('src/style.css')], ['/*JSPDF*/', safe(R('vendor/jspdf.umd.min.js'))], ['/*FILES*/', R('src/files.json')], ['/*APP*/', safe(code)]]) h = h.replace(k, () => v);
fs.mkdirSync(new URL('dist/', import.meta.url), { recursive: true }); fs.writeFileSync(new URL('dist/case-desk-demo.html', import.meta.url), h); console.log('dist/case-desk-demo.html', Math.round(h.length / 1024) + ' KB');
