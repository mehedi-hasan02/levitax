from dataclasses import dataclass
from datetime import date
from decimal import ROUND_HALF_UP, Decimal

CENT = Decimal("0.01")
HUNDRED = Decimal(100)


def fiscal_year_for(day: date) -> str:
    start = day.year if day.month >= 7 else day.year - 1
    return f"{start}-{(start + 1) % 100:02d}"


def percent_of(amount: Decimal, percent: Decimal) -> Decimal:
    return (amount * percent / HUNDRED).quantize(CENT, rounding=ROUND_HALF_UP)


@dataclass(frozen=True)
class Deduction:
    tds_amount: Decimal
    vds_amount: Decimal
    net_payable: Decimal


def calculate_deduction(
    base_amount: Decimal,
    vat_amount: Decimal,
    tds_percent: Decimal,
    vds_percent: Decimal,
) -> Deduction:
    tds = percent_of(base_amount, tds_percent)
    vds = percent_of(base_amount, vds_percent)
    net = base_amount + vat_amount - tds - vds
    return Deduction(tds_amount=tds, vds_amount=vds, net_payable=net)
