/* SUPER CARS. Chaque bloc ne s'exécute que si la page contient l'élément concerné. */
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;

  const menu = () => {
    const b = $('.burger'), n = $('#nav');
    const ouvrir = (o) => { b.setAttribute('aria-expanded', o); n.classList.toggle('ouvert', o); document.body.style.overflow = o ? 'hidden' : ''; };
    b.onclick = () => ouvrir(b.getAttribute('aria-expanded') !== 'true');
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && n.classList.contains('ouvert')) { ouvrir(false); b.focus(); } });
    matchMedia('(min-width:861px)').addEventListener('change', () => ouvrir(false));
    n.addEventListener('click', (e) => e.target.closest('a') && ouvrir(false));
  };

  const apparitions = () => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach((e) => io.observe(e));
  };

  const filtres = (requete) => {
    const f = $('.filtres'); if (!f) return;
    const ul = $('#stock'), cartes = $$('.carte', ul), nb = $('#nb'), raz = $('[type=reset]', f), d = $('details', f);
    const large = matchMedia('(min-width:861px)'); const plier = () => { d.open = large.matches; }; plier(); large.addEventListener('change', plier);
    const modeles = $$('#q-modele option[data-marque]');
    const plat = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const textes = new Map(cartes.map((c) => [c, plat(c.dataset.texte)]));
    const appliquer = (ecrire = true) => {
      const marque = f.marque.value;
      modeles.forEach((o) => { o.hidden = o.disabled = !!marque && o.dataset.marque !== marque; });
      if (f.modele.selectedOptions[0]?.disabled) f.modele.value = '';
      const v = Object.fromEntries(new FormData(f)), mots = plat(v.q).split(/\s+/).filter(Boolean);
      const [min, max] = v.prix.split('-');
      const ok = (c) => { const x = c.dataset;
        return ['marque', 'modele', 'annee', 'carburant', 'etat'].every((k) => !v[k] || x[k] === v[k])
          && mots.every((m) => textes.get(c).includes(m))
          && (!v.prix || (v.prix === 'demande' ? !x.prix : x.prix && +x.prix >= +min && (!max || +x.prix <= +max))); };
      let n = 0; cartes.forEach((c) => { c.hidden = !ok(c); n += !c.hidden; });
      const sens = v.tri.startsWith('-') ? -1 : 1, cle = v.tri.replace('-', '');
      const tri = cle ? [...cartes].sort((a, b) => (!a.dataset[cle] - !b.dataset[cle]) || sens * (a.dataset[cle] - b.dataset[cle])) : cartes;
      ul.append(...tri);
      nb.textContent = `${n} ${n > 1 ? nb.dataset.plus : nb.dataset.un.replace('1 ', '')}`;
      $('.vide').hidden = n > 0;
      const p = new URLSearchParams(Object.entries(v).filter(([, x]) => x));
      raz.hidden = ![...p.keys()].some((k) => k !== 'tri');
      if (ecrire) try { history.replaceState(null, '', p.size ? `?${p}` : location.pathname); } catch {}
    };
    new URLSearchParams(requete).forEach((x, k) => { if (f.elements[k]) f.elements[k].value = x; });
    f.addEventListener('input', () => appliquer()); f.addEventListener('submit', (e) => e.preventDefault());
    f.addEventListener('reset', () => setTimeout(appliquer)); appliquer(false);
  };

  const galerie = () => {
    const g = $('.galerie'); if (!g) return;
    const rail = $('.rail', g), li = $$('li', rail), vg = $$('.vign button', g), cpt = $('.cpt b', g), dlg = $('.visio'), grand = $('img', dlg);
    let i = 0;
    const marquer = (k) => { if (k === i && cpt.textContent == k + 1) return; i = k; cpt.textContent = k + 1; vg.forEach((b, j) => j === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
      const l = vg[k].closest('ul'), b = vg[k].parentNode; l.scrollTo({ left: b.offsetLeft - l.offsetLeft - (l.clientWidth - b.clientWidth) / 2, behavior: calme ? 'auto' : 'smooth' }); };
    const aller = (k) => { k = (k + li.length) % li.length; rail.scrollTo({ left: k * rail.clientWidth, behavior: calme || Math.abs(k - i) > 2 ? 'instant' : 'smooth' }); marquer(k); };
    let ms; rail.addEventListener('scroll', () => { clearTimeout(ms); ms = setTimeout(() => marquer(Math.round(rail.scrollLeft / rail.clientWidth)), 90); }, { passive: true });
    $('.nav.p', g).onclick = () => aller(i - 1); $('.nav.s', g).onclick = () => aller(i + 1);
    vg.forEach((b, k) => { b.onclick = () => aller(k); });
    rail.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); aller(i + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); aller(i - 1); } });
    const voir = (k) => { k = (k + li.length) % li.length; const im = $('img', li[k]); grand.src = im.getAttribute('src'); grand.alt = im.alt; aller(k); };
    li.forEach((l, k) => { $('button', l).onclick = () => { voir(k); dlg.showModal(); }; });
    $('.fermer', dlg).onclick = () => dlg.close(); $('.nav.p', dlg).onclick = () => voir(i - 1); $('.nav.s', dlg).onclick = () => voir(i + 1);
    dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') voir(i + 1); if (e.key === 'ArrowLeft') voir(i - 1); });
    dlg.addEventListener('click', (e) => e.target === dlg && dlg.close());
    let x0; dlg.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true }); dlg.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) voir(i + (dx < 0 ? 1 : -1)); });
  };

  /* Contrôle, envoi par WhatsApp ou e-mail, et copie de secours : commun aux deux formulaires. */
  const envoi = (f, regles, texte, objet, garder) => {
    const verifier = (k) => { const c = f.elements[k], ok = regles[k](c.value); c.setAttribute('aria-invalid', !ok); $(`#${c.getAttribute('aria-describedby')}`).hidden = ok; return ok; };
    Object.keys(regles).forEach((k) => f.elements[k].addEventListener('input', () => f.elements[k].getAttribute('aria-invalid') === 'true' && verifier(k)));
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const faux = Object.keys(regles).filter((k) => !verifier(k)); if (faux.length) return f.elements[faux[0]].focus();
      const t = texte(); garder?.();
      if (e.submitter?.value === 'email' || !f.dataset.wa) location.href = `mailto:${f.dataset.email}?subject=${encodeURIComponent(objet())}&body=${encodeURIComponent(t.replace(/\n/g, '\r\n'))}`;
      else { const a = document.createElement('a'); a.href = `https://wa.me/${f.dataset.wa}?text=${encodeURIComponent(t)}`; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); }
      $('.retour', f).hidden = false; $('.copie', f).hidden = true;
    });
    $('.copier', f).onclick = async () => {
      try { await navigator.clipboard.writeText(texte()); } catch { const a = document.createElement('textarea'); a.value = texte(); document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
      $('.copie', f).hidden = false;
    };
  };
  const coordonnees = { nom: (v) => v.trim().length > 1, tel: (v) => (v.match(/\d/g) ?? []).length >= 8, email: (v) => !v.trim() || /^\S+@\S+\.\S+$/.test(v.trim()) };
  const rempli = (f, l, cles) => cles.filter((k) => f.elements[k].value.trim()).map((k) => `${l[k]} : ${f.elements[k].value.trim()}`);

  const formulaire = (requete) => {
    const f = $('.demande:not(.commande)'); if (!f) return;
    const veh = new URLSearchParams(requete).get('vehicule'), l = JSON.parse(f.dataset.l), choix = () => f.vehicule.selectedOptions[0].text;
    if (veh && [...f.vehicule.options].some((o) => o.value === veh)) f.vehicule.value = veh;
    envoi(f, { ...coordonnees, message: (v) => v.trim().length > 1 },
      () => [...rempli(f, l, ['nom', 'tel', 'email']), `${l.vehicule} : ${choix()}`, '', f.message.value.trim()].join('\n'),
      () => `${f.dataset.objet} : ${choix()}`);
  };

  /* Panier : seuls les identifiants sont gardés dans le navigateur ; les prix viennent toujours du site. */
  let memoire = [];
  const lirePanier = () => { try { const p = JSON.parse(localStorage.getItem('sc-panier')); return Array.isArray(p) ? p : memoire; } catch { return memoire; } };
  const ecrirePanier = (p) => { memoire = p; try { localStorage.setItem('sc-panier', JSON.stringify(p)); } catch {} etatPanier(); };
  const etatPanier = () => {
    const p = lirePanier(), b = $('.sac b'); b.textContent = p.length; b.hidden = !p.length;
    $$('[data-panier]').forEach((x) => x.setAttribute('aria-pressed', p.includes(x.dataset.panier)));
  };
  let minuteur;
  addEventListener('click', (e) => {
    const b = e.target.closest('[data-panier]'); if (!b) return;
    const s = b.dataset.panier, p = lirePanier(), la = p.includes(s), avis = $('.avis');
    ecrirePanier(la ? p.filter((x) => x !== s) : [...p, s]);
    clearTimeout(minuteur); avis.classList.toggle('vu', !la); if (la) return;
    const d = document.createElement('span'), a = document.createElement('a'); d.textContent = `${b.dataset.nom} ${avis.dataset.ok}`; a.href = 'panier.html'; a.textContent = avis.dataset.voir;
    avis.replaceChildren(d, a); minuteur = setTimeout(() => avis.classList.remove('vu'), 5000);
  });
  addEventListener('storage', (e) => { if (e.key === 'sc-panier') { etatPanier(); dessiner?.(); } });
  let dessiner;
  const panier = () => {
    etatPanier(); $('.avis').classList.remove('vu'); dessiner = null;
    const z = $('.panier'); if (!z) return;
    const c = JSON.parse($('#catalogue').textContent), f = $('.commande'), fcfa = (x) => c.prix.replace('{}', String(x).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f'));
    const el = (n, cls, txt) => { const x = document.createElement(n); if (cls) x.className = cls; if (txt) x.textContent = txt; return x; };
    const choisis = () => lirePanier().filter((s) => c.v[s]);
    const somme = (l) => { const p = l.map((s) => c.v[s].p), k = p.filter((x) => x == null).length; return { total: k < l.length ? fcfa(p.reduce((a, x) => a + (x ?? 0), 0)) : c.demande, reste: k && k < l.length ? (k > 1 ? c.plus.replace('{}', k) : c.un) : '' }; };
    dessiner = () => {
      const l = choisis(); $('.pvide', z).hidden = l.length > 0; $('.plein', z).hidden = !l.length;
      $('.lignes', z).replaceChildren(...l.map((s) => { const v = c.v[s], li = el('li'), im = el('img'), d = el('div'), a = el('a', '', v.n), r = el('button', 'lien', c.retirer);
        im.src = v.img; im.alt = ''; im.width = 150; im.height = 100; if (v.c) im.style.objectPosition = v.c; a.href = `${s}.html`;
        r.type = 'button'; r.setAttribute('aria-label', `${c.retirer} : ${v.n}`); r.onclick = () => { ecrirePanier(lirePanier().filter((x) => x !== s)); dessiner(); ($('.lignes a', z) ?? $('.pvide a', z)).focus(); };
        const h = el('h2'); h.append(a); d.append(h, el('p', '', v.i), el('p', v.p == null ? 'prix sd' : 'prix', v.p == null ? c.demande : fcfa(v.p)), r); li.append(im, d); return li; }));
      const t = somme(l); $('.tot b', z).textContent = t.total; $('.tot small', z).textContent = t.reste;
    };
    let gardee; const ref = `SC-${Date.now().toString(36).slice(-5).toUpperCase()}`;
    envoi(f, coordonnees, () => { const l = choisis(), t = somme(l);
      return [`${c.ref} ${ref}`, '', ...l.map((s, i) => `${i + 1}. ${c.v[s].n} : ${c.v[s].p == null ? c.demande : fcfa(c.v[s].p)}`), `${c.total} : ${t.total}${t.reste && ` ${t.reste}`}`, '', ...rempli(f, c.l, ['nom', 'tel', 'email', 'ville', 'souhait', 'message'])].join('\n'); },
      () => `${c.ref} ${ref}`,
      () => { /* copie pour l'espace de gestion, sans jamais gêner l'envoi */
        const corps = JSON.stringify({ ref, vehicules: choisis(), ...Object.fromEntries(['nom', 'tel', 'email', 'ville', 'souhait', 'message'].map((k) => [k, f.elements[k].value])) });
        if (corps !== gardee) { gardee = corps; fetch('/api/commande', { method: 'POST', body: corps, keepalive: true, headers: { 'content-type': 'application/json' } }).catch(() => {}); } });
    dessiner();
  };

  const carte = () => { const z = $('.cartezone'); if (!z) return;
    $('button', z).onclick = () => { const i = document.createElement('iframe'); i.src = z.dataset.src; i.title = z.dataset.nom; i.referrerPolicy = 'no-referrer-when-downgrade'; z.replaceChildren(i); }; };

  const page = (requete = location.search) => { apparitions(); filtres(requete); galerie(); formulaire(requete); panier(); carte(); };
  menu(); page();
  window.superCars = { page };
}
