# Collecte de la Mobile Cup hors Streamlabs (zone Amériques, États-Unis)

Streamlabs Charity refuse les donateurs basés aux États-Unis. Pour que la compétition de collecte et le classement des continents de la Mobile Cup restent justes, les dons par **carte (Stripe)** et **PayPal** faits depuis la page Faire un don comptent aussi.

## Côté site
- Page `/fr/donate/` (et `/en/donate/`) : case « Tu soutiens une joueuse ou un joueur de la Mobile Cup ? ».
- Chaque personne inscrite peut partager `https://s4gs.org/fr/donate/?joueur=SonPseudo` (ou `/en/donate/?player=SonPseudo`) : la case est pré-remplie.
- Carte : le pseudo est transmis à Stripe dans le champ `client_reference_id`, sous la forme `MC27-SonPseudo` (caractères spéciaux remplacés par `_`).
- PayPal : la personne qui donne est invitée à écrire le pseudo dans la note du don.

## Côté équipe (comptage manuel, au moins une fois par semaine pendant la collecte, puis 48 h après les finales)
1. **Stripe** : tableau de bord > Paiements, filtrer la période, exporter (CSV) avec la colonne « Client reference ID » (Checkout). Garder les lignes qui commencent par `MC27-`.
2. **PayPal** : Activité > Télécharger les relevés (CSV), lire la colonne « Note ».
3. Appliquer les règles du classement : un don compte à partir de 2 €, une même personne qui donne compte une fois par participante ou participant, dons à soi-même et dons remboursés exclus, en cas de doute vérifier avec la personne.
4. Ajouter, pour chaque pseudo, le nombre de personnes qui ont donné (et le montant pour départager) au classement de sa zone, à côté des chiffres Streamlabs.
5. Ne jamais publier le nom des personnes qui donnent.
