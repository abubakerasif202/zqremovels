# Phase 13G suburb review (2026-12-18)

Data: Search Console page-to-query, 90 days to 2026-12-16; live metadata and word counts from a local build of `origin/main` plus this branch.

## Query relevance (Hyde Park, Malvern, Medindie, Toorak Gardens)

2,293 impressions, 0 clicks across the four pages. Every top query is a suburb name plus a removalist term ("hyde park removalists", "local removalists malvern", "medindie removalist", "toorak gardens removalist"). Intent is correct and local. Cross-state ambiguity for Malvern is not visible in the query text: the page's queries are plain suburb queries and the property's country share is 97.8% Australia, so no content change was made for it. The Malvern page already states "Adelaide, SA 5061" in its title and description.

Typical positions: Hyde Park 8.9-11.8, Medindie 8.8-12.0, Toorak Gardens 7.1-8.4, Malvern 6.4-54 depending on query (the generic "malvern removalists" sits at 20.6-24.8).

Zero clicks at positions 7-12 is not evidence of weak content: at those volumes (tens of impressions per query) one or two expected clicks per page are inside normal variance.

## Page state

| Page | Words | Notes |
|---|---:|---|
| Unley Park | 1,605 | Title and description carry the price and policy; owner of its queries (position about 9.5). |
| Medindie | 1,989 | Description was 117 characters (validator warning). Extended to use snippet space. |
| Toorak Gardens | 1,898 | Description was 118 characters. Extended. |
| Hyde Park | 2,077 | Adequate. |
| Malvern | 2,031 | Adequate; explicit SA 5061. |
| Salisbury | 2,382 | Covers office and shop moves and links to the office page three times; no change. |
| Marion, West Lakes, Norwood, Mawson Lakes, Kensington Gardens | 2,020-2,387 | All substantial and Adelaide-specific. |

## Changes made

- Medindie and Toorak Gardens meta descriptions now say parking and access are planned first (tested in `tests/phase13-suburb-meta.test.mjs`). Titles were not changed, in line with the rule not to rewrite recent titles without evidence.
- The validator's metadata warnings fell from 3 to 1.

## Not changed, with reason

- Salisbury, Marion and West Lakes titles ("<Suburb> Removalists | ZQ Removals"): no evidence that title wording is the constraint. Salisbury sits at position 19, where snippet changes do not move clicks.
- No new suburb pages were added.

## Measurement

Recheck the same queries at 7, 14 and 28 days. A page-one move for Salisbury and Malvern generic queries is the signal that matters, not clicks on pages already at 7-12.
