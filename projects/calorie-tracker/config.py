"""Configuration for calorie tracker.

Default mode: SQLite (works everywhere). Switch to MySQL by setting USE_MYSQL to True and filling the MySQL credentials.
"""
from pathlib import Path

BASE_DIR = Path(__file__).parent

# Database mode
USE_MYSQL = False  # Change to True for CBSE exam with XAMPP/WAMP MySQL server

# SQLite (default, works without installation)
DB_PATH = BASE_DIR / "data" / "tracker.db"

# MySQL (student demo server; fill these for your school exam)
# Example values for XAMPP: USER='root', PASSWORD='', HOST='127.0.0.1', PORT=3306
MYSQL_CONFIG = {
    "user": "root",
    "password": "",
    "host": "127.0.0.1",
    "port": 3306,
    "database": "calorie_tracker_db"
}

# API configuration
API_BASE = "https://world.openfoodfacts.org"
API_FOODS_ENDPOINT = "/cgi/search.pl"

# Macronutrient defaults for 100g (students can override per item)
DEFAULT_NUTRITION = {
    "energy_kcal": 0,
    "protein_g": 0,
    "carbohydrate_g": 0,
    "fat_g": 0,
    "fiber_g": 0,
    "sodium_g": 0,
    "vitamin_c_g": 0,
    "iron_mg": 0
}

# Daily targets (adjust for your age/BMI)
DAILY_TARGETS = {
    "calories_kcal": 2000,
    "protein_g": 50,
    "carbohydrate_g": 250,
    "fat_g": 65,
    "fiber_g": 30,
    "sodium_g": 2,
    "vitamin_c_mg": 90,
    "iron_mg": 18
}

# Display settings
MENU_WIDTH = 70
MENU_SEPARATOR = "─" * MENU_WIDTH