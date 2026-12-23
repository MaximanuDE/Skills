import re,sys,os
root,sub=sys.argv[1],sys.argv[2:]
S=r'"((?:[^"\\]|\\.)*)"'
def strs(t): return [s.replace('\\"','"') for s in re.findall(S,re.sub(r'"\s*\+\s*"','',t))]
for s in sub:
  for dp,_,fs in sorted(os.walk(os.path.join(root,s))):
    for f in sorted(fs):
      if not f.endswith('.java'): continue
      t=open(os.path.join(dp,f)).read()
      # registrations: any string with pattern-like content in register calls
      pats=[]
      for m in re.finditer(r'(?:reg\w*|Skript|registry|PropertyExpression|addon)\s*\.\s*(?:new|register)\w*\((.*?)\)\s*(?:;|\.)',t,re.S): pats+=strs(m.group(1))
      ex=[]
      for m in re.finditer(r'(?:@Examples?\(|\.examples\()(.*?)\)\s*(?:\n|\.)',t,re.S): ex+=strs(m.group(1)) or [x.strip('\n') for x in re.findall(r'"""(.*?)"""',m.group(1),re.S)]
      if pats: print('##',f[:-5]); print('\n'.join('  P '+p for p in dict.fromkeys(pats) if len(p)<400)); 
      if ex: print('\n'.join('  | '+e for e in ex[:12]))
