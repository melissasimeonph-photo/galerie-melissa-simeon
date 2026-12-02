// Formules mariage envoyées automatiquement au prospect dès qu'il remplit le formulaire de devis.
// Pour changer un prix ou une ligne, il suffit de modifier ce fichier.
// « id » ouvre la bonne formule sur la page en photos ; la vignette est public/assets/email/formule-<id>.jpg
export const FORMULES_MARIAGE = [
  {
    id: 'civile', nom: 'Civile', moment: 'Mairie', prix: 'dès 500 €',
    lignes: ['2 à 3 h de présence', 'Cérémonie civile, sortie et photos de groupe', 'Séance couple de 20 à 30 min'],
  },
  {
    id: 'essentielle', nom: 'Essentielle', moment: 'Cérémonie', prix: 'dès 1 000 €',
    lignes: ['4 h de présence', 'Cérémonie, photos de groupe et vin d’honneur', 'Séance couple de 20 à 30 min'],
  },
  {
    id: 'serenite', nom: 'Sérénité', moment: 'Journée', prix: '1 900 €',
    lignes: ['8 h de présence', 'Des préparatifs à l’ouverture du bal', 'Séance couple de 30 à 45 min'],
  },
  {
    id: 'prestige', nom: 'Prestige', moment: 'Journée complète', prix: '2 300 €',
    lignes: ['11 h de présence', 'Des préparatifs des deux mariés à la soirée', 'Séance couple d’1 h et album photo inclus'],
  },
];

export const NOTE_FORMULES = 'Tarifs TTC. Toutes les formules incluent la galerie complète retouchée, en galerie privée HD, et les déplacements partout en Martinique. Chaque formule s’ajuste à votre journée : heure supplémentaire, album photo, after movie avec mon vidéaste partenaire…';

// Formule déjà choisie dans le questionnaire : réponse « Formule choisie » = « Sérénité (1 900 €) »
export function formuleDepuisChamps(champs) {
  const c = (champs || []).find((x) => /^formule choisie$/i.test(String(x.label || '').trim()));
  if (!c) return null;
  const v = String(c.valeur || '').trim().toLowerCase();
  return FORMULES_MARIAGE.find((f) => v === f.nom.toLowerCase() || v.startsWith(f.nom.toLowerCase() + ' ')) || null;
}

// E-mail de remerciement + formules, pour une demande de devis mariage
// Si le couple a déjà choisi sa formule dans le questionnaire, l'e-mail confirme ce choix
// (formule choisie en premier, marquée « Votre choix ») et propose les autres pour changer d'avis.
export function texteFormules(env, d, choix = {}, pageFormules = null, choisie = null) {
  const prenoms = [d.prenom || '', d.conjoint || ''].map((s) => String(s).trim()).filter(Boolean).join(' et ');
  const quand = d.dateTxt ? ` pour votre mariage du ${d.dateTxt}` : ' pour votre mariage';
  const bonjour = `Bonjour${prenoms ? ' ' + prenoms : ''},`;
  const texte = choisie
    ? `${bonjour}\n\nMerci pour votre demande de devis${quand}. Vous avez choisi la formule ${choisie.nom} : je prépare votre devis sur cette base et je reviens vers vous très vite.\n\nVous pourrez toujours en changer : voici le détail de votre formule et mes autres formules, il suffit de choisir celle qui vous correspond le mieux.\n\nÀ très vite,\nMélissa`
    : `${bonjour}\n\nMerci pour votre demande de devis${quand}. Je la lis avec attention et avant de revenir vers vous, voici mes formules mariage. Choisissez celle qui vous correspond : je préparerai votre devis sur cette base. Vous pourrez toujours en changer.\n\nÀ très vite,\nMélissa`;
  const liste = choisie ? [choisie, ...FORMULES_MARIAGE.filter((f) => f.id !== choisie.id)] : FORMULES_MARIAGE;
  return {
    objet: 'Merci pour votre demande',
    texte,
    formules: liste.map((f) => (choisie && f.id === choisie.id ? { ...f, choisie: true, choix: null } : { ...f, choix: choix[f.id] || null })),
    lien: pageFormules,
    bouton: pageFormules ? { texte: 'Voir toutes les formules en photos', url: pageFormules } : null,
  };
}
