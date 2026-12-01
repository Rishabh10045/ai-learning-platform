// Java + Spring Boot topic pages. Each id is an existing Index row; days and coming flags stay as they were.
import { javaPagesA } from './topic-pages-java-a.js';
import { javaPagesB } from './topic-pages-java-b.js';
import { javaPagesC } from './topic-pages-java-c.js';
import { javaPagesD } from './topic-pages-java-d.js';
import { javaPagesE } from './topic-pages-java-e.js';
import { javaPagesF } from './topic-pages-java-f.js';
import { javaPagesG } from './topic-pages-java-g.js';
import { javaPagesH } from './topic-pages-java-h.js';
import { depthSections } from './topic-pages-depth.js';

const allJava = { ...javaPagesA, ...javaPagesB, ...javaPagesC, ...javaPagesD, ...javaPagesE, ...javaPagesF, ...javaPagesG, ...javaPagesH };
export const topicPagesJava = Object.fromEntries(Object.entries(allJava).map(([id, page]) => [id, depthSections[id] ? { ...page, sections: [...page.sections, ...depthSections[id]] } : page]));
