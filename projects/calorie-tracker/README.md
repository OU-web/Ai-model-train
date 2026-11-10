# Calorie Tracker — Class 12 CBSE Practical

**Type:** Python + SQL (MySQL/SQLite) + Free nutrition API

## Goal

Log foods, track calories/macros/micros against daily targets, and generate SQL-based reports that demonstrate your database chapter.

## Chapters Covered

- **Python:** Functions, modules, exception handling, I/O
- **SQL:** Tables, INSERT, SELECT, JOIN, GROUP BY, HAVING, aggregations, filters
- **Information Practices (Optional):** APIs, web scraping, data storage

## Installation

1. **Python 3.14** (or any 3.x)
2. **Packages:**
   ```bash
   pip install mysql-connector-python python-dotenv
   ```
3. **Docker (optional):** Run MySQL 8 in Docker for sync exams:
   ```bash
   docker run -d -p 3306:3306 --name mysql-dev mysql:8
   ```
   or install XAMPP/WAMP with MySQL.

## Usage

### Run the Tracker (SQLite mode — works without MySQL)
```bash
cd projects/calorie-tracker
python resources/main.py
```
Or from the project root:
```bash
python -m resources.main
```

### Run with MySQL (for CBSE exam state)
Edit `config.py` and set:
```python
USE_MYSQL = True
MYSQL_CONFIG = {
    "user": "root",
    "password": "",  # Your MySQL root password
    "host": "127.0.0.1",
    "port": 3306,
    "database": "calorie_tracker_db"
}
```
Create the MySQL database:
```sql
CREATE DATABASE calorie_tracker_db;
```

## Features

1. **Search foods** via Open Food Facts API (no API key required)
2. **Log meals** with quantity
3. **Daily summary** of consumed calories/macros vs targets
4. **Weekly/SQL-reports:** Top items by metric, high-sodium, vitamin C sources
5. **Target editing** (per-learner customization)

## Database Schema (MySQL flavor)

### `foods` table
```
id, code, name, brands,
energy_kcal, protein_g, carbohydrate_g, fat_g,
fiber_g, sodium_g, vitamin_c_g, iron_mg
```

### `meals` table
```
id, user_id, food_id,
meal_time, served_quantity, created_at
```

### `users` table
```
id, name, age, gender,
weight, height, activity_level, daily_targets (JSON)
```

### `settings` table
```
key (PRIMARY KEY), value (JSON string)
```

## CBSE SQL Report Ideas

1. **Top 5 high-sodium foods** (sodium_g ≥ 0.5)
2. **Top vitamin C sources** (vitamin_c_g ≥ 50)
3. **Meals contributing most calories** (JOIN meals + foods, ORDER BY)
4. **Average protein per food** (GROUP BY, HAVING AVG > x)
5. **Daily calorie trends** (GROUP BY DATE, JOIN meals + foods)

## Troubleshooting

- **API 503 / 502 / 504:** Open Food Facts may be rate-limited or overloaded. The tracker now retries automatically with a short back-off. If it keeps failing, try again later or use offline seed foods (menu 6).
- **MySQL connection refused:** Ensure MySQL service is running (XAMPP/WAMP or Docker).
- **Module not found:** Run `pip install mysql-connector-python python-dotenv`.
- **Search shows "Unknown / 0 kcal":** This happens when the API returns malformed responses. The tracker falls back to offline seed foods automatically.
- **Summary shows wrong targets:** Edit daily targets via menu 3; the summary reads the updated values immediately.

## Commit Messages (Git checkpoints)

- `feat: scaffold app with SQLite + Open Food Facts API`
- `feat: add meal logging and daily summary with SQL aggregations`
- `feat: MySQL config template and schema`
- `docs: CBSE SQL reportscheatsheet`