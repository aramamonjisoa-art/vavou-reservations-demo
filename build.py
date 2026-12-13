"""Construit la démo : python3 build.py  ->  public/index.html
Prérequis : npm i react@18.3.1 react-dom@18.3.1 esbuild@0.24.0 gsap@3.12.5 (dans ce dossier)."""
import subprocess, os
ici = os.path.dirname(os.path.abspath(__file__))
os.chdir(ici)
subprocess.run(["npx","esbuild","src/app.tsx","--bundle","--minify","--format=iife","--jsx=automatic",
  "--define:process.env.NODE_ENV=\"production\"","--outfile=out.js","--log-level=warning"], check=True)
js = open("out.js").read()
assert "</script" not in js.lower()
h = open("template.html").read()
a = h.index('<div id="root"></div>\n<script>') + len('<div id="root"></div>\n<script>')
b = h.rindex('</script>')
h = h[:a] + js + h[b:]
h = h.replace("Prototype V0 de réservation en ligne", "Démo · Vavou Coiffure, réservation en ligne")
os.makedirs("public", exist_ok=True)
open("public/index.html", "w").write(h)
os.remove("out.js")
print("built public/index.html", len(h))
