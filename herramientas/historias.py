"""Convierte los audios y subtítulos creados con Fabelira en lo que usa la página.

python3 herramientas/historias.py CARPETA   (CARPETA/<historia>/ultimo.json y CARPETA/<historia>/final/*.wav y *.srt)
Necesita ffmpeg. Escribe public/audio/historias/*.m4a y src/datos/historias.json. Después: bash herramientas/aligera.sh
"""

import array
import json
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
HISTORIAS = [
    ("foto", "La foto", "Drama con 3 voces"),
    ("mama", "3 de la mañana", "Humor con 3 voces"),
    ("cafe", "Buen café", "Tutorial con 1 voz"),
]
BARRAS = 240


def segundos(t):
    h, m, s = t.replace(",", ".").split(":")
    return int(h) * 3600 + int(m) * 60 + float(s)


def letras(t):
    return re.sub(r"\W", "", t).lower()


sal = []
for clave, titulo, detalle in HISTORIAS:
    origen = Path(sys.argv[1]) / clave
    wav = min((origen / "final").glob("*.wav"))
    frases = json.loads((origen / "ultimo.json").read_text())["frases"]
    destino = RAIZ / f"public/audio/historias/{clave}.m4a"
    codec = ["-ac", "1", "-c:a", "aac", "-b:a", "80k", "-movflags", "+faststart", "-map_metadata", "-1"]
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, *codec, destino], check=True)
    crudo = subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-f", "s16le", "-ac", "1", "-ar", "8000", "-"], capture_output=True, check=True)
    x = array.array("h", crudo.stdout)
    n = len(x) / BARRAS
    trozos = [x[int(i * n) : int((i + 1) * n)] for i in range(BARRAS)]
    fuerza = [(sum(v * v for v in t) / len(t)) ** 0.5 for t in trozos]
    tope = max(fuerza)
    subs, i, leido = [], 0, ""
    for b in wav.with_suffix(".srt").read_text().replace("\r", "").strip().split("\n\n"):
        _, t, *texto = b.split("\n")
        a, z = map(segundos, t.split(" --> "))
        texto = " ".join(texto)
        subs.append({"a": round(a, 2), "z": round(z, 2), "texto": texto, "quien": frases[i]["quien"] or "Narrador", "tono": frases[i]["tono"] or "normal"})
        leido += letras(texto)
        if len(leido) >= len(letras(frases[i]["dice"])):  # esta frase ya termino
            i, leido = min(i + 1, len(frases) - 1), ""
    sal.append({"id": clave, "titulo": titulo, "detalle": detalle, "dura": round(len(x) / 8000, 2), "picos": [round((f / tope) ** 0.7, 2) for f in fuerza], "subs": subs})
(RAIZ / "src/datos/historias.json").write_text(json.dumps(sal, ensure_ascii=False, separators=(",", ":")) + "\n")
