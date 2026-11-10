"""C10 (Python modules) + C11 (SQL) CBSE practical: nutrition tracker.

Menu-driven console app with MySQL or SQLite backend.
"""
import sys
import os
import sqlite3
from typing import Dict, List, Any, Sequence

# Allow running from project root: add parent dir to sys.path
_HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, _HERE)
sys.path.insert(0, os.path.dirname(_HERE))

try:
    from config import DB_PATH, USE_MYSQL, MYSQL_CONFIG
    from api import search_foods, HTTPError
except ImportError:
    from resources.config import DB_PATH, USE_MYSQL, MYSQL_CONFIG
    from resources.api import search_foods, HTTPError


def format_sql_table(headers: Sequence[str], rows: Sequence[Sequence[Any]], title: str = None) -> str:
    """Format data as a SQL-style table with borders, aligned columns, and row count.

    Args:
        headers: List of column names
        rows: List of tuples/lists containing row data
        title: Optional title to display above the table

    Returns:
        Formatted string ready to print
    """
    if not rows:
        # Empty table with just headers
        col_widths = [len(str(h)) for h in headers]
    else:
        # Calculate max width for each column
        col_widths = [len(str(h)) for h in headers]
        for row in rows:
            for i, cell in enumerate(row):
                col_widths[i] = max(col_widths[i], len(str(cell)))

    # Build border lines
    sep = "+" + "+".join("-" * (w + 2) for w in col_widths) + "+"
    header_row = "|" + "|".join(f" {str(h).ljust(w)} " for h, w in zip(headers, col_widths)) + "|"
    data_rows = [
        "|" + "|".join(f" {str(cell).ljust(w)} " for cell, w in zip(row, col_widths)) + "|"
        for row in rows
    ]

    lines = []
    if title:
        lines.append(title)
    lines.append(sep)
    lines.append(header_row)
    lines.append(sep)
    lines.extend(data_rows)
    lines.append(sep)
    lines.append(f"({len(rows)} row{'s' if len(rows) != 1 else ''})")
    return "\n".join(lines)


def format_kv_table(data: Dict[str, Any], title: str = None) -> str:
    """Format a key-value dict as a two-column SQL table."""
    headers = ["Key", "Value"]
    rows = [(k, str(v)) for k, v in data.items()]
    return format_sql_table(headers, rows, title)


class DatabaseError(Exception):
    """Database-related error wrapper."""
    pass


def get_connection():
    """Return a DB connection (SQLite via stdlib by default; MySQL when enabled)."""
    if USE_MYSQL:
        import mysql.connector
        return mysql.connector.connect(**MYSQL_CONFIG)
    else:
        return sqlite3.connect(str(DB_PATH))


def init_db(conn):
    """Create tables for foods, meals, users."""
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS foods (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT UNIQUE,
            name TEXT,
            brands TEXT,
            energy_kcal REAL,
            protein_g REAL,
            carbohydrate_g REAL,
            fat_g REAL,
            fiber_g REAL,
            sodium_g REAL,
            vitamin_c_g REAL,
            iron_mg REAL
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS meals (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            food_id INTEGER,
            meal_time TEXT,
            served_quantity REAL,
            created_at TEXT
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE,
            age INTEGER,
            gender TEXT,
            weight REAL,
            height REAL,
            activity_level TEXT,
            daily_targets TEXT  -- JSON of targets
        )
    """)
    cursor.execute("CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)")
    conn.commit()
    cursor.close()


def insert_food(conn, product):
    """Insert or update a food in the database. Returns the food's DB ID.

    Uses cursor.lastrowid instead of a follow-up SELECT: it is valid for both
    INSERT and ON CONFLICT DO UPDATE, and it cannot return None when the row
    exists. A NULL code (e.g. an API product missing its barcode) still gets a
    fresh id rather than crashing on a SELECT ... WHERE code = NULL.
    """
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO foods (
            code, name, brands, energy_kcal, protein_g, carbohydrate_g,
            fat_g, fiber_g, sodium_g, vitamin_c_g, iron_mg
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(code) DO UPDATE SET
            name = excluded.name,
            brands = excluded.brands,
            energy_kcal = excluded.energy_kcal,
            protein_g = excluded.protein_g,
            carbohydrate_g = excluded.carbohydrate_g,
            fat_g = excluded.fat_g,
            fiber_g = excluded.fiber_g,
            sodium_g = excluded.sodium_g,
            vitamin_c_g = excluded.vitamin_c_g,
            iron_mg = excluded.iron_mg
    """, (
        product.get("code"),
        product.get("name"),
        product.get("brands"),
        product.get("energy_kcal", 0),
        product.get("protein_g", 0),
        product.get("carbohydrate_g", 0),
        product.get("fat_g", 0),
        product.get("fiber_g", 0),
        product.get("sodium_g", 0),
        product.get("vitamin_c_g", 0),
        product.get("iron_mg", 0)
    ))
    food_id = cursor.lastrowid
    conn.commit()
    cursor.close()
    return food_id


def create_default_user(conn, name="Student User"):
    """Create a default user profile with default targets."""
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO users (name, age, gender, weight, height, activity_level, daily_targets)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(name) DO NOTHING
    """, (name, 17, "male", 0, 0, "moderate", "CALORIES:2000,PROTEIN:50,CHOCARB:250,FAT:65,FIBER:30,SODIUM:2,VITC:90,IRON:18"))
    conn.commit()
    cursor.close()


def main_menu():
    """Display main menu loop."""
    conn = get_connection()
    try:
        init_db(conn)
        create_default_user(conn)
        from seed_data import seed
        n = seed(conn)
        if n:
            print(f"Seeded {n} foods for offline demo.")
    except DatabaseError as e:
        print(f"Database init failed: {e}")
        sys.exit(1)

    mode = "MySQL" if USE_MYSQL else "SQLite"
    print(f"Calorie Tracker ({mode} mode)")
    print("Menu:")
    print(f"  1. Search and log foods")
    print(f"  2. View today's summary")
    print(f"  3. Edit daily targets")
    print(f"  4. Report: high sodium foods")
    print(f"  5. Report: vitamin C source")
    print(f"  6. Report: meal breakdown (today)")
    print(f"  7. Report: weekly summary (7 days)")
    print(f"  8. Seed demo foods (offline)")
    print(f"  0. Exit")

    while True:
        choice = input("\nChoose (0-8): ").strip()
        if choice == "0":
            break
        elif choice == "1":
            search_menu(conn)
        elif choice == "2":
            summary_menu(conn)
        elif choice == "3":
            edit_targets_menu(conn)
        elif choice == "4":
            report_menu(conn, sodium=True)
        elif choice == "5":
            report_menu(conn, vitamin_c=True)
        elif choice == "6":
            meal_breakdown_menu(conn)
        elif choice == "7":
            weekly_summary_menu(conn)
        elif choice == "8":
            from seed_data import seed
            n = seed(conn)
            print(f"Seeded {n} foods for offline demo." if n else "Foods already seeded.")
        else:
            print("Invalid choice")
    conn.close()


def meal_breakdown_menu(conn):
    """Show each meal logged today with food name, quantity, and nutrient totals."""
    cursor = conn.cursor()
    cursor.execute("""
        SELECT
            f.name,
            m.served_quantity,
            f.energy_kcal * m.served_quantity / 100 AS calories,
            f.protein_g * m.served_quantity / 100 AS protein,
            f.carbohydrate_g * m.served_quantity / 100 AS carbs,
            f.fat_g * m.served_quantity / 100 AS fat,
            m.meal_time
        FROM meals m
        JOIN foods f ON m.food_id = f.id
        WHERE date(m.meal_time) = date('now', 'localtime')
        ORDER BY m.meal_time
    """)
    rows = cursor.fetchall()
    if not rows:
        print("No meals logged today.")
    else:
        headers = ["Food", "Qty (g)", "Calories", "Protein (g)", "Carbs (g)", "Fat (g)", "Time"]
        formatted = [
            (name, f"{qty:.0f}", f"{cal:.1f}", f"{pro:.1f}", f"{carb:.1f}", f"{fat:.1f}", time_str)
            for name, qty, cal, pro, carb, fat, time_str in rows
        ]
        print(format_sql_table(headers, formatted, title="Today's Meal Breakdown"))
    cursor.close()


def weekly_summary_menu(conn):
    """Show daily aggregates for the past 7 days."""
    cursor = conn.cursor()
    cursor.execute("""
        SELECT
            date(m.meal_time) AS day,
            SUM(f.energy_kcal * m.served_quantity / 100) AS calories,
            SUM(f.protein_g * m.served_quantity / 100) AS protein,
            SUM(f.carbohydrate_g * m.served_quantity / 100) AS carbs,
            SUM(f.fat_g * m.served_quantity / 100) AS fat
        FROM meals m
        JOIN foods f ON m.food_id = f.id
        WHERE date(m.meal_time) >= date('now', 'localtime', '-6 days')
        GROUP BY date(m.meal_time)
        ORDER BY day
    """)
    rows = cursor.fetchall()
    if not rows:
        print("No meals logged in the past 7 days.")
    else:
        headers = ["Date", "Calories (kcal)", "Protein (g)", "Carbs (g)", "Fat (g)"]
        formatted = [
            (day, f"{cal:.0f}", f"{pro:.1f}", f"{carb:.1f}", f"{fat:.1f}")
            for day, cal, pro, carb, fat in rows
        ]
        print(format_sql_table(headers, formatted, title="Weekly Summary (Last 7 Days)"))
    cursor.close()


def search_menu(conn):
    """Search and log food to meals table."""
    query = input("Search food (e.g. banana, nuts): ").strip()
    if not query:
        return
    try:
        products = search_foods(query)
    except HTTPError as e:
        print(f"API error: {e.msg} (HTTP {e.code}) — using local seed foods as fallback.")
        from seed_data import SEED_FOODS
        q = query.lower()
        products = [f for f in SEED_FOODS if q in (f.get("name") or "").lower()]
    except Exception as e:
        print(f"Unexpected error: {e} — using local seed foods as fallback.")
        from seed_data import SEED_FOODS
        q = query.lower()
        products = [f for f in SEED_FOODS if q in (f.get("name") or "").lower()]

    if not products:
        print("No results found.")
        return

    headers = ["#", "Food", "Brands", "Energy (kcal/100g)", "Protein (g)", "Carbs (g)", "Fat (g)"]
    rows = []
    for i, p in enumerate(products[:10], 1):
        rows.append((
            i,
            p.get("name") or "Unknown",
            (p.get("brands") or "")[:30],
            p.get("energy_kcal", 0),
            p.get("protein_g", 0),
            p.get("carbohydrate_g", 0),
            p.get("fat_g", 0),
        ))
    print("\nSearch Results:")
    print(format_sql_table(headers, rows))

    idx = input("\nEnter number to log (or type 0 to cancel): ").strip()
    try:
        idx = int(idx)
    except ValueError:
        print("Invalid input.")
        return

    if idx == 0:
        return
    if not (1 <= idx <= len(products)):
        print("Invalid item.")
        return

    product = products[idx - 1]
    food_id = insert_food(conn, product)

    quantity = input(f"Quantity (g) for {product.get('name', '?')}: ").strip()
    try:
        quantity = float(quantity)
    except ValueError:
        print("Invalid quantity, default: 100g")
        quantity = 100

    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO meals (user_id, food_id, meal_time, served_quantity, created_at)
        VALUES (1, ?, datetime('now', 'localtime'), ?, datetime('now', 'localtime'))
    """, (food_id, quantity))
    conn.commit()
    print(f"Logged {quantity}g of {product.get('name', '?')}.")


def summary_menu(conn):
    """Daily summary with % done vs daily targets."""
    cursor = conn.cursor()
    print("Today's summary (pending SQL: SELECT + JOIN + aggregates):")
    cursor.execute("""
        SELECT
            SUM(f.energy_kcal * m.served_quantity / 100) AS calories,
            SUM(f.protein_g * m.served_quantity / 100) AS protein,
            SUM(f.carbohydrate_g * m.served_quantity / 100) AS carbs,
            SUM(f.fat_g * m.served_quantity / 100) AS fat
        FROM meals m
        JOIN foods f ON m.food_id = f.id
        WHERE date(m.meal_time) = date('now', 'localtime')
    """)
    consumed = cursor.fetchone() or (0, 0, 0, 0)
    # SQLite returns None for SUM() when no rows match; normalize to 0.0
    consumed = tuple(float(v) if v is not None else 0.0 for v in consumed)
    # Read the targets edited via menu 3 (settings table); fall back to defaults.
    targets = _load_targets(conn)
    pct = lambda v, t: (v / t * 100) if t else 0

    headers = ["Metric", "Consumed", "Target", "% Done"]
    rows = [
        ("Calories (kcal)", f"{consumed[0]:.0f}", f"{targets['calories_kcal']}", f"{pct(consumed[0], targets['calories_kcal']):.0f}%"),
        ("Protein (g)", f"{consumed[1]:.0f}", f"{targets['protein_g']}", f"{pct(consumed[1], targets['protein_g']):.0f}%"),
        ("Carbohydrates (g)", f"{consumed[2]:.0f}", f"{targets['carbohydrate_g']}", f"{pct(consumed[2], targets['carbohydrate_g']):.0f}%"),
        ("Fat (g)", f"{consumed[3]:.0f}", f"{targets['fat_g']}", f"{pct(consumed[3], targets['fat_g']):.0f}%"),
    ]
    print(format_sql_table(headers, rows, title="Daily Summary"))
    cursor.close()


def _load_targets(conn):
    """Parse the daily_targets setting (KEY:VALUE,KEY:VALUE) into a dict.

    Falls back to config.DAILY_TARGETS when nothing is stored or the value is
    malformed, so the summary always shows real numbers.
    """
    cursor = conn.cursor()
    cursor.execute("SELECT value FROM settings WHERE key = 'daily_targets'")
    row = cursor.fetchone()
    cursor.close()
    raw = row[0] if row else None
    targets = {}
    if raw:
        for part in raw.split(","):
            if ":" not in part:
                continue
            key, _, val = part.partition(":")
            key = key.strip().lower()
            try:
                targets[key] = float(val.strip())
            except ValueError:
                continue
    # Map the short setting keys to the display keys used by the summary.
    aliases = {
        "calories": "calories_kcal", "calories_kcal": "calories_kcal",
        "protein": "protein_g", "protein_g": "protein_g",
        "carbs": "carbohydrate_g", "chocarb": "carbohydrate_g",
        "carbohydrate_g": "carbohydrate_g",
        "fat": "fat_g", "fat_g": "fat_g",
    }
    for src, dst in aliases.items():
        if src in targets and dst not in targets:
            targets[dst] = targets[src]
    defaults = {
        "calories_kcal": 2000,
        "protein_g": 50,
        "carbohydrate_g": 250,
        "fat_g": 65,
    }
    for k, v in defaults.items():
        targets.setdefault(k, v)
    return targets


def edit_targets_menu(conn):
    """Adjust daily targets and store in settings."""
    print("Current daily targets:")
    cursor = conn.cursor()
    cursor.execute("SELECT value FROM settings WHERE key = 'daily_targets'")
    row = cursor.fetchone() or ('CALORIES:2000,PROTEIN:50,CHOCARB:250,FAT:65,FIBER:30,SODIUM:2,VITC:90,IRON:18',)
    cursor.close()
    # Parse into dict for table display
    targets = {}
    for part in row[0].split(","):
        if ":" in part:
            k, _, v = part.partition(":")
            targets[k.strip()] = v.strip()
    print(format_kv_table(targets, title="Daily Targets"))

    print("\nExample: calories:1800,protein:60")
    new = input("Enter new targets (comma-separated key:value pairs, or press Enter to keep): ").strip()
    if not new:
        print("No changes.")
        return
    cursor = conn.cursor()
    cursor.execute("INSERT INTO settings (key, value) VALUES ('daily_targets', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (new,))
    conn.commit()
    cursor.close()
    print("Daily targets updated.")


def report_menu(conn, sodium=False, vitamin_c=False):
    """CBSE SQL chapter report: foods with metric above threshold."""
    cursor = conn.cursor()
    if sodium:
        threshold = 0.5
        metric = "sodium_g"
        unit = "g"
        unit_name = "Sodium"
    else:
        threshold = 50
        metric = "vitamin_c_g"
        unit = "mg"
        unit_name = "Vitamin C"

    cursor.execute(f"""
        SELECT
            f.name,
            {metric},
            f.brands
        FROM foods f
        WHERE {metric} >= {threshold}
        ORDER BY {metric} DESC
        LIMIT 10
    """)
    rows = cursor.fetchall()
    if not rows:
        print(f"No foods with {unit_name} >= {threshold}{unit} found.")
    else:
        headers = ["Food", f"{unit_name} ({unit})", "Brands"]
        formatted = [(name, val, (brands or "")[:40]) for name, val, brands in rows]
        print(format_sql_table(headers, formatted, title=f"Top {unit_name} Foods (>= {threshold}{unit})"))
    cursor.close()


if __name__ == "__main__":
    main_menu()