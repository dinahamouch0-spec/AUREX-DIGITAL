/* Espace de gestion SUPER CARS. Les textes venus du stock ou des clients sont toujours posés en textContent. */
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (n, p = {}, ...e) => { const x = Object.assign(document.createElement(n), p); x.append(...e.filter((y) => y != null)); return x; };
  const sp = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  const nom = (v) => [v.marque, v.modele, v.version].filter(Boolean).join(' ');
  const plat = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let stock = [], commandes = [], filtre = 'tous', photos = [], courant = null, modifie = false, envois = 0;

  /* « 12 000 000 », « 12M », « 12,5 m » ou vide. NaN si illisible. */
  const lirePrix = (t) => {
    t = t.toLowerCase().replace(/fcfa|cfa|[\s\u00a0\u202f]/g, ''); if (!t) return null;
    const m = t.match(/^(\d+(?:[.,]\d+)?)(m|millions?)$/); if (m) return Math.round(parseFloat(m[1].replace(',', '.')) * 1e6);
    t = t.replace(/[.,](?=\d{3}(\D|$))/g, ''); return /^\d+$/.test(t) ? +t : NaN;
  };
  const lireNombre = (t) => { t = t.replace(/km|[\s\u00a0\u202f.]/gi, ''); return !t ? null : /^\d+$/.test(t) ? +t : NaN; };

  let min; const avis = (texte, { mal, bouton, action } = {}) => {
    const a = $('.avis'); clearTimeout(min); a.classList.toggle('mal', !!mal); a.replaceChildren(el('span', { textContent: texte }), ...(bouton ? [el('button', { type: 'button', textContent: bouton, onclick: () => { a.classList.remove('vu'); action(); } })] : []));
    a.classList.add('vu'); min = setTimeout(() => a.classList.remove('vu'), mal ? 8000 : 6000);
  };
  const confirmer = (texte) => new Promise((ok) => { const d = $('#confirme'); $('p', d).textContent = texte; $$('button', d).forEach((b) => { b.onclick = () => d.close(b.value); }); d.returnValue = ''; d.onclose = () => ok(d.returnValue === 'oui'); d.showModal(); });

  const api = async (chemin, { methode = 'GET', corps } = {}) => {
    let r; try { r = await fetch(`/api/${chemin}`, { method: methode, ...(corps && (corps instanceof FormData ? { body: corps } : { body: JSON.stringify(corps), headers: { 'content-type': 'application/json' } })) }); } catch { throw new Error('Pas de connexion internet. Réessayez.'); }
    const j = await r.json().catch(() => null);
    if (r.status === 401 && chemin !== 'connexion') { montrer('entree'); throw new Error('Votre session a expiré. Reconnectez-vous.'); }
    if (r.status === 429) throw new Error('Trop d’essais. Attendez une minute.');
    if (!j) throw new Error('L’espace de gestion n’est pas encore activé sur cet hébergement.');
    if (!r.ok) throw new Error(j.erreur ?? 'Une erreur est survenue.');
    return j;
  };
  const montrer = (vue) => { $('#entree').hidden = vue !== 'entree'; $('#espace').hidden = vue === 'entree'; $('#accueil').hidden = vue !== 'accueil'; $('#edition').hidden = vue !== 'edition'; if (vue !== 'accueil') scrollTo(0, 0); };
  const charger = async () => { const e = await api('gestion/etat'); stock = e.vehicules; commandes = e.commandes; dessiner(); dessinerCommandes(); };

  /* Connexion */
  $('#connexion').onsubmit = async (e) => {
    e.preventDefault(); const b = $('button', e.target), err = $('#mdp-e'); b.disabled = true; err.hidden = true;
    try { await api('connexion', { methode: 'POST', corps: { motDePasse: $('#mdp').value } }); $('#mdp').value = ''; await charger(); montrer('accueil'); }
    catch (x) { err.textContent = x.message; err.hidden = false; $('#mdp').select(); } b.disabled = false;
  };
  $('#sortir').onclick = async () => { await api('gestion/deconnexion', { methode: 'POST' }).catch(() => {}); stock = []; commandes = []; $('#liste').replaceChildren(); $('#cmds').replaceChildren(); montrer('entree'); };

  /* Véhicules */
  const sortes = { tous: ['En vente', (v) => !v.vendu], prix: ['Sans prix', (v) => !v.vendu && v.prix == null], une: ['À la une', (v) => !v.vendu && v.une], vendus: ['Vendus', (v) => v.vendu] };
  const sauver = async (slug, champs) => { await api('gestion/vehicule', { methode: 'POST', corps: { slug, champs } }); const v = stock.find((x) => x.slug === slug); Object.assign(v, champs); dessiner(); };
  const ligne = (v) => {
    const champ = el('input', { value: v.prix == null ? '' : sp(v.prix), inputMode: 'decimal', placeholder: 'Prix sur demande', ariaLabel: `Prix de ${nom(v)}` }), ok = el('button', { className: 'btn or petit', textContent: 'Valider', hidden: true });
    champ.oninput = () => { ok.hidden = lirePrix(champ.value) === v.prix; };
    const f = el('form', {}, el('div', { className: 'pr' }, champ, el('span', { textContent: 'FCFA' })), ok);
    f.onsubmit = async (e) => {
      e.preventDefault(); const p = lirePrix(champ.value), avant = v.prix;
      if (Number.isNaN(p)) return avis('Prix illisible. Écrivez par exemple 12 000 000 ou 12M.', { mal: true }); if (p === avant) return;
      ok.disabled = true;
      try { await sauver(v.slug, { prix: p }); avis(`${nom(v)} : ${p == null ? 'prix sur demande' : `${sp(p)} FCFA`}`, { bouton: 'Annuler', action: () => sauver(v.slug, { prix: avant }).catch((x) => avis(x.message, { mal: true })) }); } catch (x) { ok.disabled = false; avis(x.message, { mal: true }); }
    };
    const vendre = el('button', { type: 'button', className: 'btn ligne petit', textContent: v.vendu ? 'Remettre en vente' : 'Marquer vendu' });
    vendre.onclick = async () => { const etait = !!v.vendu; vendre.disabled = true; try { await sauver(v.slug, { vendu: !etait }); avis(etait ? `${nom(v)} est de nouveau en vente.` : `${nom(v)} est vendu et retiré du site.`, { bouton: 'Annuler', action: () => sauver(v.slug, { vendu: etait }).catch((x) => avis(x.message, { mal: true })) }); } catch (x) { vendre.disabled = false; avis(x.message, { mal: true }); } };
    return el('li', { className: v.vendu ? 'vendu' : '' }, el('img', { src: v.photos[0] ? `/${v.photos[0].petit}` : '/brand/emblem.webp', alt: '', loading: 'lazy', width: 132, height: 99 }),
      el('div', {}, el('h2', { textContent: nom(v) }), el('p', { className: 'inf', textContent: [v.annee ?? 'Année à préciser', v.km == null ? 'km à préciser' : `${sp(v.km)} km`, v.couleur].filter(Boolean).join(', ') })),
      el('div', { className: 'regl' }, f, el('button', { type: 'button', className: 'btn ligne petit', textContent: 'Modifier', ariaLabel: `Modifier ${nom(v)}`, onclick: () => ouvrir(v) }), vendre));
  };
  const dessiner = () => {
    $('#puces').replaceChildren(...Object.entries(sortes).map(([k, [l, t]]) => el('button', { type: 'button', textContent: `${l} (${stock.filter(t).length})`, ariaPressed: String(filtre === k), onclick: () => { filtre = k; dessiner(); } })));
    const q = plat($('#cherche').value).split(/\s+/).filter(Boolean), l = stock.filter(sortes[filtre][1]).filter((v) => q.every((m) => plat(`${nom(v)} ${v.annee ?? ''} ${v.couleur ?? ''}`).includes(m)));
    $('#liste').replaceChildren(...l.map(ligne)); $('#rien').hidden = l.length > 0;
  };
  $('#cherche').oninput = dessiner;

  /* Commandes */
  const international = (t) => { const d = t.replace(/\D/g, ''); return t.trim().startsWith('+') || d.startsWith('225') ? d : d.startsWith('00') ? d.slice(2) : d.length === 10 ? `225${d}` : d; };
  const dessinerCommandes = () => {
    const n = commandes.filter((c) => c.statut === 'nouvelle').length; $('#nb-nouv').textContent = n; $('#nb-nouv').hidden = !n; $('#sans-cmd').hidden = commandes.length > 0;
    $('#cmds').replaceChildren(...commandes.map((c) => {
      const nouv = c.statut === 'nouvelle', total = c.vehicules.reduce((a, v) => a + (v.prix ?? 0), 0), msg = `Bonjour ${c.nom}, ici SUPER CARS. Nous avons bien reçu votre commande ${c.ref} : ${c.vehicules.map((v) => v.nom).join(', ')}.`;
      const agir = (f) => async (e) => { e.currentTarget.disabled = true; try { await f(); } catch (x) { avis(x.message, { mal: true }); } dessinerCommandes(); };
      return el('li', { className: nouv ? '' : 'tr' }, el('h2', {}, c.nom, nouv ? el('span', { textContent: 'Nouvelle' }) : null),
        el('p', { className: 'inf', textContent: [new Date(c.date).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }), c.ref].filter(Boolean).join(', ') }),
        ...c.vehicules.map((v) => el('p', { textContent: `${v.nom} : ${v.prix == null ? 'prix sur demande' : `${sp(v.prix)} FCFA`}` })), c.vehicules.length > 1 && total ? el('p', {}, el('b', { textContent: `Total affiché : ${sp(total)} FCFA` })) : null,
        el('p', { className: 'inf', textContent: [c.souhait, c.ville, c.tel, c.email].filter(Boolean).join(', ') }), c.message ? el('p', { className: 'msg', textContent: c.message }) : null,
        el('div', { className: 'actions' }, el('a', { className: 'btn or petit', href: `https://wa.me/${international(c.tel)}?text=${encodeURIComponent(msg)}`, target: '_blank', rel: 'noopener', textContent: 'Répondre sur WhatsApp' }), el('a', { className: 'btn ligne petit', href: `tel:${c.tel.replace(/[^+\d]/g, '')}`, textContent: 'Appeler' }),
          el('button', { className: 'btn ligne petit', textContent: nouv ? 'Marquer traitée' : 'Remettre en nouvelle', onclick: agir(async () => { const statut = nouv ? 'traitee' : 'nouvelle'; await api(`gestion/commande/${c.id}`, { methode: 'POST', corps: { statut } }); c.statut = statut; }) }),
          el('button', { className: 'lien', textContent: 'Supprimer', onclick: agir(async () => { if (!await confirmer(`Supprimer définitivement la commande de ${c.nom} ?`)) return; await api(`gestion/commande/${c.id}`, { methode: 'DELETE' }); commandes = commandes.filter((x) => x !== c); }) })));
    }));
  };
  $$('.onglets button').forEach((b) => { b.onclick = () => { $$('.onglets button').forEach((x) => x.removeAttribute('aria-current')); b.setAttribute('aria-current', 'true'); $('#stock').hidden = b.dataset.vue !== 'stock'; $('#commandes').hidden = b.dataset.vue !== 'commandes'; if (b.dataset.vue === 'commandes') charger().catch((x) => avis(x.message, { mal: true })); }; });

  /* Fiche */
  const f = $('#fiche'), noms = ['marque', 'modele', 'version', 'etat', 'annee', 'carburant', 'boite', 'moteur', 'traction', 'places', 'couleur', 'resume', 'description'];
  let defilement = 0;
  const ouvrir = (v) => {
    defilement = scrollY; courant = v; photos = [...(v?.photos ?? [])]; modifie = false; f.reset(); $('#fiche-e').hidden = true; $('#envoi').textContent = '';
    $('#titre-ed').textContent = v ? nom(v) : 'Nouveau véhicule'; $('#supprimer').hidden = !v?.ajout;
    if (v) { noms.forEach((k) => { f.elements[k].value = v[k] ?? ''; }); f.prix.value = v.prix == null ? '' : sp(v.prix); f.km.value = v.km == null ? '' : sp(v.km); f.equipements.value = v.equipements.join('\n'); f.une.checked = !!v.une; }
    $('#marques').replaceChildren(...[...new Set(stock.map((x) => x.marque))].sort().map((m) => el('option', { value: m }))); dessinerPhotos(); montrer('edition');
  };
  const quitter = async () => { if (modifie && !await confirmer('Quitter sans enregistrer vos modifications ?')) return; modifie = false; montrer('accueil'); scrollTo(0, defilement); };
  $('#ajouter').onclick = () => ouvrir(null); $('#retour').onclick = quitter; f.oninput = () => { modifie = true; };
  addEventListener('beforeunload', (e) => { if (modifie) e.preventDefault(); });
  const dessinerPhotos = () => $('#photos').replaceChildren(...photos.map((p, i) => el('li', {}, el('img', { src: `/${p.petit}`, alt: `Photo ${i + 1}` }), el('div', {},
    i ? el('button', { type: 'button', className: 'lien', textContent: 'En premier', onclick: () => { photos.unshift(...photos.splice(i, 1)); modifie = true; dessinerPhotos(); } }) : el('span', { textContent: 'Principale' }),
    el('button', { type: 'button', className: 'lien', textContent: 'Retirer', ariaLabel: `Retirer la photo ${i + 1}`, onclick: () => { photos.splice(i, 1); modifie = true; dessinerPhotos(); } })))));

  /* Les photos du téléphone sont réduites ici, avant l'envoi. */
  const reduire = async (fichier) => {
    const u = URL.createObjectURL(fichier), im = new Image(); im.src = u;
    try { await im.decode(); } catch { URL.revokeObjectURL(u); throw new Error(`« ${fichier.name} » n’est pas une photo lisible.`); }
    const taille = (max, q) => new Promise((ok, non) => { const k = Math.min(1, max / im.naturalWidth, max * 1.5 / im.naturalHeight), c = el('canvas', { width: Math.round(im.naturalWidth * k), height: Math.round(im.naturalHeight * k) }); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); c.toBlob((b) => b ? ok({ b, w: c.width, h: c.height }) : non(new Error('Photo illisible.')), 'image/jpeg', q); });
    const g = await taille(1400, .82), p = await taille(640, .78); URL.revokeObjectURL(u);
    const d = new FormData(); d.set('g', g.b, 'g.jpg'); d.set('p', p.b, 'p.jpg'); d.set('w', g.w); d.set('h', g.h); return d;
  };
  $('#fichiers').onchange = async (e) => {
    const l = [...e.target.files], pour = photos, rate = []; e.target.value = ''; if (!l.length) return; envois++; modifie = true; $('#enregistrer').disabled = true;
    for (const [i, x] of l.entries()) { $('#envoi').textContent = `Envoi de la photo ${i + 1} sur ${l.length}…`; try { const p = await api('gestion/photo', { methode: 'POST', corps: await reduire(x) }); pour.push(p); if (pour === photos) dessinerPhotos(); } catch (er) { rate.push(er.message); } }
    envois--; $('#enregistrer').disabled = envois > 0; $('#envoi').textContent = rate.length ? `${rate.length} photo(s) non envoyée(s) : ${rate[0]}` : 'Photos prêtes. N’oubliez pas d’enregistrer.';
  };
  f.onsubmit = async (e) => {
    e.preventDefault(); const err = $('#fiche-e'), b = $('#enregistrer'), dire = (m, c) => { err.textContent = m; err.hidden = false; (c ?? err).scrollIntoView({ block: 'center' }); c?.focus(); }; err.hidden = true;
    for (const k of ['marque', 'modele']) if (!f[k].value.trim()) return dire(k === 'marque' ? 'Indiquez la marque.' : 'Indiquez le modèle.', f[k]);
    if (!photos.length) return dire('Ajoutez au moins une photo.', $('#fichiers'));
    const champs = Object.fromEntries(noms.map((k) => [k, f.elements[k].value])); champs.prix = lirePrix(f.prix.value); for (const k of ['km', 'annee', 'places']) champs[k] = lireNombre(f[k].value);
    for (const [k, l] of [['prix', 'Le prix'], ['km', 'Le kilométrage'], ['annee', 'L’année'], ['places', 'Le nombre de places']]) if (Number.isNaN(champs[k])) return dire(`${l} doit être un nombre.`, f[k]);
    champs.equipements = f.equipements.value.split('\n'); champs.une = f.une.checked ? courant?.une || Math.max(0, ...stock.map((v) => v.une || 0)) + 1 : null; champs.photos = photos; b.disabled = true;
    try { await api('gestion/vehicule', { methode: 'POST', corps: { slug: courant?.slug, champs } }); modifie = false; await charger(); montrer('accueil'); scrollTo(0, courant ? defilement : 0); avis(`${nom({ ...champs })} est enregistré. Le site est à jour.`); } catch (x) { dire(x.message); } b.disabled = false;
  };
  $('#supprimer').onclick = async () => { const v = courant; if (!await confirmer(`Supprimer définitivement ${nom(v)} et ses photos ?`)) return; try { await api(`gestion/vehicule/${v.slug}`, { methode: 'DELETE' }); modifie = false; await charger(); montrer('accueil'); avis(`${nom(v)} est supprimé.`); } catch (x) { avis(x.message, { mal: true }); } };

  charger().then(() => montrer('accueil')).catch((x) => { montrer('entree'); if (!/session/.test(x.message)) { $('#mdp-e').textContent = x.message; $('#mdp-e').hidden = false; } });
}
