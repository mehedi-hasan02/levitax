from datetime import UTC, date, datetime, timedelta, timezone

DHAKA = timezone(timedelta(hours=6), name="Asia/Dhaka")


def today_in_dhaka() -> date:
    return datetime.now(DHAKA).date()


def utc_now() -> datetime:
    return datetime.now(UTC)


def month_bounds(day: date) -> tuple[date, date]:
    start = day.replace(day=1)
    end = date(start.year + start.month // 12, start.month % 12 + 1, 1)
    return start, end
