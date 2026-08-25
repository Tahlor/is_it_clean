"""Discover and load the canonical webapps llm_providers package."""

from __future__ import annotations

import importlib
import os
import sys
from pathlib import Path
from types import ModuleType


class SharedLLMUnavailable(RuntimeError):
    """Raised when the shared provider package cannot be found."""


def _candidate_roots() -> list[Path]:
    here = Path(__file__).resolve().parent
    candidates: list[Path] = []
    if os.environ.get("WEBAPPS_ROOT"):
        candidates.append(Path(os.environ["WEBAPPS_ROOT"]).expanduser())
    candidates.extend(
        [
            here.parent / "webapps",
            Path("/home/ubuntu/Projects/webapps"),
            Path("/home/ubuntu/personal_projects/webapps"),
        ]
    )
    return candidates


def load_llm_api() -> ModuleType:
    """Return the shared ``llm_providers`` module without copying vendor code."""
    try:
        return importlib.import_module("llm_providers")
    except ModuleNotFoundError as exc:
        if exc.name != "llm_providers":
            raise

    checked: list[str] = []
    for root in _candidate_roots():
        checked.append(str(root))
        if not (root / "llm_providers" / "__init__.py").is_file():
            continue
        root_text = str(root.resolve())
        if root_text not in sys.path:
            sys.path.insert(0, root_text)
        return importlib.import_module("llm_providers")

    raise SharedLLMUnavailable(
        "Could not find webapps/llm_providers. Set WEBAPPS_ROOT. Checked: "
        + ", ".join(checked)
    )
