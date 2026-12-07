# Platewise

Platewise is a local-first food log. Take or choose a meal photo, check the foods and portions suggested by AI, and save the meal. You can also search USDA foods, enter nutrition from a label, set daily targets and open past dates.

## Run locally

Use Node.js 22 or later and Ollama. In this directory, run these commands once to install the app and download the free local vision model. No account or API key is required.

    npm ci
    ollama pull qwen3.5:4b
    npm run build
    npm run start

Open [Platewise on this computer](http://127.0.0.1:3000). If the scan says the local scanner is unavailable, open Ollama and run the scan again. The app talks to Ollama on loopback. Its model download is managed by Ollama's existing cache. The web app binds to loopback for local testing. The Android wrapper and HTTPS host are future steps.

The scanner uses [Qwen3.5 4B through Ollama](https://ollama.com/library/qwen3.5:4b). The [model card](https://huggingface.co/Qwen/Qwen3.5-4B) lists Apache 2.0 licensing. Read the [accuracy benchmark](BENCHMARK.md) before relying on photo estimates.

## Data and sources

- Meal photos are processed in memory by the Next.js server and Ollama on the same machine. Photos are kept out of the journal. There is no analytics or remote storage.
- From Goals, choose **Delete my data** and confirm to remove meals, goals, and drafts from the current browser. Static app files and the USDA catalog can be cached for offline use. After your first successful load, you can reopen the cached app and use manual search while the scanner is unreachable.
- A photo estimate uses the suggested food and edible grams. Every automatic nutrient value comes from a [USDA FoodData Central](https://fdc.nal.usda.gov/) record. The source entry is linked in the review. Nutrition overrides are marked as user-entered. Oils, sauces, hidden ingredients, and portion sizes can cause large errors.
- The public-domain USDA catalog contains 13,224 complete records from SR Legacy and FNDDS. The source URLs, hashes, and counts appear in [catalog-sources.json](data/catalog-sources.json). No database API calls are needed.
- Capture artwork is [Sebastian Doll’s salmon bowl photograph](https://unsplash.com/photos/a-close-up-of-a-bowl-of-food-on-a-table-liRzVVBbxnM) under the [Unsplash License](https://unsplash.com/license). Platewise crops and compresses it for the capture panel. It does not supply sample results.
- Benchmark images and labels come from [Thames et al., Nutrition5k, CVPR 2021](https://github.com/google-research-datasets/Nutrition5k) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The benchmark file records each original photo URL. The downloaded photos stay in the ignored project cache.

## Checks and repeatable measurements

    npm test
    npm run typecheck
    npm run lint
    npm run build
    npm run test:browser

Browser tests use the installed Chrome browser with Pixel 7 emulation. Set the process variable PLATEWISE_LIVE to 1 to include the real photo and model test, and PLATEWISE_EVIDENCE to 1 to write screenshots beneath .local/evidence.

Run the data script with the workspace Python interpreter. Its targets are catalog, train, and test. After the test photos are in .local/test, run npm run benchmark. It uses the same request handler as the app and writes fresh results to .local/benchmark-results.json. Downloading the source data and running the benchmark are separate from running Platewise.
