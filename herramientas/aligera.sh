#!/usr/bin/env bash
# Crea la version ligera (Opus) de cada audio de public/audio. El .m4a queda para los equipos que no la admiten.
# bash herramientas/aligera.sh            (necesita ffmpeg)
set -euo pipefail
cd "$(dirname "$0")/../public/audio"
for a in */*.m4a; do
  ffmpeg -y -v error -i "$a" -map_metadata -1 -ac 1 -c:a libopus -b:a 40k -application audio "${a%.m4a}.webm"
done
du -ch ./*/*.m4a | tail -1
du -ch ./*/*.webm | tail -1
