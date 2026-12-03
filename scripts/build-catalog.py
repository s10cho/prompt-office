#!/usr/bin/env python3
"""Generate both public catalogs from the Markdown documents and room metadata."""
import argparse, json, re, unicodedata
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def normalize(s):
    return ''.join(c for c in unicodedata.normalize('NFKC',s).casefold() if not c.isspace() and not unicodedata.category(c).startswith('P'))
def build():
    rooms=json.loads((ROOT/'data/rooms.json').read_text(encoding='utf-8'))
    seen_titles=set();seen_prompts=set();seen_ids=set()
    for room in rooms:
        room['books']=[]
        for path in sorted((ROOT/'knowledge'/room['id']).glob('*.md')):
            text=path.read_text(encoding='utf-8')
            title=re.search(r'^# ([^\n]+)$',text,re.M)
            if not title: raise ValueError(f'{path}: missing title')
            sections={m.group(1).strip():m.group(2).strip() for m in re.finditer(r'^## ([^\n]+)\n(.*?)(?=^## |\Z)',text,re.M|re.S)}
            book={'title':title.group(1).strip(),'prompt':sections.get('한 줄 프롬프트',''),'id':room['id']+'-'+path.stem,'when':sections.get('활용 상황',''),'example':sections.get('적용 예시',''),'path':path.relative_to(ROOT).as_posix()}
            if not all(book[k] for k in ('title','prompt','when','example')): raise ValueError(f'{path}: required section missing')
            a,b=normalize(book['title']),normalize(book['prompt'])
            if not a or not b or a in seen_titles or b in seen_prompts or book['id'] in seen_ids: raise ValueError(f'{path}: duplicate document')
            seen_titles.add(a);seen_prompts.add(b);seen_ids.add(book['id'])
            for key,label in [('source','출처'),('status','검증 상태')]:
                if sections.get(label): book[key]=sections[label]
            room['books'].append(book)
    return rooms
def main():
    p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');args=p.parse_args()
    rooms=build();json_path=ROOT/'data/catalog.json';js_path=ROOT/'data/catalog.js'
    if args.check:
        assert json.loads(json_path.read_text(encoding='utf-8'))==rooms, 'catalog.json is stale'
        js=js_path.read_text(encoding='utf-8').strip()
        assert js.startswith('window.OFFICE_CATALOG = ') and js.endswith(';'), 'catalog.js invalid'
        assert json.loads(js[len('window.OFFICE_CATALOG = '):-1])==rooms, 'catalog.js is stale'
    else:
        raw=json.dumps(rooms,ensure_ascii=False,indent=2)
        json_path.write_text(raw+'\n',encoding='utf-8');js_path.write_text('window.OFFICE_CATALOG = '+raw+';\n',encoding='utf-8')
    print(f"OK: {len(rooms)} rooms, {sum(len(r['books']) for r in rooms)} documents")
if __name__=='__main__':main()
