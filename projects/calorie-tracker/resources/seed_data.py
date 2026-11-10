"""Seed foods for offline demo (fallback when Open Food Facts API is rate-limited)."""

SEED_FOODS = [
    {"code": "SEED001", "name": "Apple", "brands": "Generic", "energy_kcal": 52, "protein_g": 0.3,
     "carbohydrate_g": 14.0, "fat_g": 0.2, "fiber_g": 2.4, "sodium_g": 0.017, "vitamin_c_g": 4.6, "iron_mg": 0.1},
    {"code": "SEED002", "name": "Banana", "brands": "Generic", "energy_kcal": 89, "protein_g": 1.1,
     "carbohydrate_g": 23.0, "fat_g": 0.3, "fiber_g": 2.6, "sodium_g": 0.01, "vitamin_c_g": 8.7, "iron_mg": 0.3},
    {"code": "SEED003", "name": "Brown Rice", "brands": "Generic", "energy_kcal": 112, "protein_g": 2.6,
     "carbohydrate_g": 23.0, "fat_g": 0.9, "fiber_g": 1.8, "sodium_g": 0.004, "vitamin_c_g": 0, "iron_mg": 0.3},
    {"code": "SEED004", "name": "Chicken Breast", "brands": "Generic", "energy_kcal": 165, "protein_g": 31.0,
     "carbohydrate_g": 0, "fat_g": 3.6, "fiber_g": 0, "sodium_g": 0.074, "vitamin_c_g": 0, "iron_mg": 1.0},
    {"code": "SEED005", "name": "Egg", "brands": "Generic", "energy_kcal": 155, "protein_g": 13.0,
     "carbohydrate_g": 1.1, "fat_g": 11.0, "fiber_g": 0, "sodium_g": 0.12, "vitamin_c_g": 0, "iron_mg": 1.9},
    {"code": "SEED006", "name": "Milk", "brands": "Generic", "energy_kcal": 42, "protein_g": 3.4,
     "carbohydrate_g": 5.0, "fat_g": 1.0, "fiber_g": 0, "sodium_g": 0.04, "vitamin_c_g": 0, "iron_mg": 0.02},
    {"code": "SEED007", "name": "Almonds", "brands": "Generic", "energy_kcal": 576, "protein_g": 21.0,
     "carbohydrate_g": 22.0, "fat_g": 49.0, "fiber_g": 12.0, "sodium_g": 0.001, "vitamin_c_g": 0, "iron_mg": 3.7},
    {"code": "SEED008", "name": "Broccoli", "brands": "Generic", "energy_kcal": 34, "protein_g": 2.8,
     "carbohydrate_g": 7.0, "fat_g": 0.4, "fiber_g": 2.6, "sodium_g": 0.033, "vitamin_c_g": 89.2, "iron_mg": 0.7},
    {"code": "SEED009", "name": "Orange", "brands": "Generic", "energy_kcal": 47, "protein_g": 0.9,
     "carbohydrate_g": 12.0, "fat_g": 0.1, "fiber_g": 2.4, "sodium_g": 0.001, "vitamin_c_g": 53.2, "iron_mg": 0.1},
    {"code": "SEED010", "name": "Chips", "brands": "Generic", "energy_kcal": 530, "protein_g": 7.0,
     "carbohydrate_g": 53.0, "fat_g": 33.0, "fiber_g": 3.5, "sodium_g": 0.5, "vitamin_c_g": 0, "iron_mg": 1.5},
]


def seed(conn):
    """Insert seed foods if the foods table is empty."""
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM foods")
    if cursor.fetchone()[0] > 0:
        cursor.close()
        return 0
    # Import insert_food from main (handles both project-root and resources/ cwd)
    import os, sys
    _HERE = os.path.dirname(os.path.abspath(__file__))
    sys.path.insert(0, _HERE)
    sys.path.insert(0, os.path.dirname(_HERE))
    from main import insert_food
    for food in SEED_FOODS:
        insert_food(conn, food)
    cursor.close()
    return len(SEED_FOODS)