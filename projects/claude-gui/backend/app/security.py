"""Simple middleware to protect backend API endpoints."""
import os
import secrets
from fastapi import Request, HTTPException

# Generate a startup token.
API_TOKEN = secrets.token_hex(32)

async def verify_request(request: Request):
    # Skip for browser preflight or local dev bypass if needed
    if request.method == "OPTIONS":
        return

    token = request.headers.get("X-API-TOKEN")
    if token != API_TOKEN:
        raise HTTPException(status_code=403, detail="Invalid API token")
