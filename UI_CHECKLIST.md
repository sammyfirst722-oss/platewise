# Human-to-AI UI checklist

Scope covers Today, Scan, photo review, food search, food editing, History, Goals, and deletion. Evidence is the installed Chrome browser in Pixel 7 emulation, 320 CSS px reflow, a desktop viewport, component inspection, and the test scenarios in this repository. The browser camera check uses Chromium’s test camera. Real users and a physical Android camera were outside the run.

## Screen review

| Screen | Main action or value | Evidence |
| --- | --- | --- |
| Today | Open scanner. Daily energy and macros are visible together. | Phone and desktop screenshots, target dimensions, manual log workflow |
| Scan and review | Take or choose a photo, then check the foods and grams before saving. | Camera test, real local scan test, review screenshot, recovery cases |
| Search and food editor | Find a familiar food, check the USDA source, and enter grams. | Search result checks, keyboard workflow, draft and undo checks |
| History | Open a logged day. | Week summary and logged day in phone Chrome |
| Goals and data | Save optional targets or confirm deletion. | Goals and data reset in an isolated browser profile |

## App checks

| ID | Evidence and limits |
| --- | --- |
| A1, A2 | Each screen has a purpose and one primary action or value. Visual hierarchy was inspected on phone and desktop. U1 and U2 cover human recognition. |
| A3 | Review shows the photo when available, portion, nutrition, and linked source. Manual entry keeps the food visible while editing. Saved draft fields survive reload. A photo and unsaved form edits are session state. |
| A4, A5 | Labels sit beside the fields. Search has examples. Grams have an explicit unit and numeric range. Required values are validated by the browser and retained in the form. |
| A6 | Buttons show pressed state. Scanning shows the current actual operation and a cancel action. Camera opening and catalog loading have distinct states. A precise pressed-state latency test remains open. |
| A7, A8, A9 | The food photo identifies scanning. Totals, labels and progress bars are paired. Selected navigation uses a border, label and current-page state. Forms, file choice, dialogs and navigation use familiar controls. |
| A10 | Dedicated confirmation shows how many meals will be deleted. Food removal and saving have undo actions. External USDA links identify their destination. |
| A11 | Review labels AI estimates, flags missing matches or portions, and links each automatic nutrient source. A saved correction can supply food, grams, or nutrition from a label. The app uses no numeric confidence score. |
| A12, A13 | Recovery cases present a reason and actionable next step. Camera, blur, connection and API failures preserve the selected photo when one exists. Search, meal log and food terms are used consistently. |
| A14 | Browser check measures visible Today buttons at a minimum of 44 × 44 CSS px. Other primary controls use the same minimum-height style. Inline links use the WCAG spacing exception or a larger hit area. |
| A15 | The palette checks measured 13.78:1 for body type, 6.10:1 for muted type, 5.71:1 or better for macro labels, 3.36:1 for input borders, 3.93:1 for the selected navigation border, and 6.27:1 for focus rings. Browser axe checks cover the tested screens. |
| A16 | Actions have visible labels. The chevrons in the date control use accessible previous and next names and a familiar icon pair. |
| A17 | Keyboard test follows the skip link, searches, opens a food editor, sets grams and saves. The delete confirmation returns focus to the opener on Escape. |
| A18 | The pending scan and saved confirmation have different states. A rapid double tap on Save is exercised in the journal flow. No charges or sends exist. |
| A19 | Browser checks exercise 320 CSS px width and 200% root text size. App errors use alert roles. Screen-reader output on a physical device stays open. |
| A20 | Photo processing starts after the user selects Scan photo. Targets start blank, can be edited, and are optional. No third-party sharing or paid options exist. |
| A21 | Chrome ran with reduced motion. CSS removes the scan spinner animation under that setting. No auto-updating feeds or flashing effects exist. |
| A22 | Today and History have explicit first-use states. Search reports loading, zero matches or catalog failure. Scan errors retain manual search. |
| A23 | Confirmation is reserved for irreversible actions and replacing a draft. Escape and explicit cancel keep the work underneath. |
| A24, A25 | No sign-in or drag actions. |

## Human checks

U1 to U4 require a person. No participant was available to test five-second comprehension, discoverability, consequences, or whether reviewers accept wrong model suggestions. Game checks G1 to G13 and U5 to U8 are outside a food log.

Passed A1–A5, A7–A18, A20–A23 | Failed none in the tested states | Unchecked A6 pressed-state timing, A19 physical screen-reader output, U1–U4 real participants | N/A A24 sign-in, A25 dragging, G1–G13 and U5–U8 games.
