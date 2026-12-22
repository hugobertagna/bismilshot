// Maps du jeu. Pour en ajouter une : un dossier dans assets/maps avec map.json, map.glb, lumiere.webp, reflets.hdr et ses vues, puis une ligne ici.
// max : joueurs par équipe. vues : images montrées au vote. zones : lieux des modes à objectif, [x, y, z], du camp A vers le camp B.
export const CARTES = {
  onde_noire: { nom: 'Onde Noire', texte: 'Boîte de nuit, cour et entrepôt. 68 × 27 m sur deux niveaux.', max: 3, vues: ['apercu', 'vue3', 'vue2', 'vue4'],
    zones: { hall: ['Hall', -15.5, 0, 6.5], piste: ['Piste', 0, 0, .5], salon: ['Salon', 15.5, 0, 5.5], couloir: ['Coulisses', 0, 0, -13.5] }, secteurs: ['hall', 'piste', 'salon'], chaude: ['piste', 'salon', 'hall', 'couloir'] },
};
export const dossier = id => `./assets/maps/${CARTES[id].dossier || id}/`;
