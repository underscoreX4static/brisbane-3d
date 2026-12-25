# What makes each kind of place, and each chain, recognisable from the street.
# Kind: label (French, shown to the player), group, bg/fg (sign colours), rank (1 = seen from far, 4 = small shop), deco (props to draw).
# Chain colours are approximations picked by hand. The game writes names in plain text; no logo is copied.
K = lambda label, group, bg, fg, rank, *deco: dict(label=label, group=group, bg=bg, fg=fg, rank=rank, deco=list(deco))
KINDS = {
    'police': K('Police', 'urgence', '#0b2a5b', '#ffffff', 1, 'lanterne_bleue', 'damier_bleu_blanc', 'voiture_police'),
    'fire': K('Pompiers', 'urgence', '#b3161b', '#ffffff', 1, 'portes_garage_rouges', 'camion_pompiers'),
    'ambulance': K('Ambulances', 'urgence', '#00623f', '#ffffff', 1, 'portes_garage', 'ambulance'),
    'hospital': K('Hôpital', 'urgence', '#ffffff', '#c8102e', 1, 'croix_rouge', 'auvent'),
    'court': K('Tribunal', 'public', '#5b5348', '#ffffff', 1, 'marches', 'drapeau'),
    'government': K('Administration', 'public', '#3c4650', '#ffffff', 2, 'drapeau'),
    'library': K('Bibliothèque', 'public', '#5a2d82', '#ffffff', 2, 'totem'),
    'post': K('Poste', 'public', '#dc1928', '#ffffff', 2, 'boite_lettres_rouge'),
    'station': K('Gare', 'transport', '#1d2b4f', '#ffffff', 1, 'totem', 'horloge'),
    'busway': K('Station de bus', 'transport', '#1d2b4f', '#ffffff', 1, 'totem', 'abri'),
    'ferry': K('Embarcadère', 'transport', '#0077a8', '#ffffff', 1, 'ponton', 'totem'),
    'parking': K('Parking', 'transport', '#1457a8', '#ffffff', 3, 'panneau_P', 'barriere'),
    'museum': K('Musée', 'culture', '#222222', '#ffffff', 1, 'bannieres'),
    'gallery': K('Galerie', 'culture', '#ffffff', '#222222', 3, 'vitrine_claire'),
    'theatre': K('Salle de spectacle', 'culture', '#5c0f1c', '#ffe9b0', 1, 'marquise', 'affiches'),
    'cinema': K('Cinéma', 'culture', '#1b1b1b', '#ffcf40', 2, 'marquise', 'affiches'),
    'monument': K('Monument', 'culture', '#6b6257', '#ffffff', 2, 'plaque'),
    'art': K("Œuvre d'art", 'culture', '#6b6257', '#ffffff', 3, 'plaque'),
    'heritage': K('Bâtiment historique', 'culture', '#6b4f2a', '#ffffff', 1, 'plaque', 'facade_pierre'),
    'attraction': K('À voir', 'culture', '#6b4f2a', '#ffffff', 1, 'plaque'),
    'church': K('Église', 'culture', '#6b6257', '#ffffff', 1, 'clocher', 'vitraux'),
    'worship': K('Lieu de culte', 'culture', '#6b6257', '#ffffff', 2, 'plaque'),
    'university': K('Université', 'public', '#00447c', '#ffffff', 2, 'bannieres'),
    'casino': K('Casino', 'nuit', '#1a1206', '#f4c95d', 1, 'enseigne_lumineuse', 'auvent'),
    'mall': K('Centre commercial', 'boutique', '#ffffff', '#222222', 1, 'grande_entree', 'portes_vitrees'),
    'department_store': K('Grand magasin', 'boutique', '#111111', '#ffffff', 1, 'grande_entree', 'vitrines'),
    'convenience': K('Supérette', 'boutique', '#d71920', '#ffffff', 2, 'neon', 'frigos_visibles', 'ouvert_la_nuit'),
    'supermarket': K('Supermarché', 'boutique', '#1f7a3a', '#ffffff', 2, 'portes_vitrees', 'fruits'),
    'liquor': K("Magasin d'alcool", 'boutique', '#222222', '#ffffff', 3, 'casiers_bouteilles'),
    'pharmacy': K('Pharmacie', 'boutique', '#ffffff', '#00843d', 2, 'croix_verte'),
    'bank': K('Banque', 'boutique', '#1b2a41', '#ffffff', 3, 'distributeur'),
    'clothing': K('Vêtements', 'boutique', '#ffffff', '#111111', 4, 'vitrine_mannequins'),
    'jewelry': K('Bijouterie', 'boutique', '#0f1d2e', '#e8d5a3', 4, 'vitrine_eclairee'),
    'electronics': K('Téléphonie, informatique', 'boutique', '#ffffff', '#1457a8', 4, 'ecrans'),
    'books': K('Librairie', 'boutique', '#23402b', '#ffffff', 3, 'vitrine_livres'),
    'shop': K('Boutique', 'boutique', '#f2efe8', '#222222', 4, 'vitrine_claire'),
    'hair': K('Coiffeur', 'boutique', '#ffffff', '#222222', 4, 'enseigne_barbier'),
    'optician': K('Opticien', 'boutique', '#ffffff', '#00694b', 4, 'vitrine_claire'),
    'gym': K('Salle de sport', 'boutique', '#141414', '#ffffff', 3, 'vitrine_vitree'),
    'cafe': K('Café', 'manger', '#3b2a20', '#ffffff', 3, 'tables_dehors', 'ardoise'),
    'bakery': K('Boulangerie', 'manger', '#8a5a2b', '#ffffff', 3, 'vitrine_pains'),
    'dessert': K('Desserts', 'manger', '#f7c6d0', '#5a2333', 4, 'tables_dehors'),
    'restaurant': K('Restaurant', 'manger', '#2a2a2a', '#ffffff', 3, 'tables_dehors', 'menu'),
    'fastfood': K('Fast-food', 'manger', '#c8102e', '#ffffff', 3, 'enseigne_lumineuse', 'menu_ecran'),
    'bar': K('Bar', 'nuit', '#191512', '#ffb347', 3, 'neon', 'tonneaux'),
    'pub': K('Pub', 'nuit', '#20301f', '#f0d78c', 2, 'enseigne_suspendue', 'tables_dehors'),
    'club': K('Boîte de nuit', 'nuit', '#120a1f', '#ff4fd8', 3, 'neon', 'file_dattente'),
    'hotel': K('Hôtel', 'hotel', '#20242b', '#f1e3c0', 2, 'auvent', 'portes_tournantes'),
    'park': K('Parc', 'nature', '#2f6b34', '#ffffff', 2, 'panneau_parc'),
}
# taxonomy.primary from Overture -> kind. Anything not listed here (offices, clinics, trades, home businesses) is dropped.
TAX = {}
def t(kind, names):
    for n in names.split(): TAX[n] = kind
t('convenience', 'convenience_store'); t('supermarket', 'grocery_store supermarket asian_grocery_store specialty_grocery_store international_grocery_store')
t('liquor', 'liquor_store beer_wine_spirits_store'); t('pharmacy', 'pharmacy drugstore'); t('bank', 'bank bank_or_credit_union credit_union')
t('clothing', 'clothing_store womens_clothing_store mens_clothing_store fashion_boutique shoe_store lingerie_store childrens_clothing_store sportswear_store leather_goods_store fashion_accessories_store')
t('jewelry', 'jewelry_store watch_store'); t('electronics', 'electronics_store mobile_phone_store computer_store video_game_store camera_and_photography_store'); t('books', 'bookstore comic_books_store')
t('shop', 'gift_shop souvenir_store cosmetics_and_fragrance_store beauty_supply_store toy_store sporting_goods_store outdoor_store home_goods_store discount_store variety_store florist cards_and_stationery_store hobby_shop tobacco_shop luggage_store health_food_store bike_store music_and_dvd_store office_supply_store arts_crafts_and_hobby_store')
t('department_store', 'department_store'); t('mall', 'shopping_mall'); t('hair', 'barber hair_salon'); t('optician', 'eyewear_store optometry'); t('gym', 'gym')
t('cafe', 'cafe coffee_shop breakfast_and_brunch_restaurant tea_room'); t('bakery', 'bakery patisserie'); t('dessert', 'dessert_shop ice_cream_shop gelato_shop bubble_tea_shop smoothie_juice_bar donut_shop chocolatier candy_store')
t('fastfood', 'fast_food_restaurant burger_restaurant sandwich_shop pizza_restaurant chicken_restaurant doner_kebab_restaurant salad_bar')
t('restaurant', 'restaurant casual_eatery steakhouse seafood_restaurant gastropub_restaurant food_court bistro buffet_restaurant dumpling_restaurant noodles_restaurant')
t('bar', 'bar cocktail_bar wine_bar sports_bar beer_bar lounge whiskey_bar rooftop_bar speakeasy tapas_bar'); t('pub', 'pub gastropub irish_pub brewery beer_garden'); t('club', 'dance_club nightclub')
t('hotel', 'hotel hostel motel resort service_apartment'); t('cinema', 'movie_theater'); t('theatre', 'theatre_venue performing_arts_venue music_venue'); t('museum', 'museum history_museum art_museum science_museum')
t('gallery', 'art_gallery'); t('casino', 'casino'); t('library', 'library'); t('university', 'college_university'); t('hospital', 'hospital'); t('post', 'post_office'); t('parking', 'parking'); t('park', 'park')
# Chains: pattern on the name -> (shown name, kind, background, text)
BRANDS = [
    (r'ez+y ?-?mart', 'EzyMart', 'convenience', '#d71920', '#ffffff'), (r'7.?eleven', '7-Eleven', 'convenience', '#ffffff', '#00703c'), (r'night ?owl', 'NightOwl', 'convenience', '#ffcc00', '#1b1b1b'),
    (r'^bws\b', 'BWS', 'liquor', '#f26522', '#ffffff'), (r'^liquorland', 'Liquorland', 'liquor', '#e2231a', '#ffffff'), (r"dan murphy", "Dan Murphy's", 'liquor', '#00512d', '#ffffff'),
    (r'^woolworths', 'Woolworths', 'supermarket', '#178841', '#ffffff'), (r'^coles\b', 'Coles', 'supermarket', '#e01a22', '#ffffff'), (r'^aldi\b', 'ALDI', 'supermarket', '#00205b', '#ffffff'), (r'\biga\b', 'IGA', 'supermarket', '#d50032', '#ffffff'),
    (r"^mc ?donald", "McDonald's", 'fastfood', '#c8102e', '#ffc72c'), (r"hungry jack", "Hungry Jack's", 'fastfood', '#d62300', '#ffffff'), (r'^kfc\b', 'KFC', 'fastfood', '#c8102e', '#ffffff'), (r'^subway\b', 'Subway', 'fastfood', '#008938', '#ffc20d'),
    (r"domino'?s", "Domino's", 'fastfood', '#0b648f', '#ffffff'), (r'guzman', 'Guzman y Gomez', 'fastfood', '#ffd400', '#111111'), (r"grill'?d", "Grill'd", 'fastfood', '#1f1f1f', '#ffffff'), (r"nando'?s", "Nando's", 'fastfood', '#111111', '#e4002b'),
    (r'zambrero', 'Zambrero', 'fastfood', '#5b2d82', '#ffffff'), (r'^oporto', 'Oporto', 'fastfood', '#e35205', '#ffffff'), (r'betty.?s burgers', "Betty's Burgers", 'fastfood', '#8fd3c8', '#c8102e'), (r'^sushi hub', 'Sushi Hub', 'fastfood', '#111111', '#ffffff'),
    (r'^starbucks', 'Starbucks', 'cafe', '#00704a', '#ffffff'), (r'gloria jean', "Gloria Jean's", 'cafe', '#4b2e1e', '#ffffff'), (r'coffee club', 'The Coffee Club', 'cafe', '#1b1b1b', '#ffffff'), (r'^zarraffa', "Zarraffa's", 'cafe', '#5c1f1b', '#ffffff'),
    (r'^chemist warehouse', 'Chemist Warehouse', 'pharmacy', '#ffe600', '#e4002b'), (r'^priceline', 'Priceline', 'pharmacy', '#ec008c', '#ffffff'), (r'terry ?white', 'TerryWhite Chemmart', 'pharmacy', '#ffffff', '#00843d'),
    (r'^commonwealth bank|^commbank', 'CommBank', 'bank', '#ffcc00', '#111111'), (r'^westpac', 'Westpac', 'bank', '#d5002b', '#ffffff'), (r'^anz\b', 'ANZ', 'bank', '#007dba', '#ffffff'), (r'^nab\b|national australia bank', 'NAB', 'bank', '#111111', '#ffffff'),
    (r'^bank of queensland|^boq\b', 'BOQ', 'bank', '#1b1b3a', '#ffffff'), (r'^suncorp', 'Suncorp', 'bank', '#ffcd00', '#00573f'), (r'^bendigo', 'Bendigo Bank', 'bank', '#8b1a3d', '#ffffff'), (r'^hsbc', 'HSBC', 'bank', '#ffffff', '#db0011'),
    (r'^australia post|post shop', 'Australia Post', 'post', '#dc1928', '#ffffff'), (r'^telstra', 'Telstra', 'electronics', '#0064d2', '#ffffff'), (r'^optus', 'Optus', 'electronics', '#00a19c', '#ffd100'), (r'^vodafone', 'Vodafone', 'electronics', '#e60000', '#ffffff'), (r'^jb hi', 'JB Hi-Fi', 'electronics', '#ffec00', '#111111'),
    (r'^anytime fitness', 'Anytime Fitness', 'gym', '#5e2a84', '#ffffff'), (r'^snap fitness', 'Snap Fitness', 'gym', '#111111', '#e4002b'), (r'^goodlife', 'Goodlife', 'gym', '#111111', '#ffffff'), (r'^officeworks', 'Officeworks', 'shop', '#0051ba', '#ffffff'), (r'^daiso', 'Daiso', 'shop', '#e5007d', '#ffffff'),
    (r'^specsavers', 'Specsavers', 'optician', '#00854a', '#ffffff'), (r'^opsm', 'OPSM', 'optician', '#0b2a5b', '#ffffff'), (r'^wilson parking', 'Wilson Parking', 'parking', '#e4002b', '#ffffff'), (r'^secure parking', 'Secure Parking', 'parking', '#1f3f94', '#ffffff'),
]
