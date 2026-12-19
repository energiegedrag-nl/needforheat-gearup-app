"""Small made-up data bucket for the app's tests (src/lib/databuckets/__fixtures__).

Same schema as a real bucket of needforheat-openhome-databuckets (read from one, when given), zstd,
sorted by postcode and house number, small row groups so that choosing a row group is tested.
The addresses and values are invented.

    python tools/make_bucket_fixture.py [path/to/real/bucket-00.parquet]
"""
import json
import sys
from pathlib import Path

import pyarrow as pa
import pyarrow.parquet as pq

OUT = Path(__file__).resolve().parents[1] / "apps/expo/src/lib/databuckets/__fixtures__"

ROWS = [
    # postcode, number, letter, addition, street, lat, lon, H, pand_woningen
    ("1111AA", "1", None, None, "Proefstraat", 52.10001, 5.10001, 210.4, 1),
    ("1111AA", "2", None, None, "Proefstraat", 52.10003, 5.10003, 198.7, 1),
    ("1111AA", "3", None, None, "Proefstraat", 52.10005, 5.10005, 305.2, 1),
    ("1111AA", "3", "A", None, "Proefstraat", 52.10006, 5.10006, 120.9, 1),
    ("1111AA", "5", None, None, "Proefstraat", 52.10008, 5.10008, 250.0, 1),
    ("1111AB", "2", None, None, "Proefstraat", 52.10101, 5.10101, 180.1, 1),
    ("1111AB", "4", None, None, "Proefstraat", 52.10103, 5.10103, 181.6, 1),
    ("1111AB", "6", None, None, "Proefstraat", 52.10105, 5.10105, 182.2, 1),
    ("1111AB", "8", None, None, "Proefstraat", 52.10107, 5.10107, 190.0, 1),
    ("1111AB", "10", None, None, "Proefstraat", 52.10109, 5.10109, 191.5, 1),
    ("1111AC", "1", None, None, "Kerkpad", 52.10201, 5.10201, 95.3, 12),
    ("1111AC", "1", None, "1", "Kerkpad", 52.10201, 5.10201, 95.3, 12),
    ("1111AC", "1", None, "2", "Kerkpad", 52.10201, 5.10201, 95.3, 12),
    ("1111AC", "7", None, None, "Kerkpad", 52.10207, 5.10207, 260.8, 1),
    ("1111AC", "7", None, None, "Molenweg", 52.10217, 5.10217, 270.1, 1),
    ("1111AD", "12", "B", "bis", "Molenweg", 52.10301, 5.10301, 222.2, 1),
    ("1111AD", "14", None, None, "Molenweg", 52.10303, 5.10303, None, 1),
]


def main():
    real = pq.read_schema(sys.argv[1]) if len(sys.argv) > 1 else None
    cols = {
        "vbo_id__int": pa.array([1000000000000001 + i for i in range(len(ROWS))], pa.int64()),
        "pand_id__int": pa.array([1000100000000001 + i for i in range(len(ROWS))], pa.int64()),
        "postcode6__str": [r[0] for r in ROWS],
        "huisnummer__str": [r[1] for r in ROWS],
        "huisletter__str": [r[2] for r in ROWS],
        "toevoeging__str": [r[3] for r in ROWS],
        "straat__str": [r[4] for r in ROWS],
        "woonplaats__cat": ["Proefdorp"] * len(ROWS),
        "lat__degN": pa.array([r[5] for r in ROWS], pa.float32()),
        "lon__degE": pa.array([r[6] for r in ROWS], pa.float32()),
        "bouwjaar__yr": pa.array([1975] * len(ROWS), pa.int16()),
        "pand_woningen__0": pa.array([r[8] for r in ROWS], pa.int32()),
        "H__W_K_1": pa.array([r[7] for r in ROWS], pa.float32()),
        "C__Wh_K_1": pa.array([None if r[7] is None else 12340.0 for r in ROWS], pa.float32()),
        "Asol__m2": pa.array([None if r[7] is None else 4.567 for r in ROWS], pa.float32()),
        "Ainf__cm2": pa.array([None if r[7] is None else 345.6 for r in ROWS], pa.float32()),
        "qv10__dm3_s_1_m_2": pa.array([None if r[7] is None else 1.234 for r in ROWS], pa.float32()),
    }
    table = pa.table(cols)
    if real is not None:
        # pand_id and straat come with AnonyMate's datapakket of December 2026 on; older buckets lack them
        missing = [n for n in table.column_names if n not in real.names]
        assert set(missing) <= {"pand_id__int", "straat__str"}, f"not in the real bucket: {missing}"
        table = table.cast(pa.schema([real.field(n) if n in real.names else table.schema.field(n)
                                      for n in table.column_names]))
    OUT.mkdir(parents=True, exist_ok=True)
    pq.write_table(table, OUT / "bucket-00.parquet", compression="zstd", row_group_size=4)
    index = {"format": 1, "buckets": 16, "h3_resolution": 5,
             "pc4": {"1111": 0, "2222": 3}, "pc6": {"2222ZZ": 7},
             "cells": {"8519690bfffffff": 0}, "other_cells": 15}
    (OUT / "postcode-bucket.json").write_text(json.dumps(index, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
