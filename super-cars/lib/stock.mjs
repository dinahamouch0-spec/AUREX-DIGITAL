/* Le stock réel : les fiches du code, complétées par ce qui est enregistré depuis l'espace de gestion.
 * Une fiche modifiée dans l'espace de gestion l'emporte sur celle du code. */
import { getStore } from '@netlify/blobs';
import { vehicules as base } from '../data/vehicules.mjs';
import { photos as photosBase } from '../genere/photos.mjs';

export const magasin = (nom) => getStore({ name: nom, consistency: 'strong' });
const CLE = 'fiches';

export function fusionner(fiches = {}) {
  const connus = new Set(base.map((v) => v.slug));
  const tous = [...base.map((v) => ({ ...v, ...fiches[v.slug] })), ...Object.values(fiches).filter((v) => !connus.has(v.slug)).map((v) => ({ ...v, ajout: true }))];
  return tous.map((v) => ({ ...v, equipements: v.equipements ?? [], photos: v.photos ?? photosBase[v.slug] ?? [] }));
}
export const lireStock = async () => fusionner(await magasin('stock').get(CLE, { type: 'json' }) ?? {});

/** Modifie les fiches enregistrées, sans jamais écraser une modification faite au même moment. */
export async function modifierStock(changer) {
  const m = magasin('stock');
  for (let i = 0; i < 6; i++) {
    const lu = await m.getWithMetadata(CLE, { type: 'json' });
    const fiches = lu?.data ?? {}, retour = await changer(fiches, fusionner(fiches));
    const { modified } = await m.setJSON(CLE, fiches, lu?.etag ? { onlyIfMatch: lu.etag } : { onlyIfNew: true });
    if (modified) return retour;
    await new Promise((r) => setTimeout(r, 40 * (i + 1)));
  }
  throw new Error('Enregistrement impossible pour le moment. Réessayez.');
}
