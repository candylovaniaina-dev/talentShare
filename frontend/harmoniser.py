# A lancer depuis la racine du frontend : python harmoniser.py
import re, pathlib, shutil
HEX = {"0A2A45":"0B2235","14456A":"16324F","0D3556":"102A43","0C3150":"112B41","0D3050":"112B41","1A5078":"1E4266",
       "14B5C6":"16B8B1","27BFE6":"16B8B1","6AE6DE":"65E2CB","0E93A0":"0F9691","0B7A8A":"0B7F7B",
       "D3E5EE":"DCEAF2","F4FAFE":"F1F8FC"}
RGB = {"20,181,198":"22,184,177","106,230,222":"101,226,203","10,42,69":"11,34,53"}
FILES = ["src/pages/Landing.jsx","src/pages/auth/Login.jsx","src/pages/auth/Register.jsx",
         "src/components/layout/Logo.jsx","src/components/layout/PublicNavbar.jsx"]
for name in FILES:
    p = pathlib.Path(name)
    if not p.exists():
        print("absent :", name); continue
    old = p.read_text(encoding="utf-8")
    new = re.sub("#(" + "|".join(HEX) + ")", lambda m: "#" + HEX[m[1].upper()], old, flags=re.I)
    for a, b in RGB.items():
        new = re.sub(r"(rgba\()" + a.replace(",", r",\s*") + r"(?=,)", r"\g<1>" + b, new)
    if new != old:
        if not pathlib.Path(name + ".bak").exists(): shutil.copy(p, name + ".bak")
        p.write_text(new, encoding="utf-8")
    print("harmonisé :" if new != old else "inchangé :", name)
