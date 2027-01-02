// Moteur des histoires de Brisbane. Aucune dépendance : marche dans une page et avec node.
// Il avance année par année, avec un bilan à la fin de chacune (35, 70, 105 et 140 h).
// C'est une version simplifiée de docs/bible : les dates exactes, l'argent et les trajets ne sont pas comptés.
(function (racine) {
  const ANS = 4;

  // Année où chaque façon de jouer atteint les niveaux 12 et 20 (categorie-03-calcul-niveaux.md).
  const PROFILS = {
    tout: { nom: 'Un peu de tout', n12: 1, n20: 2 },
    fort: { nom: 'Surtout le travail', n12: 1, n20: 3 },
    calme: { nom: 'Tranquille', n12: 2, n20: 4 }
  };

  const debut = profil => ({
    an: 1, profil, pvt: true, pvtFaits: 0, retour: false, contrat: 0, visa: 0, resident: false,
    regle: 0, perdu: false, sp: false, aEteSP: false, revenu: false, finale: false, couple: false,
    boite: false, missions: 0, reseau: 0, fantomeVu: false, bossVu: false
  });

  const enRegle = e => !e.sp;
  const statut = e => e.sp ? 'sp' : e.resident ? 'resident' : e.visa ? 'couple' : e.contrat ? 'patron' : e.retour ? 'retour' : 'pvt';

  // Ce que le joueur peut choisir cette année. Chaque groupe : une seule réponse.
  function options(e, c) {
    const p = PROFILS[e.profil], n12 = p.n12 <= e.an, o = {};
    o.travail = ['non', 'job', 'perdu'];
    if (n12) o.travail.push('dossier');
    o.coeur = e.couple ? ['couple', 'rupture'] : ['seul', 'amis', 'couple'];
    if (!e.visa) o.coeur.push('visa'); else o.coeur.push('nouveau');
    o.ombre = ['non', 'peu', 'beaucoup'];
    if (e.reseau >= 1) o.ombre.push('reseau');
    if (c && c.ombre !== 'non') o.police = enRegle(e) ? ['calme', 'casier', 'repondu', 'ignore'] : ['calme', 'casier'];
    if (statut(e) === 'pvt' && e.an < 4 && e.pvtFaits < 2) {
      o.papiers = ['rien', 'ferme'];
      if (n12 && c && (c.ombre === 'beaucoup' || c.ombre === 'reseau')) o.papiers.push('imprimeur');
    }
    if (e.sp) {
      o.sortie = ['rien', 'refuse', 'controle'];
      if (c && c.travail === 'job') o.sortie.push('priya'); // Priya demande des revenus reconnus
    }
    return o;
  }

  // Les choses en plus, à cocher.
  function extras(e, c) {
    const p = PROFILS[e.profil], x = [];
    x.push('foyer');
    const emploi = c.travail === 'job' || c.travail === 'dossier';
    if (emploi && (e.contrat || c.travail === 'dossier')) x.push('finale');
    if (emploi && c.ombre !== 'non') x.push('mondes');
    if (!e.boite && p.n12 <= e.an && enRegle(e)) x.push('boite');
    if (e.perdu && e.aEteSP) x.push('chance');
    if (residencePossible(e, c)) x.push('residence');
    return x;
  }

  // 730 dates en règle, dont 365 sous sponsor ou en couple, niveau 20, casier propre.
  function residencePossible(e, c) {
    if (e.resident || e.sp) return false;
    const depuis = Math.min(e.contrat || 99, e.visa || 99);
    const garde = (e.contrat && (c.travail === 'job' || c.travail === 'dossier')) || (e.visa && c.coeur !== 'rupture');
    return !!garde && depuis < e.an && e.regle >= 2 && PROFILS[e.profil].n20 <= e.an && (!c.police || c.police === 'calme');
  }

  // Joue une année. Renvoie { fin } si la partie s'arrête, sinon { e, pretes, ... } au bilan.
  function annee(avant, c) {
    const e = { ...avant }, x = c.extras || [], a = k => x.includes(k), notes = [];
    if (c.police === 'ignore') return { fin: 'grille', pretes: [], e, notes: ['Tu n’as pas répondu au courrier en 60 dates.'] };
    if (c.sortie === 'controle') return { fin: 'attrape', pretes: [], e, notes: ['Tu es allé au contrôle annoncé, sans papiers.'] };

    const emploi = c.travail === 'job' || c.travail === 'dossier';
    const etaitSP = e.sp, ancienStatut = statut(e);

    // Le travail
    if (c.travail === 'perdu') {
      e.perdu = true; e.contrat = 0; e.finale = false;
      if (avant.contrat) notes.push('Patron perdu : tu avais 180 dates pour trouver autre chose.');
    }
    if (c.travail === 'non' && avant.contrat) { e.contrat = 0; e.finale = false; notes.push('Plus de travail, donc plus de patron.'); }
    if (c.travail === 'dossier') {
      if (avant.contrat) e.finale = false;
      e.contrat = avant.contrat || e.an;
      notes.push(c.police === 'casier' ? 'Casier taché : seule Grace ou Talal peut signer.' : 'Le patron a signé, réponse après 30 dates.');
    }
    if (a('finale')) e.finale = true;

    // Le cœur
    if (c.coeur === 'rupture') { e.couple = false; if (e.visa) notes.push('Séparation : 180 dates pour trouver autre chose.'); e.visa = 0; }
    else if (c.coeur === 'couple') e.couple = true;
    else if (c.coeur === 'visa') { e.couple = true; e.visa = e.an; }
    else if (c.coeur === 'nouveau') { e.couple = true; e.visa = avant.visa; }
    else e.couple = false;

    // L'ombre
    const fait = { non: 0, peu: 4, beaucoup: 15, reseau: 15 }[c.ombre];
    e.missions = Math.min(15, e.missions + fait);
    if (c.ombre === 'beaucoup') e.reseau = Math.max(1, e.reseau);
    if (c.ombre === 'reseau') e.reseau = 2;

    if (a('boite')) e.boite = true;
    if (a('residence')) e.resident = true;

    // Les papiers à la fin de l'année
    const tient = e.resident || e.contrat || e.visa;
    let fini = false;
    if (etaitSP) {
      if (tient) { e.sp = false; e.revenu = true; }
      else if (c.sortie === 'priya') { e.sp = false; e.revenu = true; e.retour = true; notes.push('Priya réussit : visa de retour pour une année.'); }
    } else {
      e.regle = Math.min(3, e.regle + 1);
      if (tient) { e.pvt = false; e.retour = false; }
      else if (ancienStatut === 'pvt') {
        e.pvtFaits++;
        if (!(c.papiers === 'ferme' || c.papiers === 'imprimeur')) fini = true;
      } else fini = true; // contrat perdu, séparation ou visa de retour terminé
    }
    const spAnnee = etaitSP && e.sp;

    // Les fins prêtes à ce bilan
    const pretes = [];
    if (spAnnee && c.sortie === 'refuse' && !e.fantomeVu) { e.fantomeVu = true; return { e, pretes: ['fantome'], immediate: 'fantome', fini: false, notes, statut: 'sp' }; }
    const ok = !e.sp;
    const boss = e.resident && e.boite && (e.couple || c.coeur === 'amis') && fait >= 4 && e.reseau === 2 && a('foyer') && c.police !== 'casier' && !e.bossVu;
    if (boss) { pretes.push('boss'); e.bossVu = true; }
    if (e.contrat && e.finale && emploi) pretes.push('sponsorise');
    if (e.visa && e.couple) pretes.push('amour');
    if (e.resident && e.boite) pretes.push('patron');
    if (ok && a('foyer')) pretes.push('chezsoi');
    if (a('mondes')) pretes.push('double');
    if (e.missions >= 4 && fait > 0 && c.travail === 'non') pretes.push('baron');
    if (a('chance') && e.perdu && e.aEteSP && !e.sp) pretes.push('revenant');
    const veteran = e.pvtFaits === 3 && e.pvt && fini;
    // Un droit perdu en cours d'année (patron, couple, visa de retour) : il est fini au bilan.
    return { e, pretes, boss, fini, veteran, depart: veteran ? 'veteran' : 'retour', notes, statut: fini && ancienStatut !== 'pvt' ? 'perdu' : statut(e) };
  }

  // Continuer après le bilan. Sans papiers prêts, on reste « sans papiers ».
  function continuer(r) {
    const e = { ...r.e, an: r.e.an + 1 };
    if (r.fini) { e.sp = true; e.aEteSP = true; e.pvt = false; e.retour = false; }
    return e;
  }

  const cle = e => [e.an, e.profil, +e.pvt, e.pvtFaits, +e.retour, e.contrat, e.visa, +e.resident, e.regle, +e.perdu, +e.sp, +e.aEteSP, +e.finale, +e.couple, +e.boite, e.missions, e.reseau, +e.fantomeVu, +e.bossVu].join();

  // Tous les choix possibles d'une année.
  function* tousLesChoix(e) {
    const o1 = options(e);
    for (const ombre of o1.ombre) {
      for (const travail of o1.travail) for (const coeur of o1.coeur) {
        const o = options(e, { ombre, travail });
        for (const police of o.police || [undefined]) for (const papiers of o.papiers || [undefined]) for (const sortie of o.sortie || [undefined]) {
          const c = { travail, coeur, ombre, police, papiers, sortie };
          const x = extras(e, c);
          for (let m = 0; m < 1 << x.length; m++) yield { ...c, extras: x.filter((_, i) => m >> i & 1) };
        }
      }
    }
  }

  // Essaie tout. Un générateur, pour pouvoir montrer l'avancement sans bloquer la page.
  function* explorer(surPas) {
    let file = Object.keys(PROFILS).map(p => ({ e: debut(p), chemin: null, nb: 1 }));
    const res = { situations: 0, annees: 0, histoires: 0, fins: {}, ensemble: {}, sansFin: 0, liens: {}, stations: {}, erreurs: [] };
    const noter = (f, an, chemin, nb) => {
      const q = res.fins[f] || (res.fins[f] = { nb: 0, tot: an, chemin });
      q.nb += nb; res.histoires += nb;
      if (an < q.tot) { q.tot = an; q.chemin = chemin; }
    };
    for (let an = 1; an <= ANS; an++) {
      const suite = new Map();
      for (const s of file) {
        res.situations++;
        for (const c of tousLesChoix(s.e)) {
          res.annees++;
          const r = annee(s.e, c), chemin = { c, avant: s.chemin, profil: s.e.profil };
          if (surPas) surPas(s.e, c, r, s);
          if (r.fin) { noter(r.fin, an, chemin, s.nb); continue; }
          for (const f of r.pretes) noter(f, an, chemin, s.nb);
          if (r.pretes.length > 1 && !r.boss) { const k = [...r.pretes].sort().join('+'); res.ensemble[k] = (res.ensemble[k] || 0) + s.nb; }
          if (!r.pretes.length) res.sansFin += s.nb;
          if (!r.immediate) noter(r.depart, an, chemin, s.nb);
          const de = an - 1 + statut(s.e), vers = an + r.statut;
          if (r.statut !== 'perdu') {
            res.liens[de + '>' + vers] = 1;
            if (!res.stations[vers]) res.stations[vers] = chemin;
          }
          if (an < ANS) {
            const n = continuer(r), k = cle(n), v = suite.get(k);
            if (v) v.nb += s.nb; else suite.set(k, { e: n, chemin, nb: s.nb });
            if (r.fini) { const sp = an + 'sp'; res.liens[de + '>' + sp] = 1; if (!res.stations[sp]) res.stations[sp] = chemin; }
          }
        }
        yield { an, fait: res.situations, res };
      }
      file = [...suite.values()];
    }
    return res;
  }

  const deplier = ch => { const l = []; for (let q = ch; q; q = q.avant) l.unshift(q.c); return l; };

  const M = { ANS, PROFILS, debut, statut, options, extras, annee, continuer, explorer, deplier, tousLesChoix };
  if (typeof module !== 'undefined' && module.exports) module.exports = M; else racine.Moteur = M;
})(typeof self !== 'undefined' ? self : this);
