#!/usr/bin/env python3
"""
Validate Excel (.xlsx) file for quality issues.
Usage: python validate_xlsx.py file.xlsx
"""

import sys
from pathlib import Path

def validate_xlsx(filepath: Path) -> tuple[int, list[str], list[str]]:
    """Returns (exit_code, warnings, errors)"""
    warnings = []
    errors = []
    
    try:
        import openpyxl
    except ImportError:
        return 1, ["openpyxl not installed - limited validation"], []
    
    try:
        wb = openpyxl.load_workbook(filepath)
    except Exception as e:
        return 2, [], [f"Cannot open file: {e}"]
    
    if len(wb.sheetnames) == 0:
        return 2, [], ["No worksheets in workbook"]
    
    default_fonts = {"Calibri", "Arial", "Times New Roman"}
    
    for sheet_name in wb.sheetnames:
        ws = wb[sheet_name]
        sheet_warnings = []
        sheet_errors = []
        
        # Check for empty sheet
        if ws.max_row == 1 and ws.max_column == 1 and ws.cell(1, 1).value is None:
            sheet_warnings.append(f"Sheet '{sheet_name}': Empty")
            continue
        
        # Check for frozen panes
        if not ws.freeze_panes:
            sheet_warnings.append(f"Sheet '{sheet_name}': No frozen panes")
        
        # Check for auto-filter
        if not ws.auto_filter.ref:
            sheet_warnings.append(f"Sheet '{sheet_name}': No auto-filter")
        
        # Check column widths
        for col_idx in range(1, ws.max_column + 1):
            col_letter = openpyxl.utils.get_column_letter(col_idx)
            width = ws.column_dimensions[col_letter].width
            if width is None or width < 5:
                sheet_warnings.append(f"Sheet '{sheet_name}': Column {col_letter} very narrow ({width})")
            elif width > 100:
                sheet_warnings.append(f"Sheet '{sheet_name}': Column {col_letter} very wide ({width})")
        
        # Check data cells for formatting
        if ws.max_row > 1:
            header_row = 1
            has_styled_headers = False
            
            # Check first row for header styling
            for col_idx in range(1, ws.max_column + 1):
                cell = ws.cell(row=header_row, column=col_idx)
                if cell.font and (cell.font.bold or cell.fill):
                    has_styled_headers = True
                    break
            
            if not has_styled_headers and ws.max_column > 1:
                sheet_warnings.append(f"Sheet '{sheet_name}': Headers may lack styling")
        
        # Check for default fonts in used cells
        for row in ws.iter_rows(min_row=1, max_row=min(ws.max_row, 50), values_only=False):
            for cell in row:
                if cell.value is not None and cell.font:
                    if cell.font.name in default_fonts:
                        sheet_warnings.append(f"Sheet '{sheet_name}': Using default font '{cell.font.name}'")
                        break
                if cell.font and cell.font.name in default_fonts:
                    break
            else:
                continue
            break
        
        # Check charts
        if hasattr(ws, "_charts") and ws._charts:
            for chart in ws._charts:
                if not chart.title:
                    sheet_warnings.append(f"Sheet '{sheet_name}': Chart missing title")
                if chart.y_axis and not chart.y_axis.title:
                    sheet_warnings.append(f"Sheet '{sheet_name}': Chart missing Y axis title")
                if chart.x_axis and not chart.x_axis.title:
                    sheet_warnings.append(f"Sheet '{sheet_name}': Chart missing X axis title")
        else:
            if ws.max_row > 10 and ws.max_column > 2:
                sheet_warnings.append(f"Sheet '{sheet_name}': Data-heavy sheet with no charts")
        
        # Check number formats
        inconsistent_formats = set()
        for row in ws.iter_rows(min_row=2, max_row=min(ws.max_row, 20), values_only=False):
            for cell in row:
                if cell.value is not None and isinstance(cell.value, (int, float)):
                    fmt = cell.number_format
                    if fmt and fmt != "General":
                        inconsistent_formats.add(fmt)
        
        if len(inconsistent_formats) > 3:
            sheet_warnings.append(f"Sheet '{sheet_name}': Many different number formats ({len(inconsistent_formats)})")
        
        # Check conditional formatting
        if ws.conditional_formatting._cf_rules:
            for cf in ws.conditional_formatting._cf_rules:
                if not cf.type:
                    sheet_warnings.append(f"Sheet '{sheet_name}': Conditional formatting rule missing type")
        
        warnings.extend(sheet_warnings)
        errors.extend(sheet_errors)
    
    # Check named ranges
    if not wb.defined_names.definedName:
        warnings.append("No named ranges defined")
    
    # Check file size
    file_size_mb = filepath.stat().st_size / (1024 * 1024)
    if file_size_mb > 20:
        warnings.append(f"Large file size: {file_size_mb:.1f} MB")
    
    exit_code = 2 if errors else (1 if warnings else 0)
    return exit_code, warnings, errors


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python validate_xlsx.py <file.xlsx>")
        sys.exit(1)
    
    filepath = Path(sys.argv[1])
    if not filepath.exists():
        print(f"File not found: {filepath}")
        sys.exit(1)
    
    code, warnings, errors = validate_xlsx(filepath)
    
    print(f"=== Validation: {filepath.name} ===")
    print(f"Exit code: {code} (0=pass, 1=warnings, 2=errors)")
    
    if errors:
        print("\nERRORS:")
        for e in errors:
            print(f"  ✗ {e}")
    
    if warnings:
        print("\nWARNINGS:")
        for w in warnings:
            print(f"  ⚠ {w}")
    
    if not errors and not warnings:
        print("All checks passed!")
    
    sys.exit(code)
