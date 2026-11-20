import asyncio
import json
from pathlib import Path

from app.core.security import hash_password
from app.db.session import SessionLocal, engine
from app.modules.users.models import Role, User
from app.modules.users.repositories import UserRepository
from app.modules.vendors.models import Vendor
from app.modules.vendors.repositories import VendorRepository
from app.modules.vendors.schemas import VendorCreate
from app.modules.rates.models import DeductionRate
from app.modules.rates.repositories import RateRepository
from app.modules.rates.schemas import RateCreate

DATA_DIR = Path(__file__).parent / "data"


DEMO_PASSWORD = "Demo@12345"
DEMO_USERS = [
    ("admin@levitax.com", "Nasrin Sultana", Role.ADMIN),
    ("accountant@levitax.com", "Rafiq Islam", Role.ACCOUNTANT),
    ("auditor@levitax.com", "Kamal Hossain", Role.AUDITOR),
]


async def seed_users(repo: UserRepository) -> User:
    created = 0
    for email, full_name, role in DEMO_USERS:
        if await repo.get_by_email(email):
            continue
        await repo.add(
            User(
                email=email,
                full_name=full_name,
                hashed_password=hash_password(DEMO_PASSWORD),
                role=role,
            )
        )
        created += 1
    print(f"Users: {created} created, {len(DEMO_USERS) - created} already existed.")
    admin = await repo.get_by_email(DEMO_USERS[0][0])
    assert admin is not None
    return admin


async def seed_vendors(repo: VendorRepository, admin: User) -> None:
    rows = json.loads((DATA_DIR / "vendors.json").read_text(encoding="utf-8"))
    created = 0
    for row in rows:
        is_active = row.pop("is_active", True)
        data = VendorCreate.model_validate(row)
        if await repo.get_by_name(data.name):
            continue
        await repo.add(
            Vendor(**data.model_dump(), is_active=is_active, created_by=admin.id)
        )
        created += 1
    print(f"Vendors: {created} created, {len(rows) - created} already existed.")


async def seed_rates(repo: RateRepository, admin: User) -> None:
    rows = json.loads((DATA_DIR / "rates.json").read_text(encoding="utf-8"))
    created = 0
    for row in rows:
        data = RateCreate.model_validate(row)
        if await repo.get_slab(data.service_code, data.fiscal_year, data.amount_from):
            continue
        await repo.add(DeductionRate(**data.model_dump(), created_by=admin.id))
        created += 1
    print(f"Rates: {created} created, {len(rows) - created} already existed.")


async def main() -> None:
    try:
        async with SessionLocal() as session:
            admin = await seed_users(UserRepository(session))
            await seed_vendors(VendorRepository(session), admin)
            await seed_rates(RateRepository(session), admin)
            await session.commit()
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
