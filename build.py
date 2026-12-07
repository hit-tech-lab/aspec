#!/usr/bin/env python3
"""Build aspec.html from viewer/src.html, the shared core, the skill and the example specs."""
import json
import pathlib

root = pathlib.Path(__file__).parent
skill = root / 'skill' / 'aspec'
scripts = skill / 'scripts'


def js(o):
    return json.dumps(o, ensure_ascii=False).replace('</', '<\\/')


html = (root / 'viewer' / 'src.html').read_text(encoding='utf-8')
html = html.replace('/*__CORE__*/', (scripts / 'aspec-core.js').read_text(encoding='utf-8'))

examples = sorted((root / 'examples').rglob('*.aspec'))
html = html.replace('/*__EXAMPLES__*/[]', js([
    {'name': f.relative_to(root / 'examples').as_posix(), 'text': f.read_text(encoding='utf-8')} for f in examples
]))
html = html.replace("/*__AGENTMD__*/''", js((skill / 'SKILL.md').read_text(encoding='utf-8')))

files = [{'name': 'aspec/SKILL.md', 'text': (skill / 'SKILL.md').read_text(encoding='utf-8')}]
files += [{'name': 'aspec/references/' + f.name, 'text': f.read_text(encoding='utf-8')} for f in sorted((skill / 'references').glob('*.md'))]
files += [{'name': 'aspec/scripts/' + n, 'text': (scripts / n).read_text(encoding='utf-8')} for n in ('aspec.js', 'aspec-core.js')]
html = html.replace('/*__SKILLFILES__*/[]', js(files))

(root / 'aspec.html').write_text(html, encoding='utf-8')
print('aspec.html', len(html), 'bytes')
