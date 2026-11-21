from datetime import UTC, date, datetime, timedelta, timezone

DHAKA = timezone(timedelta(hours=6), name="Asia/Dhaka")


def today_in_dhaka() -> date:
    return datetime.now(DHAKA).date()


def utc_now() -> datetime:
    return datetime.now(UTC)
