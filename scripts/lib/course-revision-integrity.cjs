const crypto = require('crypto');

// Deliberately includes only learner-visible/scoring-relevant course content.
// Build timestamps and formatting changes must not require a revision bump.
function contentDigest(course) {
  const payload = {
    sources: course.sources,
    concepts: course.concepts,
    relationships: course.relationships,
    activities: course.activities,
    coverage: course.coverage
  };
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

function assertRevisionIntegrity(previousRecord, revision, digest) {
  if (!previousRecord) return;
  // A locally generated release candidate is mutable until it is marked
  // published in source control. Once published, same-revision content is
  // immutable; this prevents a silent curriculum change from being shipped.
  if (previousRecord.releaseCommitted === false) return;
  if (previousRecord.revision === revision && previousRecord.contentDigest !== digest) {
    throw new Error(`Course content changed while revision remained ${revision}. Increment the curriculum revision before release.`);
  }
}

module.exports = { contentDigest, assertRevisionIntegrity };
