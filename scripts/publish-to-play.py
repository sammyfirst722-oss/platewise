import glob
import os
import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

from google.oauth2 import service_account
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

KEY_FILE = r"C:\Users\sammy\prompt-builder\play-service-account.json"
PACKAGE_NAME = "app.vercel.platewise_sammy.twa"
SCOPES = ["https://www.googleapis.com/auth/androidpublisher"]

TWA_DIR = r"C:\Users\sammy\platewise-twa"
AAB_PATH = os.path.join(TWA_DIR, "app", "build", "outputs", "bundle", "release", "app-release.aab")
ICON_PATH = os.path.join(TWA_DIR, "store_icon.png")
FEATURE_PATH = os.path.join(TWA_DIR, "feature_graphic.png")
SCREENSHOTS_GLOB = os.path.join(TWA_DIR, "screenshots", "*.png")

TITLE = "Platewise — Food & Meal Log"
SHORT_DESCRIPTION = "Snap meal photos, log portions from USDA data, and track daily nutrition."
FULL_DESCRIPTION = """Platewise makes daily meal logging fast, private, and grounded in real nutrition data.

Key features:
• Photo meal scanner: Snap or choose a meal photo to detect foods automatically, review portions, and add them to Today's log.
• Offline USDA FoodData Central catalog: Search whole foods, meals, and everyday items with accurate calorie, protein, carbs, and fat breakdowns by gram or household portion.
• Quick portion presets & recent foods: Log repeat meals in one tap with saved serving sizes and calorie estimates.
• Weekly trends & daily goals: View 7-day calorie and macro targets on a clean, accessible layout with zero clutter.
• Privacy-first by design: No accounts, no sign-ups, and no ad tracking. Your food log stays on your device, and you can export or erase all saved data anytime.

Privacy Policy: https://platewise-sammy.vercel.app/privacy
Support: support@lowkeyaitech.com"""


def main():
    for required in (KEY_FILE, AAB_PATH, ICON_PATH, FEATURE_PATH):
        if not os.path.exists(required):
            raise FileNotFoundError(f"Missing required artifact: {required}")

    screenshots = sorted(glob.glob(SCREENSHOTS_GLOB))
    if len(screenshots) < 2:
        raise FileNotFoundError(f"Expected at least 2 screenshots in {SCREENSHOTS_GLOB}, found {len(screenshots)}")

    creds = service_account.Credentials.from_service_account_file(KEY_FILE, scopes=SCOPES)
    service = build("androidpublisher", "v3", credentials=creds)

    edit = service.edits().insert(packageName=PACKAGE_NAME, body={}).execute()
    edit_id = edit["id"]
    print(f"Opened edit {edit_id} for {PACKAGE_NAME}")

    bundle_resp = (
        service.edits()
        .bundles()
        .upload(
            packageName=PACKAGE_NAME,
            editId=edit_id,
            media_body=MediaFileUpload(AAB_PATH, mimetype="application/octet-stream", resumable=True),
        )
        .execute()
    )
    version_code = bundle_resp["versionCode"]
    print(f"Uploaded AAB versionCode={version_code}")

    service.edits().listings().update(
        packageName=PACKAGE_NAME,
        editId=edit_id,
        language="en-US",
        body={
            "language": "en-US",
            "title": TITLE,
            "shortDescription": SHORT_DESCRIPTION,
            "fullDescription": FULL_DESCRIPTION,
        },
    ).execute()
    print("Updated en-US store listing")

    service.edits().images().upload(
        packageName=PACKAGE_NAME,
        editId=edit_id,
        language="en-US",
        imageType="icon",
        media_body=MediaFileUpload(ICON_PATH, mimetype="image/png"),
    ).execute()

    service.edits().images().upload(
        packageName=PACKAGE_NAME,
        editId=edit_id,
        language="en-US",
        imageType="featureGraphic",
        media_body=MediaFileUpload(FEATURE_PATH, mimetype="image/png"),
    ).execute()

    service.edits().images().deleteall(
        packageName=PACKAGE_NAME, editId=edit_id, language="en-US", imageType="phoneScreenshots"
    ).execute()
    for shot in screenshots[:8]:
        service.edits().images().upload(
            packageName=PACKAGE_NAME,
            editId=edit_id,
            language="en-US",
            imageType="phoneScreenshots",
            media_body=MediaFileUpload(shot, mimetype="image/png"),
        ).execute()
        print(f"Uploaded screenshot {os.path.basename(shot)}")

    track_body = {
        "track": "production",
        "releases": [
            {
                "name": f"1.0.0 ({version_code})",
                "versionCodes": [str(version_code)],
                "status": "draft",
                "releaseNotes": [
                    {
                        "language": "en-US",
                        "text": "Initial release of Platewise: meal photo scanning, offline USDA nutrition lookup, and private on-device food tracking.",
                    }
                ],
            }
        ],
    }
    service.edits().tracks().update(
        packageName=PACKAGE_NAME, editId=edit_id, track="production", body=track_body
    ).execute()
    print(f"Updated production track (draft) with versionCode={version_code}")

    service.edits().commit(packageName=PACKAGE_NAME, editId=edit_id).execute()
    print("Committed Play Console edit cleanly.")


if __name__ == "__main__":
    main()
