# Platewise verification

## Flagship comparison

SnapCalorie is the closest comparison for photo capture, portion correction, and USDA-based logging. Its screenshots show a photo-led capture, a compact macro overlay, and a visual diary. Platewise uses a larger text-led review, source links, and a separate save action. The Play Store gives access to screenshots and reviews. Timed use with the same meals would require an eligible Android install and sending photos to the competing service. [SnapCalorie on Google Play](https://play.google.com/store/apps/details?gl=US&hl=en_US&id=com.snapcalorie.alpha002) · [Five-app research](RESEARCH.md)

| Dimension | Platewise / 100 | Evidence |
| --- | ---: | --- |
| Looks | 92 | Visual review allocated 25 points each to hierarchy, type, color, and composition. Platewise earned 23, 23, 24 and 22. SnapCalorie's public phone visuals earned 91 using the same visual rubric. The scores reflect an expert screen review. |
| Speed | 16.4 | The score uses a five-second photo response target and a 30.45-second median. Score = 100 × min(1, target ÷ median). P95 was 54.30 seconds. SnapCalorie advertises results in seconds. Comparable independent app timing was unavailable. |
| Ease | 91 | Scripted review assigned up to 20 points each for navigation, correction, recovery, saved state and accessible operation. Scores were 19, 19, 18, 19 and 16. The tests exercise choosing or taking a photo, correcting it, saving, manual fallback and deleting the log. A first-use human comparison remains open. |
| Accuracy | 15.6 | Five of 32 photos had a complete calorie estimate within ±20%. Mean absolute error was 162.12 kcal among the 28 complete estimates. Current SnapCalorie app predictions were unavailable. The published Nutrition5k research provides context in the benchmark. |

The 4B scanner increased complete results from 11 to 28 and raised the all-photo accuracy score from 12.5 to 15.6. The smaller 448 px input and revised instructions lowered p95 from 61.96 to 54.30 seconds. The median stayed around 30 seconds on this CPU. Faster image handling and a larger local model did not solve the missing portion information or deliver five-second scanning. The scan stays in the local evaluation build with a required review step. [Accuracy data and bad cases](BENCHMARK.md)

## Test evidence

The production build ran on Windows with Node.js 22.11.0, Next.js 16.5.0, Ollama 0.40.21 and installed Chrome 158.0.8127.108. Browser tests used Pixel 7 emulation and an isolated profile. The machine has 16 GB RAM and ran the vision model on CPU. The real photo test used Nutrition5k dish 1563220987, with the source and weighed reference in the benchmark fixtures.

The production build, lint, type check, 10 unit tests, and all 8 Chrome tests passed. The real scan test changed the food name, portion, calories, protein, carbs and fat before confirming the saved meal. It finished in 9.1 seconds on one warm photo after the batch benchmark ended. Five fresh Chrome contexts at 393 × 851 CSS px had a median first contentful paint of 132 ms and a median Today-ready time of 397 ms. The first context took 708 ms and 1,064 ms, respectively.

Library and API tests cover nutrition math, missing data, label overrides, catalog provenance, date boundaries, blurred photos, payload limits, and local origin handling. Browser cases cover a local vision result with USDA links, correction and saving, non-food, simulated camera capture and camera unavailability, cancellation, an API error, simulated connection loss with offline reload and search, history, goals, and confirmed deletion. [Test source](tests/browser/journal.spec.ts) · [UI checklist](UI_CHECKLIST.md)

The physical Android camera and native wrapper were outside this run. First-use and trust checks with real participants remain open. The Git history was checked for common credential patterns, tracked key files and tracked environment files.

[Phone dashboard](evidence/today-phone.png) · [Capture and photo choice](evidence/scan-phone.png) · [Real scan review](evidence/scan-review-phone.png) · [History](evidence/history-phone.png) · [Goals and deletion](evidence/goals-phone.png) · [Desktop dashboard](evidence/today-desktop.png)
