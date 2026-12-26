// Phones on screen: what the shops sell, my numbers, my contacts, the messages. The rules are in telephone.js, the server decides.
import { RANG, TEL, bill, cut, isShop, show, tels, works } from './telephone.js';
import { panel } from './inside.js';
import { byNum } from './filons.js';
const { hypot } = Math, $ = id => document.getElementById(id), el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; }, low = i => RANG[i].toLowerCase();
const WHY = { money: 'Il te manque de l’argent', far: 'Il faut être dans un EzyMart, un 7-Eleven, un hostel ou chez Mickey', have: 'Ce téléphone a déjà une carte SIM', four: `${TEL.max} téléphones, c’est le maximum`, num: 'Ce numéro ne va pas : 10 chiffres, et pas l’un des tiens', nom: 'Donne-lui un nom', plein: 'Ton répertoire est plein', plein2: 'Son répertoire est plein', ligne: 'Pas de ligne : il te faut une carte SIM active', slow: 'Doucement', away: 'Il n’est pas en ville', busy: 'Il ne veut pas être dérangé', perdu: 'Ce numéro n’est pas attribué, ou sa ligne est coupée', vide: 'Écris quelque chose', net: 'Pas de connexion, réessaie', none: 'Impossible' };

export function start(city, online, world) {
  const { me, tip, snd } = city, V = () => online.me?.inv?.vie, sms = () => online.me?.sms ?? [], ph = () => city.tel; let use = 1, thread = null;
  const call = async (t, m) => { const r = await online.call({ t, ...m }) ?? { ok: false, why: 'net' }; if (!r.ok) tip(WHY[r.why] ?? 'Impossible', 3500); return r; }, vie = m => call('vie', m), tel = m => call('tel', m), good = () => snd.play('good', .7);
  const num = i => show(tels(V()).find(t => t.i === i)?.num), name = n => V()?.rep?.[n] ?? show(n), line = () => { const L = tels(V()).filter(t => works(V(), t.i)); return (L.find(t => t.i === use) ?? L[0])?.i ?? null; };
  const again = () => { if (ph().open && ph().screen === 'numeros' && !ph().box.contains(document.activeElement?.closest?.('form') || null)) ph().show('numeros', true); };

  /* ---------- at the counter ---------- */
  const buy = m => async () => { const r = await vie(m); if (!r.ok) return false; good(); tip(`${RANG[r.i]} : ton numéro est le ${num(r.i)}`, 6000); return true; };
  function change() { panel('Changer de numéro', 'L’ancien numéro ne marche plus : préviens tes contacts.', tels(V()).filter(t => t.sim).map(t => ({ n: RANG[t.i], s: `Remplace le ${show(t.num)}`, price: TEL.sim, pic: '#1f7a8c', ic: 'S', act: buy({ do: 'sim', i: t.i, neuf: 1 }) }))); }
  function rows() {
    const v = V(); if (!v) return []; const L = tels(v), n = [2, 3, 4].find(i => !L.some(t => t.i === i)), out = [];
    if (!v.sim) out.push({ n: 'Carte SIM', s: `Pour ton téléphone. Puis ${TEL.ligne} $ tous les 7 jours`, price: TEL.sim, pic: '#1f7a8c', ic: 'S', act: buy({ do: 'sim' }) });
    for (const t of L) if (t.sim && cut(v, t.i)) out.push({ n: `Réactiver ta ligne : ${low(t.i)}`, s: `${show(t.num)}, coupé : facture impayée`, price: v.du[bill(t.i)].p, pic: '#c8432b', ic: '!', act: async () => { if (!(await vie({ do: 'payer', k: bill(t.i) })).ok) return false; good(); tip(`Ta ligne remarche : ${show(t.num)}`, 4000); return true; } });
    if (n) out.push({ n: `${RANG[n]} avec carte SIM`, s: `Un autre numéro, pour tes affaires. Puis ${TEL.ligne} $ tous les 7 jours`, price: TEL.p + TEL.sim, pic: '#5b3f7a', ic: 'T', act: buy({ do: 'tel' }) });
    if (L.some(t => t.sim)) out.push({ n: 'Nouvelle carte SIM', s: 'Pour changer de numéro', tag: `${TEL.sim} $`, pic: '#1f7a8c', ic: 'S', act: () => { setTimeout(change); return false; } }); return out;
  }
  // the closest place that sells SIM cards
  function near() { const L = [...city.places.filter(p => isShop(p.n)), ...world.places.filter(p => p.k === 'hostel' || p.k === 'mickey').map(p => ({ n: p.n, x: p.p[0], z: p.p[1] }))]; return L.sort((a, b) => hypot(a.x - me.x, a.z - me.z) - hypot(b.x - me.x, b.z - me.z))[0]; }
  const lead = () => { const p = near(); city.room?.leave?.(); setTimeout(() => city.go({ x: p.x, z: p.z, n: p.n }), 60); };
  // why there is no line, in words that say what to do
  const why = () => { const v = V(); return tels(v).some(t => t.sim) ? `Ta ligne est coupée : paie ta facture de téléphone (${TEL.ligne} $) dans « Ma vie », ou à la caisse d’un EzyMart ou d’un 7-Eleven` : 'Pas de carte SIM : achète-en une dans un EzyMart, un 7-Eleven ou un hostel'; };

  /* ---------- numbers, contacts, conversations ---------- */
  const threads = () => { const M = new Map(); for (const e of sms()) { const k = `${e.i}|${e.o}`, q = M.get(k) ?? { i: e.i, o: e.o, neuf: 0 }; q.x = (e.out ? 'Toi : ' : '') + e.x; q.at = e.at; if (e.neuf) q.neuf++; M.set(k, q); } return [...M.values()].sort((a, b) => b.at - a.at); }, unread = () => sms().filter(e => e.neuf).length;
  const talk = (o, i) => { thread = { o, i: i ?? line() }; if (thread.i === null) return tip(why(), 5000); ph().show('fil'); };
  function page(p) {
    const v = V(), out = [], R = (...a) => out.push(p.row(...a)), H = t => out.push(p.head(t)), L = tels(v), on = online.phone(), i = line(), many = L.filter(t => works(v, t.i)).length > 1;
    for (const t of L) R(RANG[t.i], !t.sim ? 'Pas de carte SIM' : cut(v, t.i) ? `${show(t.num)}, coupé : facture impayée` : `${show(t.num)}${many && t.i === i ? ', celui que tu utilises' : ''}`, !t.sim && ['En acheter une', p.leave(lead), 1], t.sim && cut(v, t.i) && [`Payer ${v.du[bill(t.i)].p} $`, async () => { if ((await vie({ do: 'payer', k: bill(t.i) })).ok) good(); p.show('numeros', true); }, 1], many && t.i !== i && works(v, t.i) && ['Utiliser', () => { use = t.i; p.show('numeros', true); }], t.i > 1 && ['Jeter', async () => { if (sure !== t.i) { sure = t.i; setTimeout(() => { sure = 0; }, 5000); return tip('Touche « Jeter » encore une fois : ce numéro sera perdu', 4000); } sure = 0; if ((await vie({ do: 'jeter', i: t.i })).ok) tip('Téléphone jeté', 2500); p.show('numeros', true); }]);
    if (L.length < TEL.max) R('Un téléphone de plus', `${TEL.p + TEL.sim} $ avec sa carte SIM, dans les EzyMart et les 7-Eleven`, ['Y aller', p.leave(lead)]);
    if (on?.friends.length) { H('Échanger les numéros'); for (const f of on.friends) R(f.name, i ? `Lui donner le ${num(i)}` : 'Il te faut une ligne', i && ['Donner', async () => { if ((await tel({ do: 'donner', i, to: f.id })).ok) { good(); tip(`${f.name} a ton numéro`, 3000); } }, 1]); }
    const T = threads(); if (T.length) { H('Messages'); for (const q of T) R(name(q.o) + (q.neuf ? ` (${q.neuf})` : ''), `${q.x.slice(0, 60)}${many ? ` · ${low(q.i)}` : ''}`, ['Ouvrir', () => talk(q.o, q.i), q.neuf > 0]); }
    H('Contacts'); const C = Object.entries(v.rep ?? {}).sort((a, b) => a[1].localeCompare(b[1])); for (const [n, s] of C) if (byNum(n)) R(s, 'Un contact des clubs', ['Messages', () => talk(n)], ['Ses filons', () => p.show('filons'), 1]); else R(s, show(n), ['Effacer', async () => { await vie({ do: 'oublier', num: n }); p.show('numeros', true); }], ['Appeler', () => ring(n)], ['Écrire', () => talk(n), 1]);
    const a = el('input', { type: 'tel', maxLength: 16, placeholder: 'Numéro', ariaLabel: 'Numéro' }), b = el('input', { type: 'text', maxLength: 16, placeholder: 'Nom', ariaLabel: 'Nom du contact' }), f = el('form', { className: 'ajout' }, a, b, el('button', { textContent: 'Ajouter', className: 'hot' })); f.onsubmit = async e => { e.preventDefault(); if (!(await vie({ do: 'contact', num: a.value, n: b.value })).ok) return; document.activeElement?.blur(); good(); p.show('numeros', true); }; out.push(f); return out;
  }
  let sure = 0; async function ring(n) { const i = line(); if (!i) return tip(why(), 5000); if ((await tel({ do: 'appel', i, to: n })).ok) tip(`Ça sonne chez ${name(n)}`, 3000); }
  const bulles = () => el('div', { className: 'bulles' }, ...(L => L.length ? L.map(e => el('p', { className: e.out ? 'moi' : '', textContent: e.x })) : [el('p', { className: 'say', textContent: 'Pas encore de message.' })])(sms().filter(e => e.o === thread.o && e.i === thread.i)));
  function read() { const L = sms().filter(e => e.o === thread.o && e.i === thread.i && e.neuf); if (!L.length) return; for (const e of L) delete e.neuf; online.call({ t: 'tel', do: 'lu', i: thread.i, to: thread.o }); }
  const down = () => setTimeout(() => { if (ph().screen === 'fil') ph().body.scrollTop = 1e6; });
  function fil(p) {
    if (!thread) return page(p); read(); const x = el('input', { type: 'text', maxLength: TEL.len, placeholder: 'Message', ariaLabel: 'Message', autocomplete: 'off' }), f = el('form', {}, x, el('button', { textContent: 'Envoyer', className: 'hot' })), known = V().rep?.[thread.o];
    f.onsubmit = async e => { e.preventDefault(); const s = x.value.trim(); if (!s) return; const r = await tel({ do: 'sms', i: thread.i, to: thread.o, x: s }); if (!r.ok) return; x.value = ''; (online.me.sms ??= []).push(r.sms); snd.play('tap'); draw(); }; down();
    return [p.row(known ?? show(thread.o), `${known ? show(thread.o) + ', depuis' : 'Numéro inconnu, depuis'} ton ${low(thread.i)}`, byNum(thread.o) ? ['Voir les filons', () => p.show('filons'), 1] : ['Appeler', () => ring(thread.o), 1]), bulles(), ...(byNum(thread.o) ? [] : [f])];
  }
  function draw() { if (ph().open && ph().screen === 'fil') { read(); ph().body.querySelector('.bulles')?.replaceWith(bulles()); down(); } }
  online.sms = e => { (online.me.sms ??= []).push(e); const here = ph().open && ph().screen === 'fil' && thread?.o === e.o && thread.i === e.i; snd.play('good', .8); if (here) return draw(); tip(`${name(e.o)} : ${e.x}`, 7000); again(); };
  online.numero = m => { good(); tip(`${m.by} t’a donné son numéro : ${show(m.num)}. Il est dans tes contacts.`, 7000); again(); };
  return city.lignes = { rows, page, fil, lead, why, unread, talk, note: () => { const n = unread(), v = V(); return !v ? '' : n ? `${n} message${n > 1 ? 's' : ''}` : num(line() ?? 1) || 'Pas de carte SIM'; } };
}
