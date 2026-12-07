# Overnight log

## December 7, 2026

- Read the build brief and UI checklist. Started a local feature branch with no configured Git remote.
- Reviewed five Play Store competitors, positive and negative review evidence, and primary sources for USDA FoodData Central and Nutrition5k.
- Chose a local Ollama model and a bundled USDA catalog to keep photos and searches off external services.
- Ran the free local image worker. All four shipped image assets were under its 300 KB threshold. The fleet's cloud workers were left out of project work because of the no-upload rule.
- Bundled 13,224 sourced USDA records. The local 2B model completed the 32-dish baseline. Only 4 dishes had a full calorie estimate within 20% of the reference. A 4B pass with smaller inputs and clearer portion instructions is running against the same dishes.
- Verified nine unit tests and a production build. The first Chrome pass found layout, search ranking, and rapid-tap issues. The fixes are in the local branch for retest.
- Completed the second 32-photo run. The 4B scanner produced 28 complete results and 5 were within 20% of the reference calorie value. Median analysis was 30.45 seconds. Selected 4B for review coverage and kept it as a local evaluation build.
- Verified a real model scan with USDA source links, portion correction, and a saved meal in Chrome. Also verified non-food recovery and local offline search. Physical Android and first-use participant checks remain open.
- Final check passed the build, lint, type check, 10 unit tests, and 8 production Chrome tests. Open benchmark gaps are speed and photo accuracy. Kept the app on loopback for local review.
