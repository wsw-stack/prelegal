from app import config
from app.catalog import load_catalog


def test_loads_every_template_in_the_catalog():
    catalog = load_catalog()
    assert len(catalog) == 11
    assert {"mutual-nda", "cloud-service-agreement", "ai-addendum"} <= set(catalog)
    assert "Provider" in catalog["pilot-agreement"].variables


def test_every_template_file_exists():
    import json

    raw = json.loads((config.TEMPLATES_DIR / "catalog.json").read_text())
    for template in raw["templates"]:
        for name in template["files"]:
            assert (config.TEMPLATES_DIR / name).is_file(), name
