import re, sys
src, dst = sys.argv[1], sys.argv[2]
t = open(src, encoding="utf-8").read()
t = re.sub(r"<script\b.*?</script>", "", t, flags=re.S)
t = re.sub(r'(src|href)="/core/', r'\1="/sites/cskbc/core/', t)
t = re.sub(r"\?ver=\d+", "", t)
t = t.replace('onclick="parent.openLayer.removeLayer();"', 'onclick="parent.postMessage(\'cskbc:close-layer\', \'*\');" style="cursor:pointer"')
t = re.sub(r'<body[^>]*>', '<body>', t)
open(dst, "w", encoding="utf-8").write(t)
