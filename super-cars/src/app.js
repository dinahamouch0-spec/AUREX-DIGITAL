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

  const formulaire = (requete) => {
    const f = $('.demande'); if (!f) return;
    const veh = new URLSearchParams(requete).get('vehicule');
    if (veh && [...f.vehicule.options].some((o) => o.value === veh)) f.vehicule.value = veh;
    const regles = { nom: (v) => v.trim().length > 1, tel: (v) => (v.match(/\d/g) ?? []).length >= 8, email: (v) => !v.trim() || /^\S+@\S+\.\S+$/.test(v.trim()), message: (v) => v.trim().length > 1 };
    const verifier = (k) => { const c = f.elements[k], ok = regles[k](c.value); c.setAttribute('aria-invalid', !ok); $(`#${c.getAttribute('aria-describedby')}`).hidden = ok; return ok; };
    Object.keys(regles).forEach((k) => f.elements[k].addEventListener('input', () => f.elements[k].getAttribute('aria-invalid') === 'true' && verifier(k)));
    const texte = () => { const l = JSON.parse(f.dataset.l), o = f.vehicule.selectedOptions[0];
      return [`${l.nom} : ${f.nom.value.trim()}`, `${l.tel} : ${f.tel.value.trim()}`, f.email.value.trim() && `${l.email} : ${f.email.value.trim()}`, `${l.vehicule} : ${o.text}`, '', f.message.value.trim()].filter((x) => x !== false && (x !== '' || true)).join('\n').replace(/\n\n\n/, '\n\n'); };
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const faux = Object.keys(regles).filter((k) => !verifier(k)); if (faux.length) return f.elements[faux[0]].focus();
      const t = texte(), o = f.vehicule.selectedOptions[0];
      if (e.submitter?.value === 'wa') open(`https://wa.me/${f.dataset.wa}?text=${encodeURIComponent(t)}`, '_blank', 'noopener');
      else location.href = `mailto:${f.dataset.email}?subject=${encodeURIComponent(`${f.dataset.objet} : ${o.text}`)}&body=${encodeURIComponent(t.replace(/\n/g, '\r\n'))}`;
      $('.retour', f).hidden = false; $('.copie', f).hidden = true;
    });
    $('.copier', f).onclick = async () => {
      try { await navigator.clipboard.writeText(texte()); } catch { const a = document.createElement('textarea'); a.value = texte(); document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
      $('.copie', f).hidden = false;
    };
  };

  const carte = () => { const z = $('.cartezone'); if (!z) return;
    $('button', z).onclick = () => { const i = document.createElement('iframe'); i.src = z.dataset.src; i.title = z.dataset.nom; i.referrerPolicy = 'no-referrer-when-downgrade'; z.replaceChildren(i); }; };

  const page = (requete = location.search) => { apparitions(); filtres(requete); galerie(); formulaire(requete); carte(); };
  menu(); page();
  window.superCars = { page };
}
