#!/usr/bin/env python3
"""智慧园区 AIoT 黄金集回归评测（纯标准库）。

检查：模块齐全、阈值配置、报告结构、下钻字段、异常高亮样本、脱敏词扫描、静态资源完整性。
用法：python3 eval/run_eval.py
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "web"
GOLDEN = json.loads((ROOT / "eval" / "golden_cases.json").read_text(encoding="utf-8"))


def main() -> int:
    data = (WEB / "data.js").read_text(encoding="utf-8")
    html = (WEB / "index.html").read_text(encoding="utf-8")
    checks = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        checks.append({"name": name, "ok": bool(ok), "detail": detail})

    # 1. 阈值配置
    m = re.search(r"thresholdRatio:\s*([0-9.]+)", data)
    check("阈值配置 = 0.2", bool(m) and abs(float(m.group(1)) - GOLDEN["threshold_ratio"]) < 1e-9, f"阈值={m.group(1) if m else '缺失'}")

    # 2. 六大模块齐全
    modules_block = re.search(r"const MODULES\s*=\s*\[(.*?)\];", data, re.S)
    module_pairs = re.findall(r'key:\s*"([a-z-]+)"[^}]*?label:\s*"([^"]+)"', modules_block.group(1) if modules_block else "", re.S)
    module_map = dict(module_pairs)
    check("六大模块齐全", module_map == GOLDEN["expected_modules"], f"实际={module_map}")

    # 3. 六个模块演示数据块
    demo_block = data.split("const MODULE_DEMOS = {", 1)[1] if "const MODULE_DEMOS = {" in data else ""
    keys = re.findall(r'^  "([a-z-]+)":\s*\{', demo_block, re.M)
    check("六个模块均有演示脚本", set(keys) >= set(GOLDEN["expected_modules"]), f"块={keys}")

    # 4. 每模块报告 / 脚本 / 记录字段
    for key, label in GOLDEN["expected_modules"].items():
        start = demo_block.find(f'"{key}": {{')
        nxt = re.search(r'^  "[a-z-]+":\s*\{', demo_block[start + 1:], re.M)
        block = demo_block[start:start + 1 + nxt.start()] if nxt else demo_block[start:]
        report_match = re.search(r"report:\s*\{(.*?)\n    \},\n    executionScript:", block, re.S)
        report = report_match.group(1) if report_match else ""
        report_ok = all(re.search(rf"\b{f}:\s*", report) for f in GOLDEN["required_report_fields"])
        script_ok = bool(re.search(r"executionScript:\s*\[", block)) and block.count('"') >= 10
        records = re.findall(r"\{ unitId: [^}]*\}", block)
        rec_ok = len(records) >= 2 and all(all(re.search(rf"\b{f}:\s*", rec) for f in GOLDEN["required_record_fields"]) for rec in records)
        audit_ids = re.findall(r'auditId:\s*"([^"]+)"', block)
        check(f"模块[{label}]报告完整", report_ok and script_ok, f"发现字段={len(re.findall(r'findings:', report))} 记录数={len(records)}")
        check(f"模块[{label}]下钻记录字段完整", rec_ok, f"记录数={len(records)}")
        check(f"模块[{label}]审计编号存在", bool(audit_ids), f"编号={audit_ids}")

    # 5. 异常高亮样本：偏离 > 阈值
    deviations = [float(x) for x in re.findall(r"deviationRatio:\s*([0-9.]+)", data)]
    alerts = [x for x in deviations if x > GOLDEN["threshold_ratio"]]
    check("存在超阈值高亮记录", len(alerts) >= 4, f"高亮条数={len(alerts)}")

    # 6. 脱敏扫描
    scan_files = [p for p in (ROOT / "web").rglob("*") if p.is_file() and p.suffix in {".html", ".css", ".js", ".svg"}]
    merged = "\n".join(p.read_text(encoding="utf-8", errors="ignore") for p in scan_files)
    hits = [t for t in GOLDEN["forbidden_terms"] if t in merged]
    check("web 目录脱敏扫描通过", not hits, f"命中={hits}")

    # 7. 静态资源引用完整且无外链脚本/样式
    refs = re.findall(r'(?:src|href)="(\./[^"#]+)"', html)
    missing = [r for r in refs if not (WEB / r.replace("./", "")).exists()]
    ext_assets = [r for r in refs if r.startswith("http")]
    check("本地资源引用完整", not missing, f"缺失={missing}")
    check("无外部脚本/样式依赖", not ext_assets, f"外链={ext_assets}")

    # 8. 服务端入口与审计接口
    server = (ROOT / "server.py").read_text(encoding="utf-8")
    check("零依赖审计服务存在", "/api/audit" in server and "/api/health" in server and "sqlite3" in server, "server.py")

    passed = sum(1 for c in checks if c["ok"])
    total = len(checks)
    for c in checks:
        print(f"{'PASS' if c['ok'] else 'FAIL'}  {c['name']}  {c['detail']}")
    print("-" * 66)
    print(f"断言通过：{passed}/{total}  ({passed / total * 100:.2f}%)")
    return 0 if passed == total else 1


if __name__ == "__main__":
    raise SystemExit(main())
