# A film made with "Filmer la rue" (public/filmer.js) -> its track and its sharpest pictures, one every 1.5 m or 15 degrees.
# usage: python3 -I pipeline/film.py film.mp4 folder        needs ffmpeg. Nothing is blurred yet: keep the folder out of the repository.
import json, math, subprocess, sys, pathlib
MARK = b'BRISBANE-FILM1'

def track(path):
    s = pathlib.Path(path).read_bytes(); i = s.rfind(MARK)
    if i < 0: sys.exit('Pas de trajet dans cette vidéo : elle a été recoupée, compressée, ou filmée avec une autre caméra.')
    return json.loads(s[i + len(MARK):])

def pick(rows, step=1.5, angle=math.radians(15)):
    out, group, at = [], [], None
    for r in rows:
        if r['x'] is None or r['spin'] > 70: continue
        moved = at and (math.hypot(r['x'] - at['x'], r['z'] - at['z']) > step or abs(math.remainder(r['yaw'] - at['yaw'], math.tau)) > angle or abs(r['pitch'] - at['pitch']) > angle)
        if moved: out.append(max(group, key=lambda q: q['sharp'])); group = []
        if moved or at is None: at = r
        group.append(r)
    if group: out.append(max(group, key=lambda q: q['sharp']))
    return out

if __name__ == '__main__':
    film, out = sys.argv[1], pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True); T = track(film); rows = [dict(zip(T['cols'], r)) for r in T['rows']]; best = pick(rows)
    for i, r in enumerate(best):
        r['file'] = f'{i:04d}.jpg'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(r['t']), '-i', film, '-frames:v', '1', '-q:v', '2', str(out / r['file'])], check=True)
    best = [r for r in best if (out / r['file']).exists()]; (out / 'film.json').write_text(json.dumps({**{k: v for k, v in T.items() if k not in ('rows', 'cols')}, 'pictures': best}, indent=1))
    print(f"{len(rows)} positions, {len(best)} images{', DÉMO : positions jouées' if T.get('essai') else ''}")
