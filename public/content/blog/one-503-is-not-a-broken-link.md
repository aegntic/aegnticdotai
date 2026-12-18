---
title: "One 503 is not a broken link"
description: "Cognitive OS lowered its link-check concurrency without turning off the CI gate."
pubDate: "2026-12-18"
tags: ["engineering"]
---

The Cognitive OS link-check workflow logged an intermittent GitHub `503` on its first run, according to the workflow comment. A `503` tells you the server could not answer that request. It does not tell you the page is gone.

[The change](https://github.com/aegntic/cognitive-os/commit/9c1a63b62b1715acf3e1decfdece0dd201199d49) cut the maximum concurrency from 16 to 4 and explicitly allows up to five retries for transient failures, starting with a three-second wait. It kept the same Markdown paths and left `fail: true` in place. The check still has to pass.

If this happens in your CI, capture the failing URLs and status codes before changing the job. Try the same inputs with fewer simultaneous requests. If a URL keeps failing, check that URL directly instead of treating another retry as a fix.

**Verified:** the workflow diff. **Not measured:** failure rates before and after. The change makes the check less aggressive; the diff alone does not prove it made the job more reliable.
