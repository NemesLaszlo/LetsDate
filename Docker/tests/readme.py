"""Checks that Docker/README.md explains every value of the Helm chart, so that a new value is not forgotten there.

Usage: python3 Docker/tests/readme.py
Needs Python 3.8 or newer. The names come from values.schema.json, and the chart accepts no value that is not in there.
"""
import json
import sys
from pathlib import Path

DOCKER = Path(__file__).resolve().parents[1]
README = (DOCKER / "README.md").read_text(encoding="utf-8")


def names(schema, name=""):
    """Every value as "app.image". A block that Kubernetes defines itself, such as resources, counts as one value."""
    children = schema.get("properties")
    if not children or name.endswith(("resources", "NodesConfiguration")):
        return [name]
    return [found for key, child in children.items() for found in names(child, f"{name}.{key}" if name else key)]


values = names(json.loads((DOCKER / "kubernetes-helm-chart/values.schema.json").read_text(encoding="utf-8")))
missing = [value for value in values if f"`{value}`" not in README]
for value in missing:
    print(f"FAIL  {value} is not explained in Docker/README.md")
if missing:
    sys.exit(1)
print(f"ok    Docker/README.md explains all {len(values)} values of the chart")
