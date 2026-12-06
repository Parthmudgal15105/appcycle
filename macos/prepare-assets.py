"""Package the Mac workspace and its presentation assets without rewriting source."""
from pathlib import Path
import shutil
import sys

root = Path(__file__).resolve().parent
out = Path(sys.argv[1])
shutil.copytree(root / 'Web', out, dirs_exist_ok=True)

for name in ['desktop.css', 'desktop.js', 'desktop-assets.js', 'appearance.js', 'project-workspace.js', 'native.js']:
    shutil.copy2(root / 'Design' / name, out / name)

p = out / 'index.html'
s = p.read_text().replace('<head>', '<head><script src="appearance.js"></script>')
s = s.replace('</head>', '<link rel="stylesheet" href="desktop.css"></head>')
s = s.replace('</body>', '<script src="desktop-assets.js"></script><script src="project-workspace.js"></script><script src="desktop.js"></script><script src="native.js"></script></body>')
p.write_text(s)
