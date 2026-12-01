// Small builders for the Dec 2026 LLD machine-coding pages (same shape as topic-pages-lld-machines.js).
export const sec = (id, title, ...paragraphs) => ({ id, title, paragraphs });
export const q = (level, question, short, senior, red, ...followups) => ({ level, q: question, short, senior, followups: followups.map(([fq, a]) => ({ q: fq, a })), red });
export const box = (name, fields, methods) => ({ name, fields, methods });
export const trade = (choice, use, avoid, alternative) => ({ choice, use, avoid, alternative });
export const doc = (title, url) => ({ title, url });
