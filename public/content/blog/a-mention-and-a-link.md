---
title: "A mention and a link aren't the same receipt"
description: "Fourteen vendor entries had both visibility signals, but never in the same answer."
pubDate: "2026-12-23"
tags: ["engineering"]
---

If an AI answer names your company on Monday and links to your site on Tuesday, a weekly report can tick both boxes. A reader still hasn't seen your name and link together.

We replayed the [public answer-match CSV](https://aegntic.ai/index/saas/report-2026-12/answer-matches.csv) from our December SaaS study, without making another model call. Across 12,000 rows and 500 vendor-category pairs, we collected the exact answer URLs where each vendor was marked as mentioned and where it was marked as cited. Then we checked whether those lists shared an answer URL.

150 pairs had both signals somewhere in the sweep. Only 136 had both in the same answer. The other 14 would pass an aggregate "mentioned and cited" check even though no answer showed both.

[Insightly is one example](https://aegntic.ai/index/saas/receipts/sweeps/gemini/crm/6-1.json). The CSV marks this answer as a mention without a citation. A [different answer](https://aegntic.ai/index/saas/receipts/sweeps/gemini/crm/3-1.json) has a citation without a mention. Compare [Attio](https://aegntic.ai/index/saas/receipts/sweeps/gemini/crm/1-1.json), where both are marked in the same answer.

If you're building a visibility dashboard, keep the answer ID on each event. Show three separate counts: mentions, citations, and answers with both. Let someone open the exact answer. Even both together doesn't prove the citation supports a claim, that anyone clicked it, or that the model recommended the vendor.

[Read the study and method](https://aegntic.ai/index/saas/report-2026-12#same-answer).
