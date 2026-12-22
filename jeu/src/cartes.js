// Maps du jeu. Pour en ajouter une : un dossier dans assets/maps avec map.json, map.glb, lumiere.webp, reflets.hdr et ses vues, puis une ligne ici.
// max : joueurs par équipe. vues : images montrées au vote. zones : lieux des modes à objectif, [x, y, z], du camp A vers le camp B.
export const CARTES = {
  onde_noire: { nom: 'Onde Noire', texte: 'Boîte de nuit, cour et entrepôt. 68 × 27 m sur deux niveaux.', max: 3, vues: ['apercu', 'vue3', 'vue2', 'vue4'],
    zones: { hall: ['Hall', -15.5, 0, 6.5], piste: ['Piste', 0, 0, .5], salon: ['Salon', 15.5, 0, 5.5], couloir: ['Coulisses', 0, 0, -13.5] }, secteurs: ['hall', 'piste', 'salon'], chaude: ['piste', 'salon', 'hall', 'couloir'] },
  sainte_brume: { nom: 'Sainte-Brume', texte: 'Bourg portuaire en fin de journée. 88 × 60 m, huit bâtiments où entrer.', max: 5, vues: ['apercu', 'vue2', 'vue3', 'vue4'],
    zones: { cafe: ['Café', -11.5, .12, 9.5], carrefour: ['Carrefour', 0, 0, 4.2], librairie: ['Librairie', 11.5, .12, -9.5], fontaine_s: ['Fontaine sud', 14.5, 0, 11.6], fontaine_n: ['Fontaine nord', -14.5, 0, -11.6] }, secteurs: ['cafe', 'carrefour', 'librairie'], chaude: ['carrefour', 'fontaine_s', 'fontaine_n', 'cafe', 'librairie'] },
};
export const dossier = id => `./assets/maps/${CARTES[id].dossier || id}/`;
