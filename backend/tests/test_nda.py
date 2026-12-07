import pytest
from pydantic import ValidationError

from app.nda import NdaFields, missing_fields
from tests.nda_data import nda_fields


def test_round_trips_camel_case_json():
    data = nda_fields(effectiveDate="2026-11-15", governingLaw="Delaware")
    assert NdaFields.model_validate(data).model_dump(by_alias=True) == data


@pytest.mark.parametrize(("given", "expected"), [(0, 1), (-5, 1), (100, 99), (3, 3), ("7", 7)])
def test_clamps_years_to_1_through_99(given, expected):
    fields = NdaFields.model_validate(nda_fields(mndaTermYears=given, confidentialityYears=given))
    assert fields.mnda_term_years == expected
    assert fields.confidentiality_years == expected


@pytest.mark.parametrize("given", ["", "next Monday", "2026-02-30", "20261115", "11/15/2026", "2026-W01-1", "2026-1-5"])
def test_blanks_anything_but_an_iso_date(given):
    assert NdaFields.model_validate(nda_fields(effectiveDate=given)).effective_date == ""


def test_keeps_a_valid_iso_date():
    assert NdaFields.model_validate(nda_fields(effectiveDate=" 2026-11-15 ")).effective_date == "2026-11-15"


@pytest.mark.parametrize("override", [
        {"mndaTerm": "forever"},
        {"confidentialityTerm": "never"},
        {"mndaTermYears": "x"},
        {"mndaTermYears": None},
        {"confidentialityYears": float("inf")},
        {"purpose": "x" * 2001},
    ])
def test_rejects_invalid_values(override):
    with pytest.raises(ValidationError):
        NdaFields.model_validate(nda_fields(**override))


def test_rejects_overlong_party_details():
    party = nda_fields()["parties"][0] | {"noticeAddress": "x" * 2001}
    with pytest.raises(ValidationError):
        NdaFields.model_validate(nda_fields(parties=[party, party]))


@pytest.mark.parametrize("count", [1, 3])
def test_requires_exactly_two_parties(count):
    party = nda_fields()["parties"][0]
    with pytest.raises(ValidationError):
        NdaFields.model_validate(nda_fields(parties=[party] * count))


def test_missing_fields_lists_what_the_user_still_has_to_give():
    assert missing_fields(NdaFields.model_validate(nda_fields())) == [
        "effective date", "governing law", "jurisdiction",
        *(f"party {n} {label}" for n in (1, 2) for label in ("company", "signatory name", "signatory title", "notice address")),
    ]


def test_missing_fields_is_empty_when_complete():
    party = {"name": "A", "title": "CEO", "company": "Acme", "noticeAddress": "a@b.co"}
    fields = nda_fields(effectiveDate="2026-11-15", governingLaw="Delaware", jurisdiction="Delaware", parties=[party, party])
    assert missing_fields(NdaFields.model_validate(fields)) == []
