Build an AI photo calorie and macro scanner app in C:\Users\sammy\calorie-scanner. I'm away all night.

First read and follow C:\Users\sammy\.codex\skills\human-centered-ui\SKILL.md (my "Human to ai workflow"). Apply it while designing and building, and run its full checklist before calling anything done. Follow my AGENTS.md rules too.

This is a flagship app. The bar is the top calorie scanner apps on Google Play. It must not look or work like a solo dev made it. Quality matters more than time. No shortcuts, placeholders or fake results.

SAVE TOKENS WITHOUT LOSING QUALITY
Use free workers for low-risk bulk work (see C:\Users\sammy\workers\WORKERS.md). Check everything they give you. Use your strongest model only for the design plan, hard bugs and the final review. If saving tokens would lower quality, choose quality.

STEPS
1. Study at least 5 top competitors: store pages and good and bad reviews. Write RESEARCH.md. Borrow ideas, never copy.
2. Write a short plan. Build a mobile-first Next.js web app that can later be wrapped for Android.
3. Core flow: take or pick a photo, see foods, portions, calories, protein, carbs and fat, edit anything that is wrong, save to a daily log. Add goals, history, manual food search, and delete my data.
4. Use a free vision model that you have verified works. Keys stay on the server, never in the app, logs or git. Stay inside free limits.
5. Be honest: show results as estimates, show uncertainty, never invent a number when the photo is unclear, and make no medical or weight-loss promises. Take nutrition values from a real public food database and cite it.
6. Test accuracy on at least 30 food photos with known values and free-to-use licenses. Report the real error, including the bad cases.
7. Handle no camera, no internet, blurry photo, non-food, and API failure.

DONE MEANS
Tests, type check, lint and production build pass; the full flow works in a real browser at phone size; no secrets in git. Score looks, speed, ease and accuracy from 0 to 100 against the best competitor with proof. Improve anything under 90. If you can't reach 90, say why and stop looping.

RULES
Work only in this folder. Commit each tested step. Keep OVERNIGHT_LOG.md. Don't ask questions; log anything needing my yes. Don't publish, upload, push, deploy, delete, sign up for anything or spend money. End with a short plain report and what you couldn't test.
