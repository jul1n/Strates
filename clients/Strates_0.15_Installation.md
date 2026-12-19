# Strates 0.15.0 · Mise à niveau depuis 0.14

## Pour l’agent VPS

1. Vérifier la présence de Strates 0.14 et sauvegarder le répertoire veille/ hors de la racine publique. L’extension PHP jointe est partielle et identique à la 0.14. Ne pas la remplacer. Aucun changement de base de données ou de conteneur.
2. Préparer veille/ avec le config.js du VPS et les éventuelles adaptations locales. Exécuter python3 version.py 0.15.0 dans le dossier décompressé après personnalisation. Ne publier que le contenu de veille/ et terminer par sw.js. Éviter la mise en cache prolongée de sw.js.
3. Relancer en ligne, puis accepter le rechargement proposé après avoir enregistré les notes et terminé l’écoute. Vérifier la version dans le menu. Si nécessaire, fermer les onglets et la PWA puis rouvrir en ligne. Conserver le stockage du navigateur.
4. Sur téléphone, tester la voix réelle, la sélection de langue, les pochettes, les commandes, la file et le mode avion. Pour revenir en arrière, restaurer le dossier sauvegardé y compris sw.js et relancer après fermeture de toutes les fenêtres.

## Utilisation

- Sous le bandeau, le bouton au casque indique le nombre d’articles. Il est également accessible dans le volet latéral. La file vide explique les deux modes d’ajout.
- Menu ⋯ d’une publication → Ajouter à la file d’écoute. Menu ⋯ près des filtres → Ajouter la sélection ou la liste. La liste correspond aux articles chargés. Toucher la notification pour lire la file depuis son premier article en reprenant sa progression mémorisée. La file reste en mémoire pendant la session.
- La lecture de la file ouvre le lecteur dans toute la fenêtre. Pour un article isolé, utiliser le bouton d’agrandissement du mini-lecteur. La flèche vers le bas réduit le lecteur et la croix arrête la lecture. La pochette utilise l’illustration si les images sont autorisées et accessibles. Sinon, le visuel Strates apparaît.
- Le sélecteur change la prononciation pour l’article en cours. Les voix dépendent du navigateur. Les réglages généraux conservent la préférence permanente. La phrase en cours reprend au changement de langue. Aucune traduction.
- Vue Tableau. Toucher le titre pour lire, ou ⋯ pour ouvrir les actions et voir le titre complet. Un second appui replie la ligne.

## Vérifications

Chromium local avec FreshRSS 1.31 et données de démonstration. Démarrage depuis la notification, guide vide, changement de langue simulé, agrandissement et réduction, retour au lecteur, tableau à 320, 393 et 1 280 px. Les captures présentent des titres fictifs et une pochette de remplacement. La sortie audio physique sur Android reste à vérifier.
