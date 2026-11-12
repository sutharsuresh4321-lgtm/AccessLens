import io
import html
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from typing import Dict, Any, List

def safe_xml(text: str) -> str:
    """Escapes XML entities so reportlab Paragraph won't parse raw HTML tags as xml/img markup."""
    if not text:
        return ""
    return html.escape(str(text))

def build_pdf_report(scan_data: Dict[str, Any], issues: List[Dict[str, Any]], ai_suggestions: List[Dict[str, Any]]) -> bytes:
    """
    Renders an accessible, structured, professional PDF audit report using ReportLab.
    Includes explicit WCAG disclaimer and limitation disclosures.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        "DocTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#1e293b")
    )
    
    subtitle_style = ParagraphStyle(
        "DocSubtitle",
        parent=styles["Normal"],
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#64748b")
    )

    h2_style = ParagraphStyle(
        "Heading2Custom",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=13,
        leading=16,
        textColor=colors.HexColor("#0f172a"),
        spaceBefore=12,
        spaceAfter=6
    )

    body_style = ParagraphStyle(
        "BodyCustom",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=12,
        textColor=colors.HexColor("#334155")
    )

    code_style = ParagraphStyle(
        "CodeSnippet",
        parent=styles["Normal"],
        fontName="Courier",
        fontSize=8,
        leading=10,
        textColor=colors.HexColor("#0f172a")
    )

    disclaimer_style = ParagraphStyle(
        "Disclaimer",
        parent=styles["Normal"],
        fontName="Helvetica-Oblique",
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#b45309")
    )

    elements = []

    # Title & Header
    elements.append(Paragraph("AccessLens — Web Accessibility Audit Report", title_style))
    safe_url = safe_xml(scan_data.get('submitted_url', ''))
    safe_time = safe_xml(scan_data.get('finished_at', 'In Progress'))
    elements.append(Paragraph(f"URL: {safe_url} | Generated at (UTC): {safe_time}", subtitle_style))
    elements.append(Spacer(1, 10))

    # Mandatory Legal / Evaluation Disclaimer
    disclaimer_text = (
        "<b>IMPORTANT NOTICE &amp; CONFORMANCE LIMITATIONS:</b> Automated testing covers only a subset of WCAG criteria "
        "(such as detectable color contrast, missing alternative text, and form labels). Automated tools cannot conclusively determine "
        "whether text alternatives are meaningful, whether content is cognitively clear, or if navigation order is logical. "
        "This report does NOT constitute official certification of WCAG conformance. Human manual evaluation with assistive technologies remains mandatory."
    )
    disclaimer_box = Table(
        [[Paragraph(disclaimer_text, disclaimer_style)]],
        colWidths=[540]
    )
    disclaimer_box.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#fffbeb")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#fde68a")),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))
    elements.append(disclaimer_box)
    elements.append(Spacer(1, 12))

    # Executive Metrics Table
    summary = scan_data.get("summary", {})
    metrics_data = [
        ["Total Issues", "Critical", "Serious", "Moderate", "Minor", "Manual Review Flags"],
        [
            str(summary.get("total_issues", 0)),
            str(summary.get("critical", 0)),
            str(summary.get("serious", 0)),
            str(summary.get("moderate", 0)),
            str(summary.get("minor", 0)),
            str(summary.get("manual_review_items", 0)),
        ]
    ]
    metrics_table = Table(metrics_data, colWidths=[90, 90, 90, 90, 90, 90])
    metrics_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#f1f5f9")),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.HexColor("#0f172a")),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
    ]))
    elements.append(metrics_table)
    elements.append(Spacer(1, 14))

    # Findings Section
    elements.append(Paragraph(f"Detected Findings ({len(issues)})", h2_style))
    elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#e2e8f0"), spaceAfter=10))

    if not issues:
        elements.append(Paragraph("No automated accessibility violations detected by the configured ruleset in this scan.", body_style))
    else:
        for idx, item in enumerate(issues[:35], 1): # bound output size
            impact_val = safe_xml(item.get('impact', 'unknown').upper())
            impact_color = {
                "critical": "#dc2626",
                "serious": "#ea580c",
                "moderate": "#d97706",
                "minor": "#2563eb"
            }.get(item.get("impact", "").lower(), "#475569")

            rule_id_esc = safe_xml(item.get('rule_id'))
            desc_esc = safe_xml(item.get('description'))
            impact_badge = f"<font color='{impact_color}'><b>[{impact_val}]</b></font>"
            header_p = Paragraph(f"<b>#{idx} {rule_id_esc}</b> — {impact_badge} {desc_esc}", body_style)
            
            wcag_tags = safe_xml(", ".join(item.get("wcag_tags", [])) or "None listed")
            wcag_p = Paragraph(f"<b>WCAG Criteria:</b> {wcag_tags}", body_style)

            selector_esc = safe_xml(item.get('selector', ''))
            selector_p = Paragraph(f"<b>Selector:</b> {selector_esc}", code_style)
            
            snippet_esc = safe_xml(item.get("html_snippet", "")[:180])
            snippet_p = Paragraph(f"<b>HTML:</b> <code>{snippet_esc}</code>", code_style)

            issue_flow = [header_p, wcag_p, selector_p, snippet_p]

            # If there's an AI suggestion for this issue
            matching_ai = next((s for s in ai_suggestions if s.get("issue_id") == item.get("id")), None)
            if matching_ai:
                ai_header = Paragraph("<b>AI Remediation Advisory (Human review required; never auto-executed):</b>", disclaimer_style)
                expl_esc = safe_xml(matching_ai.get('explanation', ''))
                act_esc = safe_xml(matching_ai.get('suggested_action', ''))
                ai_expl = Paragraph(f"• <i>Explanation:</i> {expl_esc}", body_style)
                ai_act = Paragraph(f"• <i>Suggested Action:</i> {act_esc}", body_style)
                issue_flow.extend([ai_header, ai_expl, ai_act])

            issue_flow.append(Spacer(1, 6))
            issue_flow.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#f1f5f9"), spaceAfter=6))
            elements.append(KeepTogether(issue_flow))

    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()
