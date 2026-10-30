"""Reusable Report Builder for FTMS Reports (Oxford Suites Makati).
Generates ReportLab Landscape A4 PDFs, OpenPyXL Workbooks with embedded logo,
and UTF-8 BOM CSVs with standard metadata headers and Manila timezone dates.
"""

import reportlab.rl_config
reportlab.rl_config.pageCompression = 0

import io
import os
from datetime import date, datetime
from zoneinfo import ZoneInfo

from django.utils import timezone
from openpyxl import Workbook
from openpyxl.drawing.image import Image as OpenPyXLImage
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.pdfgen import canvas
from reportlab.platypus import Image as RLImage, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from .report_logo import LOGO_PATH, get_logo_io

REPORT_TIMEZONE_NAME = "Asia/Manila"
REPORT_TIMEZONE = ZoneInfo(REPORT_TIMEZONE_NAME)


def safe_csv_cell(value):
    text = "" if value is None else str(value)
    if text.startswith(("=", "+", "-", "@")):
        return f"'{text}"
    return text


def format_manila_datetime(dt):
    if not dt:
        return "—"
    if isinstance(dt, datetime):
        if timezone.is_aware(dt):
            local_dt = timezone.localtime(dt, REPORT_TIMEZONE)
        else:
            local_dt = dt
        return local_dt.strftime("%b %d, %Y, %I:%M %p")
    return str(dt)


def format_manila_date(d):
    if not d:
        return "—"
    if isinstance(d, (datetime, date)):
        return d.strftime("%b %d, %Y")
    return str(d)


class NumberedCanvas(canvas.Canvas):
    """Two-pass canvas to dynamically compute and print total page count."""

    report_title = "Oxford Suites Makati Report"
    period_str = ""
    generated_at_str = ""
    generated_by = ""

    def __init__(self, *args, **kwargs):
        kwargs["pageCompression"] = 0
        super().__init__(*args, **kwargs)
        self.pageCompression = 0
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, total_pages):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748B"))

        rep_title = getattr(self, "report_title", NumberedCanvas.report_title)
        per_str = getattr(self, "period_str", NumberedCanvas.period_str)
        gen_str_val = getattr(self, "generated_at_str", NumberedCanvas.generated_at_str)
        gen_by_val = getattr(self, "generated_by", NumberedCanvas.generated_by)

        # Running top header for pages after page 1
        if self._pageNumber > 1:
            self.drawString(36, 565, f"Oxford Suites Makati — {rep_title}")
            self.drawRightString(806, 565, per_str)
            self.setStrokeColor(colors.HexColor("#E2E8F0"))
            self.setLineWidth(0.5)
            self.line(36, 558, 806, 558)

        # Running bottom footer for all pages
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.5)
        self.line(36, 32, 806, 32)

        self.drawString(36, 20, "Confidential — For Internal Use Only")
        gen_str = f"Generated: {gen_str_val} (Asia/Manila) | By: {gen_by_val}"
        self.drawCentredString(421, 20, gen_str)
        self.drawRightString(806, 20, f"Page {self._pageNumber} of {total_pages}")
        self.restoreState()


STATUS_COLORS = {
    # Greens
    "approved": "#15803D",
    "completed": "#15803D",
    "accepted": "#15803D",
    "pass": "#15803D",
    "passed": "#15803D",
    "active": "#15803D",
    "online": "#15803D",
    "paired": "#15803D",
    # Blues
    "ready for dispatch": "#1D4ED8",
    "in progress": "#1D4ED8",
    "in_progress": "#1D4ED8",
    "in transit": "#1D4ED8",
    "in_transit": "#1D4ED8",
    "assigned": "#1D4ED8",
    "operational": "#1D4ED8",
    # Ambers / Yellows
    "for approval": "#B45309",
    "pending": "#B45309",
    "needs more details": "#6D28D9",
    "attention": "#B45309",
    "warning": "#B45309",
    "open": "#B45309",
    "scheduled": "#B45309",
    "leave": "#B45309",
    "idle": "#B45309",
    # Reds
    "rejected": "#B91C1C",
    "fail": "#B91C1C",
    "failed": "#B91C1C",
    "sos": "#B91C1C",
    "critical": "#B91C1C",
    "unpaired": "#B91C1C",
    "offline": "#B91C1C",
    "inactive": "#B91C1C",
    "overdue": "#B91C1C",
    # Grays
    "cancelled": "#475569",
    "aborted": "#475569",
    "closed": "#475569",
    "retired": "#475569",
}


def build_generic_pdf(context):
    """Build landscape A4 PDF report with ReportLab."""
    output = io.BytesIO()
    doc = SimpleDocTemplate(
        output,
        pagesize=landscape(A4),
        leftMargin=36,
        rightMargin=36,
        topMargin=42,
        bottomMargin=42,
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "DocTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=15,
        leading=18,
        textColor=colors.HexColor("#8F1D35"),
    )
    subtitle_style = ParagraphStyle(
        "DocSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=11,
        leading=14,
        textColor=colors.HexColor("#1E293B"),
    )
    meta_style = ParagraphStyle(
        "DocMeta",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=7.5,
        leading=10.5,
        textColor=colors.HexColor("#475569"),
    )
    kpi_number_style = ParagraphStyle(
        "KpiNum",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=13,
        leading=15,
        alignment=1,
        textColor=colors.HexColor("#8F1D35"),
    )
    kpi_label_style = ParagraphStyle(
        "KpiLabel",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=6.5,
        leading=8.5,
        alignment=1,
        textColor=colors.HexColor("#64748B"),
    )
    footnote_style = ParagraphStyle(
        "DocFootnote",
        parent=styles["Normal"],
        fontName="Helvetica-Oblique",
        fontSize=7,
        leading=9,
        textColor=colors.HexColor("#64748B"),
    )
    section_h2 = ParagraphStyle(
        "SectionH2",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=9,
        leading=12,
        textColor=colors.HexColor("#1E293B"),
    )
    th_style = ParagraphStyle(
        "THStyle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=7.2,
        leading=9.2,
        textColor=colors.white,
    )
    td_style = ParagraphStyle(
        "TDStyle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=6.8,
        leading=8.3,
        textColor=colors.HexColor("#1E293B"),
    )
    td_code_style = ParagraphStyle(
        "TDCodeStyle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=6.8,
        leading=8.3,
        textColor=colors.HexColor("#8F1D35"),
    )

    story = []

    # 1. Header Block
    try:
        logo_img = RLImage(get_logo_io(), width=95, height=74)
    except Exception:
        logo_img = Paragraph("<b>OXFORD SUITES</b>", title_style)

    report_title = context.get("title", "Report")
    period_str = context.get("period_str", "All Time")
    date_basis = context.get("date_basis", "Event timestamp")
    timezone_name = context.get("timezone", REPORT_TIMEZONE_NAME)
    generated_at_str = context.get("generated_at_str", format_manila_datetime(timezone.now()))
    generated_by = context.get("generated_by", "admin")
    filter_summary = context.get("filter_summary", "None")

    header_text = [
        Paragraph("Oxford Suites Makati", title_style),
        Paragraph(report_title, subtitle_style),
        Spacer(1, 2),
        Paragraph(
            f"<b>Report Period:</b> {period_str} &nbsp;&nbsp;|&nbsp;&nbsp; "
            f"<b>Date Basis:</b> {date_basis} &nbsp;&nbsp;|&nbsp;&nbsp; "
            f"<b>Timezone:</b> {timezone_name}<br/>"
            f"<b>Generated At:</b> {generated_at_str} &nbsp;&nbsp;|&nbsp;&nbsp; "
            f"<b>Generated By:</b> {generated_by}<br/>"
            f"<b>Active Filters:</b> {filter_summary}",
            meta_style,
        ),
    ]

    header_table = Table([[logo_img, header_text]], colWidths=[105, 665])
    header_table.setStyle(
        TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ])
    )
    story.append(header_table)
    story.append(Spacer(1, 6))

    # 2. KPI Summary Cards
    kpis = context.get("kpis", [])
    if kpis:
        col_count = len(kpis)
        card_w = min(154, 770 // col_count)
        kpi_row1 = [Paragraph(str(k["value"]), kpi_number_style) for k in kpis]
        kpi_row2 = [Paragraph(str(k["label"]).upper(), kpi_label_style) for k in kpis]
        kpi_table = Table([kpi_row1, kpi_row2], colWidths=[card_w] * col_count)
        kpi_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#FBF8F4")),
                ("BOX", (0, 0), (-1, -1), 0.75, colors.HexColor("#E6DAD0")),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E6DAD0")),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ])
        )
        story.append(kpi_table)
        story.append(Spacer(1, 3))

    footnote = context.get("footnote")
    if footnote:
        story.append(Paragraph(f"* {footnote}", footnote_style))
        story.append(Spacer(1, 4))
    else:
        story.append(Spacer(1, 3))

    # 3. Distribution Breakdown Tables
    breakdowns = context.get("breakdowns", [])
    if breakdowns:
        bk_tables = []
        bk_count = len(breakdowns)
        sub_width = min(380, 770 // bk_count)
        for bk in breakdowns:
            bk_rows = [
                [
                    Paragraph(f"<b>{bk.get('title', 'Breakdown')}</b>", ParagraphStyle("THSub", parent=th_style, textColor=colors.HexColor("#8F1D35"), fontSize=7)),
                    Paragraph("<b>Count</b>", ParagraphStyle("THSubR", parent=th_style, textColor=colors.HexColor("#8F1D35"), alignment=1, fontSize=7)),
                    Paragraph("<b>Share</b>", ParagraphStyle("THSubR2", parent=th_style, textColor=colors.HexColor("#8F1D35"), alignment=1, fontSize=7)),
                ]
            ]
            for row in bk.get("rows", []):
                bk_rows.append([
                    Paragraph(str(row.get("label", "")), td_style),
                    Paragraph(str(row.get("count", 0)), ParagraphStyle("NumC", parent=td_style, alignment=1)),
                    Paragraph(f"{row.get('share', row.get('pct', 0))}%", ParagraphStyle("NumC2", parent=td_style, alignment=1)),
                ])
            sub_col_w = [int(sub_width * 0.60), int(sub_width * 0.20), int(sub_width * 0.20)]
            tbl = Table(bk_rows, colWidths=sub_col_w)
            tbl.setStyle(
                TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F8FAFC")),
                    ("LINEBELOW", (0, 0), (-1, 0), 1, colors.HexColor("#8F1D35")),
                    ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
                    ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                    ("TOPPADDING", (0, 0), (-1, -1), 2.5),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
                    ("LEFTPADDING", (0, 0), (-1, -1), 4),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 4),
                ])
            )
            bk_tables.append(tbl)

        dist_wrap = Table([bk_tables], colWidths=[sub_width] * bk_count)
        dist_wrap.setStyle(
            TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ])
        )
        story.append(dist_wrap)
        story.append(Spacer(1, 8))

    # 4. Detail Table
    detail_title = context.get("detail_title")
    total_records = context.get("total_records", len(context.get("table_rows", [])))
    if detail_title:
        story.append(
            Paragraph(f"<b>{detail_title}</b> ({total_records} total records)", section_h2)
        )
    else:
        story.append(
            Paragraph(f"<b>Details</b> ({total_records} total records)", section_h2)
        )
    story.append(Spacer(1, 3))

    raw_headers = context.get("table_headers", [])
    raw_rows = context.get("table_rows", [])
    col_widths = context.get("col_widths")
    status_idx = context.get("status_col_idx", -1)

    if not col_widths and raw_headers:
        col_count = len(raw_headers)
        col_widths = [770 // col_count] * col_count

    detail_headers = [Paragraph(f"<b>{h}</b>", th_style) for h in raw_headers]
    detail_table_data = [detail_headers]

    tstyles = [
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#8F1D35")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("TOPPADDING", (0, 0), (-1, 0), 4),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 4),
        ("INNERGRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#E2E8F0")),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 1), (-1, -1), 2.5),
        ("BOTTOMPADDING", (0, 1), (-1, -1), 2.5),
        ("LEFTPADDING", (0, 0), (-1, -1), 3),
        ("RIGHTPADDING", (0, 0), (-1, -1), 3),
    ]

    for row_idx, r in enumerate(raw_rows, start=1):
        row_cells = []
        for c_idx, cell_val in enumerate(r):
            str_val = str(cell_val if cell_val is not None else "—")
            if c_idx == status_idx:
                low_val = str_val.lower().replace("_", " ").strip()
                badge_color = STATUS_COLORS.get(low_val, "#475569")
                cell_p = Paragraph(
                    f'<font color="{badge_color}"><b>{str_val}</b></font>',
                    td_style,
                )
            elif c_idx == 0:
                cell_p = Paragraph(str_val, td_code_style)
            else:
                cell_p = Paragraph(str_val, td_style)
            row_cells.append(cell_p)

        detail_table_data.append(row_cells)
        if row_idx % 2 == 0:
            tstyles.append(("BACKGROUND", (0, row_idx), (-1, row_idx), colors.HexColor("#F8FAFC")))

    detail_table = Table(detail_table_data, colWidths=col_widths, repeatRows=1)
    detail_table.setStyle(TableStyle(tstyles))
    story.append(detail_table)

    def make_canvas(*args, **kwargs):
        c = NumberedCanvas(*args, **kwargs)
        c.report_title = report_title
        c.period_str = period_str
        c.generated_at_str = generated_at_str
        c.generated_by = generated_by
        return c

    doc.build(story, canvasmaker=make_canvas)
    return output.getvalue()


def build_generic_xlsx(context):
    """Build XLSX report workbook with Sheet 1: Summary (with logo) and Sheet 2: Details."""
    wb = Workbook()

    # Sheet 1: Summary
    ws_summary = wb.active
    ws_summary.title = "Summary"
    ws_summary.views.sheetView[0].showGridLines = True

    maroon_fill = PatternFill(start_color="8F1D35", end_color="8F1D35", fill_type="solid")
    gray_fill = PatternFill(start_color="F1F5F9", end_color="F1F5F9", fill_type="solid")

    font_brand = Font(name="Calibri", size=16, bold=True, color="8F1D35")
    font_title = Font(name="Calibri", size=13, bold=True, color="1E293B")
    font_section = Font(name="Calibri", size=11, bold=True, color="8F1D35")
    font_th = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
    font_bold = Font(name="Calibri", size=10, bold=True, color="1E293B")
    font_regular = Font(name="Calibri", size=10, color="1E293B")
    font_meta = Font(name="Calibri", size=9.5, color="475569")
    font_footnote = Font(name="Calibri", size=9, italic=True, color="64748B")

    thin_border = Border(
        left=Side(style="thin", color="CBD5E1"),
        right=Side(style="thin", color="CBD5E1"),
        top=Side(style="thin", color="CBD5E1"),
        bottom=Side(style="thin", color="CBD5E1"),
    )

    # Embed Logo
    if os.path.exists(LOGO_PATH):
        try:
            img = OpenPyXLImage(LOGO_PATH)
            img.width = 110
            img.height = 86
            ws_summary.add_image(img, "A1")
        except Exception:
            pass

    report_title = context.get("title", "Report")
    period_str = context.get("period_str", "All Time")
    date_basis = context.get("date_basis", "Event timestamp")
    timezone_name = context.get("timezone", REPORT_TIMEZONE_NAME)
    generated_at_str = context.get("generated_at_str", format_manila_datetime(timezone.now()))
    generated_by = context.get("generated_by", "admin")
    filter_summary = context.get("filter_summary", "None")

    ws_summary["C1"] = "Oxford Suites Makati"
    ws_summary["C1"].font = font_brand
    ws_summary["C2"] = report_title
    ws_summary["C2"].font = font_title
    ws_summary["C3"] = f"Report Period: {period_str}"
    ws_summary["C3"].font = font_meta
    ws_summary["C4"] = f"Date Basis: {date_basis}  |  Timezone: {timezone_name}"
    ws_summary["C4"].font = font_meta

    cur_row = 7
    ws_summary.cell(row=cur_row, column=1, value="REPORT METADATA").font = font_section
    cur_row += 1

    metadata_items = [
        ("Generated At", f"{generated_at_str} ({timezone_name})"),
        ("Generated By", generated_by),
        ("Date Basis", date_basis),
        ("Active Filters", filter_summary),
    ]
    for lbl, val in metadata_items:
        ws_summary.cell(row=cur_row, column=1, value=lbl).font = font_bold
        ws_summary.cell(row=cur_row, column=2, value=val).font = font_regular
        ws_summary.cell(row=cur_row, column=1).border = thin_border
        ws_summary.cell(row=cur_row, column=2).border = thin_border
        cur_row += 1

    cur_row += 1
    # KPIs
    kpis = context.get("kpis", [])
    if kpis:
        ws_summary.cell(row=cur_row, column=1, value="SUMMARY METRICS (KPIS)").font = font_section
        cur_row += 1
        ws_summary.cell(row=cur_row, column=1, value="Metric").font = font_th
        ws_summary.cell(row=cur_row, column=1).fill = maroon_fill
        ws_summary.cell(row=cur_row, column=2, value="Count / Value").font = font_th
        ws_summary.cell(row=cur_row, column=2).fill = maroon_fill
        cur_row += 1

        for k in kpis:
            c1 = ws_summary.cell(row=cur_row, column=1, value=k["label"])
            c2 = ws_summary.cell(row=cur_row, column=2, value=k["value"])
            c1.font = font_regular
            c2.font = font_bold
            c1.border = thin_border
            c2.border = thin_border
            c2.alignment = Alignment(horizontal="right")
            cur_row += 1

        footnote = context.get("footnote")
        if footnote:
            fn_cell = ws_summary.cell(row=cur_row, column=1, value=f"* Note: {footnote}")
            fn_cell.font = font_footnote
            cur_row += 1

    cur_row += 1
    # Breakdowns
    breakdowns = context.get("breakdowns", [])
    for bk in breakdowns:
        ws_summary.cell(row=cur_row, column=1, value=bk.get("title", "Breakdown").upper()).font = font_section
        cur_row += 1
        headers = ["Item / Category", "Count", "Share (%)"]
        for col_idx, h in enumerate(headers, start=1):
            cell = ws_summary.cell(row=cur_row, column=col_idx, value=h)
            cell.font = font_th
            cell.fill = maroon_fill
        cur_row += 1

        for item in bk.get("rows", []):
            c1 = ws_summary.cell(row=cur_row, column=1, value=item.get("label", ""))
            c2 = ws_summary.cell(row=cur_row, column=2, value=item.get("count", 0))
            c3 = ws_summary.cell(row=cur_row, column=3, value=item.get("share", item.get("pct", 0)))
            c1.font = font_regular
            c2.font = font_bold
            c3.font = font_regular
            c1.border = thin_border
            c2.border = thin_border
            c3.border = thin_border
            c2.alignment = Alignment(horizontal="right")
            c3.alignment = Alignment(horizontal="right")
            cur_row += 1
        cur_row += 1

    ws_summary.column_dimensions["A"].width = 30
    ws_summary.column_dimensions["B"].width = 45
    ws_summary.column_dimensions["C"].width = 25

    # Sheet 2: Details
    details_sheet_name = context.get("sheet_details_name", "Details")
    ws_details = wb.create_sheet(title=details_sheet_name[:31])
    ws_details.views.sheetView[0].showGridLines = True
    ws_details.freeze_panes = "A2"

    raw_headers = context.get("table_headers", [])
    raw_rows = context.get("table_rows_typed", context.get("table_rows", []))

    ws_details.row_dimensions[1].height = 26
    for col_idx, header in enumerate(raw_headers, start=1):
        cell = ws_details.cell(row=1, column=col_idx, value=header)
        cell.font = font_th
        cell.fill = maroon_fill
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)

    col_max_lens = {c: len(raw_headers[c - 1]) for c in range(1, len(raw_headers) + 1)}

    for r_idx, row in enumerate(raw_rows, start=2):
        ws_details.row_dimensions[r_idx].height = 19
        is_even = (r_idx % 2 == 0)
        for c_idx, val in enumerate(row, start=1):
            cell = ws_details.cell(row=r_idx, column=c_idx)
            if isinstance(val, (datetime, date)):
                cell.value = val
                cell.number_format = "yyyy-mm-dd hh:mm AM/PM"
                cell.alignment = Alignment(horizontal="center", vertical="center")
            elif isinstance(val, (int, float)):
                cell.value = val
                cell.alignment = Alignment(horizontal="right", vertical="center")
            else:
                str_val = str(val if val is not None else "")
                cell.value = str_val
                cell.alignment = Alignment(horizontal="left", vertical="center")

            cell.font = font_regular
            cell.border = thin_border
            if is_even:
                cell.fill = gray_fill

            val_len = len(str(cell.value or ""))
            if val_len > col_max_lens[c_idx]:
                col_max_lens[c_idx] = val_len

    if raw_headers:
        last_col = get_column_letter(len(raw_headers))
        ws_details.auto_filter.ref = f"A1:{last_col}{max(len(raw_rows) + 1, 1)}"

    for c_idx in range(1, len(raw_headers) + 1):
        col_letter = get_column_letter(c_idx)
        adjusted_w = min(max(col_max_lens[c_idx] + 4, 12), 40)
        ws_details.column_dimensions[col_letter].width = adjusted_w

    output = io.BytesIO()
    wb.save(output)
    return output.getvalue()


def build_generic_csv_rows(context, writer):
    """Generator for streaming CSV with UTF-8 BOM, metadata comment rows, and clean columns."""
    yield "\ufeff"
    yield f"# FTMS - Oxford Suites Makati\n"
    yield f"# Report: {context.get('title', 'Report')}\n"
    yield f"# Generated At: {context.get('generated_at_str', '')} ({REPORT_TIMEZONE_NAME})\n"
    yield f"# Report Period: {context.get('period_str', '')}\n"
    yield f"# Date Basis: {context.get('date_basis', '')}\n"
    yield f"# Generated By: {context.get('generated_by', '')}\n"
    yield f"# Active Filters: {context.get('filter_summary', '')}\n"
    footnote = context.get("footnote")
    if footnote:
        yield f"# Note: {footnote}\n"
    yield f"#\n"

    yield writer.writerow(context.get("table_headers", []))
    for row in context.get("table_rows", []):
        yield writer.writerow([safe_csv_cell(c) for c in row])

