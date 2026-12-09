mkdir -p shots
node probe/extra.js &
MODES=390 PAR=6 node probe/bible.js
wait
