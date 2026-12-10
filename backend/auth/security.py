import base64
import hashlib
import hmac
import json
import os
import time
from typing import Any

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

_bearer_scheme = HTTPBearer(auto_error=False)


def _get_jwt_secret() -> str:
    return os.environ.get("JWT_SECRET", "dev-insecure-secret-change-me")


def _get_admin_username() -> str:
    return os.environ.get("ADMIN_USERNAME", "admin")


def _get_admin_password() -> str:
    return os.environ.get("ADMIN_PASSWORD", "navegacoes-admin")


def _get_token_ttl_seconds() -> int:
    raw = os.environ.get("JWT_EXPIRE_SECONDS", "86400")
    try:
        return max(60, int(raw))
    except ValueError:
        return 86400


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(segment: str) -> bytes:
    padding = "=" * (-len(segment) % 4)
    return base64.urlsafe_b64decode(segment + padding)


def verify_admin_credentials(username: str, password: str) -> bool:
    """Verify admin credentials using constant-time comparison."""
    expected_user = _get_admin_username()
    expected_pass = _get_admin_password()
    user_ok = hmac.compare_digest(username.encode("utf-8"), expected_user.encode("utf-8"))
    pass_ok = hmac.compare_digest(password.encode("utf-8"), expected_pass.encode("utf-8"))
    return user_ok and pass_ok


def create_access_token(subject: str, expires_in: int | None = None) -> str:
    """Create a signed HS256 JWT access token."""
    ttl = expires_in if expires_in is not None else _get_token_ttl_seconds()
    now = int(time.time())
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "sub": subject,
        "iat": now,
        "exp": now + ttl,
        "role": "admin",
    }
    header_b64 = _b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    signature = hmac.new(_get_jwt_secret().encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{header_b64}.{payload_b64}.{_b64url_encode(signature)}"


def decode_access_token(token: str) -> dict[str, Any]:
    """Verify and decode an HS256 JWT access token."""
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired authentication token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    parts = token.split(".")
    if len(parts) != 3:
        raise unauthorized

    header_b64, payload_b64, sig_b64 = parts
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    expected_sig = hmac.new(_get_jwt_secret().encode("utf-8"), signing_input, hashlib.sha256).digest()
    try:
        provided_sig = _b64url_decode(sig_b64)
    except Exception as exc:
        raise unauthorized from exc

    if not hmac.compare_digest(provided_sig, expected_sig):
        raise unauthorized

    try:
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
    except Exception as exc:
        raise unauthorized from exc

    if not isinstance(payload, dict) or "sub" not in payload or "exp" not in payload:
        raise unauthorized

    if int(payload["exp"]) < int(time.time()):
        raise unauthorized

    return payload


def require_admin(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> str:
    """FastAPI dependency enforcing an authenticated admin Bearer token."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Admin authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    payload = decode_access_token(credentials.credentials)
    return str(payload["sub"])
