"""CBSE C10+C11 Practical: Calorie Tracker (SQLite + Terminal)
Simple console app — search foods, log meals, view SQL tables.
Run: python main.py
"""
import sqlite3
import urllib.request
import urllib.parse
import json
import time
from datetime import date

DB = "tracker.db"

# ─── Offline seed data ───────────────────────────────────────────────────────
SEED_FOODS = [
    ("SEED001", "Apple",        "Generic", 52,   0.3,  14,   0.2,  2.4,  0.017,  4.6,  0.1),
    ("SEED002", "Banana",      "Generic", 89,   1.1,  23,   0.3,  2.6,  0.01,   8.7,  0.3),
    ("SEED003", "Brown Rice",  "Generic", 112,  2.6,  23,   0.9,  1.8,  0.004,  0,    0.3),
    ("SEED004", "Chicken Breast", "Generic", 165, 31,   0,    3.6,  0,    0.074,  0,    1.0),
    ("SEED005", "Egg",         "Generic", 155,  13,   1.1,  11,   0,    0.12,   0,    1.9),
    ("SEED006", "Milk",        "Generic", 42,   3.4,  5,    1,    0,    0.04,   0,    0.02),
    ("SEED007", "Almonds",     "Generic", 576,  21,   22,   49,   12,   0.001,  0,    3.7),
    ("SEED008", "Broccoli",    "Generic", 34,   2.8,  7,    0.4,  2.6,  0.033,  89.2, 0.7),
    ("SEED009", "Orange",      "Generic", 47,   0.9,  12,   0.1,  2.4,  0.001,  53.2, 0.1),
    ("SEED010", "Chips",       "Generic", 530,  7,    53,   33,   3.5,  0.5,    0,    1.5),
]

DEFAULT_TARGETS = (2000, 50, 250, 65)  # calories, protein_g, carbs_g, fat_g


# ─── Table Formatter ─────────────────────────────────────────────────────────
def show_table(headers, rows, title=None):
    """Print data as an ASCII SQL table."""
    if not rows:
        widths = [len(h) for h in headers]
    else:
        widths = [max(len(h), max(len(str(r[i])) for r in rows))
                  for i, h in enumerate(headers)]
    sep = "+" + "+".join("-" * (w + 2) for w in widths) + "+"
    hdr = "|" + "|".join(f" {h.ljust(w)} " for h, w in zip(headers, widths)) + "|"
    data = [
        "|" + "|".join(f" {str(r[i]).ljust(widths[i])} " for i in range(len(headers))) + "|"
        for r in rows
    ]
    lines = ([title] if title else []) + [sep, hdr, sep] + data + [sep]
    lines.append(f"({len(rows)} row{'s' if len(rows) != 1 else ''})")
    print("\n".join(lines))


# ─── Database Helpers ────────────────────────────────────────────────────────
def init_db():
    conn = sqlite3.connect(DB)
    c = conn.cursor()
    c.execute("""CREATE TABLE IF NOT EXISTS foods (
        id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE, name TEXT, brands TEXT,
        energy_kcal REAL, protein_g REAL, carbohydrate_g REAL, fat_g REAL,
        fiber_g REAL, sodium_g REAL, vitamin_c_g REAL, iron_mg REAL)""")
    c.execute("""CREATE TABLE IF NOT EXISTS meals (
        id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, food_id INTEGER,
        meal_time TEXT, served_quantity REAL, created_at TEXT)""")
    c.execute("CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)")
    c.execute("SELECT COUNT(*) FROM foods")
    if c.fetchone()[0] == 0:
        c.executemany(
            "INSERT OR IGNORE INTO foods "
            "(code,name,brands,energy_kcal,protein_g,carbohydrate_g,fat_g,"
            "fiber_g,sodium_g,vitamin_c_g,iron_mg) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
            SEED_FOODS)
        print(f"\n[+] Seeded {len(SEED_FOODS)} demo foods for offline use.\n")
    conn.commit()
    conn.close()


def get_targets():
    """Return (calories, protein, carbs, fat) targets from DB or defaults."""
    try:
        conn = sqlite3.connect(DB)
        c = conn.cursor()
        c.execute("SELECT value FROM settings WHERE key='daily_targets'")
        row = c.fetchone()
        conn.close()
        if row and row[0]:
            tgt = {}
            for part in row[0].split(","):
                if ":" in part:
                    k, _, v = part.partition(":")
                    tgt[k.strip().lower()] = float(v.strip())
            aliases = {"calories": 0, "protein": 1, "chocarb": 2, "carbs": 2, "fat": 3}
            vals = []
            for idx in range(4):
                label = ["calories", "protein", "carbs", "fat"][idx]
                vals.append(tgt.get(label, DEFAULT_TARGETS[idx]))
            return tuple(vals)
    except Exception:
        pass
    return DEFAULT_TARGETS


# ─── API Search ──────────────────────────────────────────────────────────────
def search_api(query, retries=2):
    params = urllib.parse.urlencode({
        "search_terms": query, "search_simple": 1, "action": "process",
        "json": 1, "page_size": 10,
        "fields": "code,product_name,brands,nutriments"})
    url = "https://world.openfoodfacts.org/cgi/search.pl?" + params
    req = urllib.request.Request(url, headers={"User-Agent": "cbse-calorie-tracker/1.0"})
    for attempt in range(retries + 1):
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.load(resp)
                return [norm(p) for p in data.get("products", [])]
        except urllib.error.HTTPError as e:
            if e.code in (502, 503, 504) and attempt < retries:
                time.sleep(1.5 * (attempt + 1))
                continue
            break
        except Exception:
            if attempt < retries:
                time.sleep(1.5 * (attempt + 1))
                continue
            break
    return None


def norm(p):
    n = p.get("nutriments") or {}
    def find(keys, default=0):
        for k in keys:
            v = n.get(k)
            if v and v > 0: return float(v)
        return default
    return {
        "name":           p.get("product_name"),
        "code":           p.get("code"),
        "brands":         p.get("brands", ""),
        "energy_kcal":    find(["energy-kcal_100g", "energy-kcal"]),
        "protein_g":      find(["proteins_100g", "protein"]),
        "carbohydrate_g": find(["carbohydrates_100g", "carbohydrate"]),
        "fat_g":          find(["fat_100g", "fat"]),
        "fiber_g":        n.get("fiber_100g", 0) or 0,
        "sodium_g":       n.get("sodium_100g", 0) or 0,
        "vitamin_c_g":    n.get("vitamin-c_100g", 0) or 0,   # hyphen!
        "iron_mg":        n.get("iron_100g", 0) or 0,
    }


# ─── Menu Functions ──────────────────────────────────────────────────────────
def log_food():
    query = input("\nEnter food name (e.g. apple, pasta): ").strip()
    if not query:
        return
    results = search_api(query)
    # Fallback to seed data on API failure or no match
    if not results:
        q = query.lower()
        results = [{
            "name": f[1], "code": f[0], "brands": f[2], "energy_kcal": f[3],
            "protein_g": f[4], "carbohydrate_g": f[5], "fat_g": f[6],
            "fiber_g": f[7], "sodium_g": f[8], "vitamin_c_g": f[9], "iron_mg": f[10],
        } for f in SEED_FOODS if q in f[1].lower()]
    if not results:
        print("[!] No matching foods found.")
        return
    rows = [(i+1, p["name"] or "?", (p.get("brands","") or "-")[:25],
             round(p.get("energy_kcal", 0), 1),
             round(p.get("protein_g", 0), 1),
             round(p.get("carbohydrate_g", 0), 1),
             round(p.get("fat_g", 0), 1))
            for i, p in enumerate(results[:10])]
    show_table(["#", "Food", "Brands", "Kcal", "Prot(g)", "Carb(g)", "Fat(g)"],
               rows, "Search Results")
    choice = input("\nChoose item number to log (0 = cancel): ").strip()
    try:
        idx = int(choice)
    except ValueError:
        print("[!] Invalid number.")
        return
    if idx == 0:
        return
    if not (1 <= idx <= len(rows)):
        print("[!] Invalid selection.")
        return
    picked = results[idx - 1]
    quantity = input(f"Quantity in grams for {picked['name']} (default 100): ").strip()
    try:
        qty = float(quantity) if quantity else 100
    except ValueError:
        qty = 100
    conn = sqlite3.connect(DB)
    c = conn.cursor()
    c.execute("""INSERT INTO foods (code,name,brands,energy_kcal,protein_g,
                 carbohydrate_g,fat_g,fiber_g,sodium_g,vitamin_c_g,iron_mg)
                 VALUES (?,?,?,?,?,?,?,?,?,?,?)
                 ON CONFLICT(code) DO UPDATE SET
                 name=excluded.name, brands=excluded.brands,
                 energy_kcal=excluded.energy_kcal, protein_g=excluded.protein_g,
                 carbohydrate_g=excluded.carbohydrate_g, fat_g=excluded.fat_g,
                 fiber_g=excluded.fiber_g, sodium_g=excluded.sodium_g,
                 vitamin_c_g=excluded.vitamin_c_g, iron_mg=excluded.iron_mg""",
              (picked["code"], picked["name"], picked.get("brands",""),
               picked.get("energy_kcal",0), picked.get("protein_g",0),
               picked.get("carbohydrate_g",0), picked.get("fat_g",0),
               picked.get("fiber_g",0), picked.get("sodium_g",0),
               picked.get("vitamin_c_g",0), picked.get("iron_mg",0)))
    conn.commit()
    c.execute("SELECT id FROM foods WHERE code=?", (picked["code"],))
    fid = c.fetchone()[0]
    now = date.today().isoformat() + " " + time.strftime("%H:%M:%S")
    c.execute("INSERT INTO meals (user_id, food_id, meal_time, served_quantity, created_at) "
              "VALUES (1, ?, ?, ?, ?)", (fid, now, qty, now))
    conn.commit()
    conn.close()
    kcal = picked.get("energy_kcal", 0) * qty / 100
    print(f"[+] Logged {qty:.0f}g of {picked['name']} -> {kcal:.0f} kcal added.")


def daily_summary():
    conn = sqlite3.connect(DB)
    c = conn.cursor()
    today = date.today().isoformat()
    c.execute("""SELECT
        COALESCE(SUM(f.energy_kcal * m.served_quantity / 100), 0),
        COALESCE(SUM(f.protein_g * m.served_quantity / 100), 0),
        COALESCE(SUM(f.carbohydrate_g * m.served_quantity / 100), 0),
        COALESCE(SUM(f.fat_g * m.served_quantity / 100), 0)
        FROM meals m JOIN foods f ON m.food_id = f.id
        WHERE date(m.meal_time) = ?""", (today,))
    consumed = list(c.fetchone())
    conn.close()
    targets = get_targets()
    pct = lambda c, t: (c / t * 100) if t else 0
    rows = [
        (f"{consumed[0]:.0f}", str(int(targets[0])),   f"{pct(consumed[0], targets[0]):.0f}%"),
        (f"{consumed[1]:.1f}", str(int(targets[1])),   f"{pct(consumed[1], targets[1]):.1f}%"),
        (f"{consumed[2]:.1f}", str(int(targets[2])),   f"{pct(consumed[2], targets[2]):.1f}%"),
        (f"{consumed[3]:.1f}", str(int(targets[3])),   f"{pct(consumed[3], targets[3]):.1f}%"),
    ]
    show_table(["Consumed", "Target", "% Done"], rows, "Today's Summary")


def edit_targets():
    targets = get_targets()
    rows = [
        ("Calories (kcal)",  str(targets[0])),
        ("Protein (g)",      str(targets[1])),
        ("Carbohydrates (g)", str(targets[2])),
        ("Fat (g)",          str(targets[3])),
    ]
    show_table(["Metric", "Value"], rows, "Current Daily Targets")
    new = input("\nNew targets? (e.g. calories:1800,protein:60, Enter to keep): ").strip()
    if not new:
        print("[i] No change.")
        return
    try:
        conn = sqlite3.connect(DB)
        c = conn.cursor()
        c.execute("INSERT INTO settings(key,value) VALUES('daily_targets',?) "
                  "ON CONFLICT(key) DO UPDATE SET value=excluded.value", (new,))
        conn.commit()
        conn.close()
        print("[+] Targets updated.")
    except Exception as e:
        print(f"[!] Save error: {e}")


def report_sodium():
    conn = sqlite3.connect(DB)
    c = conn.cursor()
    c.execute("SELECT name, sodium_g, brands FROM foods WHERE sodium_g >= 0.5 ORDER BY sodium_g DESC LIMIT 10")
    rows = [(n, round(s, 2), (b or "-")[:25]) for n, s, b in c.fetchall()]
    conn.close()
    if not rows:
        print("[i] No high-sodium foods in database.")
    else:
        show_table(["Food", "Sodium (g)", "Brands"], rows, "High Sodium Foods (>= 0.5 g)")


def report_vitc():
    conn = sqlite3.connect(DB)
    c = conn.cursor()
    c.execute("SELECT name, vitamin_c_g, brands FROM foods WHERE vitamin_c_g >= 50 ORDER BY vitamin_c_g DESC LIMIT 10")
    rows = [(n, round(v, 1), (b or "-")[:25]) for n, v, b in c.fetchall()]
    conn.close()
    if not rows:
        print("[i] No high-vitamin-C foods in database.")
    else:
        show_table(["Food", "Vitamin C (mg)", "Brands"], rows, "Vitamin C Sources (>= 50 mg)")


def meal_breakdown():
    conn = sqlite3.connect(DB)
    c = conn.cursor()
    today = date.today().isoformat()
    c.execute("""SELECT f.name, m.served_quantity,
                 ROUND(f.energy_kcal * m.served_quantity / 100, 1),
                 ROUND(f.protein_g * m.served_quantity / 100, 1),
                 ROUND(f.carbohydrate_g * m.served_quantity / 100, 1),
                 ROUND(f.fat_g * m.served_quantity / 100, 1),
                 SUBSTR(m.meal_time, 12, 8)
                 FROM meals m JOIN foods f ON m.food_id = f.id
                 WHERE date(m.meal_time) = ? ORDER BY m.meal_time""", (today,))
    rows = c.fetchall()
    conn.close()
    if not rows:
        print("[i] No meals logged today.")
    else:
        show_table(["Food", "Qty(g)", "Kcal", "Prot(g)", "Carb(g)", "Fat(g)", "Time"],
                   rows, "Today's Meals")


def weekly_summary():
    conn = sqlite3.connect(DB)
    c = conn.cursor()
    c.execute("""SELECT date(m.meal_time),
                 ROUND(SUM(f.energy_kcal * m.served_quantity / 100), 0),
                 ROUND(SUM(f.protein_g * m.served_quantity / 100), 1),
                 ROUND(SUM(f.carbohydrate_g * m.served_quantity / 100), 1),
                 ROUND(SUM(f.fat_g * m.served_quantity / 100), 1)
                 FROM meals m JOIN foods f ON m.food_id = f.id
                 WHERE m.meal_time >= date('now', 'localtime', '-6 days')
                 GROUP BY date(m.meal_time) ORDER BY date(m.meal_time)""")
    rows = c.fetchall()
    conn.close()
    if not rows:
        print("[i] No meals logged this week.")
    else:
        show_table(["Date", "Calories", "Prot(g)", "Carb(g)", "Fat(g)"],
                   rows, "Weekly Summary (7 Days)")


# ─── Main Loop ───────────────────────────────────────────────────────────────
def main():
    init_db()
    while True:
        print("\n" + "=" * 50)
        print("         CALORIE TRACKER (SQLite)")
        print("=" * 50)
        print("  1. Search & log a food")
        print("  2. Today's summary")
        print("  3. Edit daily targets")
        print("  4. Report: High sodium foods")
        print("  5. Report: Vitamin C sources")
        print("  6. Meal breakdown (today)")
        print("  7. Weekly summary (7 days)")
        print("  0. Exit")
        ch = input("\nChoice (0-7): ").strip()
        menu = {
            "1": log_food, "2": daily_summary, "3": edit_targets,
            "4": report_sodium, "5": report_vitc,
            "6": meal_breakdown, "7": weekly_summary,
        }
        (menu.get(ch) or (lambda: None))()
        if ch == "0":
            print("\nBye!")
            break


if __name__ == "__main__":
    main()
