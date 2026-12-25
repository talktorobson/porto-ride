#!/bin/bash
# tools/sheet.sh out.jpg "query1" "query2" ... : stills side by side
o=$1; shift; i=0; t=$(mktemp -d); d=$(dirname $0)
for q in "$@"; do node $d/shot.mjs $t/$(printf %02d $i).jpg "$q" ${W:-900} ${H:-560} | grep -v 404 & i=$((i+1)); [ $((i%2)) = 0 ] && wait; done; wait
python3 - $o $t <<'P'
import sys,glob; from PIL import Image
f=sorted(glob.glob(sys.argv[2]+'/*.jpg')); I=[Image.open(x) for x in f]; w,h=I[0].size; c=1 if len(I)==1 else 2
S=Image.new('RGB',(c*w,-(-len(I)//c)*h)); [S.paste(m,(i%c*w,i//c*h)) for i,m in enumerate(I)]; S.save(sys.argv[1],quality=86)
P
rm -r $t
