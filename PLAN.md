# Platewise build plan

1. Bundle a reproducible USDA FoodData Central catalog. Let a local vision model suggest foods and approximate portions. Calculate nutrition from the catalog and leave unresolved foods or portions open for review.
2. Build Today, Scan, History, and Goals in a mobile-first Next.js app. Support photo capture, file choice, manual search, editable values, confirmed saves, recovery, and deletion of this browser's data.
3. Record predictions on 32 licensed, weighed Nutrition5k test plates. Keep development samples separate. Report abstentions, accepted estimates, missing ingredients, and full meal errors.
4. Run production Chrome at phone size, measure speed, check keyboard and accessible states, and assess the four comparison dimensions with evidence limits.

Platewise stores meals and goals in the current browser. The Next server and photo model run on the same machine. There are no hosted dependencies, accounts, or keys for this build.
