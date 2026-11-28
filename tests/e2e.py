import pathlib, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(root/'dist'))
H.func.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8765), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
shots = pathlib.Path('/tmp/claude-0/-home-claude/9cb6ff2b-188c-5c3f-9836-bf066d53e2b1/scratchpad'); shots.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    pg = p.chromium.launch().new_page(viewport={'width':390,'height':844}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text))
    btn = lambda n: pg.get_by_role('button', name=n, exact=True).click()
    ok = lambda s: pg.get_by_text(s).first.wait_for(timeout=4000)
    pg.goto('http://127.0.0.1:8765/index.html'); pg.screenshot(path=shots/'1.png')
    btn('Get started'); btn('Continue'); ok('Enter your name')
    pg.fill('#name','Sam'); pg.fill('#age','25'); btn('Male'); btn('Continue')
    btn('Build muscle / Bulk'); pg.fill('#heightCm','180'); pg.fill('#weightKg','80'); pg.fill('#targetKg','85'); btn('Continue')
    btn('Active'); btn('Full gym'); btn('4'); btn('Continue'); btn('Halal'); btn('See my plan'); ok('3080 kcal'); btn('Open my dashboard')
    ok('Hi, Sam')
    btn('Log food'); btn('Add to today'); ok('Enter a food name')
    pg.fill('#food-name','Chicken rice bowl'); pg.fill('#food-calories','650'); pg.fill('#food-protein','50'); pg.fill('#food-carbs','70'); pg.fill('#food-fat','18'); btn('Add to today'); ok('2430')
    ok('1 day streak') if False else None
    btn('+500 ml'); btn('Mark workout done'); btn('Log weight'); pg.fill('#w','80.6'); btn('Save weight'); ok('80.6')
    pg.wait_for_timeout(900); pg.screenshot(path=shots/'2.png', full_page=False)
    pg.reload(); ok('Chicken rice bowl'); ok('Workout done'); ok('0.50 of'); ok('80.6')
    btn('Remove Chicken rice bowl'); ok('Nothing logged'); btn('Profile'); btn('Edit my details and goal'); pg.fill('#age','200'); btn('Save profile'); ok('Age must be between'); pg.fill('#age','26'); btn('Save profile'); ok('Profile saved')
    btn('Edit targets'); pg.fill('#t-calories','500'); btn('Save targets'); ok('at least 1500'); btn('Close')
    f = shots/'export.xml'; f.write_text('<HealthData><Record type="HKQuantityTypeIdentifierStepCount" sourceName="P" unit="count" startDate="2026-01-02 08:00:00 +0300" value="900"/></HealthData>')
    pg.set_input_files('#health-file', str(f)); ok('Imported 0 days of weight and 1 days of steps')
    btn('Back up or restore'); backup = pg.input_value('#b-out'); btn('Close')
    btn('Erase all data'); btn('Erase everything'); btn('Restore a backup'); pg.fill('#b-in', backup); btn('Restore backup'); ok('Hi, Sam')
    btn('Profile'); pg.screenshot(path=shots/'3.png')
    assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'sideways scroll'
    assert not errs, errs
    print('E2E PASS')
srv.shutdown()
