import asyncio
import json
import random
from datetime import date
from decimal import Decimal
from pathlib import Path

from app.core.security import hash_password
from app.db.session import SessionLocal, engine
from app.modules.payments.repositories import PaymentRepository
from app.modules.payments.schemas import DepositRequest, PaymentCreate
from app.modules.payments.services import PaymentService
from app.modules.rates.models import DeductionRate
from app.modules.rates.repositories import RateRepository
from app.modules.rates.schemas import RateCreate
from app.modules.users.models import Role, User
from app.modules.users.repositories import UserRepository
from app.modules.vendors.models import Vendor
from app.modules.vendors.repositories import VendorRepository
from app.modules.vendors.schemas import VendorCreate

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


VENDOR_SERVICES = {
    "Karnaphuli Consulting Ltd": ("CONSULTANCY", 50_000, 400_000),
    "Padma Cleaning Services": ("CLEANING", 30_000, 120_000),
    "Shapla Printing & Packaging": ("PRINTING", 20_000, 250_000),
    "Meghna Office Supplies": ("SUPPLY", 80_000, 2_800_000),
    "Jamuna Transport Co.": ("TRANSPORT", 25_000, 180_000),
    "Dr. Farhana Rahman": ("CONSULTANCY", 40_000, 150_000),
    "Surma IT Solutions Ltd": ("IT_SERVICES", 60_000, 600_000),
    "Abdul Karim (Landlord)": ("RENT", 85_000, 85_000),
    "Gram Unnayan Sangstha": ("CONSULTANCY", 30_000, 200_000),
}
VAT_RATE = Decimal("0.15")


async def seed_payments(session, admin: User) -> None:
    payments = PaymentRepository(session)
    if await payments.count() > 0:
        print("Payments: already seeded, skipped.")
        return

    vendors = VendorRepository(session)
    service = PaymentService(payments, vendors, RateRepository(session))
    rng = random.Random(2026)
    created = 0

    karnaphuli = await vendors.get_by_name("Karnaphuli Consulting Ltd")
    assert karnaphuli is not None
    await service.create(
        PaymentCreate(
            vendor_id=karnaphuli.id,
            service_code="CONSULTANCY",
            invoice_no="KCL-2026-114",
            base_amount=Decimal("100000.00"),
            vat_amount=Decimal("15000.00"),
            payment_date=date(2026, 11, 4),
            description="Tax advisory, October 2026",
        ),
        admin,
    )
    created += 1

    names = list(VENDOR_SERVICES)
    for month in range(7, 12):
        for n in range(1, 13):
            name = rng.choice(names)
            code, low, high = VENDOR_SERVICES[name]
            vendor = await vendors.get_by_name(name)
            assert vendor is not None
            base = Decimal(rng.randrange(low, high + 1, 100) if high > low else low)
            last_day = 15 if month == 11 else 28
            payment = await service.create(
                PaymentCreate(
                    vendor_id=vendor.id,
                    service_code=code,
                    invoice_no=f"INV-2026{month:02d}-{n:03d}",
                    base_amount=base,
                    vat_amount=(base * VAT_RATE).quantize(Decimal("0.01")),
                    payment_date=date(2026, month, rng.randint(1, last_day)),
                    description=f"{code.replace('_', ' ').title()} bill",
                ),
                admin,
            )
            created += 1

            if month <= 9 or (month == 10 and rng.random() < 0.5):
                await service.deposit(
                    payment.id,
                    DepositRequest(
                        tds_challan_no=(
                            f"TC-{month:02d}{n:03d}" if payment.tds_amount > 0 else None
                        ),
                        vds_challan_no=(
                            f"VC-{month:02d}{n:03d}" if payment.vds_amount > 0 else None
                        ),
                        deposited_on=date(2026, month + 1, 15),
                    ),
                )
                if rng.random() > 0.15:
                    await service.issue_certificate(payment.id)

    print(f"Payments: {created} created.")


async def main() -> None:
    try:
        async with SessionLocal() as session:
            admin = await seed_users(UserRepository(session))
            await seed_vendors(VendorRepository(session), admin)
            await seed_rates(RateRepository(session), admin)
            await seed_rates(RateRepository(session), admin)
            await seed_payments(session, admin)
            await session.commit()
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
