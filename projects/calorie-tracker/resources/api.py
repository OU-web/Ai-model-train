"""Open Food Facts API wrapper.

Interface: fetch food data and normalize nutriments. Throws urllib.HTTPError on non-200.
"""
import urllib.request
import urllib.parse
import json
import os
import sys
import time
from typing import Dict, List, Optional, Any

# Allow running from project root: add parent dir to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from config import API_BASE, API_FOODS_ENDPOINT


def fetch_food_name_by_barcode(barcode: str) -> Optional[str]:
    """Return food product name from barcode. None if not found."""
    url = f"{API_BASE}/api/v0/product/{barcode}.json"
    req = urllib.request.Request(url, headers={"User-Agent": "calorie-tracker-cbse/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.load(resp)
            product = data.get("product", {})
            name = product.get("product_name")
            return name if name else None
    except Exception:
        return None


def search_foods(query: str, fields: Optional[List[str]] = None, retries: int = 2) -> List[Dict[str, Any]]:
    """Search for food items by name. Returns list of normalized product dicts.

    ``fields`` must be a comma-separated STRING: Open Food Facts parses the
    ``fields`` query parameter as a single value, so passing a Python list makes
    urlencode emit ``fields="['code', ...]"`` and the API silently drops every
    requested field except ``code``.
    """
    field_list = fields or [
        "code", "product_name", "brands", "nutriments",
        "serving_size", "serving_quantity"
    ]
    params = {
        "search_terms": query,
        "search_simple": 1,
        "action": "process",
        "json": 1,
        "page_size": 10,
        "fields": ",".join(field_list),
    }
    encoded = urllib.parse.urlencode(params)
    url = f"{API_BASE}{API_FOODS_ENDPOINT}?{encoded}"
    req = urllib.request.Request(url, headers={"User-Agent": "calorie-tracker-cbse/1.0"})

    last_exc = None
    for attempt in range(retries + 1):
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.load(resp)
                products = data.get("products", [])
                return [_normalize_product(p) for p in products]
        except urllib.error.HTTPError as e:
            last_exc = HTTPError(code=e.code, msg=e.msg, hdrs=e.headers, fp=e.fp)
            # 503/502/504: the API is rate-limited or overloaded — back off and retry.
            if e.code in (502, 503, 504) and attempt < retries:
                time.sleep(1.5 * (attempt + 1))
                continue
            raise
        except Exception as e:
            last_exc = Exception(f"API lookup failed: {e}")
            if attempt < retries:
                time.sleep(1.5 * (attempt + 1))
                continue
            raise


def _normalize_product(product: Dict[str, Any]) -> Dict[str, Any]:
    """Extract and normalize common nutriments from OpenFoodFacts fields."""
    nutriments = product.get("nutriments", {})
    normalized = {}

    # Energy per 100g
    for k in ["energy-kcal_100g", "energy-kcal", "energy-kcal_j"]:
        val = nutriments.get(k, 0)
        if val and val > 0:
            normalized["energy_kcal"] = float(val)
            break

    for key in ['protein_100g', 'proteins_100g', 'protein']:
        val = nutriments.get(key, 0)
        if val and val > 0:
            normalized["protein_g"] = float(val)
            break

    for key in ['carbohydrate_100g', 'carbohydrates_100g', 'carbohydrate']:
        val = nutriments.get(key, 0)
        if val and val > 0:
            normalized["carbohydrate_g"] = float(val)
            break

    for key in ['fat_100g', 'fatcontent_100g', 'fat']:
        val = nutriments.get(key, 0)
        if val and val > 0:
            normalized["fat_g"] = float(val)
            break

    normalized["fiber_g"] = float(nutriments.get("fiber_100g", 0))
    normalized["sodium_g"] = float(nutriments.get("sodium_100g", 0))
    # Open Food Facts spells this "vitamin-c" (hyphen), not "vitamin_c".
    normalized["vitamin_c_g"] = float(nutriments.get("vitamin-c_100g", 0))
    normalized["iron_mg"] = float(nutriments.get("iron_100g", 0))

    # General metadata
    return {
        "barcode": product.get("code"),
        "name": product.get("product_name"),
        "brands": product.get("brands"),
        **normalized
    }


class HTTPError(Exception):
    """Raised when API returns non-200 response."""
    def __init__(self, code: int, msg: str, hdrs, fp):
        super().__init__(f"HTTP {code}: {msg}")
        self.code = code
        self.msg = msg
        self.hdrs = hdrs
        self.fp = fp