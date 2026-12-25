from __future__ import annotations

import os
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict

BACKEND_DIR = Path(__file__).resolve().parent.parent


def detect_installed_tools() -> Dict[str, bool]:
    is_win = sys.platform.startswith("win")
    if is_win:
        local = Path(os.environ.get("LOCALAPPDATA", ""))
        pf = Path(os.environ.get("ProgramFiles", "C:\\Program Files"))
        return {
            "tool-vscode": bool(shutil.which("code")) or (local / "Programs" / "Microsoft VS Code" / "Code.exe").exists(),
            "tool-node": bool(shutil.which("node")),
            "tool-github": bool(shutil.which("git")) or (local / "GitHubDesktop").exists(),
            "tool-r3f": bool(shutil.which("blender")) or (pf / "Blender Foundation").exists(),
            "tool-figma": (local / "Figma" / "Figma.exe").exists(),
            "tool-davinci": (pf / "Blackmagic Design" / "DaVinci Resolve").exists(),
            "tool-cavalry": (pf / "Cavalry").exists() or (local / "Programs" / "Cavalry").exists(),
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
    is_win = sys.platform.startswith("win")
    if is_win:
        script_path = BACKEND_DIR.parent / "desktop" / "install-free-tools-windows.ps1"
        if script_path.is_file():
            try:
                subprocess.Popen(
                    [
                        "powershell",
                        "-ExecutionPolicy",
                        "Bypass",
                        "-NoExit",
                        "-File",
                        str(script_path),
                    ]
                )
                return {
                    "ok": True,
                    "message": "Windows Automatic Free Software Installer launched! Installing VS Code, Node.js LTS, Git, GitHub Desktop, Blender, and Figma Desktop via winget, and opening DaVinci Resolve Free + Cavalry Free.",
                }
            except Exception as exc:
                return {
                    "ok": False,
                    "message": f"Could not launch PowerShell automatically ({exc}). Double-click desktop\\install-free-tools-windows.ps1 inside your GMNI PRSM folder.",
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
