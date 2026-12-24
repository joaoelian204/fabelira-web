"""Mide la fuerza de cada voz, 12 veces por segundo, para que la letra se mueva con ella.

python3 herramientas/niveles.py   Lee public/audio/{voces,tonos}/*.m4a y escribe src/datos/niveles.json. Necesita ffmpeg.
"""

import array
import json
import subprocess
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sal = {}
for f in sorted((RAIZ / "public/audio").glob("[vt]o*/*.m4a")):
    crudo = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-f", "s16le", "-ac", "1", "-ar", "8400", "-"], capture_output=True, check=True)
    x = array.array("h", crudo.stdout)
    fuerza = [(sum(v * v for v in x[i : i + 700]) / 700) ** 0.5 for i in range(0, len(x) - 699, 700)]
    tope = max(fuerza)
    sal[f"{f.parent.name}/{f.stem}"] = "".join(str(min(9, int((v / tope) ** 0.7 * 10))) for v in fuerza)
(RAIZ / "src/datos/niveles.json").write_text(json.dumps(sal, separators=(",", ":")) + "\n")
print(len(sal), "audios")
