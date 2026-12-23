import json,re,sys,os,functools
Q=os.path.join(os.path.dirname(os.path.abspath(__file__)),'quellen','')
S=r'"((?:[^"\\]|\\.)*)"'
def split_top(s):
  out=[];d=0;c='';i=0
  while i<len(s):
    ch=s[i]
    if ch=='\\': c+=s[i:i+2];i+=2;continue
    if ch in '[(<': d+=1
    if ch in '])>': d-=1
    if ch=='|' and d==0: out.append(c);c=''
    else: c+=ch
    i+=1
  out.append(c);return out
def close(s,i,o,c):
  d=0
  while i<len(s):
    if s[i]=='\\': i+=2;continue
    if s[i]==o:d+=1
    if s[i]==c:
      d-=1
      if d==0:return i
    i+=1
  return len(s)
def rx(s):
  alts=[seq(a) for a in split_top(s)]
  return alts[0] if len(alts)==1 else '(?:'+'|'.join(alts)+')'
def seq(s):
  o='';i=0
  m=re.match(r'^[A-Za-z0-9_ ]*:(?!:)',s)
  if m and not s.startswith('::'): s=s[m.end():]
  while i<len(s):
    ch=s[i]
    if ch=='\\': o+=re.escape(s[i+1:i+2]);i+=2;continue
    if ch=='[': j=close(s,i,'[',']');o+='(?:'+rx(s[i+1:j])+')?';i=j+1;continue
    if ch=='(': j=close(s,i,'(',')');o+='(?:'+rx(s[i+1:j])+')';i=j+1;continue
    if ch=='<': j=close(s,i,'<','>');o+='.+';i=j+1;continue
    if ch=='%': j=s.find('%',i+1);o+='.+?';i=j+1;continue
    if ch==' ': o+=' *';i+=1;continue
    if ch=='¦': i+=1;continue
    o+=re.escape(ch);i+=1
  return o
pats=[]
d=json.load(open(Q+'skript-docs.json'))
ex=[]
for k in ('conditions','effects','sections','events','structures'):
  for e in d[k]: pats+=[(k,p) for p in (e.get('patterns') or [])]
for e in d['expressions']: ex+=[p for p in e.get('patterns') or []]
B=Q+'SkBee/src/main/java/com/shanebeestudios/skbee/elements'
for dp,_,fs in os.walk(B):
  for f in fs:
    t=open(os.path.join(dp,f)).read()
    for r in re.finditer(r'reg\.new\w+\((.*?)\)\s*\n?\s*\.(?:name|noDoc)',t,re.S):
      ps=re.findall(S,re.sub(r'"\s*\+\s*"','',r.group(1)))
      kind='expr' if 'Expression' in r.group(0)[:40] or 'Property' in r.group(0)[:40] else 'events' if 'Event(' in r.group(0)[:30] else 'eff'
      for p in ps:
        (ex if kind=='expr' else pats).append(p if kind=='expr' else (kind,p))
def comp(p):
  try:return re.compile('^(?:'+rx(p.replace('\\\\','\\'))+')$',re.I)
  except Exception as e:return None
P=[(k,p,comp(p)) for k,p in pats]; 
X=[(p,comp(p)) for p in ex]
G=['zzqq foo barx "y" to qq','set zzq of qq to 5','add zzq to 3','zzq']
P=[t for t in P if t[2] and not any(t[2].match(g) for g in G[:1]+G[3:])]
X=[t for t in X if t[1] and not any(t[1].match(g) for g in ('zzqq foo barx "y" qq','zzq'))]
def ok(line,ev=False):
  l=line
  if ev and l.startswith('on '): l=l[3:]
  return [p for k,p,r in P if r and r.match(l)]
if __name__=='__main__':
  for f in sys.argv[1:]:
    inc=False
    for n,l in enumerate(open(f),1):
      if l.startswith('```'): inc=not inc and l.strip()=='```';continue
      if not inc: continue
      s=re.sub(r'\s+#(?![0-9a-f]).*$','',l).strip()
      if not s or s.startswith('#'):continue
      s=s.rstrip(':').strip()
      if re.match(r'^[\w ]+: ',s): continue
      s2=re.sub(r'^(if|else if|on|while|case .* ->|default ->|every|return) ','',s)
      m=ok(s) or ok(s2,True)
      m=[x for x in m if re.sub(r'%[^%]*%|\W','',x)]
      print(('OK   ' if m else 'MISS ')+os.path.basename(f)+':'+str(n),s, ('   <= '+min(m,key=lambda q:q.count('%')*30-len(re.findall(r'\w',re.sub(r'%[^%]*%','',q))))[:110]) if m else '')
      # expr parts of set/add
      mm=re.match(r'^(?:set|reset|clear|delete) (.+?)(?: to (.+))?$',s)
      if mm:
        for part in mm.groups():
          if part and not re.match(r'^(\{[^{}]*\}|".*"|[\d.]+|true|false)$',part):
            print('     X',part,'<=',(sorted([p for p,r in X if r.match(part) and len(re.sub(r'%[^%]*%|\W','',p))>2],key=len) or ['????'])[0][:90])
