"""Verifica los documentos producidos por npm run qa. Requiere pdfplumber."""
import pathlib
import pdfplumber

paths = [*pathlib.Path('output/pdf').glob('CartoVena-ej*.pdf'), pathlib.Path('output/pdf/CartoVena-example.pdf')]
paths += [pathlib.Path('tmp/pdfs', key + '.pdf') for key in ('voice', 'single', 'complete', 'long','auto')]
for path in paths:
    with pdfplumber.open(path) as pdf:
        texts = []
        for i, page in enumerate(pdf.pages, start=1):
            assert abs(page.width - 595.28) < 0.1 and abs(page.height - 841.89) < 0.1
            assert min(c['x0'] for c in page.chars) >= 33, (path, i)
            assert max(c['x1'] for c in page.chars) < page.width - 33, (path, i)
            assert not any(c['top'] < 805 and c['bottom'] > 799 for c in page.chars), (path, i)
            body = page.extract_text()
            assert f'{i} / {len(pdf.pages)}' in body
            assert 'CartoVena' in body and ('Paciente' in body or 'Patient' in body)
            if path.stem == 'complete' and 'Registro por estructura' in body:
                assert body.count('6,8') == body.count('1,75') == body.count('Parcialmente compresible') == body.count('Compresión distal')
            texts.append(body)
        full = '\n'.join(texts)
        if path.stem == 'complete':
            assert full.count('Parcialmente compresible') == 56
        if path.stem == 'voice':
            assert 'INFORME REVISADO' in full
        if path.stem == 'auto':
            for entry in ('Femoral común Competente', 'Safena magna · muslo Incompetente 6', 'Poplítea Sin valorar — — Trombosis', 'Safena menor Sin valorar 3,5', 'Pendiente de valoración Competente Incompetente Trombosis'):
                assert entry in full, entry
        if path.stem == 'long':
            narrative = []
            for t in texts:
                if 'Observaciones' in t:
                    body = t.split('Observaciones', 1)[1].split('Uso clínico', 1)[0].split('MII · Femoral común', 1)[0]
                    narrative.extend(body.split())
            expected = ('Nota larga con medidas 17,3 mm y localización. ' * 144).split()
            assert narrative == expected
        if path.stem.startswith('CartoVena-'):
            assert len(pdf.pages) == 4
            assert len(pdf.pages[0].images) == len(pdf.pages[1].images) == 2
            assert ('Uniones y válvulas' in texts[1] or 'Junctions and valves' in texts[1])
        print(f'{path} · {len(pdf.pages)} páginas A4 · OK')
