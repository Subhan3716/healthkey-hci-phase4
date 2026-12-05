# HealthKey — CS3014 HCI Phase 4

Patient-controlled medical-record sharing prototype for three Phase 3 tasks:

**Live app:** https://subhan3716.github.io/healthkey-hci-phase4/

**Figma design:** https://www.figma.com/design/VhzB8pvRgiXaf3kgL396kX/CS3014-Phase-4---HealthKey-High-Fidelity-Prototype?node-id=1-152

**Figma prototype:** https://www.figma.com/proto/VhzB8pvRgiXaf3kgL396kX/CS3014-Phase-4---HealthKey-High-Fidelity-Prototype?node-id=1-152

- T1: select records, review scope and expiry, and create a temporary code.
- T2: enter the code, read a selected-only summary, and open a report preview.
- T3: confirm a dependent and prepare a share with explicit patient approval.

## Run locally

No build step or account is required. From this repository folder, run:

```bash
python -m http.server 8765
```

Open `http://localhost:8765/`. On Windows, `py -m http.server 8765` also works.

To verify dependent-record isolation, approval, doctor scope and revocation, run `node tests/profile_isolation.test.js` from this folder.

For screenshots of empty, loading, error and offline states, open `http://localhost:8765/?demo=1` and use the *Demo scenarios* controls. The normal task flows are available without this query parameter.

## Demo route

1. On Home, tap any medical card to add, edit or delete a sample allergy, medicine, condition or report. Changes remain in this browser. You can attach a sample PDF, PNG or JPEG under 800 KB to a report.
2. Select **Start New Share**. Choose records and continue.
3. On **Review Before Sharing**, confirm recipient, duration and patient approval. Approval starts unchecked.
4. Create the code. The QR represents the same code. In this front-end demonstration, scanning displays the code; enter it in the doctor view on the same browser/device.
5. Use **Doctor access demo** on Home, enter the code, and open the selected-only summary. Each selected report has its own original-report view and may open an attached sample document.
6. Open **Profile**, select the dependent, then **Prepare share** to test caregiver approval.
7. Open **Active Shares** to revoke access. Entering a revoked code shows the recovery screen.

## Technology and data

- Front end: semantic HTML, CSS, JavaScript.
- Storage: browser `localStorage`; there is no server or real cross-device exchange. Clearing browser storage removes edits and shares. Attachments are limited to 800 KB because they also live in browser storage.
- Data: synthetic academic demonstration records only. Ayesha and Rashid have separate sample histories; Rashid's unrecorded allergy status is labelled as unknown. Do not enter real patient information.
- All 14 Phase 3 screen IDs are retained; navigation and core flows are implemented.
- No passwords, API keys or credentials are included.

The QR is generated using [`qrcode-generator`](https://github.com/kazuhikoarase/qrcode-generator), Copyright © Kazuhiko Arase, MIT license. The interface uses [Inter](https://fonts.google.com/specimen/Inter) with a system-font fallback.

## Feature status

| Feature | Status |
| --- | --- |
| Three core task flows, back navigation, record selection, approval and code generation | Working in one browser |
| Code expiry, invalid-code and revoke checks | Working in local demo storage |
| Add, edit and delete local sample records; optional small report attachment; individual report selection | Working in one browser |
| Doctor summary reflects only the approved records at the time a code was created | Working in one browser |
| Seeded sample report documents | Eight synthetic PDFs in `assets/demo_reports/` |
| Empty/loading/error/offline scenario views | Demonstrable via `?demo=1` |
| Cross-device code exchange, server-stored medical files, account authentication | Not built; requires a back end |
| Urdu language selection | Partial preview on Accessibility screen; full translation not built |

## Group

- M Subhan Ahmad (24F-0633): group leader, integration and report review.
- Fatima Mobasher (24F-3018): clinical-content review and design critique coordination.
- Wania Khurram (24F-0751): caregiver and accessibility review and user-check coordination.

The final report records verified Phase 4 contributions after the group reviews the implementation.

The Figma Play prototype is a screen-to-screen design demonstration. Record typing and local storage are part of the coded app linked above.
