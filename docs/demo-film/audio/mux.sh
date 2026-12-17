#!/bin/bash
# mux.sh <render.mp4 with narration> <bed.wav> <out.mp4>: music bed ducked under the voice, -14 LUFS master, video copied.
set -euo pipefail
IN=$1; BED=$2; OUT=$3
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$IN")
FO=$(python3 -c "print(max(0, $DUR - 3.5))")
ffmpeg -hide_banner -loglevel error -y -i "$IN" -i "$BED" -filter_complex "
 [0:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[voice][key];
 [1:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:$DUR,asetpts=N/SR/TB,volume=0.42,afade=t=in:d=1.2,afade=t=out:st=$FO:d=3.5[bed];
 [bed][key]sidechaincompress=threshold=0.03:ratio=7:attack=40:release=650:makeup=1[duck];
 [voice][duck]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.2:LRA=9[a]" \
 -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 320k -movflags +faststart "$OUT"
echo "muxed $OUT"
