from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, KeepTogether
)
from reportlab.lib.enums import TA_LEFT, TA_CENTER

OUTPUT = "/home/sion/mini-project/PocketLinks_API_Routes.pdf"

doc = SimpleDocTemplate(
    OUTPUT,
    pagesize=A4,
    leftMargin=2*cm, rightMargin=2*cm,
    topMargin=2.5*cm, bottomMargin=2.5*cm,
)

styles = getSampleStyleSheet()

# Custom styles
title_style = ParagraphStyle(
    "Title", parent=styles["Title"],
    fontSize=24, spaceAfter=6, textColor=colors.HexColor("#1a1a2e"),
)
subtitle_style = ParagraphStyle(
    "Subtitle", parent=styles["Normal"],
    fontSize=11, textColor=colors.HexColor("#555555"), spaceAfter=20,
    alignment=TA_CENTER,
)
section_style = ParagraphStyle(
    "Section", parent=styles["Heading1"],
    fontSize=15, textColor=colors.HexColor("#16213e"),
    spaceBefore=20, spaceAfter=8,
    borderPad=4,
)
route_title_style = ParagraphStyle(
    "RouteTitle", parent=styles["Normal"],
    fontSize=12, fontName="Helvetica-Bold",
    textColor=colors.HexColor("#0f3460"), spaceBefore=12, spaceAfter=4,
)
body_style = ParagraphStyle(
    "Body", parent=styles["Normal"],
    fontSize=10, leading=15, textColor=colors.HexColor("#333333"),
    spaceAfter=4,
)
code_style = ParagraphStyle(
    "Code", parent=styles["Code"],
    fontSize=9, fontName="Courier",
    backColor=colors.HexColor("#f4f4f4"),
    textColor=colors.HexColor("#c0392b"),
    borderPad=6, spaceAfter=6,
    leftIndent=10,
)
note_style = ParagraphStyle(
    "Note", parent=styles["Normal"],
    fontSize=9, textColor=colors.HexColor("#666666"),
    leftIndent=10, spaceAfter=8, leading=13,
)

METHOD_COLORS = {
    "GET":    colors.HexColor("#27ae60"),
    "POST":   colors.HexColor("#2980b9"),
    "PATCH":  colors.HexColor("#e67e22"),
    "DELETE": colors.HexColor("#c0392b"),
}

def method_badge(method, path):
    color = METHOD_COLORS.get(method, colors.grey)
    data = [[
        Paragraph(f'<font color="white"><b>{method}</b></font>', ParagraphStyle("mb", fontSize=9, fontName="Helvetica-Bold", alignment=TA_CENTER)),
        Paragraph(f'<font color="#1a1a2e"><b>{path}</b></font>', ParagraphStyle("pb", fontSize=11, fontName="Courier-Bold", leftIndent=4)),
    ]]
    t = Table(data, colWidths=[1.6*cm, 13*cm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, 0), color),
        ("BACKGROUND", (1, 0), (1, 0), colors.HexColor("#eef2ff")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (0, 0), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("ROUNDEDCORNERS", [4, 4, 4, 4]),
    ]))
    return t

def params_table(params):
    header = [
        Paragraph("<b>Parameter</b>", ParagraphStyle("th", fontSize=9, fontName="Helvetica-Bold")),
        Paragraph("<b>Type</b>", ParagraphStyle("th", fontSize=9, fontName="Helvetica-Bold")),
        Paragraph("<b>Required</b>", ParagraphStyle("th", fontSize=9, fontName="Helvetica-Bold")),
        Paragraph("<b>Description</b>", ParagraphStyle("th", fontSize=9, fontName="Helvetica-Bold")),
    ]
    rows = [header]
    for p in params:
        rows.append([
            Paragraph(f'<font name="Courier">{p[0]}</font>', ParagraphStyle("td", fontSize=9)),
            Paragraph(p[1], ParagraphStyle("td", fontSize=9)),
            Paragraph("Yes" if p[2] else "No", ParagraphStyle("td", fontSize=9, textColor=colors.HexColor("#27ae60") if p[2] else colors.grey)),
            Paragraph(p[3], ParagraphStyle("td", fontSize=9)),
        ])
    t = Table(rows, colWidths=[3*cm, 2.2*cm, 2*cm, 7.8*cm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#dde3f0")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f9f9f9")]),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cccccc")),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
    ]))
    return t

def response_table(fields):
    header = [
        Paragraph("<b>Field</b>", ParagraphStyle("th", fontSize=9, fontName="Helvetica-Bold")),
        Paragraph("<b>Type</b>", ParagraphStyle("th", fontSize=9, fontName="Helvetica-Bold")),
        Paragraph("<b>Description</b>", ParagraphStyle("th", fontSize=9, fontName="Helvetica-Bold")),
    ]
    rows = [header]
    for f in fields:
        rows.append([
            Paragraph(f'<font name="Courier">{f[0]}</font>', ParagraphStyle("td", fontSize=9)),
            Paragraph(f[1], ParagraphStyle("td", fontSize=9)),
            Paragraph(f[2], ParagraphStyle("td", fontSize=9)),
        ])
    t = Table(rows, colWidths=[3.5*cm, 2.5*cm, 9*cm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#dde3f0")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f9f9f9")]),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cccccc")),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
    ]))
    return t


story = []

# ─── Cover ────────────────────────────────────────────────────────────────────
story.append(Spacer(1, 1.5*cm))
story.append(Paragraph("PocketLinks", title_style))
story.append(Paragraph("Backend API Routes Documentation", subtitle_style))
story.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor("#16213e"), spaceAfter=12))
story.append(Paragraph("Project: PocketLinks — Personal Link Collection System", body_style))
story.append(Paragraph("Framework: Elysia.js (Bun runtime)", body_style))
story.append(Paragraph("Database: PostgreSQL via Prisma ORM", body_style))
story.append(Paragraph("Base URL: <font name='Courier'>http://localhost:4000</font>", body_style))
story.append(Paragraph("Version: 1.0  |  Date: 2026-04-30", body_style))
story.append(Spacer(1, 0.5*cm))

story.append(Paragraph(
    "All responses follow the standard envelope format:  "
    "<font name='Courier'>{ data: {}, error: null }</font>  or  "
    "<font name='Courier'>{ data: null, error: { code, message } }</font>",
    note_style,
))
story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#cccccc"), spaceAfter=20))

# ─── Table of Contents ────────────────────────────────────────────────────────
story.append(Paragraph("Table of Contents", section_style))
toc_data = [
    ["1.", "Health Check",          "GET /"],
    ["2.", "Links – List",          "GET /links"],
    ["3.", "Links – Get by ID",     "GET /links/:id"],
    ["4.", "Links – Create",        "POST /links"],
    ["5.", "Links – Update",        "PATCH /links/:id"],
    ["6.", "Links – Delete",        "DELETE /links/:id"],
    ["7.", "Tags – List",           "GET /tags"],
    ["8.", "Tags – Update",         "PATCH /tags/:id"],
    ["9.", "Tags – Delete",         "DELETE /tags/:id"],
    ["10.", "Tags – Add to Link",   "POST /tags/:id/links/:linkId"],
    ["11.", "Tags – Remove from Link", "DELETE /tags/:id/links/:linkId"],
]
toc_rows = []
for row in toc_data:
    toc_rows.append([
        Paragraph(row[0], ParagraphStyle("tc", fontSize=10)),
        Paragraph(row[1], ParagraphStyle("tc", fontSize=10)),
        Paragraph(f'<font name="Courier" color="#c0392b">{row[2]}</font>', ParagraphStyle("tc", fontSize=9)),
    ])
toc_t = Table(toc_rows, colWidths=[1*cm, 7*cm, 7*cm])
toc_t.setStyle(TableStyle([
    ("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.white, colors.HexColor("#f5f7ff")]),
    ("TOPPADDING", (0, 0), (-1, -1), 5),
    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ("LEFTPADDING", (0, 0), (-1, -1), 6),
    ("LINEBELOW", (0, -1), (-1, -1), 0.5, colors.HexColor("#cccccc")),
]))
story.append(toc_t)
story.append(Spacer(1, 0.5*cm))

# ═══════════════════════════════════════════════════════════════════════════════
# Section 1 – Health Check
# ═══════════════════════════════════════════════════════════════════════════════
story.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor("#16213e"), spaceAfter=8))
story.append(Paragraph("1. Health Check", section_style))
story.append(method_badge("GET", "/"))
story.append(Spacer(1, 0.3*cm))
story.append(Paragraph(
    "<b>Description:</b> Verifies the server is running and reachable. "
    "Returns a plain text greeting. No authentication required.",
    body_style,
))
story.append(Paragraph("<b>Authentication:</b> None", body_style))
story.append(Paragraph("<b>Request Body:</b> None", body_style))
story.append(Paragraph("<b>Success Response (200):</b>", body_style))
story.append(Paragraph('"Hello World"', code_style))
story.append(Paragraph(
    "Use this endpoint to confirm connectivity before making authenticated requests.",
    note_style,
))

# ═══════════════════════════════════════════════════════════════════════════════
# Section 2 – Links: List
# ═══════════════════════════════════════════════════════════════════════════════
story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#cccccc"), spaceAfter=8))
story.append(Paragraph("2. Links – Get All Links", section_style))
story.append(method_badge("GET", "/links"))
story.append(Spacer(1, 0.3*cm))
story.append(Paragraph(
    "<b>Description:</b> Returns a paginated list of all links belonging to the authenticated user. "
    "Supports optional filtering by status and tag.",
    body_style,
))
story.append(Paragraph("<b>Authentication:</b> Bearer token (JWT)", body_style))
story.append(Paragraph("<b>Query Parameters:</b>", body_style))
story.append(params_table([
    ("status", "string", False, "Filter by link status: NEW | USING | USED"),
    ("tag",    "string", False, "Filter by tag name (case-insensitive)"),
    ("page",   "number", False, "Page number for pagination (default: 1)"),
    ("limit",  "number", False, "Items per page (default: 20, max: 100)"),
]))
story.append(Spacer(1, 0.2*cm))
story.append(Paragraph("<b>Success Response (200):</b>", body_style))
story.append(response_table([
    ("data",       "object",   "Wrapper object"),
    ("data.links", "Link[]",   "Array of Link objects belonging to the user"),
    ("data.total", "number",   "Total count of links matching the filter"),
    ("data.page",  "number",   "Current page"),
    ("error",      "null",     "null on success"),
]))
story.append(Spacer(1, 0.2*cm))
story.append(Paragraph("<b>Link Object Fields:</b>", body_style))
story.append(response_table([
    ("id",          "string",   "Unique link identifier (UUID)"),
    ("url",         "string",   "The saved URL"),
    ("customName",  "string",   "User-defined display name for the link"),
    ("status",      "string",   "Usage status: NEW | USING | USED"),
    ("tags",        "Tag[]",    "Array of tags attached to this link"),
    ("createdAt",   "datetime", "ISO 8601 creation timestamp"),
    ("updatedAt",   "datetime", "ISO 8601 last-update timestamp"),
]))

# ═══════════════════════════════════════════════════════════════════════════════
# Section 3 – Links: Get by ID
# ═══════════════════════════════════════════════════════════════════════════════
story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#cccccc"), spaceAfter=8))
story.append(Paragraph("3. Links – Get Link by ID", section_style))
story.append(method_badge("GET", "/links/:id"))
story.append(Spacer(1, 0.3*cm))
story.append(Paragraph(
    "<b>Description:</b> Returns a single link by its unique identifier. "
    "The link must belong to the authenticated user — accessing another user's link returns 403.",
    body_style,
))
story.append(Paragraph("<b>Authentication:</b> Bearer token (JWT)", body_style))
story.append(Paragraph("<b>Path Parameters:</b>", body_style))
story.append(params_table([
    (":id", "string (UUID)", True, "The unique ID of the link to retrieve"),
]))
story.append(Spacer(1, 0.2*cm))
story.append(Paragraph("<b>Success Response (200):</b>", body_style))
story.append(response_table([
    ("data",  "Link",   "Full Link object (see fields in Section 2)"),
    ("error", "null",   "null on success"),
]))
story.append(Spacer(1, 0.2*cm))
story.append(Paragraph("<b>Error Responses:</b>", body_style))
story.append(response_table([
    ("404", "LINK_NOT_FOUND",      "No link exists with the given ID"),
    ("403", "UNAUTHORIZED_ACCESS", "Link belongs to a different user"),
]))

# ═══════════════════════════════════════════════════════════════════════════════
# Section 4 – Links: Create
# ═══════════════════════════════════════════════════════════════════════════════
story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#cccccc"), spaceAfter=8))
story.append(Paragraph("4. Links – Create a New Link", section_style))
story.append(method_badge("POST", "/links"))
story.append(Spacer(1, 0.3*cm))
story.append(Paragraph(
    "<b>Description:</b> Creates a new link for the authenticated user. "
    "Tags are resolved by name — existing tags are reused, new ones are created automatically. "
    "Tag names are normalized (trimmed and lowercased) before saving.",
    body_style,
))
story.append(Paragraph("<b>Authentication:</b> Bearer token (JWT)", body_style))
story.append(Paragraph("<b>Request Body (JSON):</b>", body_style))
story.append(params_table([
    ("url",        "string",   True,  "A valid URL to save"),
    ("customName", "string",   True,  "Display name for the link (cannot be empty)"),
    ("status",     "string",   False, "Initial status: NEW (default) | USING | USED"),
    ("tags",       "string[]", False, "Array of tag names to attach to this link"),
]))
story.append(Spacer(1, 0.2*cm))
story.append(Paragraph("<b>Example Request Body:</b>", body_style))
story.append(Paragraph(
    '{\n  "url": "https://example.com/article",\n  "customName": "Cool Article",\n'
    '  "status": "NEW",\n  "tags": ["design", "reference"]\n}',
    code_style,
))
story.append(Paragraph("<b>Success Response (201):</b>", body_style))
story.append(response_table([
    ("data",  "Link",   "Newly created Link object with resolved tags"),
    ("error", "null",   "null on success"),
]))
story.append(Spacer(1, 0.2*cm))
story.append(Paragraph("<b>Error Responses:</b>", body_style))
story.append(response_table([
    ("400", "INVALID_URL",           "The url field is not a valid URL"),
    ("400", "MISSING_CUSTOM_NAME",   "customName is empty or missing"),
    ("400", "INVALID_STATUS",        "status value is not NEW, USING, or USED"),
]))

# ═══════════════════════════════════════════════════════════════════════════════
# Section 5 – Links: Update
# ═══════════════════════════════════════════════════════════════════════════════
story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#cccccc"), spaceAfter=8))
story.append(Paragraph("5. Links – Update a Link", section_style))
story.append(method_badge("PATCH", "/links/:id"))
story.append(Spacer(1, 0.3*cm))
story.append(Paragraph(
    "<b>Description:</b> Updates one or more fields of an existing link. "
    "All fields are optional — only provided fields are changed. "
    "When <font name='Courier'>tags</font> is provided, the tag set is <b>replaced</b> (not appended): "
    "old relations are removed and new ones are added based on the supplied list.",
    body_style,
))
story.append(Paragraph("<b>Authentication:</b> Bearer token (JWT)", body_style))
story.append(Paragraph("<b>Path Parameters:</b>", body_style))
story.append(params_table([
    (":id", "string (UUID)", True, "The unique ID of the link to update"),
]))
story.append(Paragraph("<b>Request Body (JSON, all fields optional):</b>", body_style))
story.append(params_table([
    ("url",        "string",   False, "New URL value (must be valid)"),
    ("customName", "string",   False, "New display name"),
    ("status",     "string",   False, "New status: NEW | USING | USED"),
    ("tags",       "string[]", False, "Replacement tag list (replaces all existing tags)"),
]))
story.append(Spacer(1, 0.2*cm))
story.append(Paragraph("<b>Success Response (200):</b>", body_style))
story.append(response_table([
    ("data",  "Link",   "Updated Link object with current tag list"),
    ("error", "null",   "null on success"),
]))
story.append(Spacer(1, 0.2*cm))
story.append(Paragraph("<b>Error Responses:</b>", body_style))
story.append(response_table([
    ("404", "LINK_NOT_FOUND",      "No link exists with the given ID"),
    ("403", "UNAUTHORIZED_ACCESS", "Link belongs to a different user"),
    ("400", "INVALID_URL",         "New url value is not a valid URL"),
]))

# ═══════════════════════════════════════════════════════════════════════════════
# Section 6 – Links: Delete
# ═══════════════════════════════════════════════════════════════════════════════
story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#cccccc"), spaceAfter=8))
story.append(Paragraph("6. Links – Delete a Link", section_style))
story.append(method_badge("DELETE", "/links/:id"))
story.append(Spacer(1, 0.3*cm))
story.append(Paragraph(
    "<b>Description:</b> Permanently deletes a link and all its associated LinkTag records. "
    "The tags themselves are NOT deleted — only the relationship between the link and its tags is removed.",
    body_style,
))
story.append(Paragraph("<b>Authentication:</b> Bearer token (JWT)", body_style))
story.append(Paragraph("<b>Path Parameters:</b>", body_style))
story.append(params_table([
    (":id", "string (UUID)", True, "The unique ID of the link to delete"),
]))
story.append(Paragraph("<b>Success Response (200):</b>", body_style))
story.append(response_table([
    ("data",  "object",  '{ message: "Link deleted successfully" }'),
    ("error", "null",    "null on success"),
]))
story.append(Spacer(1, 0.2*cm))
story.append(Paragraph("<b>Error Responses:</b>", body_style))
story.append(response_table([
    ("404", "LINK_NOT_FOUND",      "No link exists with the given ID"),
    ("403", "UNAUTHORIZED_ACCESS", "Link belongs to a different user"),
]))

# ═══════════════════════════════════════════════════════════════════════════════
# Section 7 – Tags: List
# ═══════════════════════════════════════════════════════════════════════════════
story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#cccccc"), spaceAfter=8))
story.append(Paragraph("7. Tags – Get All Tags", section_style))
story.append(method_badge("GET", "/tags"))
story.append(Spacer(1, 0.3*cm))
story.append(Paragraph(
    "<b>Description:</b> Returns all tags created by the authenticated user. "
    "Tags are scoped per user — each user only sees their own tags. "
    "The same tag name can exist independently across different users.",
    body_style,
))
story.append(Paragraph("<b>Authentication:</b> Bearer token (JWT)", body_style))
story.append(Paragraph("<b>Request Body:</b> None", body_style))
story.append(Paragraph("<b>Success Response (200):</b>", body_style))
story.append(response_table([
    ("data",       "object",  "Wrapper object"),
    ("data.tags",  "Tag[]",   "Array of tag objects belonging to the user"),
    ("error",      "null",    "null on success"),
]))
story.append(Spacer(1, 0.2*cm))
story.append(Paragraph("<b>Tag Object Fields:</b>", body_style))
story.append(response_table([
    ("id",        "string",   "Unique tag identifier (UUID)"),
    ("name",      "string",   "Tag name (normalized to lowercase)"),
    ("userId",    "string",   "ID of the owner user"),
    ("createdAt", "datetime", "ISO 8601 creation timestamp"),
]))

# ═══════════════════════════════════════════════════════════════════════════════
# Section 8 – Tags: Update
# ═══════════════════════════════════════════════════════════════════════════════
story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#cccccc"), spaceAfter=8))
story.append(Paragraph("8. Tags – Update a Tag", section_style))
story.append(method_badge("PATCH", "/tags/:id"))
story.append(Spacer(1, 0.3*cm))
story.append(Paragraph(
    "<b>Description:</b> Updates the name of an existing tag. "
    "The new name is normalized (trimmed and lowercased). "
    "Duplicate tag names for the same user are rejected. "
    "Renaming a tag affects all links that use it.",
    body_style,
))
story.append(Paragraph("<b>Authentication:</b> Bearer token (JWT)", body_style))
story.append(Paragraph("<b>Path Parameters:</b>", body_style))
story.append(params_table([
    (":id", "string (UUID)", True, "The unique ID of the tag to update"),
]))
story.append(Paragraph("<b>Request Body (JSON):</b>", body_style))
story.append(params_table([
    ("name", "string", True, "New tag name (will be trimmed and lowercased)"),
]))
story.append(Paragraph("<b>Success Response (200):</b>", body_style))
story.append(response_table([
    ("data",  "Tag",   "Updated Tag object"),
    ("error", "null",  "null on success"),
]))
story.append(Spacer(1, 0.2*cm))
story.append(Paragraph("<b>Error Responses:</b>", body_style))
story.append(response_table([
    ("404", "TAG_NOT_FOUND",       "No tag exists with the given ID"),
    ("403", "UNAUTHORIZED_ACCESS", "Tag belongs to a different user"),
    ("409", "TAG_ALREADY_EXISTS",  "A tag with the new name already exists for this user"),
]))

# ═══════════════════════════════════════════════════════════════════════════════
# Section 9 – Tags: Delete
# ═══════════════════════════════════════════════════════════════════════════════
story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#cccccc"), spaceAfter=8))
story.append(Paragraph("9. Tags – Delete a Tag", section_style))
story.append(method_badge("DELETE", "/tags/:id"))
story.append(Spacer(1, 0.3*cm))
story.append(Paragraph(
    "<b>Description:</b> Permanently deletes a tag and removes all its LinkTag associations. "
    "Links that had this tag will still exist but will no longer be associated with the deleted tag. "
    "This operation is irreversible.",
    body_style,
))
story.append(Paragraph("<b>Authentication:</b> Bearer token (JWT)", body_style))
story.append(Paragraph("<b>Path Parameters:</b>", body_style))
story.append(params_table([
    (":id", "string (UUID)", True, "The unique ID of the tag to delete"),
]))
story.append(Paragraph("<b>Success Response (200):</b>", body_style))
story.append(response_table([
    ("data",  "object",  '{ message: "Tag deleted successfully" }'),
    ("error", "null",    "null on success"),
]))
story.append(Spacer(1, 0.2*cm))
story.append(Paragraph("<b>Error Responses:</b>", body_style))
story.append(response_table([
    ("404", "TAG_NOT_FOUND",       "No tag exists with the given ID"),
    ("403", "UNAUTHORIZED_ACCESS", "Tag belongs to a different user"),
]))

# ═══════════════════════════════════════════════════════════════════════════════
# Section 10 – Tags: Add to Link
# ═══════════════════════════════════════════════════════════════════════════════
story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#cccccc"), spaceAfter=8))
story.append(Paragraph("10. Tags – Add Tag to a Link", section_style))
story.append(method_badge("POST", "/tags/:id/links/:linkId"))
story.append(Spacer(1, 0.3*cm))
story.append(Paragraph(
    "<b>Description:</b> Attaches an existing tag to an existing link by creating a LinkTag record. "
    "Both the tag and the link must belong to the authenticated user. "
    "If the tag is already attached to the link, the request is treated as a no-op (idempotent).",
    body_style,
))
story.append(Paragraph("<b>Authentication:</b> Bearer token (JWT)", body_style))
story.append(Paragraph("<b>Path Parameters:</b>", body_style))
story.append(params_table([
    (":id",     "string (UUID)", True, "The unique ID of the tag"),
    (":linkId", "string (UUID)", True, "The unique ID of the link to attach the tag to"),
]))
story.append(Paragraph("<b>Request Body:</b> None", body_style))
story.append(Paragraph("<b>Success Response (200):</b>", body_style))
story.append(response_table([
    ("data",  "object",  "Updated Link object with the new tag included in its tags array"),
    ("error", "null",    "null on success"),
]))
story.append(Spacer(1, 0.2*cm))
story.append(Paragraph("<b>Error Responses:</b>", body_style))
story.append(response_table([
    ("404", "TAG_NOT_FOUND",       "No tag exists with the given :id"),
    ("404", "LINK_NOT_FOUND",      "No link exists with the given :linkId"),
    ("403", "UNAUTHORIZED_ACCESS", "Tag or link belongs to a different user"),
]))

# ═══════════════════════════════════════════════════════════════════════════════
# Section 11 – Tags: Remove from Link
# ═══════════════════════════════════════════════════════════════════════════════
story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#cccccc"), spaceAfter=8))
story.append(Paragraph("11. Tags – Remove Tag from a Link", section_style))
story.append(method_badge("DELETE", "/tags/:id/links/:linkId"))
story.append(Spacer(1, 0.3*cm))
story.append(Paragraph(
    "<b>Description:</b> Detaches a tag from a link by deleting the corresponding LinkTag record. "
    "Neither the tag nor the link is deleted — only the relationship between them is removed. "
    "Both resources must belong to the authenticated user.",
    body_style,
))
story.append(Paragraph("<b>Authentication:</b> Bearer token (JWT)", body_style))
story.append(Paragraph("<b>Path Parameters:</b>", body_style))
story.append(params_table([
    (":id",     "string (UUID)", True, "The unique ID of the tag"),
    (":linkId", "string (UUID)", True, "The unique ID of the link to detach the tag from"),
]))
story.append(Paragraph("<b>Request Body:</b> None", body_style))
story.append(Paragraph("<b>Success Response (200):</b>", body_style))
story.append(response_table([
    ("data",  "object",  "Updated Link object with the tag removed from its tags array"),
    ("error", "null",    "null on success"),
]))
story.append(Spacer(1, 0.2*cm))
story.append(Paragraph("<b>Error Responses:</b>", body_style))
story.append(response_table([
    ("404", "TAG_NOT_FOUND",       "No tag exists with the given :id"),
    ("404", "LINK_NOT_FOUND",      "No link exists with the given :linkId"),
    ("403", "UNAUTHORIZED_ACCESS", "Tag or link belongs to a different user"),
    ("404", "RELATION_NOT_FOUND",  "The tag is not currently attached to the link"),
]))

# ─── Footer note ──────────────────────────────────────────────────────────────
story.append(Spacer(1, 0.8*cm))
story.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor("#16213e"), spaceAfter=8))
story.append(Paragraph(
    "<b>Implementation Status:</b> Routes are planned based on backend.md and service stubs. "
    "The current codebase has stub functions (getLinkbyId, createLink, updateLink, deleteLink, "
    "getTags, updateTag, deleteTag, addTagToLink, removeTagFromLink) ready to be wired to controllers. "
    "Authentication middleware is not yet implemented.",
    note_style,
))
story.append(Paragraph(
    "Generated from PocketLinks source:  core-backend/src/  —  2026-04-30",
    ParagraphStyle("footer", parent=styles["Normal"], fontSize=8,
                   textColor=colors.grey, alignment=TA_CENTER, spaceBefore=8),
))

doc.build(story)
print(f"PDF generated: {OUTPUT}")
