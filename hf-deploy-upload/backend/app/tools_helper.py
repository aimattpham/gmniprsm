from __future__ import annotations

import os
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, List

from .auth import is_hosted_web

BACKEND_DIR = Path(__file__).resolve().parent.parent


def _any_exists(paths: List[Path]) -> bool:
    return any(p.exists() for p in paths)


def detect_installed_tools() -> Dict[str, bool]:
    if is_hosted_web():
        return {}
    is_win = sys.platform.startswith("win")
    if is_win:
        local = Path(os.environ.get("LOCALAPPDATA", ""))
        pf = Path(os.environ.get("ProgramFiles", "C:\\Program Files"))
        pfx86 = Path(os.environ.get("ProgramFiles(x86)", "C:\\Program Files (x86)"))
        blender_cands = [
            pf / "Blender Foundation",
            Path("D:/Program Files/Blender Foundation"),
            pfx86 / "Steam" / "steamapps" / "common" / "Blender",
            Path("D:/SteamLibrary/steamapps/common/Blender"),
            Path("D:/Steam/steamapps/common/Blender"),
            Path("D:/Blender"),
        ]
        cavalry_cands = [
            pf / "Cavalry",
            local / "Programs" / "Cavalry",
            Path("D:/Program Files/Cavalry"),
            Path("D:/Cavalry"),
        ]
        davinci_cands = [
            pf / "Blackmagic Design" / "DaVinci Resolve",
            Path("D:/Program Files/Blackmagic Design/DaVinci Resolve"),
        ]
        return {
            "tool-vscode": bool(shutil.which("code")) or (local / "Programs" / "Microsoft VS Code" / "Code.exe").exists(),
            "tool-node": bool(shutil.which("node")),
            "tool-github": bool(shutil.which("git")) or (local / "GitHubDesktop" / "GitHubDesktop.exe").exists(),
            "tool-r3f": bool(shutil.which("blender")) or _any_exists(blender_cands),
            "tool-figma": (local / "Figma" / "Figma.exe").exists(),
            "tool-davinci": _any_exists(davinci_cands),
            "tool-cavalry": bool(shutil.which("cavalry")) or _any_exists(cavalry_cands),
            "tool-ae": any((pf / "Adobe").glob("Adobe After Effects*")) if (pf / "Adobe").exists() else False,
        }
    apps = Path("/Applications")
    return {
        "tool-vscode": bool(shutil.which("code")) or (apps / "Visual Studio Code.app").exists(),
        "tool-node": bool(shutil.which("node")) or Path("/opt/homebrew/bin/node").exists() or Path("/usr/local/bin/node").exists(),
        "tool-github": bool(shutil.which("git")) or (apps / "GitHub Desktop.app").exists(),
        "tool-r3f": bool(shutil.which("blender")) or (apps / "Blender.app").exists(),
        "tool-figma": (apps / "Figma.app").exists(),
        "tool-davinci": (apps / "DaVinci Resolve" / "DaVinci Resolve.app").exists(),
        "tool-cavalry": (apps / "Cavalry.app").exists(),
        "tool-ae": any(apps.glob("Adobe After Effects*")) if apps.exists() else False,
    }


def launch_free_tools_installer() -> Dict[str, Any]:
    if is_hosted_web():
        return {
            "ok": False,
            "hosted_web": True,
            "message": "Hosted Web Mode runs 100% in your browser — nothing is installed on your PC.",
        }
    is_win = sys.platform.startswith("win")
    if is_win:
        script_path = BACKEND_DIR.parent / "desktop" / "install-free-tools-windows.ps1"
        if script_path.is_file():
            try:
                subprocess.Popen(
                    [
                        "powershell",
                        "-NoProfile",
                        "-ExecutionPolicy",
                        "Bypass",
                        "-NoExit",
                        "-File",
                        str(script_path),
                        "-NonInteractive",
                    ]
                )
                return {
                    "ok": True,
                    "message": "Windows Free Software Check launched! Skipping already-installed apps (including D:\\ and Steam installs) and installing only missing ones.",
                }
            except Exception as exc:
                return {
                    "ok": False,
                    "message": f"Could not launch PowerShell automatically ({exc}). Run desktop\\install-free-tools-windows.ps1 inside your GMNI PRSM folder.",
                }
        return {
            "ok": False,
            "message": "Installer script not found at desktop\\install-free-tools-windows.ps1.",
        }

    mac_script = BACKEND_DIR.parent / "desktop" / "install-free-tools-mac.sh"
    if mac_script.is_file():
        try:
            subprocess.Popen(["open", "-a", "Terminal", str(mac_script)])
            return {
                "ok": True,
                "message": "Mac Automatic Free Software Installer launched in Terminal! It will auto-install free apps via Homebrew (or open official free download pages) plus DaVinci Resolve Free & Cavalry Free.",
            }
        except Exception as exc:
            return {
                "ok": False,
                "message": f"Could not open Terminal ({exc}). Run: bash desktop/install-free-tools-mac.sh",
            }
    return {
        "ok": True,
        "message": "Run in Terminal: brew install --cask visual-studio-code node git github blender figma",
    }
