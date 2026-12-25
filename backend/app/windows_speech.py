"""Offline Windows speech using the installed System.Speech voices."""
import os
from pathlib import Path
import subprocess
import tempfile
import threading

_speech_slot = threading.BoundedSemaphore(2)


def synthesize_windows_voice(payload: dict) -> bytes | None:
    if os.name != "nt":
        return None
    message = str(payload.get("text") or "").strip()
    if not message or len(message) > 1600:
        return None
    if not _speech_slot.acquire(timeout=2):
        return None
    try:
        with tempfile.TemporaryDirectory(prefix="gmni-voice-") as directory:
            output = Path(directory) / "speech.wav"
            script = Path(__file__).with_suffix(".ps1")
            powershell = Path(os.environ.get("SystemRoot", r"C:\Windows")) / "System32/WindowsPowerShell/v1.0/powershell.exe"
            subprocess.run(
                [str(powershell), "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass",
                 "-File", str(script), "-OutputPath", str(output)],
                input=message.encode("utf-8"), stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL, timeout=30, check=True,
                creationflags=subprocess.CREATE_NO_WINDOW,
            )
            data = output.read_bytes()
            return data if data[:4] == b"RIFF" and data[8:12] == b"WAVE" else None
    except (OSError, subprocess.SubprocessError):
        return None
    finally:
        _speech_slot.release()
