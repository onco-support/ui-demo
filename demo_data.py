"""Optional local fixture. Uses only HTTP endpoints; never resets the database."""
import argparse
import json
from urllib.request import Request, urlopen


def populate(port):
    def call(path, body=None, method='POST'):
        url = f'http://127.0.0.1:{port}/api/v1/{path}'
        payload = json.dumps(body).encode() if body else None
        req = Request(url, data=payload, headers={'Content-Type': 'application/json'}, method=method)
        with urlopen(req, timeout=15) as response:
            return json.load(response)

    if call('patients?limit=1', method='GET')['totalItems']:
        raise SystemExit('Baza zawiera już pacjentów. Nic nie zmieniono.')
    patient = call('patients', {'firstName':'Pacjent', 'lastName':'Testowy', 'externalId':'DEMO-01'})
    line = call(f"patients/{patient['id']}/treatments", {'name':'Leczenie demonstracyjne', 'startedAt':'2026-01-05'})
    lesions = []
    for i, (date, left, right) in enumerate([('2026-01-05', 30, 20), ('2026-03-09', 24, 17), ('2026-05-11', 18, 13)]):
        sentences = [f'Wątroba: ognisko w segmencie VI mierzy {left} mm.', f'Wątroba: ognisko w segmencie IV mierzy {right} mm.', 'W płucu prawym drobny guzek bez zmian.']
        report = call(f"treatments/{line['id']}/reports", {'date':date, 'title':f'TK{i} – dane syntetyczne', 'radiologist':'Opis testowy', 'sourceText':'\n\n'.join(sentences)})
        study = 'timepoints/' + report['timepoint']['id']
        start = 0
        for j, sentence in enumerate(sentences):
            end = start + len(sentence.split()) - 1
            identity = {'lesionId':lesions[j]} if i else {'name':['Ognisko w segmencie VI', 'Ognisko w segmencie IV', 'Guzek płuca prawego'][j], 'organ':'Wątroba' if j < 2 else 'Płuco prawe', 'type':'target' if j < 2 else 'nontarget'}
            span = {'startLine':start//5+1, 'startWord':start%5+1, 'endLine':end//5+1, 'endWord':end%5+1}
            measurement = {'longAxis':[left,right][j]} if j < 2 else {'isPresent':True}
            result = call(study + '/lesions', {**identity, **measurement, 'sourceSpans':[span]})
            if not i:
                lesions.append(result['lesionId'])
            start = end + 1
        call(study + '/evaluate')
        if i < 2:
            call(study + '/approve', method='PATCH')
    print('Dodano trzy syntetyczne badania. Otwórz TK2 i wybierz ognisko w segmencie VI.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8014)
    populate(parser.parse_args().port)
