# Excel Production Guide (openpyxl / xlsxwriter)

## Tool Selection

| Tool | Best For | Features |
|------|----------|----------|
| **openpyxl** | Reading/writing existing, complex formatting | Styles, charts, images, data validation |
| **xlsxwriter** | Writing new files, charts, conditional formatting | Faster writes, better chart API, no read |

## openpyxl Patterns

### Initialize Workbook

```python
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side, numbers
from openpyxl.utils import get_column_letter
from openpyxl.chart import BarChart, LineChart, PieChart, Reference
from openpyxl.drawing.image import Image as XLImage

wb = Workbook()
ws = wb.active
ws.title = "Dashboard"

# Page setup
ws.sheet_properties.pageSetUpPr = openpyxl.worksheet.properties.PageSetupProperties(fitToPage=True)
ws.page_setup.fitToWidth = 1
ws.page_setup.fitToHeight = 0
ws.page_setup.orientation = "landscape"
ws.page_setup.paperSize = ws.PAPERSIZE_A4
ws.page_margins = openpyxl.worksheet.page.PageMargins(
    left=0.7, right=0.7, top=0.75, bottom=0.75, header=0.3, footer=0.3
)
```

### Color Palette

```python
class Palette:
    PRIMARY = "1A1A1A"
    SECONDARY = "2563EB"
    ACCENT = "F59E0B"
    TEXT_DARK = "111827"
    TEXT_LIGHT = "6B7280"
    HEADER_BG = "F9FAFB"
    ROW_ALT = "F3F4F6"
    BORDER = "D1D5DB"
    WHITE = "FFFFFF"
```

### Style Definitions

```python
def get_styles():
    thin_border = Border(
        left=Side(style="thin", color=Palette.BORDER),
        right=Side(style="thin", color=Palette.BORDER),
        top=Side(style="thin", color=Palette.BORDER),
        bottom=Side(style="thin", color=Palette.BORDER),
    )
    
    return {
        "header": Font(name="Inter", bold=True, size=11, color=Palette.TEXT_DARK),
        "header_fill": PatternFill(start_color=Palette.HEADER_BG, end_color=Palette.HEADER_BG, fill_type="solid"),
        "body": Font(name="Inter", size=10, color=Palette.TEXT_DARK),
        "body_bold": Font(name="Inter", bold=True, size=10, color=Palette.TEXT_DARK),
        "title": Font(name="Inter", bold=True, size=18, color=Palette.PRIMARY),
        "subtitle": Font(name="Inter", size=12, color=Palette.TEXT_LIGHT),
        "accent": Font(name="Inter", bold=True, size=11, color=Palette.ACCENT),
        "align_center": Alignment(horizontal="center", vertical="center", wrap_text=True),
        "align_left": Alignment(horizontal="left", vertical="center", wrap_text=True),
        "align_right": Alignment(horizontal="right", vertical="center", wrap_text=True),
        "thin_border": thin_border,
        "number_2dp": numbers.FORMAT_NUMBER_00,
        "number_pct": "0.0%",
        "currency": "$#,##0.00",
    }
```

### Writing Data with Styles

```python
def write_sheet(ws, title, headers, data, start_row=1, start_col=1):
    styles = get_styles()
    
    # Title row
    ws.merge_cells(start_row=start_row, start_column=start_col, 
                   end_row=start_row, end_column=start_col + len(headers) - 1)
    cell = ws.cell(row=start_row, column=start_col, value=title)
    cell.font = styles["title"]
    cell.alignment = styles["align_left"]
    
    # Subtitle row (optional)
    subtitle_row = start_row + 1
    
    # Headers
    header_row = subtitle_row + 1
    for col_idx, header in enumerate(headers, start_col):
        cell = ws.cell(row=header_row, column=col_idx, value=header)
        cell.font = styles["header"]
        cell.fill = styles["header_fill"]
        cell.alignment = styles["align_center"]
        cell.border = styles["thin_border"]
    
    # Data rows
    for row_idx, row_data in enumerate(data, header_row + 1):
        for col_idx, value in enumerate(row_data, start_col):
            cell = ws.cell(row=row_idx, column=col_idx, value=value)
            cell.font = styles["body"]
            cell.alignment = styles["align_left" if isinstance(value, str) else "align_right"]
            cell.border = styles["thin_border"]
            
            # Alternating row fill
            if row_idx % 2 == 0:
                cell.fill = PatternFill(start_color=Palette.ROW_ALT, end_color=Palette.ROW_ALT, fill_type="solid")
            
            # Format numbers
            if isinstance(value, (int, float)) and not isinstance(value, bool):
                cell.number_format = styles["number_2dp"]
    
    # Auto-fit column widths (approximate)
    for col_idx in range(start_col, start_col + len(headers)):
        max_len = max(
            len(str(ws.cell(row=r, column=col_idx).value or "")) 
            for r in range(header_row, header_row + len(data) + 1)
        )
        ws.column_dimensions[get_column_letter(col_idx)].width = min(max_len + 4, 50)
    
    # Freeze panes
    ws.freeze_panes = ws.cell(row=header_row + 1, column=start_col)
    
    # Auto-filter
    ws.auto_filter.ref = f"{get_column_letter(start_col)}{header_row}:{get_column_letter(start_col + len(headers) - 1)}{header_row + len(data)}"
```

### Adding Charts

```python
def add_bar_chart(ws, title, data_range, categories_range, position="E2"):
    chart = BarChart()
    chart.type = "col"
    chart.style = 10
    chart.title = title
    chart.y_axis.title = "Value"
    chart.x_axis.title = "Category"
    chart.legend = None
    
    data = Reference(ws, range_string=data_range)
    cats = Reference(ws, range_string=categories_range)
    
    chart.add_data(data, titles_from_data=False)
    chart.set_categories(cats)
    
    # Style the series
    for series in chart.series:
        series.graphicalProperties.solidFill = Palette.SECONDARY
    
    ws.add_chart(chart, position)
```

### Conditional Formatting

```python
from openpyxl.formatting.rule import CellIsRule

def add_conditional_formatting(ws, cell_range):
    # Green for high values
    ws.conditional_formatting.add(cell_range,
        CellIsRule(operator="greaterThan", formula=["0.8"], 
                   font=Font(bold=True, color="059669"), fill=PatternFill(start_color="D1FAE5", end_color="D1FAE5", fill_type="solid")))
    
    # Red for low values
    ws.conditional_formatting.add(cell_range,
        CellIsRule(operator="lessThan", formula=["0.3"], 
                   font=Font(bold=True, color="DC2626"), fill=PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")))
```

## xlsxwriter Patterns (Better for Charts)

```python
import xlsxwriter

wb = xlsxwriter.Workbook("output.xlsx")
ws = wb.add_worksheet("Report")

# Formats
title_fmt = wb.add_format({"font_name": "Inter", "bold": True, "font_size": 18, "font_color": "#1A1A1A"})
header_fmt = wb.add_format({"font_name": "Inter", "bold": True, "font_size": 11, "bg_color": "#F9FAFB", "border": 1, "border_color": "#D1D5DB", "align": "center", "valign": "vcenter"})
body_fmt = wb.add_format({"font_name": "Inter", "font_size": 10, "font_color": "#111827", "border": 1, "border_color": "#D1D5DB"})
body_alt_fmt = wb.add_format({"font_name": "Inter", "font_size": 10, "font_color": "#111827", "bg_color": "#F3F4F6", "border": 1, "border_color": "#D1D5DB"})
number_fmt = wb.add_format({"font_name": "Inter", "font_size": 10, "font_color": "#111827", "border": 1, "border_color": "#D1D5DB", "num_format": "#,##0.00", "align": "right"})
pct_fmt = wb.add_format({"font_name": "Inter", "font_size": 10, "font_color": "#111827", "border": 1, "border_color": "#D1D5DB", "num_format": "0.0%", "align": "right"})

# Write title
ws.merge_range("A1:E1", "Quarterly Report", title_fmt)

# Write headers
headers = ["Metric", "Q1", "Q2", "Q3", "Q4"]
for col, h in enumerate(headers):
    ws.write(1, col, h, header_fmt)

# Write data
data = [
    ["Revenue", 1.2, 1.5, 1.8, 2.1],
    ["Users", 12000, 14500, 17200, 19800],
]
for row_idx, row in enumerate(data):
    for col_idx, val in enumerate(row):
        fmt = number_fmt if col_idx > 0 else body_fmt
        ws.write(row_idx + 2, col_idx, val, fmt)

# Add chart
chart = wb.add_chart({"type": "column"})
chart.add_series({
    "name": "Revenue",
    "categories": "=Report!$B$1:$E$1",
    "values": "=Report!$B$2:$E$2",
    "fill": {"color": "#2563EB"},
})
chart.set_title({"name": "Revenue Trend"})
chart.set_x_axis({"name": "Quarter"})
chart.set_y_axis({"name": "Revenue ($M)"})
chart.set_legend({"none": True})
chart.set_size({"width": 600, "height": 350})
ws.insert_chart("A6", chart)

wb.close()
```

## Quality Control

- [ ] Column widths fit content (no #####)
- [ ] Headers frozen / visible on scroll
- [ ] Number formats consistent (currency, %, decimals)
- [ ] Alternating row colours for readability
- [ ] Borders on all data cells
- [ ] Charts have titles, axis labels, legible size
- [ ] Conditional formatting has clear legend
- [ ] Print area defined, page setup correct
- [ ] Named ranges for key data blocks
- [ ] Data validation on input cells
- [ ] File opens in Excel, LibreOffice, Google Sheets
