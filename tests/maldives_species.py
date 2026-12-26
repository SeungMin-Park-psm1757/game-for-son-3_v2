"""Current 20-species coverage uses deterministic pool and storage tests."""
from pathlib import Path
import subprocess
root=Path(__file__).resolve().parents[1]
subprocess.run(['node','--test','tests/maldives.test.mjs'],cwd=root,check=True)
