// « Carrière » in the phone: how far one is in each job, what the next step gives, who works for you. The rules are in carriere.js, the server counts and pays.
import { METIERS, PALIERS, TOUR, cap, envoye, hausse, niveau, nombre } from './carriere.js';
import { TROPHY, ids, won } from './epreuves.js';
import { ouvert } from './pistes.js';
import { DAY } from './vie.js';
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; }, usd = n => `${n.toLocaleString('fr')} $`, plus = i => `+${Math.round((i - 1) * 100)} %`;
export function start(city, online) {
  const inv = () => online.me?.inv ?? {}, V = () => inv().vie, { tip } = city, days = ms => { const d = Math.max(0, ms) / DAY; return d < 1 ? `${Math.max(1, Math.ceil(ms / 60e3))} min de jeu` : `${Math.ceil(d)} jours`; };
  // the end of the message shown when a job is paid
  const word = c => { if (!c) return ''; const M = METIERS[c.k]; if (c.palier) setTimeout(() => { city.snd.play('good', 1); tip(c.palier === 1 ? `${M.n}, 4 sur 4 : tu passes « ${M.rang[1]} ». Prime de ${usd(c.prime)}, et ${c.k === 'colis' ? 'tu trouves de meilleurs colis' : `tu gagnes ${plus(hausse(inv(), c.k))}`}.` : `${M.n}, 10 sur 10 : tu passes « ${M.rang[2]} ». Prime de ${usd(c.prime)}. Ouvre « Carrière » sur ton téléphone : quelqu’un peut y aller à ta place.`, 9000); }, 4200); const g = cap(c.n); return c.palier ? '' : g ? ` ${M.n} : ${c.n}/${g}.` : ''; };
  const wages = L => { const n = L.reduce((s, q) => s + q.n, 0), one = L.length === 1 && L[0]; city.snd.play('good', .9); tip(one ? `${METIERS[one.k].gars} : ${usd(one.n)} ${one.ou === 'jetons' ? 'en cash' : 'sur ton compte'}.` : `Tes équipes te rapportent ${usd(n)} : ${L.map(q => METIERS[q.k].n.toLowerCase()).join(', ')}.`, 7000); };
  const bar = (n, of, marks = []) => { const b = el('i', { className: 'avance' }), f = el('i'); f.style.width = `${Math.min(100, n / of * 100)}%`; b.append(f, ...marks.map(m => { const s = el('u'); s.style.left = `${m / of * 100}%`; return s; })); b.setAttribute('role', 'progressbar'); b.setAttribute('aria-valuenow', Math.min(n, of)); b.setAttribute('aria-valuemax', of); return b; };
  function page(ph) {
    const v = V(), out = [], I = inv(), team = Object.keys(METIERS).filter(k => envoye(I, k)), sum = team.reduce((s, k) => s + METIERS[k].w, 0), re = () => setTimeout(() => ph.show('carriere', true), 350);
    out.push(el('p', { className: 'say', textContent: team.length ? `${team.length === 1 ? 'Une équipe travaille' : `${team.length} équipes travaillent`} pour toi : ${usd(sum)} tous les ${TOUR} jours de jeu.` : `À 4 : une prime, et tu gagnes plus. À 10 : une grosse prime, et quelqu’un y va à ta place. Tu touches un salaire tous les ${TOUR} jours de jeu.` }));
    for (const [k, M] of Object.entries(METIERS)) {
      const n = nombre(I, k), l = niveau(I, k), g = cap(n), q = v.metier?.[k], shut = M.piste && ![M.piste].flat().some(p => ouvert(I, p)) && !n;
      const s = shut ? 'Personne ne t’en a encore parlé. Regarde les affiches et parle aux gens.' : l < 2 ? `À ${g} : prime de ${usd(M.p[l])}, ${l ? `${k === 'colis' ? 'encore de meilleurs colis' : `paie à ${plus(1.6)}`} et quelqu’un y va pour toi` : k === 'colis' ? 'et de meilleurs colis' : `et paie à ${plus(1.3)}`}` : q.on ? `${M.gars}. Prochain salaire, ${usd(M.w)}${M.cash ? ' en cash' : ''}, dans ${days(q.due - v.t)}` : `Il peut te rapporter ${usd(M.w)}${M.cash ? ' en cash' : ''} tous les ${TOUR} jours`;
      const row = ph.row(`${M.n} : ${g ? `${n}/${g}` : n}`, s, l > 1 && [q.on ? 'Arrêter' : M.envoi, async () => { const r = await online.call({ t: 'vie', do: 'equipe', k, on: q.on ? 0 : 1 }); if (!r?.ok) tip(r?.why === 'have' ? 'C’est déjà fait' : 'Pas de connexion, réessaie', 3000); else { city.snd.play('good', .8); tip(q.on ? 'Il rentre chez lui. Plus de salaire.' : `C’est parti. Premier salaire dans ${TOUR} jours de jeu.`, 3500); } re(); }, !q.on]);
      row.dataset.metier = k; row.classList.add('metier'); if (shut) row.classList.add('ferme'); row.firstChild.prepend(el('em', { textContent: M.rang[l] })); row.firstChild.append(bar(n, 10, l < 2 ? [4] : [])); out.push(row);
    }
    { const w = won(I).length, row = ph.row(`Courses de rue : ${w}/${ids.length}`, I.autos?.includes(TROPHY) ? 'Tout est gagné : la voiture est à toi' : 'Gagne-les toutes : une voiture unique à la fin. La première victoire paie double'); row.dataset.metier = 'courses'; row.classList.add('metier'); row.firstChild.append(bar(w, ids.length)); if (!ouvert(I, 'courses') && !w) { row.classList.add('ferme'); row.querySelector('small').textContent = 'Personne ne t’en a encore parlé. Regarde les affiches.'; } out.push(row); }
    return out;
  }
  const note = () => { const I = inv(), t = Object.keys(METIERS).filter(k => envoye(I, k)).length, free = Object.keys(METIERS).filter(k => niveau(I, k) > 1 && !envoye(I, k)).length; if (free) return 'Quelqu’un peut y aller'; if (t) return t > 1 ? `${t} équipes` : '1 équipe'; const b = Object.keys(METIERS).filter(k => nombre(I, k)).sort((a, b) => nombre(I, b) - nombre(I, a))[0]; return b ? `${METIERS[b].n} : ${nombre(I, b)}/${cap(nombre(I, b))}` : 'Tes métiers'; };
  // what a job pays now, for the lists
  const paie = (k, p) => Math.round(p * hausse(inv(), k)), etat = k => { const n = nombre(inv(), k), g = cap(n); return g ? `${n}/${g}` : `${n} faits`; };
  return city.carriere = { page, word, wages, note, paie, etat };
}
