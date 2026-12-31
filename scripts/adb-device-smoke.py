#!/usr/bin/env python3
"""ADB device smoke for the Continuum Calendar Android debug build.

Runs on every attached, unlocked device (or --serial). Uses `install -r`, so the
debug app's data is kept. Never touches the release package.

Per device:
  1. skip if the keyguard is showing (device locked)
  2. install the debug APK and confirm versionName
  3. launch from the launcher, confirm the process is alive, screenshot
  4. ACTION_SEND text intent (share/capture path), confirm no crash
  5. open overflow -> Settings -> "Duplicate event scanner" and "App lock", screenshot each
  6. memory (TOTAL PSS) after launch and after going home
  7. logcat scan for FATAL EXCEPTION / ANR / StrictMode, and skipped-frame count

Usage:
  python3 scripts/adb-device-smoke.py [--serial S ...] [--apk PATH] [--out DIR]

Exit code 0 when every checked device passes; 1 otherwise.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PKG = "org.continuumcalendar.app.debug"
DEFAULT_APK = ROOT / "apps/mobile/app/build/outputs/apk/foss/debug"
DEFAULT_OUT = ROOT / "build/adb-smoke"


def find_adb() -> str:
    env = os.environ.get("ADB")
    if env:
        return env
    found = shutil.which("adb")
    if found:
        return found
    local = os.environ.get("LOCALAPPDATA")
    if local:
        cand = Path(local) / "Android/Sdk/platform-tools/adb.exe"
        if cand.exists():
            return str(cand)
    sys.exit("ERROR: adb not found; set ADB=/path/to/adb")


class Device:
    def __init__(self, adb: str, serial: str, out: Path):
        self.adb = adb
        self.serial = serial
        self.out = out / serial
        self.out.mkdir(parents=True, exist_ok=True)
        self.checks: list[dict] = []

    # --- adb helpers -------------------------------------------------------
    def run(self, *args: str, check: bool = False) -> str:
        cmd = [self.adb, "-s", self.serial, *args]
        res = subprocess.run(cmd, capture_output=True, text=True, errors="replace")
        if check and res.returncode != 0:
            raise RuntimeError(f"{' '.join(args)} failed: {res.stderr or res.stdout}")
        return (res.stdout or "") + (res.stderr or "")

    def shell(self, *args: str) -> str:
        return self.run("shell", *args)

    def record(self, name: str, ok: bool, detail: str = "") -> None:
        self.checks.append({"check": name, "ok": ok, "detail": detail})
        mark = "OK  " if ok else "FAIL"
        print(f"  [{self.serial}] {mark} {name}{(' - ' + detail) if detail else ''}")

    # --- device state ------------------------------------------------------
    def is_unlocked(self) -> bool:
        win = self.shell("dumpsys", "window")
        return "isKeyguardShowing=true" not in win

    # --- UI helpers --------------------------------------------------------
    def dump_ui(self) -> ET.Element | None:
        self.shell("uiautomator", "dump", "/sdcard/cc_smoke_ui.xml")
        xml = self.shell("cat", "/sdcard/cc_smoke_ui.xml")
        start = xml.find("<?xml")
        if start < 0:
            start = xml.find("<hierarchy")
        if start < 0:
            return None
        try:
            return ET.fromstring(xml[start:])
        except ET.ParseError:
            return None

    def tap_label(self, label: str, retries: int = 6) -> bool:
        """Tap the node whose text or content-desc equals label; scroll down between tries."""
        for _ in range(retries):
            root = self.dump_ui()
            if root is not None:
                for node in root.iter("node"):
                    if node.get("text") == label or node.get("content-desc") == label:
                        m = re.findall(r"\d+", node.get("bounds", ""))
                        if len(m) == 4:
                            x1, y1, x2, y2 = map(int, m)
                            self.shell("input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2))
                            time.sleep(1.5)
                            return True
                screen = next(iter(root.iter("node")), None)
                w, h = 1080, 2000
                if screen is not None:
                    dims = re.findall(r"\d+", screen.get("bounds", ""))
                    if len(dims) == 4:
                        w, h = int(dims[2]), int(dims[3])
                # Swipe up to reveal items below the fold.
                self.shell("input", "swipe", str(w // 2), str(int(h * 0.8)), str(w // 2), str(int(h * 0.3)), "400")
            time.sleep(0.8)
        return False

    def screenshot(self, name: str) -> str:
        remote = f"/sdcard/cc_smoke_{name}.png"
        self.shell("screencap", "-p", remote)
        local = self.out / f"{name}.png"
        self.run("pull", remote, str(local))
        self.shell("rm", "-f", remote)
        return str(local)

    def back(self, times: int = 1) -> None:
        for _ in range(times):
            self.shell("input", "keyevent", "KEYCODE_BACK")
            time.sleep(0.8)

    # --- process helpers ---------------------------------------------------
    def pid(self) -> str:
        return self.shell("pidof", PKG).strip()

    def pss_kb(self) -> int | None:
        out = self.shell("dumpsys", "meminfo", PKG)
        m = re.search(r"TOTAL PSS:\s*(\d+)", out)
        return int(m.group(1)) if m else None

    # --- steps -------------------------------------------------------------
    def install(self, apk: Path) -> None:
        out = self.run("install", "-r", str(apk))
        ok = "Success" in out
        self.record("install debug APK (-r keeps data)", ok, out.strip().splitlines()[-1] if out.strip() else "")
        pkg = self.shell("dumpsys", "package", PKG)
        vm = re.search(r"versionName=(\S+)", pkg)
        self.record("installed versionName", bool(vm), vm.group(1) if vm else "not found")

    def launch(self) -> None:
        self.shell("logcat", "-c")
        self.shell("monkey", "-p", PKG, "-c", "android.intent.category.LAUNCHER", "1")
        time.sleep(6)
        pid = self.pid()
        self.record("process alive after launch", bool(pid), f"pid={pid or 'none'}")
        self.screenshot("01-launch")

    def share_intent(self) -> None:
        self.shell(
            "am", "start", "-a", "android.intent.action.SEND", "-t", "text/plain",
            "--es", "android.intent.extra.TEXT", "adb-smoke share",
            "-p", PKG,
        )
        time.sleep(3)
        pid = self.pid()
        self.record("ACTION_SEND text intent survives", bool(pid), f"pid={pid or 'none'}")
        # Back can drop focus to the home launcher, so always bring the app back to front.
        self.shell("monkey", "-p", PKG, "-c", "android.intent.category.LAUNCHER", "1")
        time.sleep(4)

    def settings_screens(self) -> None:
        opened = self.tap_label("More options")
        if not opened:
            self.record("open overflow menu", False, "More options not found")
            return
        if not self.tap_label("Settings"):
            self.record("open Settings", False, "Settings entry not found")
            self.back(1)
            return
        self.record("open Settings", True)
        for label, shot in (("Duplicate event scanner", "02-duplicate-scanner"), ("App lock", "03-app-lock")):
            found = self.tap_label(label)
            self.record(f"open '{label}'", found)
            if found:
                self.screenshot(shot)
                self.back(1)
        self.back(2)
        time.sleep(1)

    def memory_and_logs(self) -> None:
        pss_fg = self.pss_kb()
        self.record("TOTAL PSS foreground", pss_fg is not None, f"{pss_fg} kB" if pss_fg else "no meminfo")
        self.shell("input", "keyevent", "KEYCODE_HOME")
        time.sleep(10)
        pss_bg = self.pss_kb()
        self.record("TOTAL PSS after backgrounding 10s", pss_bg is not None, f"{pss_bg} kB" if pss_bg else "no meminfo")
        log = self.shell("logcat", "-d", "-v", "brief")
        log_path = self.out / "logcat.txt"
        log_path.write_text(log, encoding="utf-8")
        fatal = [ln for ln in log.splitlines() if "FATAL EXCEPTION" in ln or ("ANR in " + PKG) in ln]
        pid = self.pid()
        own_fatal = [ln for ln in fatal if (pid and f"({pid})" in ln) or PKG in ln]
        self.record("no FATAL EXCEPTION / ANR for app", not own_fatal, "; ".join(own_fatal[:2]) or "clean")
        skipped = len(re.findall(r"Skipped \d+ frames", log))
        self.record("skipped-frame warnings (informational)", True, str(skipped))

    def run_all(self, apk: Path) -> bool:
        print(f"== {self.serial}")
        self.install(apk)
        self.launch()
        self.share_intent()
        self.settings_screens()
        self.memory_and_logs()
        report = {"serial": self.serial, "package": PKG, "checks": self.checks}
        (self.out / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        return all(c["ok"] for c in self.checks)


def attached_serials(adb: str) -> list[str]:
    out = subprocess.run([adb, "devices"], capture_output=True, text=True).stdout
    return [ln.split()[0] for ln in out.splitlines()[1:] if ln.strip().endswith("\tdevice")]


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--serial", action="append", help="device serial (repeatable); default: all unlocked")
    ap.add_argument("--apk", help="debug APK path or directory containing one")
    ap.add_argument("--out", default=str(DEFAULT_OUT))
    args = ap.parse_args()

    adb = find_adb()
    apk_arg = Path(args.apk) if args.apk else DEFAULT_APK
    apk = apk_arg if apk_arg.is_file() else next(iter(sorted(apk_arg.glob("*.apk"))), None)
    if apk is None:
        print(f"ERROR: no APK found under {apk_arg}; run ./gradlew assembleFossDebug first")
        return 1
    print(f"APK: {apk}")

    serials = args.serial or attached_serials(adb)
    if not serials:
        print("ERROR: no authorized adb devices")
        return 1

    out = Path(args.out)
    all_ok = True
    for serial in serials:
        dev = Device(adb, serial, out)
        if not dev.is_unlocked():
            print(f"== {serial}: SKIPPED (keyguard showing; unlock the device and re-run)")
            all_ok = False
            continue
        all_ok = dev.run_all(apk) and all_ok
    print("RESULT:", "PASS" if all_ok else "FAIL")
    return 0 if all_ok else 1


if __name__ == "__main__":
    sys.exit(main())
