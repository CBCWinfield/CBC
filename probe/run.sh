mkdir -p shots
LANGS=en,es,ar,zh-CN,ja,he MODES=390 PAR=6 node probe/bible.js > /dev/null; cp shots/bible-result.txt shots/b1.txt; cat shots/b1.txt
LANGS=es,ar,zh-CN,he,fr,ko MODES=1280,390app PAR=6 node probe/bible.js
PAR=5 node probe/site.js
