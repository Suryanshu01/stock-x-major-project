"""Build the annual figures shown in the research workspace."""

from datetime import date
from math import isfinite
from typing import Any


_METRICS = {
    "income_statement": ("revenue", "operatingIncome", "netIncome"),
    "balance_sheet": ("totalDebt", "totalStockholdersEquity"),
    "cash_flow": ("freeCashFlow",),
    "financial_ratios": (
        "operatingProfitMargin", "netProfitMargin", "priceToEarningsRatio",
        "debtToEquityRatio", "currentRatio", "dividendYield",
        "revenuePerShare", "freeCashFlowPerShare",
    ),
}


def _number(value: Any) -> float | None:
    if isinstance(value, bool):
        return None
    try:
        result = float(value)
    except (TypeError, ValueError, OverflowError):
        return None
    return result if isfinite(result) else None


def build_financial_history(financial_data: dict[str, Any]) -> list[dict[str, Any]]:
    annual: dict[int, dict[str, Any]] = {}
    for statement, fields in _METRICS.items():
        rows = financial_data.get(statement)
        if isinstance(rows, dict):
            rows = [rows]
        for row in rows if isinstance(rows, list) else ():
            if not isinstance(row, dict) or row.get("period") not in (None, "FY", "annual"):
                continue
            try:
                period_end = date.fromisoformat(row.get("date") or "")
                year = int(row.get("fiscalYear") or row.get("calendarYear") or period_end.year)
            except (TypeError, ValueError):
                continue

            metrics = {}
            for field in fields:
                value = _number(row.get(field))
                if value is not None:
                    metrics[field] = value
            if not metrics:
                continue

            period = annual.setdefault(year, {"year": year, "date": period_end.isoformat()})
            currency = row.get("reportedCurrency")
            if isinstance(currency, str) and len(currency) == 3 and currency.isascii() and currency.isalpha():
                period.setdefault("currency", currency.upper())
            for field, value in metrics.items():
                period.setdefault(field, value)

    for period in annual.values():
        if period.get("revenue", 0) > 0:
            for income, margin in (("operatingIncome", "operatingProfitMargin"), ("netIncome", "netProfitMargin")):
                if margin not in period and income in period:
                    value = _number(period[income] / period["revenue"])
                    if value is not None:
                        period[margin] = value
    return [annual[year] for year in sorted(annual, reverse=True)[:5]]
