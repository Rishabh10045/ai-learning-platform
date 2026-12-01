// Regenerates topic-pages-con-code.js from every notes/java-examples/Con*.java file and its real JDK 21 output.
// Keys are class names (topic-pages-con.js maps page ids to classes). Run: JAVA=<jdk21>/bin/java node content-src/gen-con-code.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const java = process.env.JAVA || 'java';
const out = {};
for (const f of readdirSync('notes/java-examples').filter(f => /^Con[A-Z]\w*\.java$/u.test(f)).sort()) {
  const file = 'notes/java-examples/' + f;
  out[f.slice(0, -5)] = { file, run: 'java ' + file, text: readFileSync(file, 'utf8'), expected: execFileSync(java, [file], { encoding: 'utf8', timeout: 60000 }) };
}
writeFileSync('topic-pages-con-code.js', '// Keep the displayed source and expected output in sync with the Java 21 examples.\nexport const conCode = ' + JSON.stringify(out, null, 2) + ';\n');
console.log(Object.keys(out).join(' '));
