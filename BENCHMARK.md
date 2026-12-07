# Photo accuracy benchmark

## Method

The reference is Nutrition5k by Thames et al. (CVPR 2021), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its ingredient weights were measured as dishes were assembled. The authors calculated nutrition from the ingredients and their measured weights. [Dataset and license](https://github.com/google-research-datasets/Nutrition5k) · [Paper and methods](https://openaccess.thecvf.com/content/CVPR2021/papers/Thames_Nutrition5k_Towards_Automatic_Nutritional_Understanding_of_Generic_Food_CVPR_2021_paper.pdf)

The test uses 32 distinct dish IDs from the official overhead depth test split. The scanner received one original RGB image per plate, without depth, ingredient lists, or measured weights. The script selected eight cases from each combination of simpler or mixed dishes and lower or higher calories. The exact cutoffs and deterministic selection are in [data.py](scripts/data.py). It also uses a three-minute separation between sample timestamps to reduce incremental repeats. Individual dishes can still share foods, recipes and capture conditions. Separate official training split photos were used to check the model before the comparison.

The test scored raw suggestions before a person corrected them. A complete result has nutrients for every returned item. It can still miss foods on the plate. A partial result has nutrients for some items. The error for each result with values uses the whole reference dish. Results without values count against coverage and the accuracy score. They have no numeric error assigned.

The calorie accuracy score is the percentage of all 32 photos with a complete estimate within ±20% of the reference calories. The threshold is a product comparison rule. The report also shows error in kcal and grams for each macro. Normalized mean absolute error divides total absolute error by total reference value. Latency is wall time on the local machine, using sequential requests. It includes photo normalization, vision inference, and USDA lookup. Other build and test work ran on the same machine during the batch.

[Fixture IDs, recipe weights, and source photo URLs](data/nutrition5k-test.json) · [Benchmark runner](scripts/benchmark.ts) · [Metrics calculator](scripts/summary.mjs)

## Baseline

The 2B model at 640 px completed all 32 requests. Eleven produced complete estimates, ten partial estimates, and eleven had no numeric estimate. It labeled ten food photos as non-food. Four complete estimates were within ±20% of the weighed calorie reference, or 12.5/100 on the scoring rule above.

| Result group | Calorie MAE | Protein MAE | Carb MAE | Fat MAE |
| --- | ---: | ---: | ---: | ---: |
| Complete, 11 photos | 115.74 kcal | 8.79 g | 7.53 g | 9.70 g |
| Any values, 21 photos | 165.35 kcal | 11.87 g | 15.67 g | 11.85 g |

The baseline median was 30.15 seconds and p95 was 61.96 seconds. A 91 kcal dish was estimated at 676 kcal after the model suggested bacon and 150 g of cheese. A 822 kcal mixed dish had a partial estimate of 272 kcal. [All baseline cases](data/benchmark-results.json)
