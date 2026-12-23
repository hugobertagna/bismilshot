// Maps du jeu. Pour en ajouter une : un dossier dans assets/maps avec map.json, map.glb, lumiere.webp, reflets.hdr et ses vues, puis une ligne ici.
// max : joueurs par équipe. vues : images montrées au vote. zones : lieux des modes à objectif, [x, y, z], du camp A vers le camp B.
export const CARTES = {
  onde_noire: { nom: 'Onde Noire', texte: 'Boîte de nuit, cour et entrepôt. 68 × 27 m sur deux niveaux.', max: 3, vues: ['apercu', 'vue3', 'vue2', 'vue4'],
    zones: { hall: ['Hall', -15.5, 0, 6.5], piste: ['Piste', 0, 0, .5], salon: ['Salon', 15.5, 0, 5.5], couloir: ['Coulisses', 0, 0, -13.5] }, secteurs: ['hall', 'piste', 'salon'], chaude: ['piste', 'salon', 'hall', 'couloir'], sites: [['Salon', 15.5, 0, 5.5], ['Coulisses', 9, 0, -13.5]] },
  sainte_brume: { soleil: true, nom: 'Sainte-Brume', texte: 'Bourg portuaire en fin de journée. 88 × 60 m, huit bâtiments où entrer.', max: 5, vues: ['apercu', 'vue2', 'vue3', 'vue4'],
    zones: { cafe: ['Café', -11.5, .12, 9.5], carrefour: ['Carrefour', 0, 0, 4.2], librairie: ['Librairie', 11.5, .12, -9.5], fontaine_s: ['Fontaine sud', 14.5, 0, 11.6], fontaine_n: ['Fontaine nord', -14.5, 0, -11.6] }, secteurs: ['cafe', 'carrefour', 'librairie'], chaude: ['carrefour', 'fontaine_s', 'fontaine_n', 'cafe', 'librairie'], sites: [['Librairie', 11.5, .12, -9.5], ['Fontaine sud', 14.5, 0, 11.6]] },
  aeroport: { soleil: true, nom: 'Hautes-Dunes', texte: 'Aéroport, piste et avion ouverts. 200 × 132 m, aérogare sur deux niveaux.', max: 5, vues: ['apercu', 'vue2', 'vue3', 'vue4'],
    zones: { bagages: ['Bagages', -45, 0, 45], piste: ['Sous l’avion', 0, 0, -12], hall: ['Hall', 0, 0, 38], cabine: ['Cabine', 0, 3.7, -8], galerie: ['Galerie', 45, 0, 40] }, secteurs: ['bagages', 'hall', 'galerie'], chaude: ['hall', 'piste', 'cabine', 'bagages', 'galerie'], sites: [['Galerie', 45, 0, 40], ['Sous l’avion', 14, 0, -12]] },
};
// stand de tir : une map à part, jamais proposée au vote ni en match privé
Object.defineProperty(CARTES, 'stand', { enumerable: false, value: { soleil: true, nom: 'Stand de tir', texte: 'Six couloirs jusqu’à 40 m, cibles mobiles et parcours chronométré.', max: 1, vues: ['apercu'], zones: {}, secteurs: [], chaude: [] } });
// Quai 13 : la map du mode zombie, réservée à ce mode
Object.defineProperty(CARTES, 'quai_13', { enumerable: false, value: { soleil: true, zombie: true, nom: 'Quai 13', texte: 'Chantier naval abandonné de Sainte-Brume, la nuit. 120 × 80 m.', max: 5, vues: ['apercu', 'vue2', 'vue3', 'vue4'], zones: {}, secteurs: [], chaude: [] } });
// chaque map existe en deux versions, choisies par leur nom : « Sainte-Brume jour » et « Sainte-Brume nuit »
export const nomMap = (id, nuit) => (id === 'quai_13' || id === 'stand' ? CARTES[id].nom : `${CARTES[id].nom} ${nuit ? 'nuit' : 'jour'}`);
export const vueMap = (id, nuit, i = 0) => (nuit && id !== 'quai_13' ? ['nuit', 'nuit2'][i % 2] : CARTES[id].vues[i % CARTES[id].vues.length]);
export const VERSIONS = Object.keys(CARTES).flatMap(k => [k, k + ':nuit']);
export const dossier = id => `./assets/maps/${CARTES[id].dossier || id}/`;
