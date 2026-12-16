-- Données de départ (à lancer une seule fois)
insert into public.shop_settings (key, value) values
  ('whatsapp_number', '212625333457'),
  ('store_phone_display', '+212 625 333 457'),
  ('store_email', ''),
  ('store_address', '')
on conflict (key) do nothing;

insert into public.shop_delivery_modes (name, description, price, free_from, sort)
select * from (values
  ('Livraison standard', 'Partout au Maroc · 2 à 4 jours · paiement à la livraison', 35::numeric, 500::numeric, 1),
  ('Livraison express', 'Grandes villes · 24 à 48 h · paiement à la livraison', 50::numeric, null::numeric, 2)
) v(name, description, price, free_from, sort)
where not exists (select 1 from public.shop_delivery_modes);

insert into public.shop_products (title, brand, category, price, old_price, description, images, sort)
select * from (values
('EARPHONES DINEX', 'DINEX', 'accessoires', 99, 179, 'Profitez d’une expérience audio sans fil avec les écouteurs DINEX D-14. Grâce à leur design moderne et ergonomique, ils vous accompagnent partout : musique, appels et divertissement au quotidien.

Caractéristiques techniques :
 * Bluetooth 5.2
 * Autonomie : 6 à 7 heures (à 80 % du volume).
 * Portée Bluetooth : jusqu’à 10 mètres.
 * Batterie des écouteurs : 25 mAh.
 * Batterie du boîtier : 300 mAh.
 * Microphone intégré pour les appels.
 * Commande tactile.
 * Design léger et confortable.
 * Boîtier de recharge pratique.

Contenu de la boîte :
 * Écouteurs DINEX D-14.
 * Boîtier de recharge.
 * Câble USB.
 * Accessoire de transport.

  Garantie : 6 mois.

AZ Tech Maroc – Votre technologie, notre priorité', array['https://mrrlvvzjnveapwgrdjdm.supabase.co/storage/v1/object/public/product-images/e80cda4b-20a9-4ddd-96d4-800287b691f8.jpg','https://mrrlvvzjnveapwgrdjdm.supabase.co/storage/v1/object/public/product-images/158bbfef-62b6-40df-907b-741e15a7c805.jpg']::text[], 0),
('IBOGA BE-E02 – Écouteurs filaires USB-C avec micro', 'IBOGA', 'accessoires', 67, 100, 'Écouteurs intra-auriculaires IBOGA avec connecteur USB-C. Leur design ergonomique épouse la forme de l''oreille pour un port confortable et stable. Ils offrent un son stéréo avec basses renforcées, et le micro intégré avec télécommande à trois boutons permet de gérer la musique et les appels facilement.

Caractéristiques :

• Connecteur : USB-C
• Haut-parleur : Ø 14 mm
• Réponse en fréquence : 20 à 20 000 Hz
• Impédance : 32 Ω
• Câble : 1,2 m
• Micro intégré omnidirectionnel
• Référence : BE-E02

Compatibilité : appareils avec port USB-C.

Garantie : 6 mois.', array['https://mrrlvvzjnveapwgrdjdm.supabase.co/storage/v1/object/public/product-images/9ebd7326-20ee-4272-8ac8-1fa65bebf671.jpg','https://mrrlvvzjnveapwgrdjdm.supabase.co/storage/v1/object/public/product-images/9e859130-c2d0-4ed6-b43a-56011a35c81c.jpg']::text[], 1),
('Écouteurs filaires Lightning IBOGA BE-E04', 'IBOGA', 'accessoires', 59, 90, 'Description :
Écouteurs intra-auriculaires avec connecteur Lightning pour iPhone. Port confortable et stable, son Hi-Fi avec basses puissantes, télécommande 3 boutons et microphone intégré. Câble de 1,2 m. Certifié CE, FCC et RoHS.

Caractéristiques :

• Connecteur : Lightning
• Haut-parleur : 14 mm
• Réponse en fréquence : 20 - 20 000 Hz
• Sensibilité : 112 ± 3 dB
• Impédance : 32 Ω
• Puissance max : 15 ± 3 mW
• Microphone : omnidirectionnel, sensibilité -52 dB
• Longueur du câble : 1,2 m
• Modèle : BE-E04

Garantie : 6 mois', array['https://mrrlvvzjnveapwgrdjdm.supabase.co/storage/v1/object/public/product-images/9f5d84b7-06a3-46e3-a16e-962a8c26dcba.jpg','https://mrrlvvzjnveapwgrdjdm.supabase.co/storage/v1/object/public/product-images/f1220770-8709-4367-9a11-df2e39e58db8.jpg']::text[], 2),
('Power Bank IBOGA BG-01 – 10000mAh – 22.5W', 'IBOGA', 'accessoires', 199, 300, 'Description :

Power bank IBOGA BG-01 d''une capacité de 10000mAh (37Wh), avec charge ultra-rapide 22.5W. Il intègre des câbles de charge (Type-C et Lightning) directement dans le boîtier, donc plus besoin d''en transporter. Compatible avec la plupart des smartphones, tablettes, écouteurs Bluetooth, GPS et autres appareils USB.

Points forts :

• Capacité 10000mAh / 3.7V / 37Wh
• Charge rapide 22.5W
• Câbles intégrés (Type-C + Lightning)
• Entrée Micro USB / Type-C : 5V 3A, 9V 2.2A, 12V 1.6A
• Sortie USB : 4.5V 3A, 9V 2.2A, 12V 1.6A
• Sortie câble Type-C / Lightning : 5V 3A, 9V 2A, 12V 1.5A
• Protection batterie, protection ESD, puce IC contre surcharge, décharge excessive et court-circuit
• Autorisé en avion (Safe Airplane Allowed)
• Plus de 300 cycles de charge
• Coloris : Noir / Blanc
• Normes : CE, FCC, RoHS  
• Garantie : 6 mois', array['https://mrrlvvzjnveapwgrdjdm.supabase.co/storage/v1/object/public/product-images/3b616a22-c05f-4413-b3a0-65fdc5932803.jpg','https://mrrlvvzjnveapwgrdjdm.supabase.co/storage/v1/object/public/product-images/5cd5224c-495a-4863-8d52-3ca3e17d8d8f.jpg','https://mrrlvvzjnveapwgrdjdm.supabase.co/storage/v1/object/public/product-images/5b2c894c-5921-486b-a2d9-3cdc81c76461.jpg','https://mrrlvvzjnveapwgrdjdm.supabase.co/storage/v1/object/public/product-images/bb6d37ef-0fd8-4296-9891-7f7b05d46018.jpg']::text[], 3),
('Power Bank IBOGA BG-02 – 20000mAh – 22.5W', 'IBOGA', 'accessoires', 249, 350, 'Description :

Power bank IBOGA BG-02 d''une capacité de 20000mAh (74Wh), avec charge ultra-rapide 22.5W. Il intègre des câbles de charge (Type-C et Lightning) directement dans le boîtier, donc plus besoin d''en transporter. Compatible avec la plupart des smartphones, tablettes, écouteurs Bluetooth, GPS et autres appareils USB.

Points forts :

• Capacité 20000mAh / 3.7V / 74Wh
• Charge rapide 22.5W
• Câbles intégrés (Type-C + Lightning)
• Entrée Micro USB / Type-C : 5V 3A, 9V 2.2A, 12V 1.6A
• Sortie USB : 4.5V 3A, 9V 2.2A, 12V 1.6A
• Sortie câble Type-C / Lightning : 5V 3A, 9V 2A, 12V 1.5A
• Protection batterie, protection ESD, puce IC contre surcharge, décharge excessive et court-circuit
• Autorisé en avion (Safe Airplane Allowed)
• Plus de 300 cycles de charge
• Coloris : Noir / Blanc
• Normes : CE, FCC, RoHS
 
Garantie : 6 mois', array['https://mrrlvvzjnveapwgrdjdm.supabase.co/storage/v1/object/public/product-images/57bfd2d7-5f76-4738-ab92-06acecda08b1.jpg','https://mrrlvvzjnveapwgrdjdm.supabase.co/storage/v1/object/public/product-images/6b3c14fb-680d-4cd4-a9ca-75dd58bf51d8.jpg','https://mrrlvvzjnveapwgrdjdm.supabase.co/storage/v1/object/public/product-images/9ac1c7c3-89e4-4510-af10-9bb070138cef.jpg']::text[], 4)
) v(title, brand, category, price, old_price, description, images, sort)
where not exists (select 1 from public.shop_products);
