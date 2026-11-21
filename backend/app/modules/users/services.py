import asyncio
import uuid

from sqlalchemy.exc import IntegrityError

from app.core.exceptions.errors import (
    AuthenticationError,
    ConflictError,
    NotFoundError,
    PermissionDeniedError,
)
from app.core.security import (
    DUMMY_HASH,
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from app.modules.users.models import User
from app.modules.users.repositories import UserRepository
from app.modules.users.schemas import (
    TokenResponse,
    UserAdminUpdate,
    UserCreate,
    UserFilters,
    UserPage,
    UserResponse,
)

EMAIL_TAKEN_MESSAGE = "An account with this email already exists."
TOKEN_INVALID_MESSAGE = "Invalid or expired token."
ACCOUNT_DISABLED_MESSAGE = "This account has been deactivated."


class UserService:
    def __init__(self, repo: UserRepository) -> None:
        self.repo = repo

    async def register(self, data: UserCreate) -> User:
        if await self.repo.email_exists(data.email):
            raise ConflictError(EMAIL_TAKEN_MESSAGE, code="EMAIL_TAKEN")

        hashed = await asyncio.to_thread(hash_password, data.password)
        user = User(email=data.email, full_name=data.full_name, hashed_password=hashed)
        try:
            return await self.repo.add(user)
        except IntegrityError as exc:
            raise ConflictError(EMAIL_TAKEN_MESSAGE, code="EMAIL_TAKEN") from exc

    async def authenticate(self, email: str, password: str) -> User:
        user = await self.repo.get_by_email(email)
        if user is None:
            await asyncio.to_thread(verify_password, password, DUMMY_HASH)
            raise AuthenticationError()

        if not await asyncio.to_thread(verify_password, password, user.hashed_password):
            raise AuthenticationError()

        self._ensure_active(user)
        return user

    def issue_token(self, user: User) -> TokenResponse:
        token, expires_in = create_access_token(user.id)
        return TokenResponse(access_token=token, expires_in=expires_in)

    async def get_user_from_token(self, token: str | None) -> User:
        if not token:
            raise AuthenticationError("Not authenticated.", code="NOT_AUTHENTICATED")
        user_id = decode_access_token(token)
        if user_id is None:
            raise AuthenticationError(TOKEN_INVALID_MESSAGE, code="TOKEN_INVALID")
        user = await self.repo.get_by_id(user_id)
        if user is None:
            raise AuthenticationError(TOKEN_INVALID_MESSAGE, code="TOKEN_INVALID")
        self._ensure_active(user)
        return user

    async def get_user(self, user_id: uuid.UUID) -> User:
        user = await self.repo.get_by_id(user_id)
        if user is None:
            raise NotFoundError("User", user_id)
        return user

    async def list_users(self, filters: UserFilters) -> UserPage:
        items, total = await self.repo.search(filters)
        return UserPage(
            items=[UserResponse.model_validate(u) for u in items],
            total=total,
            page=filters.page,
            size=filters.size,
        )

    async def update_user(
        self, user_id: uuid.UUID, data: UserAdminUpdate, admin: User
    ) -> User:
        user = await self.get_user(user_id)
        changes = data.model_dump(exclude_unset=True)
        if user.id == admin.id and changes:
            raise PermissionDeniedError(
                "You cannot change your own role or status.",
                code="CANNOT_MODIFY_SELF",
            )
        for field, value in changes.items():
            setattr(user, field, value)
        return await self.repo.save(user)

    @staticmethod
    def _ensure_active(user: User) -> None:
        if not user.is_active:
            raise PermissionDeniedError(
                ACCOUNT_DISABLED_MESSAGE, code="ACCOUNT_DISABLED"
            )
