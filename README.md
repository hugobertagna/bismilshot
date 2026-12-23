# BismilShot

FPS dans le navigateur, seul contre des bots ou en ligne avec des amis.

**Jouer : https://hugobertagna.github.io/bismilshot/**

- 3 maps : Onde Noire (boîte de nuit, jusqu'au 3v3), Sainte-Brume (ville) et Hautes-Dunes (aéroport avec avion), jusqu'au 5v5
- Un stand de tir pour essayer ses classes
- 7 modes, dont R&D (une bombe à poser ou à désamorcer, une seule vie par manche, changement de camp), killcam et option hardcore
- Séries d'éliminations : drone à 3, missile guidé à 5, bombe à 25
- 7 armes et un couteau, un établi pour monter les pièces de son arme, 10 classes à créer, des skins à débloquer par missions
- Vitres cassables, 53 cartes de visite et des emblèmes à débloquer
- S'installe comme une app depuis Chrome ou Edge (Réglages > Installer le jeu)
- Jeu en ligne de pair à pair, sans bots : recherche de partie ou code à 6 caractères, jusqu'à 10 joueurs
- Chat vocal entre alliés, à activer dans les réglages
- Niveaux 1 à 50, 3 prestiges et statistiques
- Sans compte, on joue avec les classes de base et rien n'est gardé

## Commandes

ZQSD pour bouger, Espace pour sauter, Maj pour sprinter, C pour glisser, clic gauche pour tirer, clic droit pour viser, R pour recharger, 3 pour sortir le couteau, F pour un coup rapide, V pour parler, M pour agrandir la carte, E pour poser ou désamorcer la bombe. Maj retient ton souffle dans la lunette, Espace passe la killcam. Saute contre un muret pour le grimper. Tout se change dans les réglages.

## Lancer en local

Avec [Node.js](https://nodejs.org), double-clique sur `jouer.bat` ou lance `node jeu/serveur.mjs --ouvrir`.

## Bibliothèques

[three.js](https://threejs.org) (MIT), [Draco](https://github.com/google/draco) (Apache 2.0) et [PeerJS](https://peerjs.com) (MIT).

## Textures, ciels et sons

[Poly Haven](https://polyhaven.com) pour les photos de matières, les objets scannés et les ciels, et [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library) pour les tirs enregistrés. Les cris des contaminés viennent de Joseph Sardin, [LaSonothèque](https://lasonotheque.org) (domaine public). Les deux sont en CC0.

## Modèles 3D

Ces modèles sont sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Ils ont été modifiés pour le jeu : taille, pose, squelette, textures et nombre de facettes.

| Dans le jeu | Modèle | Auteur |
|---|---|---|
| Carabine M4 | [fps animated carbine](https://sketchfab.com/3d-models/fps-animated-carbine-62977bb4c53047a185b9f3a0cdf56b87) | DJMaesen |
| AK-74 | [fps AK animated](https://sketchfab.com/3d-models/fps-ak-animated-b0b1bae40337449189483f6187cf7af7) | DJMaesen |
| Foudre L-12 | [sniper animated](https://sketchfab.com/3d-models/sniper-animated-b48999a250b2433da59f705c371a49b2) | DJMaesen |
| Tonnerre S-8 | [shotgun animated](https://sketchfab.com/3d-models/shotgun-animated-c3d3cf425869463a84d650c15e3af0d2) | DJMaesen |
| Éclipse P-4 | [fps pistol animated](https://sketchfab.com/3d-models/fps-pistol-animated-a8cdd6c2e936484aaf67e1786c8320d9) | DJMaesen |
| Couteau | [knife animated](https://sketchfab.com/3d-models/knife-animated-f3140db917cc43389c14b5b2536c1dc8) | DJMaesen |
| Bastion | [S.W.A.T. Operator](https://sketchfab.com/3d-models/swat-operator-9e82fabf26194896b5ad4a364d864eab) | SpatialNeglect (Mateusz Woliński), avec des éléments de ErhanMatur, Bzovius, SrGeneroso, shedmon, Albin et Mayess |
| Viper | [Game Ready low poly character tactical](https://sketchfab.com/3d-models/game-ready-low-poly-character-tactical-342501b0c84843a3a418319c31ea26fa) | DanlyVostok ; visage et bonnet d'après le modèle de Fauve, par Pure Gamer Studios (JayB3e Grafixs), modifiés |
| Fauve | [Game Ready Military Character](https://sketchfab.com/3d-models/game-ready-military-character-8cd04f8d8ca94f7fb911fef2d3802f13) | Pure Gamer Studios (JayB3e Grafixs) |
| Immeuble de la Banque du Port | [Bordeaux Flat 1 corner [France]](https://sketchfab.com/3d-models/bordeaux-flat-1-corner-france-cde0ef76b4ab482bad79d29fe5fb7a88) | Lost Gecko |
| Maison de schiste | [Fumay House 1 [France]](https://sketchfab.com/3d-models/fumay-house-1-france-b75d4fbbee614c4898ee5214b9fd04aa) | Lost Gecko |
| Immeuble en pierre bleue | [Mons Shop 2 [Belgium]](https://sketchfab.com/3d-models/mons-shop-2-belgium-7397096856d3452fa15ae074f460ad36) | Lost Gecko |
| Maison à croisées | [Nivelles House 1 [Belgium]](https://sketchfab.com/3d-models/nivelles-house-1-belgium-592cc5891ef34ab98abdeaa8b9b1fba8) | Lost Gecko |
| Maison de brique | [Nivelles House 2 [Belgium]](https://sketchfab.com/3d-models/nivelles-house-2-belgium-65523e6f1e3c46d9930aa727a457cf0f) | Lost Gecko |
| Maison aux lucarnes | [Nivelles House 9 [Belgium]](https://sketchfab.com/3d-models/nivelles-house-9-belgium-9a6bbcb6da704592b368e29b87cac11d) | Lost Gecko |
| Berline | [Kiri '86 - Low poly model](https://sketchfab.com/3d-models/kiri-86-low-poly-model-5c17c582ef9549798f694b660feea42a) | Daniel Zhabotinsky |
| Citadine | [Milano '95 - Low poly model](https://sketchfab.com/3d-models/milano-95-low-poly-model-122a22d210234596ad23623588d0d166) | Daniel Zhabotinsky |
| Break | [Fairheaven SW '84 - Low poly model](https://sketchfab.com/3d-models/fairheaven-sw-84-low-poly-model-aa0becb6e854422596cac6b21bf79787) | Daniel Zhabotinsky |
| Camion blanc | [LCT 3000 '95 - Low poly model](https://sketchfab.com/3d-models/lct-3000-95-low-poly-model-663a0953c038434a918cb85725c88ffa) | Daniel Zhabotinsky |
| Arbres | [Realistic Trees Collection](https://sketchfab.com/3d-models/realistic-trees-collection-fe67c886eebf4bcb988d7c45e69995ad) | Jungle Jim |
