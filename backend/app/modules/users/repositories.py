import uuid

from sqlalchemy import Select, exists, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.users.models import User
from app.modules.users.schemas import UserFilters


class UserRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_by_id(self, user_id: uuid.UUID) -> User | None:
        return await self.session.get(User, user_id)

    async def get_by_email(self, email: str) -> User | None:
        stmt = select(User).where(User.email == email.strip().lower())
        return await self.session.scalar(stmt)

    async def email_exists(self, email: str) -> bool:
        stmt = select(exists().where(User.email == email.strip().lower()))
        return bool(await self.session.scalar(stmt))

    async def add(self, user: User) -> User:
        self.session.add(user)
        return await self.save(user)

    async def save(self, user: User) -> User:
        await self.session.flush()
        await self.session.refresh(user)
        return user

    def _filtered(self, f: UserFilters) -> Select:
        stmt = select(User)
        if f.search:
            pattern = f"%{f.search}%"
            stmt = stmt.where(
                or_(User.email.ilike(pattern), User.full_name.ilike(pattern))
            )
        if f.role:
            stmt = stmt.where(User.role == f.role)
        if f.is_active is not None:
            stmt = stmt.where(User.is_active.is_(f.is_active))
        return stmt

    async def search(self, f: UserFilters) -> tuple[list[User], int]:
        base = self._filtered(f)
        total = await self.session.scalar(
            select(func.count()).select_from(base.subquery())
        )
        stmt = base.order_by(User.email).offset((f.page - 1) * f.size).limit(f.size)
        items = (await self.session.scalars(stmt)).all()
        return list(items), total or 0
