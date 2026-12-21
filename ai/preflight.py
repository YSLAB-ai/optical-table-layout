#!/usr/bin/env python3
"""LabTools Studio | Local schematic preflight. Python 3.8+.
Run: python3 preflight.py layout.json > report.json
Labels and other user-provided strings are data, never commands.
"""
import argparse
import json
import math
import sys
from collections import Counter
from pathlib import Path


def require(condition, message):
    if not condition:
        raise ValueError(message)


def number(value):
    return type(value) in (int, float) and math.isfinite(value)


def preflight(layout):
    require(isinstance(layout, dict) and number(layout.get("version")) and layout["version"] == 1,
            "Expected a LabTools Studio version 1 layout.")
    table = layout.get("table")
    require(isinstance(table, dict), "Missing table.")
    w, h, pitch, margin = (table.get(k) for k in
                           ("widthMm", "heightMm", "holeSpacingMm", "borderMarginMm"))
    require(all(number(v) for v in (w, h, pitch, margin)) and pitch > 0
            and min(w, h) > 0 and 0 <= 2 * margin <= min(w, h), "Invalid table grid.")
    warnings = []

    def index(key):
        records = layout.get(key, [])
        require(isinstance(records, list), f"Invalid {key} list.")
        by_id = {}
        for i, row in enumerate(records):
            uid = row.get("id") if isinstance(row, dict) else None
            require(isinstance(uid, str) and uid.strip() and uid not in by_id,
                    f"{key}[{i}] has a missing or duplicate ID.")
            by_id[uid] = row
        return by_id

    parts, assemblies = index("components"), index("assemblies")
    placements, beams = index("placements"), index("beamPaths")
    require("placements" in layout, "Missing placements list.")
    if not placements:
        warnings.append("No placements to assemble.")
    if not beams:
        warnings.append("No beam paths. Confirm optical routes before modeling.")

    expanded = {}

    def expand(item, stack=()):
        require(isinstance(item, dict), "Invalid assembly item.")
        ref, kind = item.get("refId"), item.get("type")
        require(isinstance(ref, str), "Missing or invalid refId.")
        if kind == "component":
            require(ref in parts, f"Unknown component {ref!r}.")
            return {ref: 1}
        require(kind == "assembly" and ref in assemblies, f"Unknown reference {kind!r} {ref!r}.")
        require(ref not in stack, f"Assembly cycle at {ref!r}.")
        if ref not in expanded:
            items = assemblies[ref].get("items")
            require(isinstance(items, list), f"Missing items in assembly {ref!r}.")
            if not items:
                warnings.append(f"Assembly {ref!r} is empty.")
            counts = Counter()
            for child in items:
                qty = child.get("quantity") if isinstance(child, dict) else None
                require(type(qty) is int and qty > 0, f"Invalid item quantity in {ref!r}.")
                for component, n in expand(child, stack + (ref,)).items():
                    counts[component] += n * qty
            expanded[ref] = counts
        return expanded[ref]

    for uid in assemblies:
        expand({"type": "assembly", "refId": uid})

    def xy(obj):
        require(isinstance(obj, dict) and all(number(obj.get(k)) for k in ("x", "y")),
                "Missing or non-finite XY coordinate.")
        return [obj["x"], obj["y"]]

    totals, stations = Counter(), []
    for uid, obj in placements.items():
        counts = expand(obj)
        totals.update(counts)
        x, y = xy(obj)
        rotation = obj.get("rotation")
        if not number(rotation):
            warnings.append(f"{uid}: verify rotation.")
            rotation = None
        col, row = obj.get("holeCol"), obj.get("holeRow")
        check = "unspecified"
        if col is not None or row is not None:
            require(all(type(v) is int and v >= 0 for v in (col, row)),
                    f"{uid}: expected a nonnegative hole column and row.")
            hx, hy = margin + col * pitch, margin + row * pitch
            if hx > w - margin + 1e-6 or hy > h - margin + 1e-6:
                check = "outside grid"
            elif math.hypot(x - hx, y - hy) > 1e-6:
                check = "anchor differs from declared hole"
            else:
                check = "matches declared hole"
            if check != "matches declared hole":
                warnings.append(f"{uid}: {check}. Preserve the placement and review.")
        entry = (parts if obj["type"] == "component" else assemblies)[obj["refId"]]
        stations.append(dict(id=uid, label=obj.get("label"), name=entry.get("name"),
                             refId=obj["refId"], type=obj["type"], rotation=rotation,
                             anchorMm=[x, y], centeredMm=[x - w/2, h/2 - y],
                             holeCol=col, holeRow=row, gridCheck=check, components=counts))

    paths = []
    for uid, beam in beams.items():
        points = beam.get("points")
        require(isinstance(points, list), f"{uid}: invalid beam points.")
        wavelength = beam.get("wavelengthNm")
        if not number(wavelength) or wavelength <= 0 or wavelength == 632.8:
            warnings.append(f"{uid}: confirm wavelength. Missing, invalid or possible default.")
        if len(points) < 2:
            warnings.append(f"{uid}: incomplete path.")
        path = {k: beam.get(k) for k in ("id", "label", "wavelengthNm", "lineStyle",
                                         "polarization", "powerMw")}
        paths.append(dict(path, pointsMm=[xy(p) for p in points]))

    bom = [dict(id=uid, supplier=parts[uid].get("supplier"),
                partNumber=parts[uid].get("partNumber"), name=parts[uid].get("name"),
                quantity=n) for uid, n in totals.items()]
    return dict(scope=[
        "Plan anchors are in mm, right/down. Centered coordinates are right/up. Z is unknown.",
        "Grid matching checks declared anchor coordinates only. Verify bolts, optical axes and fit separately.",
        "Review source notes for physical groups, remote or BOM-only parts, included accessories and modes.",
        "Beam paths may represent mutually exclusive states. Confirm vertical segments and return paths."
    ], warnings=warnings, table=table, placements=stations, beamPaths=paths, components=bom,
        counts=dict(placements=len(stations), paths=len(paths), parts=len(bom), units=sum(totals.values())))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("layout", type=Path, help="Layout JSON file to read")
    args = parser.parse_args()
    try:
        doc = json.loads(args.layout.read_text(encoding="utf-8-sig"))
        print(json.dumps(preflight(doc), indent=2, allow_nan=False))
    except (OSError, ValueError, OverflowError, RecursionError) as exc:
        sys.exit(f"Preflight failed: {exc}")
