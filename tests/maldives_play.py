"""Compatibility entry point: photo-story play tests are superseded by freeplay."""
from pathlib import Path
import runpy
runpy.run_path(str(Path(__file__).with_name('maldives_freeplay.py')), run_name='__main__')
