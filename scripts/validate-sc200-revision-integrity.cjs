const fs = require('fs');
const path = require('path');
const { contentDigest, assertRevisionIntegrity } = require('./lib/course-revision-integrity.cjs');
const root = path.resolve(__dirname, '..');
const course = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'packages', 'sc200-2027-mobile-course.v0.1.0.json'), 'utf8'));
const record = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'packages', 'sc200-2027-mobile-course.integrity.json'), 'utf8'));
const digest = contentDigest(course);
assertRevisionIntegrity({ ...record, releaseCommitted: true }, course.revision, digest);
if (record.revision !== course.revision || record.contentDigest !== digest) throw new Error('Published course integrity record does not match the package.');
const altered = structuredClone(course);
altered.concepts[0].statement += ' Materially changed.';
let rejected = false;
try { assertRevisionIntegrity({ ...record, releaseCommitted: true }, course.revision, contentDigest(altered)); } catch { rejected = true; }
if (!rejected) throw new Error('Regression failure: modified curriculum content was accepted under an unchanged revision.');
assertRevisionIntegrity({ ...record, releaseCommitted: true }, '0.7.1', contentDigest(altered));
console.log(`Validated revision integrity for ${course.revision}.`);
