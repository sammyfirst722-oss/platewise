"""Build USDA catalog or prepare licensed Nutrition5k fixtures."""
import argparse
import csv
import hashlib
import io
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
LOCAL = ROOT / ".local"
BUCKET = "https://storage.googleapis.com/nutrition5k_dataset/nutrition5k_dataset"
FILES = {
    "sr": "https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip",
    "survey": "https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_survey_food_csv_2024-10-31.zip",
}
NUTRIENTS = {"1008": 0, "1003": 1, "1005": 2, "1004": 3}
SURVEY_NUTRIENTS = {"208": 0, "203": 1, "205": 2, "204": 3}


def download(url, target):
    if not target.exists():
        with urlopen(url, timeout=90) as response:
            content = response.read()
        target.write_bytes(content)
    return target


def get_csv(archive, name):
    member = next(path for path in archive.namelist() if path.split("/")[-1] == name)
    with archive.open(member) as raw:
        yield from csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig"))


def make_catalog():
    records = []
    source_notes = []
    for source, url in FILES.items():
        path = download(url, LOCAL / f"usda-{source}.zip")
        start = len(records)
        with ZipFile(path) as archive:
            nutrients = {}
            columns = SURVEY_NUTRIENTS if source == "survey" else NUTRIENTS
            for row in get_csv(archive, "food_nutrient.csv"):
                index = columns.get(row["nutrient_id"])
                if index is not None and row["amount"]:
                    values = nutrients.setdefault(int(row["fdc_id"]), [None] * 4)
                    if values[index] is None:
                        values[index] = round(float(row["amount"]), 3)
            for row in get_csv(archive, "food.csv"):
                fdc_id = int(row["fdc_id"])
                values = nutrients.get(fdc_id, [])
                if len(values) == 4 and None not in values:
                    records.append([fdc_id, row["description"].strip(), *values, source])
        with path.open("rb") as archive_file:
            checksum = hashlib.file_digest(archive_file, "sha256").hexdigest()
        source_notes.append({
            "source": source,
            "url": url,
            "sha256": checksum,
            "records": len(records) - start,
        })
    (ROOT / "public").mkdir(exist_ok=True)
    (ROOT / "public" / "foods.json").write_text(
        json.dumps(sorted(records), separators=(",", ":"), ensure_ascii=False), encoding="utf-8"
    )
    (ROOT / "data" / "catalog-sources.json").write_text(json.dumps(source_notes, indent=2) + "\n")
    print(source_notes)


def fixture_rows():
    metadata = {}
    for cafe in (1, 2):
        name = f"dish_metadata_cafe{cafe}.csv"
        path = download(f"{BUCKET}/metadata/{name}", LOCAL / name)
        with path.open(encoding="utf-8", newline="") as file:
            for row in csv.reader(file):
                if len(row) < 13 or not row[0].startswith("dish_"):
                    continue
                dish, kcal, mass, fat, carbs, protein = row[:6]
                first_ingredient = 6 if row[6].startswith("ingr_") else 7
                ingredients = [
                    {"name": row[i + 1], "grams": float(row[i + 2])}
                    for i in range(first_ingredient, len(row) - 6, 7)
                ]
                metadata[dish] = {
                    "id": dish, "kcal": float(kcal), "mass": float(mass),
                    "protein": float(protein), "carbs": float(carbs), "fat": float(fat),
                    "count": len(ingredients), "ingredients": ingredients, "cafe": cafe,
                }
    return metadata


def fixtures(split):
    metadata = fixture_rows()
    name = f"depth_{split}_ids.txt"
    ids = download(f"{BUCKET}/dish_ids/splits/{name}", LOCAL / name).read_text().split()
    groups = [
        lambda row: row["count"] <= 2 and row["kcal"] < 230,
        lambda row: row["count"] <= 2 and row["kcal"] >= 230,
        lambda row: row["count"] >= 3 and row["kcal"] < 350,
        lambda row: row["count"] >= 3 and row["kcal"] >= 350,
    ]
    dst = LOCAL / split
    dst.mkdir(exist_ok=True)
    selected = []
    for group in groups:
        candidates = [metadata[key] for key in set(ids) & metadata.keys()
                      if metadata[key]["kcal"] >= 40 and group(metadata[key])]
        candidates.sort(key=lambda row: hashlib.sha256(f"platewise-v1:{row['id']}".encode()).hexdigest())
        chosen = []
        for row in candidates:
            timestamp = int(row["id"].split("_")[1])
            if all(abs(timestamp - past) >= 180 for past in selected):
                selected.append(timestamp)
                chosen.append(row)
            if len(chosen) == (8 if split == "test" else 2):
                break
        if len(chosen) != (8 if split == "test" else 2):
            raise ValueError("Incomplete fixture stratum")
        yield from chosen


def make_fixtures(split):
    rows = list(fixtures(split))
    def get_image(row):
        url = f"{BUCKET}/imagery/realsense_overhead/{row['id']}/rgb.png"
        row["imageSource"] = url
        download(url, LOCAL / split / f"{row['id']}.png")
    with ThreadPoolExecutor(max_workers=6) as workers:
        list(workers.map(get_image, rows))
    (ROOT / "data" / f"nutrition5k-{split}.json").write_text(json.dumps(rows, indent=2) + "\n")
    print(f"{len(rows)} Nutrition5k {split} photos ready")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("target", choices=["catalog", "train", "test"])
    target = parser.parse_args().target
    LOCAL.mkdir(exist_ok=True)
    make_catalog() if target == "catalog" else make_fixtures(target)
