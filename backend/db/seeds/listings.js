/**
 * Curated listings. Prices are rough estimates in rupiah for domestic visitors and
 * coordinates are approximate: check both before relying on them.
 *
 * at:      [latitude, longitude]
 * price:   [min, max, "person" | "night" | "group"]; omit when unknown, 0 is free
 * minutes: typical visit length; omit for stays
 */
export const listings = [
  // Jawa Barat
  {
    slug: "kebun-raya-bogor", type: "destination", name: "Kebun Raya Bogor",
    summary: "Historic botanical garden in the middle of Bogor with thousands of tropical plants.",
    description: "Founded in 1817, the garden sits beside the Bogor Palace and is laid out around old trees, ponds and an orchid collection. Go early: Bogor is known for afternoon rain.",
    province: "Jawa Barat", city: "Bogor", at: [-6.5976, 106.7996],
    price: [15000, 30000, "person"], minutes: 180, tags: ["family", "history", "nature"],
  },
  {
    slug: "suryakencana-street-food", type: "food", name: "Suryakencana Street Food",
    summary: "Bogor's Chinatown street, lined with long-running local food stalls.",
    description: "Walk the street and try Bogor specialities such as soto kuning, asinan and laksa. Many stalls sell out by the afternoon, so come hungry before lunch.",
    province: "Jawa Barat", city: "Bogor", at: [-6.6047, 106.8],
    price: [20000, 75000, "person"], minutes: 90, tags: ["budget", "culinary", "culture"],
  },
  {
    slug: "gunung-mas-tea-walk", type: "activity", name: "Gunung Mas Tea Walk",
    summary: "Easy walk through the tea plantations of Puncak in cool mountain air.",
    description: "Paths climb gently between tea rows with views across the Puncak highlands. Weekend traffic to Puncak is heavy, so a weekday or a very early start is best.",
    province: "Jawa Barat", city: "Bogor", at: [-6.706, 106.97],
    price: [20000, 50000, "person"], minutes: 120, tags: ["family", "hiking", "nature"],
  },
  {
    slug: "novotel-bogor-golf-resort", type: "stay", name: "Novotel Bogor Golf Resort",
    summary: "Resort hotel with a pool and gardens on the edge of Bogor.",
    description: "A quiet base surrounded by greenery, away from the city traffic but a short drive from the botanical garden.",
    province: "Jawa Barat", city: "Bogor", at: [-6.5985, 106.836],
    price: [900000, 1800000, "night"], tags: ["family", "relaxation"],
  },
  {
    slug: "kawah-putih", type: "destination", name: "Kawah Putih",
    summary: "Pale turquoise crater lake in the highlands south of Bandung.",
    description: "The acidic lake changes shade with the light and weather. Sulphur fumes can be strong, so keep the visit short and bring a mask and a jacket.",
    province: "Jawa Barat", city: "Bandung", at: [-7.1662, 107.4021],
    price: [30000, 100000, "person"], minutes: 120, tags: ["nature", "photography", "volcano"],
  },
  {
    slug: "tangkuban-perahu", type: "destination", name: "Tangkuban Perahu",
    summary: "Active volcano north of Bandung with a crater rim you can reach by road.",
    description: "Look into the main crater from the rim and learn the legend of Sangkuriang. Access depends on volcanic activity, so check its status on the day.",
    province: "Jawa Barat", city: "Bandung", at: [-6.7596, 107.6098],
    price: [20000, 50000, "person"], minutes: 150, tags: ["nature", "photography", "volcano"],
  },
  {
    slug: "saung-angklung-udjo", type: "activity", name: "Saung Angklung Udjo",
    summary: "Sundanese performance where the audience learns to play the angklung.",
    description: "A lively show of bamboo music, dance and puppetry that ends with everyone playing together. Book ahead for weekend performances.",
    province: "Jawa Barat", city: "Bandung", at: [-6.898, 107.655],
    price: [75000, 130000, "person"], minutes: 120, tags: ["culture", "family", "music"],
  },
  {
    slug: "padma-hotel-bandung", type: "stay", name: "Padma Hotel Bandung",
    summary: "Upscale hotel overlooking a forested valley in Ciumbuleuit.",
    description: "Known for its valley views and heated pool, and well placed for trips to Lembang and the north of the city.",
    province: "Jawa Barat", city: "Bandung", at: [-6.8583, 107.6006],
    price: [1800000, 3500000, "night"], tags: ["luxury", "relaxation"],
  },

  // DI Yogyakarta
  {
    slug: "candi-prambanan", type: "destination", name: "Candi Prambanan",
    summary: "Ninth-century Hindu temple complex and UNESCO World Heritage Site.",
    description: "Tall, finely carved towers dedicated to Shiva, Vishnu and Brahma. Late afternoon is cooler and gives the best light on the stone.",
    province: "DI Yogyakarta", city: "Sleman", at: [-7.752, 110.4915],
    price: [50000, 75000, "person"], minutes: 150, tags: ["culture", "history", "photography"],
  },
  {
    slug: "keraton-yogyakarta", type: "destination", name: "Keraton Yogyakarta",
    summary: "The Sultan's palace and the living centre of Javanese court culture.",
    description: "Tour the pavilions and royal collections, often with a morning music or dance performance. It closes early in the afternoon.",
    province: "DI Yogyakarta", city: "Yogyakarta", at: [-7.8053, 110.3642],
    price: [15000, 25000, "person"], minutes: 90, tags: ["culture", "history"],
  },
  {
    slug: "taman-sari", type: "destination", name: "Taman Sari",
    summary: "Former royal garden with bathing pools and an underground mosque.",
    description: "Explore the restored pools, tunnels and the surrounding kampung. It is close to the Keraton, so the two fit easily into one morning.",
    province: "DI Yogyakarta", city: "Yogyakarta", at: [-7.81, 110.3594],
    price: [5000, 25000, "person"], minutes: 75, tags: ["culture", "history", "photography"],
  },
  {
    slug: "malioboro", type: "destination", name: "Malioboro",
    summary: "Yogyakarta's best-known street for batik, souvenirs and evening walks.",
    description: "Browse the shops and Beringharjo market by day, then return in the evening for street musicians and food. Bargaining is normal in the market.",
    province: "DI Yogyakarta", city: "Yogyakarta", at: [-7.7926, 110.3658],
    price: [0, 0, "person"], minutes: 120, tags: ["budget", "culture", "shopping"],
  },
  {
    slug: "gua-jomblang", type: "activity", name: "Gua Jomblang",
    summary: "Vertical cave descent to see a shaft of light fall into the dark.",
    description: "Guides lower you by rope into a collapsed cave with its own forest, then lead you to the light beam, which is best around midday. Reserve ahead and expect mud.",
    province: "DI Yogyakarta", city: "Gunungkidul", at: [-8.029, 110.6383],
    price: [450000, 600000, "person"], minutes: 240, tags: ["adventure", "nature", "photography"],
  },
  {
    slug: "pantai-parangtritis", type: "destination", name: "Pantai Parangtritis",
    summary: "Wide black-sand beach south of the city, known for its sunsets.",
    description: "Watch the sunset, ride a horse cart or visit the nearby sand dunes. Currents are dangerous, so do not swim.",
    province: "DI Yogyakarta", city: "Bantul", at: [-8.0256, 110.329],
    price: [10000, 20000, "person"], minutes: 150, tags: ["beach", "budget", "sunset"],
  },
  {
    slug: "gudeg-yu-djum", type: "food", name: "Gudeg Yu Djum",
    summary: "Classic Yogyakarta gudeg: young jackfruit slow-cooked with palm sugar.",
    description: "A long-running favourite for sweet, dry-style gudeg served with chicken, egg and spicy krecek. Good for breakfast or lunch.",
    province: "DI Yogyakarta", city: "Yogyakarta", at: [-7.805, 110.367],
    price: [20000, 60000, "person"], minutes: 60, tags: ["budget", "culinary", "culture"],
  },
  {
    slug: "sate-klathak-pak-pong", type: "food", name: "Sate Klathak Pak Pong",
    summary: "Goat satay grilled on metal skewers with little more than salt.",
    description: "A Bantul speciality served with a light curry broth. Queues are common at dinner time.",
    province: "DI Yogyakarta", city: "Bantul", at: [-7.872, 110.387],
    price: [30000, 75000, "person"], minutes: 75, tags: ["culinary"],
  },
  {
    slug: "greenhost-boutique-hotel", type: "stay", name: "Greenhost Boutique Hotel",
    summary: "Plant-filled design hotel in the Prawirotaman neighbourhood.",
    description: "A relaxed hotel within walking distance of the cafes and galleries of Prawirotaman.",
    province: "DI Yogyakarta", city: "Yogyakarta", at: [-7.819, 110.372],
    price: [450000, 900000, "night"], tags: ["art", "relaxation"],
  },

  // Bali
  {
    slug: "pura-luhur-uluwatu", type: "destination", name: "Pura Luhur Uluwatu",
    summary: "Clifftop sea temple with sunset views and nightly kecak performances.",
    description: "Arrive before sunset to walk the cliff path. Wear a sarong, and keep glasses and phones away from the monkeys.",
    province: "Bali", city: "Badung", at: [-8.8291, 115.0849],
    price: [30000, 50000, "person"], minutes: 120, tags: ["culture", "photography", "sunset"],
  },
  {
    slug: "tanah-lot", type: "destination", name: "Tanah Lot",
    summary: "Sea temple on a rock that becomes an island at high tide.",
    description: "One of Bali's most photographed temples. Check the tide if you want to walk to the base, and expect crowds at sunset.",
    province: "Bali", city: "Tabanan", at: [-8.6212, 115.0868],
    price: [30000, 75000, "person"], minutes: 120, tags: ["culture", "photography", "sunset"],
  },
  {
    slug: "tegallalang-rice-terrace", type: "destination", name: "Tegallalang Rice Terrace",
    summary: "Steep green rice terraces a short drive north of Ubud.",
    description: "Walk the paths between the terraces in the early morning, before the heat and the tour groups. Some paths ask for a small donation.",
    province: "Bali", city: "Gianyar", at: [-8.4312, 115.2793],
    price: [15000, 50000, "person"], minutes: 90, tags: ["nature", "photography"],
  },
  {
    slug: "ubud-monkey-forest", type: "destination", name: "Ubud Monkey Forest",
    summary: "Shaded forest sanctuary with temples and hundreds of macaques.",
    description: "An easy walk from central Ubud. Do not bring food or loose items, and avoid eye contact with the monkeys.",
    province: "Bali", city: "Gianyar", at: [-8.5188, 115.2585],
    price: [80000, 120000, "person"], minutes: 90, tags: ["family", "nature", "wildlife"],
  },
  {
    slug: "mount-batur-sunrise-trek", type: "activity", name: "Mount Batur Sunrise Trek",
    summary: "Pre-dawn guided climb to watch the sun rise over Lake Batur.",
    description: "The climb takes about two hours and starts around 4 am. It is cold at the top, so bring layers and proper shoes.",
    province: "Bali", city: "Bangli", at: [-8.242, 115.375],
    price: [350000, 700000, "person"], minutes: 360, tags: ["adventure", "hiking", "volcano"],
  },
  {
    slug: "babi-guling-ibu-oka", type: "food", name: "Babi Guling Ibu Oka",
    summary: "Well-known Ubud spot for Balinese spit-roast pork. Not halal.",
    description: "Rice with roast pork, crisp skin, sausage and spiced vegetables. Come before lunch, when the skin is freshest.",
    province: "Bali", city: "Gianyar", at: [-8.5066, 115.2622],
    price: [60000, 120000, "person"], minutes: 60, tags: ["culinary", "non-halal"],
  },
  {
    slug: "jimbaran-seafood", type: "food", name: "Jimbaran Seafood",
    summary: "Grilled seafood at tables on the sand as the sun goes down.",
    description: "Choose seafood by weight and have it grilled over coconut husks. Agree on the price before it goes on the grill.",
    province: "Bali", city: "Badung", at: [-8.777, 115.166],
    price: [150000, 400000, "person"], minutes: 120, tags: ["beach", "culinary", "sunset"],
  },
  {
    slug: "bambu-indah", type: "stay", name: "Bambu Indah",
    summary: "Bamboo houses and antique Javanese homes above the Ayung River.",
    description: "An eco-minded retreat near Ubud with natural pools and river views, suited to a slow stay.",
    province: "Bali", city: "Gianyar", at: [-8.5015, 115.24],
    price: [2500000, 7000000, "night"], tags: ["luxury", "nature", "relaxation"],
  },

  // Nusa Tenggara Timur
  {
    slug: "pulau-padar", type: "destination", name: "Pulau Padar",
    summary: "Short, steep hike to the viewpoint over three curved bays.",
    description: "Usually visited by boat from Labuan Bajo as part of a Komodo National Park trip. There is little shade, so start early and carry water.",
    province: "Nusa Tenggara Timur", city: "Labuan Bajo", at: [-8.65, 119.575],
    price: [150000, 400000, "person"], minutes: 120, tags: ["hiking", "island", "photography"],
  },
  {
    slug: "komodo-island-ranger-walk", type: "activity", name: "Komodo Island Ranger Walk",
    summary: "Guided walk to see Komodo dragons in the wild.",
    description: "Rangers lead walks from Loh Liang. Stay with your group and keep your distance. The boat from Labuan Bajo is a separate cost.",
    province: "Nusa Tenggara Timur", city: "Labuan Bajo", at: [-8.569, 119.501],
    price: [200000, 500000, "person"], minutes: 150, tags: ["adventure", "island", "wildlife"],
  },
  {
    slug: "goa-batu-cermin", type: "destination", name: "Goa Batu Cermin",
    summary: "Limestone cave near town where sunlight reflects off the walls.",
    description: "An easy stop close to Labuan Bajo with narrow passages and coral fossils. A helmet is provided, and midday light is best.",
    province: "Nusa Tenggara Timur", city: "Labuan Bajo", at: [-8.4847, 119.894],
    price: [20000, 75000, "person"], minutes: 75, tags: ["family", "nature"],
  },
  {
    slug: "wae-rebo", type: "destination", name: "Wae Rebo",
    summary: "Mountain village of cone-shaped Manggarai houses, reached on foot.",
    description: "A hike of two to three hours leads to the village, where many visitors stay overnight in a communal house. It is a long drive from Labuan Bajo, so allow two days.",
    province: "Nusa Tenggara Timur", city: "Manggarai", at: [-8.7692, 120.2836],
    price: [200000, 350000, "person"], minutes: 720, tags: ["culture", "hiking", "nature"],
  },
  {
    slug: "kampung-ujung-seafood", type: "food", name: "Kampung Ujung Seafood",
    summary: "Evening seafood stalls on the Labuan Bajo waterfront.",
    description: "Pick fresh fish, squid or prawns and have them grilled while you watch the harbour. Ask for the price by weight first.",
    province: "Nusa Tenggara Timur", city: "Labuan Bajo", at: [-8.493, 119.877],
    price: [50000, 200000, "person"], minutes: 90, tags: ["culinary", "sunset"],
  },
  {
    slug: "ayana-komodo", type: "stay", name: "AYANA Komodo Waecicu Beach",
    summary: "Beachfront resort just north of Labuan Bajo with sea views from every room.",
    description: "A high-end base for Komodo trips, with its own pier, beach and pools.",
    province: "Nusa Tenggara Timur", city: "Labuan Bajo", at: [-8.458, 119.869],
    price: [3000000, 6500000, "night"], tags: ["beach", "luxury", "relaxation"],
  },
];
