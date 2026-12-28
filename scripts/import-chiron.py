"""Refresh Chiron from NASA/JPL Horizons manually; never part of npm run build.

Quantity 31: apparent geocentric ecliptic longitude of date, Earth center.
Sample daily in UT. Refine crossing and station times with local interpolation
*before* thinning the samples shipped in the offline ephemeris. No API key.
"""
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

START = datetime(1919, 12, 1, tzinfo=timezone.utc)
END = datetime(2041, 2, 1, tzinfo=timezone.utc)
STRIDE = 3
URL = 'https://ssd.jpl.nasa.gov/api/horizons.api'


def sample():
    values = []
    begin = START
    while begin <= END:
        stop = min(begin + timedelta(days=9000), END)
        query = dict(COMMAND='2060;', EPHEM_TYPE='OBSERVER', CENTER='500@399',
                     START_TIME=begin.date(), STOP_TIME=stop.date(), STEP_SIZE='1d',
                     QUANTITIES='31', CSV_FORMAT='YES', EXTRA_PREC='YES')
        params = {key: f"'{val}'" for key, val in query.items()}
        with urlopen(URL + '?' + urlencode(dict(params, format='text')), timeout=120) as response:
            text = response.read().decode()
        if '2060 Chiron' not in text or 'ObsEcLon' not in text or '$$EOE' not in text:
            raise ValueError(text[:500])
        for line in text.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines():
            cols = line.split(',')
            day = START + timedelta(days=len(values))
            if cols[0].strip() != day.strftime('%Y-%b-%d 00:00'):
                raise ValueError(f'Non-contiguous series: expected {day}, received {line}')
            lon = float(cols[3])
            if values:
                lon += round((values[-1] - lon) / 360) * 360
            values.append(lon)
        begin = stop + timedelta(days=1)
        print('Horizons through', stop.date(), flush=True)
    if len(values) != (END - START).days + 1:
        raise ValueError('Incomplete Horizons data')
    return values


def interpolate(values, x):
    first = int(x) - 3
    result = 0
    for i in range(first, first + 8):
        term = values[i]
        for j in range(first, first + 8):
            if i != j:
                term *= (x - j) / (i - j)
        result += term
    return result


def crossing(fn, a, b):
    increasing = fn(b) > fn(a)
    for _ in range(25):
        mid = (a + b) / 2
        if (fn(mid) > 0) == increasing:
            b = mid
        else:
            a = mid
    return (a + b) / 2


def iso(day):
    return (START + timedelta(days=day, seconds=0.5)).strftime('%Y-%m-%dT%H:%M:%SZ')


def main():
    data = sample()
    knots = [round(x * 1e6) for x in data[::STRIDE]]
    def at(t):
        return interpolate(data, t)
    def speed(t):
        return at(t + .01) - at(t - .01)
    stations, ingresses = [], []
    error = 0
    for i in range(20, len(data)-20):
        error = max(error, abs(interpolate(knots, i / STRIDE) / 1e6 - data[i]))
        if data[i] // 30 != data[i+1] // 30:
            boundary = (max(data[i], data[i+1]) // 30) * 30
            t = crossing(lambda x: at(x) - boundary, i, i+1)
            ingresses.append([iso(t), int(data[i+1] // 30) % 12])
        if speed(i) * speed(i+1) <= 0:
            t = crossing(speed, i, i+1)
            stations.append([iso(t), speed(i+1) < 0])
    if error > .00055 or len(stations) < 235 or len(ingresses) < 30:
        raise ValueError(f'Unexpected error {error}, stations={len(stations)} ingresses={len(ingresses)}')
    out = dict(source='NASA/JPL Horizons · 2060 Chiron · 500@399 · quantity 31 · UT',
               epoch=iso(0), stepDays=STRIDE, microdegrees=knots,
               initialRetrograde=speed(20) < 0, initialSign=int(data[20] // 30) % 12,
               ingresses=ingresses, stations=stations)
    path = Path(__file__).resolve().parents[1] / 'src/data/chiron-ephemeris.json'
    path.write_text(json.dumps(out, separators=(',', ':')) + '\n')
    print('Max daily interpolation residual (arcsec):', error * 3600)
    print(len(ingresses), 'ingresses;', len(stations), 'stations.')


if __name__ == '__main__':
    main()
