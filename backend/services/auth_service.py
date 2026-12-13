from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from auth.security import create_access_token, hash_password, verify_password
from repositories.user_repository import UserRepository
from schemas.auth import ForgotPasswordRequest, GoogleAuthRequest, LoginRequest, MessageResponse, RegisterRequest, TokenResponse, UserRead


class AuthService:
    def __init__(self, db: Session) -> None:
        self.users = UserRepository(db)

    def register(self, payload: RegisterRequest) -> UserRead:
        if self.users.get_by_email(payload.email):
            raise HTTPException(status_code=409, detail="Email is already registered")
        user = self.users.create(payload.name, payload.email, hash_password(payload.password))
        return UserRead.model_validate(user)

    def login(self, payload: LoginRequest) -> TokenResponse:
        user = self.users.get_by_email(payload.email)
        if not user or not verify_password(payload.password, user.password_hash):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
        return TokenResponse(access_token=create_access_token(str(user.id)))

    def forgot_password(self, payload: ForgotPasswordRequest) -> MessageResponse:
        return MessageResponse(message="If this email exists, password reset instructions will be sent.")

    def google_auth(self, _: GoogleAuthRequest) -> TokenResponse:
        raise HTTPException(status_code=501, detail="Google sign-in is not configured. Add Google OAuth client credentials first.")
