# Utilisé par GitHub Actions: réunit les captures en une image et l'écrit en texte (base64) dans le journal.
import base64, io, pathlib, sys
from PIL import Image

shots = [Image.open(p).convert('RGB').resize((390, 844)) for p in sorted(pathlib.Path(sys.argv[1]).glob('*.png')) if p.stat().st_size]
if shots:
    sheet = Image.new('RGB', (390 * len(shots), 844))
    for i, s in enumerate(shots):
        sheet.paste(s, (390 * i, 0))
    out = io.BytesIO()
    sheet.save(out, 'JPEG', quality=70)
    text = base64.b64encode(out.getvalue()).decode()
    for i in range(0, len(text), 4000):
        print('CAPTURE:' + text[i:i + 4000])
