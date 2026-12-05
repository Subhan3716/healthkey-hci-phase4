"""Generate clearly labelled synthetic PDF attachments for the HealthKey demo."""

from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "demo_reports"
OUT.mkdir(parents=True, exist_ok=True)

REPORTS = [
    ("ayesha_hba1c.pdf", "Ayesha Malik", "HbA1c laboratory report", "12 Oct 2026", "HbA1c", "7.1 %"),
    ("ayesha_lipid.pdf", "Ayesha Malik", "Lipid profile", "08 Sep 2026", "Total cholesterol", "181 mg/dL"),
    ("ayesha_xray.pdf", "Ayesha Malik", "Chest X-ray report", "17 Aug 2026", "Sample finding", "No acute finding recorded"),
    ("ayesha_prescription.pdf", "Ayesha Malik", "Prescription summary", "21 Jul 2026", "Sample medicines", "Metformin, Amlodipine, Atorvastatin"),
    ("rashid_bp.pdf", "Rashid Malik", "Blood pressure log", "11 Oct 2026", "Sample reading", "132/82 mmHg"),
    ("rashid_xray.pdf", "Rashid Malik", "Knee X-ray report", "02 Sep 2026", "Sample finding", "Degenerative changes noted"),
    ("rashid_prescription.pdf", "Rashid Malik", "Prescription summary", "19 Aug 2026", "Sample medicines", "Amlodipine, Paracetamol"),
    ("rashid_visit.pdf", "Rashid Malik", "Clinic visit note", "03 Jul 2026", "Sample note", "Follow-up visit recorded"),
]


for filename, patient, title, date, field, value in REPORTS:
    pdf = canvas.Canvas(str(OUT / filename), pagesize=A4)
    pdf.setTitle(f"HealthKey demo — {title}")
    pdf.setAuthor("HealthKey HCI project")
    pdf.setFillColor(colors.HexColor("#0B5865"))
    pdf.rect(0, A4[1] - 125, A4[0], 125, stroke=0, fill=1)
    pdf.setFillColor(colors.white)
    pdf.setFont("Helvetica-Bold", 23)
    pdf.drawString(48, A4[1] - 72, "HealthKey | Sample document")
    pdf.setFont("Helvetica", 11)
    pdf.drawString(48, A4[1] - 96, "SYNTHETIC DEMO DATA - NOT A CLINICAL REPORT")
    pdf.setFillColor(colors.HexColor("#142C34"))
    pdf.setFont("Helvetica-Bold", 19)
    pdf.drawString(48, A4[1] - 172, title)
    pdf.setFont("Helvetica", 12)
    y = A4[1] - 218
    for label, text in [("Patient", patient), ("Date", date), ("Source", "Academic demonstration"), (field, value)]:
        pdf.setFont("Helvetica-Bold", 11)
        pdf.drawString(48, y, label)
        pdf.setFont("Helvetica", 11)
        pdf.drawString(200, y, text)
        y -= 34
    pdf.setStrokeColor(colors.HexColor("#D7E2E5"))
    pdf.line(48, y - 2, A4[0] - 48, y - 2)
    pdf.setFont("Helvetica", 10)
    pdf.setFillColor(colors.HexColor("#4E6870"))
    pdf.drawString(48, 80, "Created only to test HealthKey's report viewing flow.")
    pdf.drawString(48, 63, "Do not use for diagnosis, treatment or patient care.")
    pdf.save()

print(f"Created {len(REPORTS)} synthetic PDFs in {OUT}")
