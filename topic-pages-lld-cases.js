// Six LLD machine-coding pages added in Dec 2026 (gaps audit). Code and expected output are generated from
// notes/java-examples by content-src/gen-sql-code.mjs into topic-pages-lld-code.js.
import { lldCode } from './topic-pages-lld-code.js';
import { lldCasesA } from './topic-pages-lld-cases-a.js';
import { lldCasesB } from './topic-pages-lld-cases-b.js';
import { lldCasesC } from './topic-pages-lld-cases-c.js';

export const topicPagesLldCases = Object.fromEntries(
  Object.entries({ ...lldCasesA, ...lldCasesB, ...lldCasesC }).map(([id, page]) => [id, { ...page, code: lldCode[id] }])
);
