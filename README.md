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

[Poly Haven](https://polyhaven.com) pour les photos de matières, les objets scannés et les ciels, et [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library) pour les tirs enregistrés. Les deux sont en CC0.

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
| Viper | [Game Ready low poly character tactical](https://sketchfab.com/3d-models/game-ready-low-poly-character-tactical-342501b0c84843a3a418319c31ea26fa) | DanlyVostok |
| Fauve | [Game Ready Military Character](https://sketchfab.com/3d-models/game-ready-military-character-8cd04f8d8ca94f7fb911fef2d3802f13) | Pure Gamer Studios (JayB3e Grafixs) |
