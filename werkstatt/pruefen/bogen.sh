#!/bin/bash
# Kontaktbogen aus einem Durchlauf: bogen.sh ziel.png spalten kapitel:anzahl …
z=$1; s=$2; shift 2; d=$(cd "$(dirname "$0")" && pwd)
bilder=$(python3 - "$d/../bilder" "$@" <<'P'
import sys,glob
for a in sys.argv[2:]:
    k,n=a.split(':');n=int(n);f=sorted(glob.glob(f'{sys.argv[1]}/lauf_k{k}/*.png'));m=len(f)
    print(*[f[int((i+.5)*m/n)] for i in range(min(n,m))],sep='\n')
P
)
node "$d/kontakt.mjs" "$z" "$s" $bilder
