# AZ TECH Maroc – aztechma.ma

Boutique en ligne (page d'accueil `index.html`) et espace administration (`/admin`).
Les données (articles, commandes, modes de livraison, numéro WhatsApp) sont dans Supabase,
projet **aztech-caisse**, tables `shop_*`.

## Ce qui se gère depuis /admin (sans toucher au code)
- **Commandes** : confirmer, marquer livrée, annuler, contacter le client sur WhatsApp
- **Produits** : ajouter / modifier / masquer, photos, description, **stock** (vide = non suivi, 0 = rupture de stock)
- **Livraison** : modes de livraison, prix, « gratuite dès »
- **Paramètres** : numéro WhatsApp du site
- **Mon compte** : changer le mot de passe

## Mise en ligne (Vercel)
1. vercel.com → *Add New… → Project* → importer ce dépôt GitHub.
2. Framework : **Other**. Build command : vide. Output directory : vide (racine).
3. *Deploy*.

## Brancher le domaine aztechma.ma
Vercel → projet → *Settings → Domains* → ajouter `aztechma.ma` et `www.aztechma.ma`,
puis copier chez le registrar du domaine les enregistrements DNS que Vercel affiche
(et le TXT de vérification si Vercel le demande, car l'ancien site utilisait aussi Vercel).

## Modifier le style
Le CSS est compilé dans `assets/site.css`. Après une modification des classes Tailwind :
```
npm install
npm run css
```

## Base de données
`supabase/01_schema.sql` (tables, sécurité, fonction de commande) et
`supabase/02_seed.sql` (données de départ) sont déjà appliqués.
