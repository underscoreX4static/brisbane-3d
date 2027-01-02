import json,os,sys
d=json.load(open('textes.json'));r=json.load(open('resultats.json'))
p=sys.argv[1] if len(sys.argv)>1 else 'choix.json'
d.update(annees=r['annees'],situations=r['situations'],verifs=r['verifs'],stations=r['stations'],liens=r['liens'],chemins=r['fins'],choix=json.load(open(p)) if os.path.exists(p) else [])
h=open('gabarit.html').read()
h=h.replace('/*MOTEUR*/',open('moteur.js').read()).replace('/*DONNEES*/',json.dumps(d,ensure_ascii=False).replace('</','<\\/'))
open('histoires.html','w').write(h);print(len(h))
