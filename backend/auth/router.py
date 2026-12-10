from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from auth.security import create_access_token, require_admin, verify_admin_credentials

router = APIRouter(prefix="/auth", tags=["Auth"])


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    username: str


class AdminSessionResponse(BaseModel):
    username: str


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest):
    """Authenticate admin credentials and return a JWT bearer token."""
    if not verify_admin_credentials(payload.username, payload.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = create_access_token(subject=payload.username)
    return TokenResponse(access_token=token, username=payload.username)


@router.get("/me", response_model=AdminSessionResponse)
def get_current_admin(username: str = Depends(require_admin)):
    """Return the authenticated admin username."""
    return AdminSessionResponse(username=username)
