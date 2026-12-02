// Choix de formule par le prospect, depuis l'e-mail reçu après sa demande de devis mariage.
// Le lien ouvre une page de confirmation : le choix n'est enregistré qu'après le clic sur « Confirmer »
// (les messageries qui ouvrent les liens pour les vérifier ne peuvent donc pas choisir à la place du client).
import { esc, J } from './util.js';
import { signerJeton, lireJeton } from './auth.js';
import { envoyerEmail } from './emails.js';
import { FORMULES_MARIAGE } from './formules.js';

const LIBELLE = 'Formule choisie';

// Un jeton par demande ; la formule est donnée dans l'adresse (?f=…), depuis l'e-mail comme depuis la page des formules
export async function jetonDemande(env, demandeId) {
  return signerJeton(env, { d: demandeId, x: Date.now() + 400 * J });
}
export const lienChoix = (env, jeton, formuleId) => `https://${env.DOMAINE}/choisir/${jeton}?f=${formuleId}`;
export const lienFormules = (env, jeton) => `https://${env.DOMAINE}/formules${jeton ? '?c=' + jeton : ''}`;

function page(titre, contenu, status = 200) {
  const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(titre)}</title>
<link rel="stylesheet" href="/assets/polices.css"><link rel="stylesheet" href="/assets/simple.css">
<style>body{background:#F4EFE9}.carte{background:#FBF8F4;border:1px solid #E2D8CB;border-radius:18px;padding:18px;display:flex;gap:16px;text-align:left;align-items:center;width:100%;box-sizing:border-box}
.carte img{width:84px;height:105px;object-fit:cover;border-radius:10px;flex:none}.carte b{display:block;font-family:"Bricolage Grotesque",system-ui,sans-serif;font-size:22px;color:#2A2016}
.carte small{display:block;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#6B5C48;margin-top:2px}.carte span{display:block;font-family:"Bricolage Grotesque",system-ui,sans-serif;font-weight:700;font-size:19px;color:#2A2016;margin-top:6px}
button{font:600 16px "Hanken Grotesk",system-ui,sans-serif;background:#2A2016;color:#F4EFE9;border:0;border-radius:999px;padding:15px 26px;cursor:pointer;width:100%}button:focus-visible{outline:3px solid #95B3A4;outline-offset:3px}
a.lien{color:#5E7F70;font-weight:600;text-decoration:none}form{width:100%}</style>
<main><img src="/assets/logo.svg" alt="" width="64"><h1>${esc(titre)}</h1>${contenu}</main></html>`;
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

const carte = (f) => `<div class="carte"><img src="/assets/email/formule-${esc(f.id)}.jpg" alt=""><div><b>${esc(f.nom)}</b><small>${esc(f.moment)}</small><span>${esc(f.prix)}</span></div></div>`;

// GET et POST /choisir/<jeton>
export async function routerChoix(env, req, jeton, formule = null) {
  const j = await lireJeton(env, jeton).catch(() => null);
  const f = j && FORMULES_MARIAGE.find((x) => x.id === (j.f || formule));
  const d = j && (await env.DB.prepare('SELECT * FROM demandes WHERE id=?').bind(j.d).first());
  if (!f || !d) return page('Lien expiré', '<p>Ce lien n’est plus valable. Répondez simplement à mon e-mail pour me dire quelle formule vous intéresse.</p>', 404);
  const voir = `<p><a class="lien" href="${esc(lienFormules(env, jeton))}#${esc(f.id)}">Revoir la formule en photos</a></p>`;

  if (req.method !== 'POST') {
    return page('Votre formule', `<p>Vous avez sélectionné cette formule pour votre mariage. Confirmez votre choix pour que je prépare votre devis sur cette base.</p>${carte(f)}
<form method="post"><button type="submit">Confirmer la formule ${esc(f.nom)}</button></form>${voir}`);
  }

  const champs = JSON.parse(d.champs || '[]').filter((c) => c.label !== LIBELLE);
  const avant = JSON.parse(d.champs || '[]').find((c) => c.label === LIBELLE);
  const valeur = `${f.nom} (${f.prix})`;
  champs.unshift({ label: LIBELLE, valeur });
  await env.DB.prepare('UPDATE demandes SET champs=?, maj=? WHERE id=?').bind(JSON.stringify(champs), Date.now(), d.id).run();

  // Mélissa est prévenue à chaque nouveau choix (pas si le client reconfirme la même formule)
  if (!avant || avant.valeur !== valeur) {
    const qui = d.conjoint && !String(d.nom || '').includes(d.conjoint) ? `${d.nom} & ${d.conjoint}` : (d.nom || d.email);
    await envoyerEmail(env, {
      a: env.ADMIN_EMAIL,
      objet: `${qui} : formule ${f.nom}`,
      texte: `${qui}${d.date_txt ? ` (mariage le ${d.date_txt})` : ''} ${avant ? `a changé de formule : ${avant.valeur} → ${valeur}` : `a choisi la formule ${valeur}`}.\n\nLe choix est indiqué dans la fiche de la demande.`,
      bouton: { texte: 'Ouvrir mes demandes', url: `https://${env.DOMAINE}/admin/#demandes` },
    }).catch((e) => console.log('Notification de choix non envoyée', e));
  }

  return page('C’est noté !', `${carte(f)}<p>Merci ! Je prépare votre devis pour la formule ${esc(f.nom)} et je reviens vers vous très vite.</p>
<p>Vous changez d’avis ? Cliquez simplement sur une autre formule dans mon e-mail.</p>`);
}
