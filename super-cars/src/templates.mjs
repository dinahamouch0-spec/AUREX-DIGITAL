/* Gabarits HTML. Aucune donnée ici : textes dans i18n/, véhicules dans data/. */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const nomComplet = (v) => [v.marque, v.modele, v.version].filter(Boolean).join(' ');
const nomCourt = (v) => `${v.marque} ${v.modele}`;

const fleche = '<svg class="fl" viewBox="0 0 24 10" aria-hidden="true"><path d="M0 5h22M18 1l4 4-4 4"/></svg>';
const wa = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1 1 8.300 18.900z"/><path d="M9 8.500c0 3.500 3 6.500 6.500 6.500l.8-1.700-2-1-1 .9c-1-.5-1.800-1.300-2.300-2.300l.9-1-1-2z"/></svg>';

/* Écran d'ouverture : une fois par visite, 2,3 s environ, jamais plus de 4,5 s, un toucher le passe.
 * En ligne dans <head> pour éviter tout clignotement ; sans JavaScript, il n'apparaît pas. */
const amorce = `(function(h){h.classList.add('js');try{if(sessionStorage.getItem('sc-ouvert'))return;sessionStorage.setItem('sc-ouvert','1')}catch(e){}
h.classList.add('charge');var t=Date.now(),calme=matchMedia('(prefers-reduced-motion:reduce)').matches,fini;
function fin(){if(fini)return;fini=1;h.classList.add('ouvre');h.classList.remove('charge');setTimeout(function(){h.classList.remove('ouvre')},1000)}
addEventListener('load',function(){setTimeout(fin,Math.max(0,(calme?500:2300)-(Date.now()-t)))});setTimeout(fin,4500);
addEventListener('pointerdown',fin,{once:true});addEventListener('keydown',fin,{once:true})})(document.documentElement)`;

/** Construit toutes les fonctions de rendu pour une langue. ctx = { t, site, root, photos, v (version des fichiers) } */
export function gabarits({ t, site, root, photos, decor, rev, langues, vehicules }) {
  const lienWa = (msg) => site.whatsapp ? `https://wa.me/${site.whatsapp}${msg ? `?text=${encodeURIComponent(msg)}` : ''}` : '';
  const btnWa = (msg, cls = 'btn ligne', texte = t.cta.whatsapp) => site.whatsapp ? `<a class="${cls}" href="${lienWa(msg)}" target="_blank" rel="noopener">${wa}${texte}</a>` : '';
  const carte = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.carteRecherche)}`;
  const contactPour = (v) => `contact.html?vehicule=${v.slug}#demande`;

  const img = (slug, i, { sizes = '100vw', alt = '', lazy = true, cadrage, cls = '', source = photos } = {}) => {
    const p = source[slug][i - 1];
    return `<img${cls && ` class="${cls}"`} src="${root}${p.grand}" srcset="${root}${p.petit} 640w, ${root}${p.grand} ${p.w}w" sizes="${sizes}" width="${p.w}" height="${p.h}" alt="${esc(alt)}"${lazy ? ' loading="lazy" decoding="async"' : ' fetchpriority="high"'}${cadrage ? ` style="object-position:${cadrage}"` : ''}>`;
  };
  const altV = (v) => [nomComplet(v), v.couleur?.toLowerCase()].filter(Boolean).join(', ');
  const prix = (v) => v.prix == null ? t.prixSurDemande : t.prix(v.prix);
  const val = (x) => x == null ? `<span class="nc">${t.surDemande}</span>` : esc(x);
  const km = (v) => v.km == null ? null : t.km(v.km);
  const etat = (v) => v.etat ? `<span class="etat ${v.etat}">${t.etat[v.etat]}</span>` : '';

  const carteVehicule = (v, niveau = 'h3') => `
<li class="carte" data-slug="${v.slug}" data-marque="${esc(v.marque)}" data-modele="${esc(v.modele)}" data-prix="${v.prix ?? ''}" data-annee="${v.annee ?? ''}" data-carburant="${esc(v.carburant ?? '')}" data-etat="${v.etat ?? ''}" data-texte="${esc([nomComplet(v), v.annee, v.moteur, v.traction, v.couleur, v.carburant, v.boite, v.resume].filter(Boolean).join(' ').toLowerCase())}">
  <div class="cadre">${img(v.slug, 1, { sizes: '(min-width:1100px) 400px, (min-width:700px) 46vw, 92vw', alt: altV(v), cadrage: v.cadrage })}${etat(v)}</div>
  <div class="corps">
    <${niveau}><a href="${v.slug}.html">${esc(nomCourt(v))}${v.version ? ` <small>${esc(v.version)}</small>` : ''}</a></${niveau}>
    <p class="prix${v.prix == null ? ' sd' : ''}">${prix(v)}</p>
    ${v.resume ? `<p class="resume">${esc(v.resume)}</p>` : ''}
    <dl>
      <div><dt>${t.champs.annee}</dt><dd>${val(v.annee)}</dd></div>
      <div><dt>${t.champs.km}</dt><dd>${val(km(v))}</dd></div>
      <div><dt>${t.champs.carburant}</dt><dd>${val(v.carburant)}</dd></div>
      <div><dt>${t.champs.boite}</dt><dd>${val(v.boite)}</dd></div>
    </dl>
    <div class="bascarte"><span class="voir" aria-hidden="true">${t.cta.details}${fleche}</span>${btnPanier(v, 'mini')}</div>
  </div>
</li>`;

  const sac = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 12H4z"/><path d="M8.500 10.500V7a3.500 3.500 0 0 1 7 0v3.500"/></svg>';
  const btnPanier = (v, cls) => `<button type="button" class="${cls} ajout" data-panier="${v.slug}" data-nom="${esc(nomComplet(v))}" aria-pressed="false" aria-label="${t.panier.ajouter} : ${esc(nomComplet(v))}">${sac}<span class="a0">${t.panier.ajouter}</span><span class="a1">${t.panier.ajoute}</span></button>`;
  const etapes = () => `<section class="comment"><div class="w"><h2 class="rv">${t.panier.etapesTitre}</h2><ol class="rv">${t.panier.etapes.map(([x, y]) => `<li><h3>${x}</h3><p>${y}</p></li>`).join('')}</ol></div></section>`;

  const pages = [['index', t.nav.accueil], ['vehicules', t.nav.vehicules], ['services', t.nav.services], ['a-propos', t.nav.apropos], ['contact', t.nav.contact]];

  const formulaire = (v) => {
    const opt = (val, lab, sel) => `<option value="${esc(val)}"${sel ? ' selected' : ''}>${esc(lab)}</option>`;
    return `
<form class="demande" id="demande" novalidate data-email="${esc(site.email)}" data-wa="${esc(site.whatsapp)}" data-objet="${esc(t.form.objet)}" data-l="${esc(JSON.stringify({ nom: t.form.nom, tel: t.form.telephone, email: t.form.email, vehicule: t.form.vehicule }))}">
  <div class="ch"><label for="f-nom">${t.form.nom}</label><input id="f-nom" name="nom" autocomplete="name" required aria-describedby="e-nom"><p class="err" id="e-nom" hidden>${t.form.erreurNom}</p></div>
  <div class="ch"><label for="f-tel">${t.form.telephone}</label><input id="f-tel" name="tel" type="tel" inputmode="tel" autocomplete="tel" required aria-describedby="e-tel"><p class="err" id="e-tel" hidden>${t.form.erreurTel}</p></div>
  <div class="ch"><label for="f-email">${t.form.email} <i>${t.form.facultatif}</i></label><input id="f-email" name="email" type="email" autocomplete="email" aria-describedby="e-email"><p class="err" id="e-email" hidden>${t.form.erreurEmail}</p></div>
  <div class="ch"><label for="f-veh">${t.form.vehicule}</label><select id="f-veh" name="vehicule">${opt('', t.form.aucun, !v)}${opt('recherche', t.form.recherche)}${vehicules.map((x) => opt(x.slug, nomComplet(x) + (x.annee ? ` ${x.annee}` : ''), x === v)).join('')}</select></div>
  <div class="ch large"><label for="f-msg">${t.form.message}</label><textarea id="f-msg" name="message" rows="5" required aria-describedby="e-msg">${v ? esc(t.fiche.message(nomComplet(v))) : ''}</textarea><p class="err" id="e-msg" hidden>${t.form.erreurMessage}</p></div>
  <div class="large actions">
    ${site.whatsapp ? `<button class="btn or" name="canal" value="wa">${wa}${t.form.envoyerWhatsapp}</button>` : ''}
    <button class="btn ${site.whatsapp ? 'ligne' : 'or'}" name="canal" value="email">${t.form.envoyerEmail}</button>
    <p class="note">${t.form.note}</p>
  </div>
  <div class="large retour" role="status" hidden><p>${t.form.ouvert}</p><p>${t.form.rien} <button type="button" class="lien copier">${t.form.copier}</button></p><p class="copie" hidden>${t.form.copie} <b>${esc(site.telephone || site.email)}</b>.</p></div>
</form>`;
  };

  function page({ id, titre, meta, corps, image, ld, cls = '' }) {
    const actif = id.startsWith('v:') ? 'vehicules' : id;
    const fichier = id.startsWith('v:') ? `${id.slice(2)}.html` : id === 'index' ? '' : `${id}.html`;
    const abs = (l) => `${site.baseUrl}/${l === langues[0] ? '' : `${l}/`}${fichier}`;
    return `<!doctype html>
<html lang="${t.code}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titre)}</title>
<meta name="description" content="${esc(meta)}">
<meta name="theme-color" content="#090908">
${site.baseUrl && id !== '404' && id !== 'panier' ? `<link rel="canonical" href="${abs(t.code)}">${langues.length > 1 ? langues.map((l) => `<link rel="alternate" hreflang="${l}" href="${abs(l)}">`).join('') : ''}<meta property="og:url" content="${abs(t.code)}"><meta property="og:image" content="${site.baseUrl}/${image ?? 'brand/og.jpg'}">` : ''}${id === '404' || id === 'panier' ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:type" content="website"><meta property="og:site_name" content="${site.nom}"><meta property="og:locale" content="${t.locale}">
<meta property="og:title" content="${esc(titre)}"><meta property="og:description" content="${esc(meta)}">
<link rel="icon" href="${root}brand/icon.png" type="image/png"><link rel="apple-touch-icon" href="${root}brand/icon.png">
<link rel="preload" href="${root}fonts/tenor-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}style.css?${rev}">
<script>${amorce}</script>
<script src="${root}app.js?${rev}" defer></script>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body class="${cls}">
<div class="chargeur" aria-hidden="true"><div class="emb"><img class="ombre" src="${root}brand/emblem.webp" width="1326" height="805" alt="" fetchpriority="high"><img class="lum" src="${root}brand/emblem.webp" width="1326" height="805" alt=""><i class="g"></i><i class="d"></i></div><b></b></div>
<a class="evit" href="#contenu">${t.nav.evitement}</a>
<header class="tete"><div class="w">
  <a class="marque" href="index.html"><img src="${root}brand/wordmark.webp" width="663" height="59" alt="SUPER CARS, ${t.nav.accueil.toLowerCase()}"></a>
  <a class="sac" href="panier.html" aria-label="${t.panier.nav}">${sac}<b hidden></b></a>
  <button class="burger" aria-expanded="false" aria-controls="nav"><span class="o">${t.nav.menu}</span><span class="f">${t.nav.fermer}</span><i></i></button>
  <nav id="nav" aria-label="${t.nav.principale}"><ul>${pages.map(([h, l]) => `<li><a href="${h}.html"${h === actif ? ' aria-current="page"' : ''}>${l}</a></li>`).join('')}</ul></nav>
</div></header>
<main id="contenu">
${corps}
</main>
<div class="avis" role="status" data-ok="${esc(t.panier.confirme)}" data-voir="${esc(t.panier.voir)}"></div>
<footer class="pied"><div class="w">
  <div class="sig"><img src="${root}brand/emblem.webp" width="1326" height="805" alt="SUPER CARS, Yousef Reslan" loading="lazy"><p>${t.pied.signature}</p></div>
  <nav aria-label="${t.pied.showroom}"><h2>${t.pied.showroom}</h2><ul>${[...new Set(vehicules.map((v) => v.marque))].slice(0, 6).map((m) => `<li><a href="vehicules.html?marque=${encodeURIComponent(m)}">${esc(m)}</a></li>`).join('')}</ul></nav>
  <nav aria-label="${t.pied.maison}"><h2>${t.pied.maison}</h2><ul>${pages.slice(1).map(([h, l]) => `<li><a href="${h}.html">${l}</a></li>`).join('')}</ul></nav>
  <div><h2>${t.pied.nousTrouver}</h2><address>${site.adresse.map(esc).join('<br>')}</address><ul>
    ${site.telephone ? `<li><a href="tel:${site.telephone.replace(/[^+\d]/g, '')}">${esc(site.telephone)}</a></li>` : ''}${site.whatsapp ? `<li><a href="${lienWa()}" target="_blank" rel="noopener">WhatsApp</a></li>` : ''}
    <li><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></li>
    <li><a href="${carte}" target="_blank" rel="noopener">${t.cta.itineraire}</a></li>${site.facebook ? `<li><a href="${esc(site.facebook)}" target="_blank" rel="noopener">Facebook</a></li>` : ''}</ul></div>
  <p class="bas">© ${new Date().getFullYear()} ${site.nom} by ${site.proprietaire}. ${t.pied.droits}</p>
</div></footer>
</body>
</html>`;
  }

  const visite = (titre, texte) => `
<section class="visite"><div class="w rv">
  <h2>${titre}</h2>${texte ? `<p>${texte}</p>` : ''}
  <div class="actions"><a class="btn or" href="contact.html">${t.cta.contact}</a>${btnWa()}<a class="btn ligne" href="${carte}" target="_blank" rel="noopener">${t.cta.itineraire}</a></div>
</div></section>`;

  const ldConcession = { '@context': 'https://schema.org', '@type': 'AutoDealer', name: site.nom, founder: { '@type': 'Person', name: 'Yousef Reslan' }, email: site.email, ...(site.telephone && { telephone: site.telephone }), ...(site.baseUrl && { url: site.baseUrl }), openingHours: 'Mo-Su 00:00-23:59', address: { '@type': 'PostalAddress', streetAddress: site.adresse[0], addressLocality: 'Abidjan', addressCountry: 'CI' } };

  const accueil = () => {
    const a = t.accueil, choix = vehicules.filter((v) => v.une).sort((x, y) => x.une - y.une), une = (choix.length ? choix : vehicules).slice(0, 7), [tete, ...suite] = une;
    const marques = Object.entries(Object.groupBy(vehicules, (v) => v.marque)).sort((x, y) => y[1].length - x[1].length);
    return page({ id: 'index', titre: a.titre, meta: a.meta, cls: 'acc', ld: ldConcession, corps: `
<section class="hero">
  <div class="phares" aria-hidden="true"><img src="${root}brand/hero.webp" width="876" height="385" alt="" fetchpriority="high"><i class="g"></i><i class="d"></i></div>
  <div class="w">
    <h1>${a.h1}</h1>
    <p>${a.sous}</p>
    <div class="actions"><a class="btn or" href="vehicules.html">${t.cta.voir}</a><a class="btn ligne" href="contact.html">${t.cta.contact}</a></div>
  </div>
</section>

<section class="une"><div class="w">
  <div class="titre rv"><h2>${a.uneTitre}</h2><p>${a.uneTexte}</p></div>
  ${tete ? `<a class="tetiere rv" href="${tete.slug}.html">
    ${img(tete.slug, 1, { sizes: '(min-width:1280px) 1200px, 100vw', alt: altV(tete) })}
    <div class="lg"><h3>${esc(nomCourt(tete))}${tete.version ? ` <small>${esc(tete.version)}</small>` : ''}</h3><p>${esc(tete.resume ?? '')}</p><p class="prix">${prix(tete)}</p><span class="voir">${t.cta.details}${fleche}</span></div>
  </a>` : ''}
  <ul class="grille">${suite.map((v) => carteVehicule(v)).join('')}</ul>
  <p class="suite"><a class="btn ligne" href="vehicules.html">${t.cta.tout} (${vehicules.length})</a></p>
</div></section>

<section class="intro"><div class="w">
  <div class="tx rv"><h2>${a.introTitre}</h2>${a.intro.map((p) => `<p>${p}</p>`).join('')}<a class="fleche" href="a-propos.html">${a.introLien}${fleche}</a></div>
  <div class="ph rv">${img('lexus-gx-460', 5, { source: decor, sizes: '(min-width:900px) 560px, 92vw', alt: a.introAlt })}</div>
</div></section>

<section class="marques"><div class="w">
  <h2 class="rv">${a.marquesTitre}</h2>
  <ul class="rv">${marques.map(([m, l]) => `<li><a href="vehicules.html?marque=${encodeURIComponent(m)}"><span>${esc(m)}</span><em>${t.nbVehicules(l.length)}</em></a></li>`).join('')}</ul>
</div></section>

${etapes()}
<section class="serv"><div class="w">
  <h2 class="rv">${a.servicesTitre}</h2>
  <div class="rv"><dl>${t.services.liste.slice(0, 4).map((s) => `<div><dt>${s.t}</dt><dd>${s.c}</dd></div>`).join('')}</dl><a class="fleche" href="services.html">${a.servicesLien}${fleche}</a></div>
</div></section>
${visite(a.visiteTitre, a.visiteTexte)}` });
  };

  const liste = () => {
    const l = t.liste, uniq = (k) => [...new Set(vehicules.map((v) => v[k]).filter(Boolean))].sort((a, b) => k === 'annee' ? b - a : String(a).localeCompare(b));
    const sel = (id, lab, opts, tous) => `<div class="ch"><label for="q-${id}">${lab}</label><select id="q-${id}" name="${id}"><option value="">${tous}</option>${opts.map((o) => Array.isArray(o) ? `<option value="${o[0]}"${o[2] ? ` data-marque="${esc(o[2])}"` : ''}>${esc(o[1])}</option>` : `<option>${esc(o)}</option>`).join('')}</select></div>`;
    const modeles = [...new Map(vehicules.map((v) => [v.marque + v.modele, [v.modele, v.modele, v.marque]])).values()].sort((a, b) => a[1].localeCompare(b[1]));
    return page({ id: 'vehicules', titre: l.titre, meta: l.meta, corps: `
<section class="ouv"><div class="w"><h1>${l.h1}</h1><p>${l.texte}</p></div></section>
<section class="stock"><div class="w">
  <form class="filtres" role="search" aria-label="${l.filtrer}">
    <details><summary>${l.filtrer}</summary><div class="champs">
      <div class="ch rech"><label for="q-q">${l.rechercher}</label><input id="q-q" name="q" type="search" placeholder="${l.exemple}"></div>
      ${sel('marque', t.champs.marque, uniq('marque'), l.toutes)}
      ${sel('modele', t.champs.modele, modeles, l.tous)}
      ${sel('prix', t.champs.prix, l.prixOptions, l.tous)}
      ${sel('annee', t.champs.annee, uniq('annee'), l.toutes)}
      ${sel('carburant', t.champs.carburant, uniq('carburant'), l.tous)}
      ${sel('etat', t.champs.etat, Object.entries(t.etat), l.tous)}
    </div></details>
    <div class="barre"><p role="status"><b data-un="${esc(t.nbVehicules(1))}" data-plus="${esc(t.nbVehicules(2).replace('2 ', ''))}" id="nb">${t.nbVehicules(vehicules.length)}</b> <button type="reset" class="lien" hidden>${l.effacer}</button></p>
      <div class="tri"><label for="q-tri">${l.tri}</label><select id="q-tri" name="tri"><option value="">${l.triDefaut}</option><option value="prix">${l.triPrixAsc}</option><option value="-prix">${l.triPrixDesc}</option><option value="-annee">${l.triAnnee}</option></select></div></div>
  </form>
  <ul class="grille" id="stock">${[...vehicules].sort((a, b) => (a.une ?? 99) - (b.une ?? 99)).map((v) => carteVehicule(v, 'h2')).join('')}</ul>
  <div class="vide" hidden><h2>${l.vide}</h2><p>${l.videTexte}</p><a class="btn or" href="contact.html?vehicule=recherche#demande">${l.videCta}</a></div>
</div></section>` });
  };

  const fiche = (v) => {
    const f = t.fiche, c = t.champs, ph = photos[v.slug], nom = nomComplet(v);
    const lignes = [[c.marque, v.marque], [c.modele, v.modele], [c.version, v.version], [c.annee, v.annee, 1], [c.etat, v.etat && t.etat[v.etat]], [c.km, km(v), 1], [c.carburant, v.carburant, 1], [c.boiteLong, v.boite, 1], [c.moteur, v.moteur], [c.traction, v.traction], [c.places, v.places], [c.couleur, v.couleur || null]].filter(([, x, req]) => x != null || req);
    const sim = vehicules.filter((x) => x !== v).map((x) => [x, (x.modele === v.modele) * 3 + (x.marque === v.marque) + (x.traction === v.traction && !!v.traction) + (x.etat === v.etat) + (v.prix && x.prix ? 2 - Math.min(2, Math.abs(x.prix - v.prix) / 1e7) : 0)]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([x]) => x);
    const ld = { '@context': 'https://schema.org', '@type': 'Car', name: nom, brand: { '@type': 'Brand', name: v.marque }, model: v.modele, ...(v.description && { description: v.description }), ...(v.couleur && { color: v.couleur }), ...(v.annee && { vehicleModelDate: String(v.annee) }), ...(v.km != null && { mileageFromOdometer: { '@type': 'QuantitativeValue', value: v.km, unitCode: 'KMT' } }), ...(v.carburant && { fuelType: v.carburant }), ...(v.boite && { vehicleTransmission: v.boite }), ...(v.etat && { itemCondition: `https://schema.org/${v.etat === 'neuf' ? 'New' : 'Used'}Condition` }), ...(v.prix && { offers: { '@type': 'Offer', price: v.prix, priceCurrency: 'XOF', seller: { '@type': 'AutoDealer', name: site.nom } } }) };
    return page({ id: `v:${v.slug}`, titre: f.titre(nom + (v.annee ? ` ${v.annee}` : '')), meta: `${nom}${v.annee ? ` ${v.annee}` : ''}. ${v.resume ? `${v.resume} ` : ''}${prix(v)}.`, image: ph[0].grand, ld, cls: 'fic', corps: `
<div class="w">
  <a class="fleche ret" href="vehicules.html">${fleche}${f.retour}</a>
  <div class="haut">
    <section class="galerie" aria-label="${f.galerie}" >
      <div class="scene"><ul class="rail" tabindex="0">${ph.map((_, i) => `<li><button type="button" data-i="${i}" aria-label="${f.agrandir}, ${f.photo(i + 1, ph.length)}">${img(v.slug, i + 1, { sizes: '(min-width:1000px) 800px, 100vw', alt: `${nom}, ${f.photo(i + 1, ph.length)}`, lazy: i > 0, cadrage: i ? '50% 55%' : v.cadrage })}</button></li>`).join('')}</ul>
        <button type="button" class="nav p" aria-label="${f.precedent}">${fleche}</button><button type="button" class="nav s" aria-label="${f.suivant}">${fleche}</button>
        <p class="cpt" aria-hidden="true"><b>1</b> / ${ph.length}</p></div>
      <ul class="vign">${ph.map((_, i) => `<li><button type="button" data-i="${i}" aria-label="${f.photo(i + 1, ph.length)}"${i ? '' : ' aria-current="true"'}><img src="${root}${ph[i].petit}" width="96" height="64" alt="" loading="lazy"></button></li>`).join('')}</ul>
    </section>
    <div class="resu">
      ${etat(v)}
      <h1>${esc(nomCourt(v))}${v.version ? ` <small>${esc(v.version)}</small>` : ''}</h1>
      <p class="prix${v.prix == null ? ' sd' : ''}">${prix(v)}</p>
      ${v.resume ? `<p>${esc(v.resume)}</p>` : ''}
      <div class="actions">${btnPanier(v, 'btn or')}${btnWa(f.message(nom))}<a class="btn ligne" href="#demande">${t.cta.infos}</a>${site.telephone ? `<a class="btn ligne" href="tel:${site.telephone.replace(/[^+\d]/g, '')}">${t.cta.appeler}</a>` : ''}</div>
      <p class="note">${f.confirmation}</p>
    </div>
  </div>
  <div class="det">
    <section><h2>${f.specs}</h2><table><tbody>${lignes.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${val(b)}</td></tr>`).join('')}</tbody></table></section>
    <section>${v.description ? `<h2>${f.description}</h2><p class="desc">${esc(v.description)}</p>` : ''}${v.equipements.length ? `<h2>${f.equipements}</h2><ul class="eq">${v.equipements.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}</section>
  </div>
</div>
<section class="dem"><div class="w"><div><h2>${f.formTitre}</h2><p>${f.formTexte}</p></div>${formulaire(v)}</div></section>
<section class="simi"><div class="w"><h2>${f.similaires}</h2><ul class="grille">${sim.map((x) => carteVehicule(x)).join('')}</ul></div></section>
<div class="fixe"><p><b>${esc(v.modele)}</b><span>${prix(v)}</span></p><div class="duo">${btnWa(f.message(nom), 'btn ligne', '<span class="lu">WhatsApp</span>')}${btnPanier(v, 'btn or')}</div></div>
<dialog class="visio" aria-label="${f.galerie}"><button type="button" class="fermer">${t.nav.fermer}</button><button type="button" class="nav p" aria-label="${f.precedent}">${fleche}</button><img alt=""><button type="button" class="nav s" aria-label="${f.suivant}">${fleche}</button></dialog>` });
  };

  const services = () => page({ id: 'services', titre: t.services.titre, meta: t.services.meta, corps: `
<section class="ouv"><div class="w"><h1>${t.services.h1}</h1><p>${t.services.texte}</p></div></section>
<div class="w etapes">${t.services.liste.map((s) => `<section class="rv"><div class="ph">${img(s.photo[0], s.photo[1], { source: decor, sizes: '(min-width:900px) 560px, 92vw', alt: '' })}</div><div><h2>${s.t}</h2><p>${s.c}</p></div></section>`).join('')}</div>
${visite(t.services.finTitre)}` });

  const apropos = () => { const a = t.apropos; return page({ id: 'a-propos', titre: a.titre, meta: a.meta, ld: ldConcession, corps: `
<section class="ouv"><div class="w"><h1>${a.h1}</h1><p>${a.chapeau}</p></div></section>
<section class="intro"><div class="w"><div class="ph rv">${img('toyota-fj-cruiser-2008', 1, { source: decor, sizes: '(min-width:900px) 560px, 92vw', alt: a.photoAlt })}</div><div class="tx rv">${a.texte.map((p) => `<p class="gd">${p}</p>`).join('')}<a class="fleche" href="vehicules.html">${t.cta.voir}${fleche}</a></div></div></section>
<section class="serv"><div class="w"><h2 class="rv">${a.valeursTitre}</h2><dl class="rv">${a.valeurs.map(([x, y]) => `<div><dt>${x}</dt><dd>${y}</dd></div>`).join('')}</dl></div></section>
<section class="prop"><div class="w rv"><img src="${root}brand/emblem.webp" width="1326" height="805" alt="" loading="lazy"><div><h2>${a.proprietaireTitre}</h2><p class="role">${a.proprietaireRole}</p><p>${a.proprietaire}</p></div></div></section>
${visite(t.accueil.visiteTitre, t.accueil.visiteTexte)}` }); };

  const contact = () => { const c = t.contact; return page({ id: 'contact', titre: c.titre, meta: c.meta, ld: ldConcession, corps: `
<section class="ouv"><div class="w"><h1>${c.h1}</h1><p>${c.texte}</p></div></section>
<section class="ct"><div class="w">
  <dl class="coord">
    ${site.telephone ? `<div><dt>${c.telephone}</dt><dd><a href="tel:${site.telephone.replace(/[^+\d]/g, '')}">${esc(site.telephone)}</a></dd></div>` : ''}
    ${site.whatsapp ? `<div><dt>${c.whatsapp}</dt><dd><a href="${lienWa()}" target="_blank" rel="noopener">+${esc(site.whatsapp)}</a></dd></div>` : ''}
    <div><dt>${c.email}</dt><dd><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></dd></div>
    <div><dt>${c.adresse}</dt><dd>${site.adresse.map(esc).join('<br>')}<br><a class="fleche" href="${carte}" target="_blank" rel="noopener">${t.cta.itineraire}${fleche}</a></dd></div>
    <div><dt>${c.horaires}</dt><dd>${c.horairesTexte}</dd></div>
    ${site.facebook ? `<div><dt>${c.facebook}</dt><dd><a href="${esc(site.facebook)}" target="_blank" rel="noopener">SUPER CARS</a></dd></div>` : ''}
  </dl>
  <div><h2>${t.form.titre}</h2>${formulaire()}</div>
</div></section>
<section class="plan"><div class="w"><h2>${c.carteTitre}</h2><div class="cartezone" data-src="https://www.google.com/maps?q=${encodeURIComponent(site.carteRecherche)}&amp;z=16&amp;output=embed" data-nom="${esc(c.carteNom)}"><p>${site.adresse.map(esc).join('<br>')}</p><button type="button" class="btn ligne">${c.carteBouton}</button><small>${c.carteNote}</small></div></div></section>` }); };

  const panier = () => { const p = t.panier, F = t.form;
    const data = { prix: t.prix(0).replace('0', '{}'), demande: t.prixSurDemande, un: p.enPlus(1), plus: p.enPlus(2).replace('2', '{}'), retirer: p.retirer, total: p.total, ref: p.reference, l: { nom: F.nom, tel: F.telephone, email: F.email, ville: p.ville, souhait: p.souhait, message: p.message },
      v: Object.fromEntries(vehicules.map((v) => [v.slug, { n: nomComplet(v), i: [t.etat[v.etat], v.annee, km(v), v.couleur?.toLowerCase()].filter(Boolean).join(', '), p: v.prix, img: root + photos[v.slug][0].petit, c: v.cadrage }])) };
    const ch = (k, lab, attr, err, opt) => `<div class="ch"><label for="f-${k}">${lab}${opt ? ` <i>${F.facultatif}</i>` : ''}</label><input id="f-${k}" name="${k}" ${attr}${err ? ` aria-describedby="e-${k}"` : ''}>${err ? `<p class="err" id="e-${k}" hidden>${err}</p>` : ''}</div>`;
    return page({ id: 'panier', titre: p.titre, meta: p.meta, corps: `
<section class="ouv"><div class="w"><h1>${p.h1}</h1></div></section>
<section class="panier"><div class="w">
  <div class="pvide"><h2>${p.vide}</h2><p>${p.videTexte}</p><a class="btn or" href="vehicules.html">${t.cta.voir}</a></div>
  <div class="plein" hidden>
    <div><ul class="lignes"></ul><p class="tot"><span>${p.total}</span><b></b><small></small></p><a class="fleche" href="vehicules.html">${p.continuer}${fleche}</a></div>
    <form class="demande commande" novalidate data-email="${esc(site.email)}" data-wa="${esc(site.whatsapp)}">
      <h2 class="large">${p.formTitre}</h2>
      ${ch('nom', F.nom, 'autocomplete="name" required', F.erreurNom)}
      ${ch('tel', F.telephone, 'type="tel" inputmode="tel" autocomplete="tel" required', F.erreurTel)}
      ${ch('email', F.email, 'type="email" autocomplete="email"', F.erreurEmail, 1)}
      ${ch('ville', p.ville, 'autocomplete="address-level2"', '', 1)}
      <div class="ch large"><label for="f-souhait">${p.souhait}</label><select id="f-souhait" name="souhait">${p.souhaits.map((s) => `<option>${s}</option>`).join('')}</select></div>
      <div class="ch large"><label for="f-msg">${p.message} <i>${F.facultatif}</i></label><textarea id="f-msg" name="message" rows="3"></textarea></div>
      <div class="large actions">${site.whatsapp ? `<button class="btn or" name="canal" value="wa">${wa}${p.whatsapp}</button>` : ''}<button class="btn ${site.whatsapp ? 'ligne' : 'or'}" name="canal" value="email">${p.email}</button><p class="note">${p.note}</p></div>
      <div class="large retour" role="status" hidden><p>${p.ouvert}</p><p>${F.rien} <button type="button" class="lien copier">${F.copier}</button></p><p class="copie" hidden>${F.copie} <b>${esc(site.telephone || site.email)}</b>.</p></div>
    </form>
  </div>
  <script type="application/json" id="catalogue">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</div></section>
${etapes()}` }); };

  const p404 = () => page({ id: '404', titre: t.p404.titre, meta: t.p404.texte, corps: `<section class="ouv"><div class="w"><h1>${t.p404.h1}</h1><p>${t.p404.texte}</p><div class="actions"><a class="btn or" href="vehicules.html">${t.cta.voir}</a></div></div></section>` });

  return { accueil, liste, fiche, services, apropos, contact, panier, p404 };
}
