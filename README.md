# Cook Together!

Site de présentation du jeu Roblox de **Serena & Seven**. Découvre le teaser, les étapes du service et les six univers prévus.

## Ouvrir le site en local

Après avoir extrait le ZIP ou cloné le dépôt, ouvre un terminal dans le dossier qui contient `index.html`. Lance cette commande avec Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Sous Windows, tu peux remplacer `python3` par `py`. Ouvre ensuite [le site local](http://127.0.0.1:8000/) dans ton navigateur. Pour arrêter le serveur, utilise `Ctrl+C`.

## Modifier le site

- `index.html` contient les textes, les sections et les liens.
- `styles.css` définit le design et la mise en page sur mobile et ordinateur.
- `main.js` gère le menu, le carrousel, les postes du restaurant et le lecteur vidéo.
- `assets/` contient les images, le teaser, ses sous-titres et la police Inter avec sa licence.

Le site est statique. Pour le publier, conserve cette arborescence à la racine de l’hébergement.
