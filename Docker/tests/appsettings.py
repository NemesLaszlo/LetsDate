"""Compares the appsettings.json of the Helm chart with that of the application, so that a new setting cannot be forgotten in the chart.

Usage: python3 Docker/tests/appsettings.py
Needs Python 3.8 or newer.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
APPLICATION = ROOT / "Backend/LetsDate/appsettings.json"
CHART = ROOT / "Docker/kubernetes-helm-chart/appsettings.json"

# What is different on purpose.
DIFFERENT = {
    "ConnectionStrings:InternalDbType": "Postgres",
    "ConnectionStrings:InternalDb": "",
    "CacheSettings:Type": "Redis",
    "CacheSettings:RedisCacheSettings:Configuration": "cache:6379",
    "FileStorage:Physical:RootPath": "data/FileStorage",
    "HttpSettings:Urls": ["http://+:8080"],
    "Serilog:WriteTo:1:Args:path": "data/Logs/log-%SERVER_NAME%-.txt",
    "Serilog:WriteTo:1:Args:retainedFileCountLimit": 5,
}
# What only the chart has. An entry has to go as soon as the application ships the setting too.
ONLY_IN_CHART = {
    "HttpSettings:PublicUrl": "",
    "HttpSettings:TrustedProxies": [],
    "Serilog:WriteTo:1:Args:fileSizeLimitBytes": 50000000,
}


def read(path):
    """All settings of a file as "Section:Name" with their values. Lists of plain values count as one value."""
    text = path.read_text(encoding="utf-8")
    # Comments are allowed there, but not in JSON. Texts in quotes are matched first, so the // of an address stays.
    text = re.sub(r'("(?:[^"\\]|\\.)*")|//[^\n]*', lambda match: match.group(1) or "", text)
    settings = {}

    def add(name, value):
        if isinstance(value, dict) and value:
            for key, item in value.items():
                add(f"{name}:{key}" if name else key, item)
        elif isinstance(value, list) and any(isinstance(item, dict) for item in value):
            for index, item in enumerate(value):
                add(f"{name}:{index}", item)
        else:
            settings[name] = value

    add("", json.loads(text))
    return settings


application, chart = read(APPLICATION), read(CHART)
expected = {**application, **DIFFERENT, **ONLY_IN_CHART}
problems = [f"{name} is missing in the chart" for name in expected if name not in chart]
problems += [f"{name} is in the chart, but the application does not have it" for name in chart if name not in expected]
problems += [f"{name} is {json.dumps(chart[name])} in the chart instead of {json.dumps(value)}"
             for name, value in expected.items() if name in chart and chart[name] != value]
problems += [f"{name} is in DIFFERENT, but the application does not have it anymore" for name in DIFFERENT if name not in application]
problems += [f"{name} is in ONLY_IN_CHART, but the application has it now: move it to DIFFERENT, or remove it"
             for name in ONLY_IN_CHART if name in application]

for problem in problems:
    print("FAIL ", problem)
if problems:
    sys.exit(1)
print(f"ok    the chart has all {len(application)} settings of the application, {len(DIFFERENT)} of them with a value of its own")
