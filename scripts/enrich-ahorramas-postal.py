"""Bootstrap/review postal enrichment from IGN. No database writes."""
import concurrent.futures
import html
import json
import pathlib
import re
import time
import urllib.request
import urllib.parse
import unicodedata
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[1]
SOURCE = 'https://www.ahorramas.com/encuentra-tu-tienda'
GEOCODER = 'https://www.cartociudad.es/geocoder/api/geocoder/reverseGeocode'


def download(url):
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=35) as response:
                return response.read().decode()
        except Exception:
            if attempt == 2:
                raise
            time.sleep(2 * (attempt + 1))


def main():
    today = subprocess.check_output(['node', '-e', "process.stdout.write(new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Madrid'}).format(new Date()))"], text=True)
    document = download(SOURCE)
    rows = json.loads(html.unescape(re.search(r'data-locations="([^"]+)"', document).group(1)))
    links = list(dict.fromkeys(html.unescape(x) for x in re.findall(r'href="([^"]+)"', document) if '/encuentra-tu-tienda/' in x))
    for row in rows:
        suffix = '/' + row['municipioFormateado'] + '/' + row['direccionFormateada'] + '.html'
        matches = [link for link in links if link.endswith(suffix)]
        assert len(matches) == 1, (row['codtda'], matches)
        row['store_url'] = 'https://www.ahorramas.com' + matches[0]
    out = ROOT / 'outputs' / 'ahorramas'
    out.mkdir(parents=True, exist_ok=True)
    (out / 'source.json').write_text(json.dumps({'date': today, 'source': SOURCE, 'rows': rows}, ensure_ascii=False), encoding='utf-8')
    cache_path = ROOT / 'scripts' / 'data' / 'ahorramas-postal.json'
    cache = json.loads(cache_path.read_text(encoding='utf-8')) if cache_path.exists() else {}

    def enrich(row):
        identity = [row['direccion'], row['municipio'], row['comunidad'], row['latitude'], row['longitude']]
        previous = cache.get(row['codtda'])
        if previous and previous['identity'] == identity:
            return row['codtda'], previous
        time.sleep(0.2)
        url = f"{GEOCODER}?lon={row['longitude']}&lat={row['latitude']}"
        data = json.loads(download(url))
        keep = {k: data.get(k) for k in ['postalCode', 'province', 'provinceCode', 'muni', 'muniCode', 'address', 'tip_via', 'portalNumber', 'lat', 'lng', 'type']}
        return row['codtda'], {'identity': identity, 'source': url, 'checked': today, 'result': keep}

    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        for index, (store_id, result) in enumerate(pool.map(enrich, rows), 1):
            cache[store_id] = result
            if index % 20 == 0:
                cache_path.write_text(json.dumps(cache, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
                print(f'{index}/{len(rows)}', flush=True)
    cache_path.write_text(json.dumps(cache, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    def tokens(value):
        text = unicodedata.normalize('NFD', value).encode('ascii', 'ignore').decode().lower()
        return set(re.findall('[a-z]+', text)) - set('c cl calle avenida av plaza pza del de la el los las paseo camino ctra carretera numero s n cv y al en san santa'.split())

    def review(row):
        entry = cache[row['codtda']]
        street = row['direccion'].split(' - ', 1)[1]
        if tokens(street) & tokens(entry['result'].get('address') or '') or entry.get('address_check'):
            return
        query = street.split(' C/V ')[0].replace('C/', 'Calle ').replace('Av.', 'Avenida ').replace('Pza.', 'Plaza ')
        url = GEOCODER.replace('reverseGeocode', 'candidates') + '?' + urllib.parse.urlencode({'q': query, 'municipio_filter': entry['result']['muni'], 'limit': 10})
        data = json.loads(download(url))
        fields = ['type', 'address', 'postalCode', 'muni', 'lat', 'lng', 'portalNumber']
        entry['address_check'] = {'source': url, 'candidates': [{k: x.get(k) for k in fields} for x in data]}

    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(review, rows))
    cache_path.write_text(json.dumps(cache, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print('Postal enrichment downloaded; validate before importing.', flush=True)


if __name__ == '__main__':
    main()
