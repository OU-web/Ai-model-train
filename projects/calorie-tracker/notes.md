# Notes

## Done

- [x] Scaffold project with cinematic-web structure
- [x] Check Open Food Facts API connectivity (products endpoint works)
- [x] Decide interface: Terminal/console app (CBSE-friendly)
- [x] Decide DB: SQLite-first with MySQL config template (student-friendly)
- [x] Implement search_foods + API wrapper
- [x] Implement DatabaseError wrapper
- [x] Implement main menu + meal logging
- [x] Implement daily summary (JOIN + aggregates)
- [x] Implement target editing (settings table)
- [x] Implement SQL report: top high-sodium and top vitamin C foods

## Next (Enhancements)

1. **Week view:** Past 7 days with monthly trend chart (CSV → matplotlib/pyplot)
2. **User profiles:** Multiple learners (signup, login)
3. **REST API:** Flask backend for remote tracking (layers out DB schema for CBSE)
4. **EDB exam sync:** Allow CSV export for manual grading (import into MySQL reports)
5. **Plagiarism exam fix:** Give each student unique user and use row-level `user_id = 3` for changelogs

## Class Notes

- C10 (Python modules): Functions like `fetch_food_name_by_barcode`, `search_foods`
- C11 (SQL): SELECT, JOIN, GROUP BY, HAVING, SUM, AVG, COUNT
- Information Practices API: HTTP requests (urllib), JSON parsing (struct/json)

## API (Open Food Facts)

- Product search: `/cgi/search.pl?search_terms={query}&json=1&fields=code,product_name,nutriments,...`
- Product details: `/api/v0/product/{barcode}.json`
- No API key required; respects `User-Agent` header (student-friendly)

## Database Queries

### Daily calories per day (past week)
```sql
SELECT
    DATE(meal_time) as date,
    SUM(f.energy_kcal * m.served_quantity / 100) as calories
FROM meals m
JOIN foods f ON m.food_id = f.id
GROUP BY date(meal_time)
ORDER BY date DESC;
```

### High protien foods
```sql
SELECT name, protein_g
FROM foods
WHERE protein_g > 30
ORDER BY protein_g DESC;
```

### Top 5 meal contributors
```sql
SELECT f.name,
       SUM(f.energy_kcal * m.served_quantity / 100) AS total_energy
FROM meals m
JOIN foods f ON m.food_id = f.id
GROUP BY f.name
ORDER BY total_energy DESC
LIMIT 5;
```