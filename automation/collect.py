#!/usr/bin/env python3
"""Collect public research leads, not verified prompt claims. No model or paid API."""
import argparse, datetime as dt, json, urllib.request, urllib.parse, xml.etree.ElementTree as ET
from pathlib import Path

def fetch(url, accept='application/json'):
    req=urllib.request.Request(url,headers={'User-Agent':'PromptOfficeResearch/1.0 (https://github.com/s10cho/prompt-office)','Accept':accept})
    with urllib.request.urlopen(req,timeout=25) as response:
        data=response.read(2_000_001)
    if len(data)>2_000_000: raise ValueError('response too large')
    return data

def releases(repo):
    url='https://api.github.com/repos/'+repo+'/releases?per_page=5'
    for item in json.loads(fetch(url)):
        if item.get('draft') or item.get('prerelease'): continue
        yield {'source':repo,'title':item.get('name') or item['tag_name'],'url':item['html_url'],'published':item.get('published_at',''),'kind':'release'}

def papers():
    query='(ti:"prompt engineering" OR ti:"in-context learning" OR ti:"prompt optimization" OR ti:"coding agents" OR ti:"agent evaluation") AND (cat:cs.CL OR cat:cs.AI OR cat:cs.SE)'
    url='https://export.arxiv.org/api/query?'+urllib.parse.urlencode({'search_query':query,'start':0,'max_results':15,'sortBy':'submittedDate','sortOrder':'descending'})
    root=ET.fromstring(fetch(url,'application/atom+xml'))
    ns={'a':'http://www.w3.org/2005/Atom'}
    for entry in root.findall('a:entry',ns):
        title=' '.join(entry.findtext('a:title','',ns).split())
        link=entry.findtext('a:id','',ns).replace('http://arxiv.org/','https://arxiv.org/')
        if not title or not link.startswith('https://arxiv.org/abs/'): continue
        yield {'source':'arXiv','title':title,'url':link,'published':entry.findtext('a:published','',ns),'kind':'paper'}

def main():
    p=argparse.ArgumentParser();p.add_argument('--out',required=True);args=p.parse_args()
    items=[];errors=[];seen=set()
    for source,loader in [('OpenAI Codex',lambda:releases('openai/codex')),('Claude Code',lambda:releases('anthropics/claude-code')),('Gemini CLI',lambda:releases('google-gemini/gemini-cli')),('arXiv',papers)]:
        try:
            for item in loader():
                if item['url'] not in seen:
                    seen.add(item['url']);items.append(item)
        except Exception as e:
            errors.append({'source':source,'error':str(e)[:250]})
    items.sort(key=lambda x:x.get('published') or '',reverse=True)
    report={'schema_version':1,'generated_at':dt.datetime.now(dt.timezone.utc).isoformat(),'type':'source-leads','items':items,'errors':errors,'note':'Source discovery only. No AI-generated prompts or effectiveness verification.'}
    out=Path(args.out);out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'Collected {len(items)} leads; {len(errors)} source errors')
    if not items: raise SystemExit('No leads collected; preserve previous public report')
if __name__=='__main__':main()
