"""The Mutual NDA cover-page fields.

The field models mirror `NdaData` in frontend/lib/nda/types.ts and use the same
camelCase names on the wire.
"""

from datetime import datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, Field
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    """Snake_case in Python, camelCase in JSON."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


MAX_TEXT_LENGTH = 2000


def _clamp_years(value: object) -> int:
    try:
        return min(99, max(1, int(value)))
    except (TypeError, OverflowError) as e:
        # Pydantic only turns ValueError into a validation error (422), not a 500.
        raise ValueError("must be a whole number of years") from e


def _iso_date_or_blank(value: object) -> str:
    """Keeps a valid YYYY-MM-DD date, and blanks anything else so it shows as missing."""
    text = str(value).strip()
    try:
        # Stricter than date.fromisoformat, which also takes forms like "2026-W01-1".
        parsed = datetime.strptime(text, "%Y-%m-%d").date()
    except ValueError:
        return ""
    return parsed.isoformat() if parsed.isoformat() == text else ""


def _limit_length(text: str) -> str:
    # Checked here rather than with Field(max_length=...), to keep the schema sent to the model plain.
    if len(text) > MAX_TEXT_LENGTH:
        raise ValueError(f"must be at most {MAX_TEXT_LENGTH} characters")
    return text


# Values outside the form's rules are corrected rather than rejected, so one
# odd value from the model doesn't throw away the whole chat turn.
Years = Annotated[int, BeforeValidator(_clamp_years)]
IsoDate = Annotated[str, BeforeValidator(_iso_date_or_blank)]
# Every field is sent to the model on each turn, so text is bounded.
Text = Annotated[str, AfterValidator(_limit_length)]


class Party(CamelModel):
    name: Text
    title: Text
    company: Text
    notice_address: Text


class NdaFields(CamelModel):
    purpose: Text
    effective_date: IsoDate
    mnda_term: Literal["expires", "until-terminated"]
    mnda_term_years: Years
    confidentiality_term: Literal["years", "perpetual"]
    confidentiality_years: Years
    governing_law: Text
    jurisdiction: Text
    modifications: Text
    parties: list[Party] = Field(min_length=2, max_length=2)


def missing_fields(fields: NdaFields) -> list[str]:
    """Names of the cover-page items the user still has to provide."""
    missing = [
        label
        for label, value in [
            ("purpose", fields.purpose),
            ("effective date", fields.effective_date),
            ("governing law", fields.governing_law),
            ("jurisdiction", fields.jurisdiction),
        ]
        if not value.strip()
    ]
    for number, party in enumerate(fields.parties, start=1):
        for label, value in [
            ("company", party.company),
            ("signatory name", party.name),
            ("signatory title", party.title),
            ("notice address", party.notice_address),
        ]:
            if not value.strip():
                missing.append(f"party {number} {label}")
    return missing
