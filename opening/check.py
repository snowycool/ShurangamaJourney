"""Exercise a packed standalone player in Chromium, with no web server."""
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

html = Path(sys.argv[1]).read_text(encoding='utf-8')
assert 'assets/' not in html
errors = []
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'), headless=True)
    page = browser.new_page(viewport=dict(width=1366, height=768), offline=True)
    page.set_default_timeout(8500)
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("request", lambda req: errors.append(req.url) if req.url.startswith('http') else None)
    page.set_content(html)
    page.wait_for_function("bed.readyState >= 2 && bell.readyState >= 2")

    def click(selector):
        page.locator(selector).click()

    def do(cmd):
        scope = '#panel' if page.locator('#panel').is_visible() else '#stage'
        click(f'{scope} [data-do="{cmd}"]:visible')

    def check(test):
        assert page.evaluate(test), (test, page.locator('body').inner_text())

    do('next')
    check("scene==='choose' && !bed.paused && !bell.paused")
    page.keyboard.press('Tab')
    check("document.activeElement === $('flowers').firstElementChild")
    page.keyboard.press('Enter')
    check("scene==='seek' && chosen===0 && document.body.classList.contains('waiting')")
    do('ideas')
    for i in range(4):
        do('idea'+str(i))
        check(f"panel.querySelector('.feedback').innerText===musings[{i}][1]")
    do('next')
    check("scene==='meet' && turn===0")
    page.emulate_media(reduced_motion='reduce')
    for i in range(19):
        check(f"scene==='meet' && turn==={i}")
        click('#book')
        check("panel.querySelector('blockquote').innerText===passages[lines[turn][2]][3]")
        if i == 5:
            do('sources')
            check("panel.innerText.includes('南怀瑾')")
            do('book')
        page.keyboard.press("Escape")
        check(f"turn==={i} && !panel.open")
        do('next')
        if i==10:
            check("scene==='observe'")
            do('far')
            check("document.body.classList.contains('far')")
            do('near')
            check("document.body.classList.contains('near')")
            do('next')
            click('#prev')
            check("scene==='observe'")
            do('next')
    check("scene==='scrolls'")
    for i in range(3):
        do('card'+str(i))
        click('#book')
        check(f"panel.querySelector('blockquote').innerText===passages[previews[{i}][0]][3]")
        click('#close')
    do('card2')
    check("bed.paused && !bell.paused")
    page.wait_for_function("document.getElementById('snippet').innerText.includes('怎么知道')", timeout=11500)
    do('next')
    page.wait_for_selector('.focused .flower.picked')
    check("scene==='home' && chosen===0 && $('flowers').firstElementChild.classList.contains('picked')")
    do('cover')
    check("scene==='cover' && chosen===-1 && bed.paused")
    print('Selected route, per-turn scripture, modal return, observation, slides, audio and recall passed')
    page.set_viewport_size(dict(width=390,height=844))
    click('#sound')
    do('next')
    check("bed.paused && bell.paused")
    do('next')
    check("chosen===-1 && !document.body.innerText.includes('你指给我看')")
    page.keyboard.press("ArrowRight")
    for i in range(7):
        page.keyboard.press('ArrowRight')
    click('#stage [data-do="jump3"]')
    do('card2')
    check("bed.paused && bell.paused && $('snippet').innerText.includes('静音')")
    do('next')
    check("scene==='home' && !document.body.innerText.includes('你选的')")
    click('#contents')
    click('#panel [data-do="jump0"]')
    check("scene==='choose'")
    page.locator('.flower').last.click()
    check("chosen===2")
    click('#prev')
    page.locator('.flower').nth(1).click()
    check("chosen===1")
    click('#marks [data-do="jump2"]')
    click('#auto')
    click('#book')
    check("auto && panel.open")
    click('#close')
    page.wait_for_function("turn===1")
    click('#auto')
    check("!auto && scene==='meet'")
    print('Skip, mute, chapter jumps, three flower choices, automatic and manual playback passed')
    # Advance a complete automatic run without waiting several real minutes.
    page.clock.install()
    click('#marks [data-do="jump0"]')
    click('#auto')
    page.clock.run_for(260000)
    check("scene==='home' && !auto")
    print('Automatic run reached the last scene')
    browser.close()
assert not errors, errors
