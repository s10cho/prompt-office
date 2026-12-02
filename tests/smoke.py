from pathlib import Path
from playwright.sync_api import sync_playwright
import json, threading, os, shutil
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
root=Path(__file__).resolve().parents[1]
rooms=json.loads((root/'data/catalog.json').read_text())
assert len(rooms)==6 and sum(len(r['books']) for r in rooms)==60
assert all((root/b['path']).is_file() for r in rooms for b in r['books'])
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),args=['--no-sandbox'])
 ctx=browser.new_context(viewport={'width':1440,'height':900},permissions=['clipboard-read','clipboard-write'])
 page=ctx.new_page(); errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 url=f'http://127.0.0.1:{server.server_port}/';page.goto(url);page.locator('.campus img').evaluate('(img) => img.decode()')
 assert page.locator('svg .room-zone').count()==6
 assert page.locator('#hotspots').evaluate('(svg) => svg.viewBox.baseVal.width === 1519 && svg.viewBox.baseVal.height === 662')
 assert page.locator('#hotspots').evaluate('''svg => { const p=svg.createSVGPoint();p.x=750;p.y=500;const q=p.matrixTransform(svg.getScreenCTM());return !document.elementFromPoint(q.x,q.y).classList.contains("room-zone") }''')
 for r in rooms:
  zone=page.get_by_role('button',name=r['name']+' 열기');zone.hover();assert zone.evaluate('(p)=>p.classList.contains("highlight")');zone.click();page.wait_for_url('**/#'+r['id']);assert page.locator('#library').is_visible();assert page.locator('#home').is_visible();assert page.locator('.book').count()==10;assert page.locator('#reader').is_visible();assert page.locator('#doc-title').inner_text()==r['books'][0]['title']
  page.keyboard.press('Escape');assert not page.locator('#library').is_visible();page.wait_for_url('**/#home')
 page.locator('#all').click();page.wait_for_url('**/#all');assert page.locator('.book').count()==60
 page.locator('#panel-search').fill('First Principles');page.wait_for_url('**/#search');assert page.locator('.book').count()==1
 page.locator('.book').click();assert page.locator('#reader').is_visible();assert page.locator('#doc-title').inner_text()=='First Principles'
 page.locator('#copy').click();assert page.evaluate('navigator.clipboard.readText()')==rooms[0]['books'][0]['prompt']
 page.locator('#favorite').click();page.keyboard.press('Escape');assert not page.locator('#library').is_visible();page.get_by_role('button',name='즐겨찾기',exact=True).click();page.wait_for_url('**/#favorites');assert page.locator('.book').count()==1
 page.reload();assert page.locator('.book').count()==1
 page.goto(url+'#book/engineering-01');assert page.locator('#reader').is_visible();assert page.locator('#doc-title').inner_text()=='Production-Ready'
 page.keyboard.press('Escape');assert not page.locator('#library').is_visible();page.set_viewport_size({'width':390,'height':844});page.goto(url+'#home');assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
 assert page.locator('link[rel=icon]').get_attribute('href').startswith('assets/favicon.svg')
 assert page.request.get(url+'assets/favicon.svg').ok
 page.locator('#all').click();assert not page.locator('#reader').is_visible();page.locator('.book').first.click();assert page.locator('#reader').is_visible();page.locator('#close').click();assert page.locator('.book-grid').is_visible();page.keyboard.press('Escape');assert not page.locator('#library').is_visible()
 assert not errors,errors
 browser.close()
server.shutdown()
print('PASS: 6 rooms, 60 documents, persistent campus overlay, split reading, Escape, favicon, navigation, search, copy, favorites, deep links, mobile width, no JS errors')
