# Lettre Studio Mirror

Pour activer l’offre, configurer dans Vercel les variables serveur RESEND_API_KEY, SM_FROM (bonjour@studiomirror.fr après validation du domaine), SM_SEGMENT (segment réservé à Studio Mirror), SM_SECRET (secret aléatoire stable de 32 octets minimum), SM_PROMO_READY (valeur 2k27 uniquement après vérification de la remise commune de 10 % sur les lampes, première commande). Aucune clé Stripe nécessaire.

Autoriser les codes sur les liens Stripe concernés. Vérifier la première commande avec les comptes invités et activer une limite de requêtes sur POST /api/newsletter. Tester en environnement de test avant de passer SM_LIVE à yes en production. Désactiver le suivi des clics des e-mails de confirmation. Envoyer les campagnes uniquement au segment Studio Mirror avec le lien de désinscription Resend. Ne jamais placer de secrets dans le dépôt.
