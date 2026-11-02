# Tools, Plugins, Libraries and Versions Mentioned

This inventory documents tools, libraries, and plugins found within `archive/old-codex/` and their documented usage.

## Creative Production Libraries (Creative Studio)
- **python-pptx**: For PowerPoint production (editable .pptx generation).
- **python-docx**: For Word document production.
- **reportlab, fpdf2, weasyprint**: PDF generation tools (ReportLab for data-driven, FPDF2 for simple, WeasyPrint for HTML/CSS).
- **openpyxl, xlsxwriter**: Excel spreadsheet production (OpenPyXL for reading/complex formatting, XlsxWriter for fast writes/charts).
- **Pillow, cairosvg, svglib**: For handling visual imagery (charts, diagrams, assets).

## Motion Graphics
- **Motion Canvas**: Vite/TypeScript project structure.
- **Remotion**: React-based motion framework.
- **@remotion/paths**: Path interpolation for morphing.
- **@remotion/studio**: Preview/editing interface.

## Build/Deployment/CLI
- **CMake**: C++ project configuration (v3.20+ recommended).
- **PlatformIO (pio)**: ESP32/Arduino development.
- **Vite**: Web project/Motion Canvas tooling.
- **npm**: Node.js/Remotion/Web project management.
- **python -m http.server**: Web serve tool.
- **npx serve**: Web server tool.

## Testing/Quality
- **pytest**: Python unit testing.
- **jest**: Node.js unit testing.
- **ctest**: C++ testing.
- **Playwright**: E2E web testing.
- **Ruff, Black, ESLint, Prettier**: Mentioned as project-configured linters/formatters.
