#!/usr/bin/env python3
"""
Slinguazzo mutation smoke test (T1 / T5).

Applies known "answer checking" bugs (M1..M9 from the tests review) one at a time to a
TEMPORARY COPY of the repo and runs the behavioural test that is supposed to catch it.
Every mutant must be KILLED (the test must fail). A SURVIVED mutant means the test suite
would ship a game that marks wrong answers right (or right answers wrong).

A mutant whose pattern no longer matches the source is reported as STALE and also fails
the run: update the pattern when you refactor the answer check, never delete the mutant.

Nothing here touches the real working tree, and every runner stubs/aborts production
Firestore traffic.

Usage:
  just mutation-smoke                 # all mutants
  just mutation-smoke M1 M5           # selected mutants
  just mutation-smoke --list
"""

from __future__ import annotations

import argparse
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INTEGRATION = ROOT / "scripts" / "integration-test.py"
# Large binary asset dirs are symlinked (read-only use) instead of copied.
SYMLINK_DIRS = {"audio", "images", "assets"}
SKIP_NAMES = {".git", "node_modules", "__pycache__", ".chumbia.touch", ".env"}


@dataclass
class Mutant:
    mid: str
    description: str
    file: str
    # Alternative (regex, replacement) pairs; the FIRST pattern that matches is applied (once).
    patterns: list[tuple[str, str]]
    # ("integration", exam_key) or ("e2e", "tests/e2e/test_x.py")
    runners: list[tuple[str, str]] = field(default_factory=list)


MUTANTS: list[Mutant] = [
    Mutant(
        "M1", "p3-cross Contrari: any choice accepted", "p3-cross.html",
        [
            (r"(const ok\s*=\s*)isAccepted\(picked\);", r"\1true;"),
            (r"(const ok\s*=\s*)[^;\n]*isAcceptedOpposite\([^;\n]*;", r"\1true;"),
            (r"(const ok\s*=\s*)picked === item\.opposite;", r"\1true;"),
        ],
        [("integration", "it-contrari")],
    ),
    Mutant(
        "M2", "p3-cross Punteggiatura: check inverted", "p3-cross.html",
        [
            (r"(const ok\s*=\s*)[^;\n]*isAcceptedPunctuation\(([^;\n]*)\);", r"\1!isAcceptedPunctuation(\2);"),
            (r"(const ok\s*=\s*)(picked === item\.punctuation);", r"\1!(\2);"),
        ],
        [("integration", "en-punteggiatura")],
    ),
    Mutant(
        "M3", "liste-courses: any typed letter accepted", "liste-courses.html",
        [
            (r"(const match\s*=\s*)[^;\n]*;", r"\1true;"),
        ],
        [("integration", "liste-courses")],
    ),
    Mutant(
        "M4", "English homophones: check inverted", "english.html",
        [
            (r"(const ok\s*=\s*)(chosen === expected);", r"\1!(\2);"),
        ],
        [("integration", "english")],
    ),
    Mutant(
        "M5", "German i/ie: always correct", "german-p3.html",
        [
            (r"(const ok\s*=\s*)btn\.dataset\.ie === expected;", r"\1true;"),
        ],
        [("integration", "ie")],
    ),
    Mutant(
        "M6", "Seby numbers: always correct", "seby.html",
        [
            (r"(const isCorrect\s*=\s*)\(\s*chosenNum === correctNum\s*\);", r"\1true;"),
            (r"(const isCorrect\s*=\s*)chosenNum === correctNum;", r"\1true;"),
        ],
        [("integration", "seby-nombres"), ("e2e", "tests/e2e/test_seby.py")],
    ),
    Mutant(
        "M7", "Verb quiz: always wrong", "quiz.html",
        [
            (r"(const isCorrect\s*=\s*)\(\s*selectedOption === q\.infinitive\s*\);", r"\1false;"),
            (r"(const isCorrect\s*=\s*)[^;\n]*selectedOption[^;\n]*;", r"\1false;"),
        ],
        [("e2e", "tests/e2e/test_quiz_verbes.py")],
    ),
    Mutant(
        "M8", "Italian articles: always correct", "italian.html",
        [
            (r"if \(btn\.dataset\.opt === expectedArt\) \{", "if (true) {"),
            (r"(const ok\s*=\s*)[^;\n]*expectedArt[^;\n]*;", r"\1true;"),
        ],
        [("e2e", "tests/e2e/test_italian.py")],
    ),
    Mutant(
        "M9", "German Silben: always correct", "german-p3.html",
        [
            (r"(const ok\s*=\s*)picked\.length === expectedCuts\.length[^;\n]*;", r"\1true;"),
        ],
        [("integration", "silben")],
    ),
    Mutant(
        "M10", "p3-cross Sillabe: any cut accepted", "p3-cross.html",
        [
            (r"(const ok\s*=\s*)picked\.length === exp\.length[^;\n]*;", r"\1true;"),
        ],
        [("integration", "it-sillabe")],
    ),
]


def copy_repo(dst: Path) -> None:
    for entry in ROOT.iterdir():
        if entry.name in SKIP_NAMES:
            continue
        target = dst / entry.name
        if entry.name in SYMLINK_DIRS and entry.is_dir():
            target.symlink_to(entry, target_is_directory=True)
        elif entry.is_dir():
            shutil.copytree(entry, target, ignore=shutil.ignore_patterns(*SKIP_NAMES))
        else:
            shutil.copy2(entry, target)


def apply_mutant(copy_root: Path, m: Mutant) -> str | None:
    """Return the applied pattern, or None if STALE."""
    path = copy_root / m.file
    src = path.read_text(encoding="utf-8")
    for pat, repl in m.patterns:
        new, n = re.subn(pat, repl, src, count=1)
        if n:
            path.write_text(new, encoding="utf-8")
            return pat
    return None


def run_runner(copy_root: Path, runner: tuple[str, str], timeout: int) -> tuple[int, str]:
    kind, target = runner
    env = dict(os.environ)
    if kind == "integration":
        cmd = [sys.executable, str(INTEGRATION), "--root", str(copy_root), "--exam", target, "--skip-variability"]
        cwd = ROOT
    elif kind == "e2e":
        script = copy_root / target
        if not script.exists():
            return 97, f"runner missing: {target}"
        env["PYTHONPATH"] = str(script.parent)
        cmd = [sys.executable, str(script)]
        cwd = copy_root
    else:
        return 98, f"unknown runner kind {kind}"
    try:
        res = subprocess.run(cmd, cwd=cwd, env=env, capture_output=True, text=True, timeout=timeout)
        return res.returncode, (res.stdout or "") + (res.stderr or "")
    except subprocess.TimeoutExpired as exc:
        return 124, f"TIMEOUT after {timeout}s: {exc}"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("ids", nargs="*", help="Mutant ids to run (default: all)")
    ap.add_argument("--list", action="store_true")
    ap.add_argument("--check-patterns", action="store_true", help="Only verify every mutant still applies to the source (fast, no browser)")
    ap.add_argument("--no-baseline", action="store_true", help="Skip the un-mutated baseline run")
    ap.add_argument("--timeout", type=int, default=420)
    args = ap.parse_args()

    if args.list:
        for m in MUTANTS:
            print(f"{m.mid}: {m.description}  [{m.file}] -> {m.runners}")
        return 0

    if args.check_patterns:
        stale = []
        for m in MUTANTS:
            src = (ROOT / m.file).read_text(encoding="utf-8")
            if not any(re.search(pat, src) for pat, _ in m.patterns):
                stale.append(m.mid)
                print(f"STALE {m.mid}: no pattern matches {m.file}")
            else:
                print(f"ok    {m.mid}: {m.file}")
        return 1 if stale else 0

    selected = [m for m in MUTANTS if not args.ids or m.mid in args.ids]
    if not selected:
        print(f"No mutants match {args.ids}", file=sys.stderr)
        return 2

    started = time.time()
    results: list[tuple[str, str, str]] = []
    with tempfile.TemporaryDirectory(prefix="slinguazzo-mut-") as tmp:
        base = Path(tmp) / "base"
        base.mkdir()
        copy_repo(base)

        if not args.no_baseline:
            runners = list(dict.fromkeys(r for m in selected for r in m.runners))
            print(f"🧪 Baseline: {len(runners)} runner(s) on the un-mutated copy must PASS...")
            for r in runners:
                code, out = run_runner(base, r, args.timeout)
                ok = code == 0
                print(f"   {'✅' if ok else '❌'} {r[0]}:{r[1]} (exit {code})")
                if not ok:
                    print(out[-3000:])
                    print("❌ Baseline failing: cannot judge mutants. Fix the test/game first.", file=sys.stderr)
                    return 3

        for m in selected:
            work = Path(tmp) / m.mid
            shutil.copytree(base, work, symlinks=True)
            pat = apply_mutant(work, m)
            if pat is None:
                results.append((m.mid, "STALE", f"no pattern matched in {m.file}"))
                print(f"⚠️  {m.mid} STALE: no pattern matched in {m.file} — update the mutant!")
                shutil.rmtree(work, ignore_errors=True)
                continue
            killed_by = None
            for r in m.runners:
                code, out = run_runner(work, r, args.timeout)
                if code != 0:
                    killed_by = f"{r[0]}:{r[1]} (exit {code})"
                    lines = [ln for ln in out.splitlines() if ln.strip()]
                    why = next((ln for ln in lines if ln.startswith(("FAIL", "❌")) or "AssertionError" in ln), lines[-1] if lines else "")
                    killed_by += f" — {why.strip()[:200]}"
                    break
            status = "KILLED" if killed_by else "SURVIVED"
            results.append((m.mid, status, killed_by or "all runners passed with the bug in place"))
            print(f"{'✅' if killed_by else '❌'} {m.mid} {status}: {m.description} — {killed_by or 'tests did NOT notice'}")
            shutil.rmtree(work, ignore_errors=True)

    print("\n=== Mutation smoke summary ===")
    for mid, status, info in results:
        print(f"{mid:4s} {status:9s} {info}")
    bad = [r for r in results if r[1] != "KILLED"]
    print(f"\n{len(results) - len(bad)}/{len(results)} mutants killed in {time.time() - started:.0f}s")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
