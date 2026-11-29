// Product catalogue (content only). Prices live in ./pricing.js.
export const categories = [
  {
    "id": "vegetable-oils",
    "label": "Vegetable Oils"
  },
  {
    "id": "grains-foodstuffs",
    "label": "Grains & Foodstuffs"
  },
  {
    "id": "agricultural-inputs",
    "label": "Agricultural Inputs"
  },
  {
    "id": "scrap",
    "label": "Scrap"
  }
];

export const products = [
  {
    "slug": "soybean-oil",
    "name": "Soybean Oil",
    "category": "vegetable-oils",
    "image": "/assets/images/soya_2.jpg",
    "imageAlt": "Soybean oil in a bottle",
    "scientific": "Glycine max — Refined / Crude",
    "description": "Soybean oil is one of the world's most widely traded vegetable oils, prized for its neutral flavour, high smoke point, and versatile industrial applications. Al Rayees supplies both refined and crude variants meeting international food-grade standards.",
    "specs": [
      {
        "label": "FFA",
        "value": "≤ 0.1%"
      },
      {
        "label": "Moisture",
        "value": "≤ 0.1%"
      },
      {
        "label": "Colour",
        "value": "≤ 3 Red"
      },
      {
        "label": "Smoke Point",
        "value": "234°C"
      }
    ],
    "applications": [
      "Cooking",
      "Margarine",
      "Biodiesel",
      "Industrial"
    ],
    "packaging": [
      "Bulk Tankers",
      "200L Drums",
      "20L & 5L Cans",
      "IBC Tanks"
    ],
    "certification": "ISO 9001 Certified"
  },
  {
    "slug": "palm-oil",
    "name": "Palm Oil",
    "category": "vegetable-oils",
    "image": "/assets/images/palm.jpg",
    "imageAlt": "Palm oil fruit clusters",
    "scientific": "Elaeis guineensis — RBD / CPO",
    "description": "The world's most produced vegetable oil. Al Rayees trades Crude Palm Oil (CPO), Refined Bleached Deodorized Palm Oil (RBD), and Palm Olein/Stearin, sourced primarily from Malaysia and Indonesia with MSPO and RSPO certifications available.",
    "specs": [
      {
        "label": "FFA (CPO)",
        "value": "≤ 5%"
      },
      {
        "label": "Moisture",
        "value": "≤ 0.15%"
      },
      {
        "label": "IV (Olein)",
        "value": "≥ 56"
      },
      {
        "label": "Cloud Point",
        "value": "≤ 10°C"
      }
    ],
    "applications": [
      "Frying",
      "Confectionery",
      "Soap",
      "Biofuel",
      "Cosmetics"
    ],
    "packaging": [
      "Bulk Vessels",
      "Flexi-bags",
      "200L Drums",
      "ISO Tanks"
    ],
    "certification": "MSPO / RSPO Available"
  },
  {
    "slug": "sunflower-oil",
    "name": "Sunflower Oil",
    "category": "vegetable-oils",
    "image": "/assets/images/sun_flower.jpg",
    "imageAlt": "Sunflowers in a field",
    "scientific": "Helianthus annuus — Refined",
    "description": "Highly valued for its light colour, neutral taste, and high Vitamin E content. Al Rayees sources premium sunflower oil from Ukraine, Russia, and Argentina — the world's top-producing regions — offering refined and crude grades.",
    "specs": [
      {
        "label": "FFA",
        "value": "≤ 0.1%"
      },
      {
        "label": "Moisture",
        "value": "≤ 0.05%"
      },
      {
        "label": "Peroxide",
        "value": "≤ 5 meq/kg"
      },
      {
        "label": "Smoke Point",
        "value": "227°C"
      }
    ],
    "applications": [
      "Frying",
      "Dressings",
      "Baking",
      "Cosmetics"
    ],
    "packaging": [
      "Bulk Tankers",
      "1L-5L Bottles",
      "20L Cans",
      "200L Drums"
    ],
    "certification": "EU Food Grade"
  },
  {
    "slug": "corn-oil",
    "name": "Corn Oil",
    "category": "vegetable-oils",
    "image": "/assets/images/corn.jpg",
    "imageAlt": "Corn field for corn oil production",
    "scientific": "Zea mays — Refined",
    "description": "Corn oil is extracted from the germ of maize and refined to produce a light, healthy cooking oil rich in polyunsaturated fatty acids. Known for its high smoke point and mild flavour, it is ideal for both food and non-food applications.",
    "specs": [
      {
        "label": "FFA",
        "value": "≤ 0.05%"
      },
      {
        "label": "Colour (Lovibond)",
        "value": "≤ 3R/30Y"
      },
      {
        "label": "Iodine Value",
        "value": "103–135"
      },
      {
        "label": "Smoke Point",
        "value": "232°C"
      }
    ],
    "applications": [
      "Deep Frying",
      "Margarine",
      "Snacks",
      "Pharma"
    ],
    "packaging": [
      "Bulk Tankers",
      "20L Cans",
      "200L Drums",
      "Flexi-bags"
    ],
    "certification": "CODEX Alimentarius"
  },
  {
    "slug": "canola-oil",
    "name": "Canola Oil",
    "category": "vegetable-oils",
    "image": "/assets/images/canola.jpg",
    "imageAlt": "Canola flowers in a field",
    "scientific": "Brassica napus — Refined",
    "description": "One of the healthiest vegetable oils with the lowest saturated fat content and high omega-3 fatty acids. Al Rayees sources premium canola oil from Canada and Australia, widely regarded as the gold standard in healthy cooking oils.",
    "specs": [
      {
        "label": "FFA",
        "value": "≤ 0.1%"
      },
      {
        "label": "Saturated Fat",
        "value": "7%"
      },
      {
        "label": "Omega-3",
        "value": "9–11%"
      },
      {
        "label": "Smoke Point",
        "value": "204°C"
      }
    ],
    "applications": [
      "Cooking",
      "Salad Dressing",
      "Baking",
      "Food Service"
    ],
    "packaging": [
      "Bulk Tankers",
      "1L-5L PET Bottles",
      "20L Cans",
      "IBC Tanks"
    ],
    "certification": "Canadian Grade A"
  },
  {
    "slug": "olive-oil",
    "name": "Olive Oil",
    "category": "vegetable-oils",
    "image": "/assets/images/olives.jpg",
    "imageAlt": "Olive oil with olives",
    "scientific": "Olea europaea — Extra Virgin / Pure",
    "description": "The world's most celebrated culinary oil. Al Rayees imports and re-exports premium olive oil from Spain, Italy, Greece, and Tunisia — available in Extra Virgin, Virgin, Pure, and Pomace grades with full IOC compliance certificates.",
    "specs": [
      {
        "label": "FFA (EVOO)",
        "value": "≤ 0.8%"
      },
      {
        "label": "Peroxide",
        "value": "≤ 20 meq/kg"
      },
      {
        "label": "Polyphenols",
        "value": "High"
      },
      {
        "label": "Grade",
        "value": "Extra Virgin"
      }
    ],
    "applications": [
      "Gourmet Cooking",
      "Dressings",
      "Cosmetics",
      "Pharma"
    ],
    "packaging": [
      "Bulk Tankers",
      "1L-5L Glass/PET",
      "200L Drums",
      "Tin Cans"
    ],
    "certification": "IOC Certified"
  },
  {
    "slug": "rice",
    "name": "Rice",
    "category": "grains-foodstuffs",
    "image": "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&q=80",
    "imageAlt": "Premium white rice grains",
    "scientific": "Oryza sativa — Long/Medium/Short Grain",
    "description": "Al Rayees trades multiple varieties of rice including Parboiled, White Milled, Basmati, Jasmine, and Broken Rice sourced from Thailand, Vietnam, India, Pakistan, and Myanmar. Available in multiple grades with phytosanitary certificates.",
    "specs": [
      {
        "label": "Broken %",
        "value": "5% / 25% / 100%"
      },
      {
        "label": "Moisture",
        "value": "≤ 14%"
      },
      {
        "label": "Purity",
        "value": "≥ 98%"
      },
      {
        "label": "Milling",
        "value": "Well Milled"
      }
    ],
    "applications": [
      "Human Consumption",
      "Animal Feed",
      "Rice Flour",
      "Brewing"
    ],
    "packaging": [
      "25kg / 50kg PP Bags",
      "1MT Jumbo Bags",
      "Bulk Vessels"
    ],
    "certification": "Phytosanitary Certified"
  },
  {
    "slug": "wheat",
    "name": "Wheat",
    "category": "grains-foodstuffs",
    "image": "/assets/images/wheat_2.jpg",
    "imageAlt": "Wheat grains close up",
    "scientific": "Triticum aestivum — Hard / Soft Red / White",
    "description": "We supply Hard Red Winter, Hard Red Spring, Soft Red Winter, and Durum wheat sourced from Russia, Ukraine, Canada, USA, and Australia. Both food-grade and feed-grade grades available with full documentation.",
    "specs": [
      {
        "label": "Protein",
        "value": "11.5–14%"
      },
      {
        "label": "Moisture",
        "value": "≤ 13.5%"
      },
      {
        "label": "Test Weight",
        "value": "≥ 76 kg/hl"
      },
      {
        "label": "Admixture",
        "value": "≤ 2%"
      }
    ],
    "applications": [
      "Flour Milling",
      "Bread",
      "Pasta",
      "Animal Feed"
    ],
    "packaging": [
      "25kg / 50kg Bags",
      "1MT Jumbo Bags",
      "Bulk Vessels"
    ],
    "certification": "GAFTA Standard"
  },
  {
    "slug": "beans",
    "name": "Beans",
    "category": "grains-foodstuffs",
    "image": "/assets/images/mix_beans.webp",
    "imageAlt": "Assorted beans varieties",
    "scientific": "Phaseolus vulgaris — Various Varieties",
    "description": "We trade a wide variety of dried beans including Navy Beans, Black Beans, Kidney Beans, Pinto Beans, and Fava Beans sourced from Argentina, Canada, China, and Turkey — all meeting human consumption standards.",
    "specs": [
      {
        "label": "Moisture",
        "value": "≤ 14%"
      },
      {
        "label": "Purity",
        "value": "≥ 98%"
      },
      {
        "label": "Foreign Matter",
        "value": "≤ 0.5%"
      },
      {
        "label": "Broken",
        "value": "≤ 2%"
      }
    ],
    "applications": [
      "Food Processing",
      "Canning",
      "Retail",
      "Feed"
    ],
    "packaging": [
      "25kg / 50kg PP Bags",
      "1MT Jumbo Bags"
    ],
    "certification": "Food Grade Certified"
  },
  {
    "slug": "lentils",
    "name": "Lentils",
    "category": "grains-foodstuffs",
    "image": "/assets/images/lentils.jpg",
    "imageAlt": "Red and green lentils",
    "scientific": "Lens culinaris — Red / Green / Brown",
    "description": "Sourced from Canada, Turkey, India, and Australia — we supply Red Lentils, Green Lentils, French Green (Puy), and Brown Lentils. A high-protein, iron-rich pulse in strong demand across Middle East, South Asia, and European markets.",
    "specs": [
      {
        "label": "Moisture",
        "value": "≤ 14%"
      },
      {
        "label": "Protein",
        "value": "25–30%"
      },
      {
        "label": "Purity",
        "value": "≥ 99%"
      },
      {
        "label": "Split %",
        "value": "≤ 2%"
      }
    ],
    "applications": [
      "Dal / Soups",
      "Flour",
      "Retail",
      "Food Mfg"
    ],
    "packaging": [
      "25kg / 50kg PP Bags",
      "1MT Supersacks"
    ],
    "certification": "Phytosanitary Certified"
  },
  {
    "slug": "tea",
    "name": "Tea",
    "category": "grains-foodstuffs",
    "image": "/assets/images/tea.jpg",
    "imageAlt": "Loose leaf tea and tea bags",
    "scientific": "Camellia sinensis — Black / Green / White",
    "description": "Al Rayees supplies premium black tea, green tea, and specialty teas sourced from Sri Lanka (Ceylon), Kenya, India (Assam, Darjeeling), and China. Available as loose leaf, tea bag grade (CTC), and blended varieties for retail and wholesale.",
    "specs": [
      {
        "label": "Moisture",
        "value": "≤ 6%"
      },
      {
        "label": "Grade",
        "value": "BOPF / BOP / OP"
      },
      {
        "label": "Colour",
        "value": "Bright Coppery"
      },
      {
        "label": "Origin",
        "value": "Sri Lanka / Kenya"
      }
    ],
    "applications": [
      "Retail Packing",
      "Tea Bags",
      "RTD Beverages",
      "HoReCa"
    ],
    "packaging": [
      "25kg / 30kg Chests",
      "Foil Bags",
      "Custom Retail"
    ],
    "certification": "HACCP / ISO 22000"
  },
  {
    "slug": "coffee",
    "name": "Coffee",
    "category": "grains-foodstuffs",
    "image": "https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=600&q=80",
    "imageAlt": "Coffee beans close up",
    "scientific": "Coffea arabica / C. canephora — Green / Roasted",
    "description": "We source and trade green coffee beans and roasted coffee from Ethiopia, Colombia, Brazil, Vietnam, and Indonesia. Arabica and Robusta grades available, with specialty grades (SCA 80+) for premium markets and commodity grade for industrial use.",
    "specs": [
      {
        "label": "Moisture",
        "value": "≤ 12.5%"
      },
      {
        "label": "Defects",
        "value": "Grade 1–3"
      },
      {
        "label": "Screen Size",
        "value": "15+"
      },
      {
        "label": "Type",
        "value": "Arabica / Robusta"
      }
    ],
    "applications": [
      "Roasting",
      "Espresso",
      "Instant Coffee",
      "Extract"
    ],
    "packaging": [
      "60kg GrainPro Bags",
      "Vacuum Retail",
      "Bulk Containers"
    ],
    "certification": "ICO Certified"
  },
  {
    "slug": "sugar",
    "name": "Sugar",
    "category": "grains-foodstuffs",
    "image": "/assets/images/sugar.jpg",
    "imageAlt": "White sugar crystals",
    "scientific": "Saccharum officinarum — ICUMSA 45 / 150 / 600",
    "description": "Al Rayees trades Brazilian White Refined Sugar (ICUMSA 45), VHP Raw Sugar (ICUMSA 600), and special grades sourced from Brazil, Thailand, and India — the world's leading producers. Full SGS or equivalent inspection reports provided.",
    "specs": [
      {
        "label": "ICUMSA",
        "value": "45 / 150 / 600"
      },
      {
        "label": "Polarization",
        "value": "≥ 99.8°"
      },
      {
        "label": "Moisture",
        "value": "≤ 0.04%"
      },
      {
        "label": "Origin",
        "value": "Brazil / Thailand"
      }
    ],
    "applications": [
      "Beverages",
      "Confectionery",
      "Baking",
      "Pharma"
    ],
    "packaging": [
      "50kg PP Bags",
      "1MT Jumbo Bags",
      "Bulk Vessels"
    ],
    "certification": "SGS / Bureau Veritas"
  },
  {
    "slug": "salt",
    "name": "Salt",
    "category": "grains-foodstuffs",
    "image": "/assets/images/salt.jpg",
    "imageAlt": "Sea salt crystals",
    "scientific": "Sodium Chloride (NaCl) — Food / Industrial",
    "description": "We supply food-grade iodized and non-iodized salt, sea salt, and industrial-grade salt from Australia, China, and India. Available in fine, medium, and coarse granulations for food processing, preservation, chemical, and water treatment industries.",
    "specs": [
      {
        "label": "NaCl Purity",
        "value": "≥ 99.5%"
      },
      {
        "label": "Moisture",
        "value": "≤ 0.3%"
      },
      {
        "label": "Granulation",
        "value": "Fine/Medium/Coarse"
      },
      {
        "label": "Iodine",
        "value": "Optional"
      }
    ],
    "applications": [
      "Food Processing",
      "Preservation",
      "Chemical",
      "Water Treatment"
    ],
    "packaging": [
      "25kg / 50kg Bags",
      "1MT Jumbo Bags",
      "Bulk Vessels"
    ],
    "certification": "Food Grade / FSSC 22000"
  },
  {
    "slug": "chemical-fertilizers",
    "name": "Chemical Fertilizers",
    "category": "agricultural-inputs",
    "image": "/assets/images/chemical_fertilizers_2.jpg",
    "imageAlt": "Chemical fertilizer granules",
    "scientific": "NPK / Urea / DAP / MOP / SOP — Various Grades",
    "description": "Al Rayees trades a comprehensive range of chemical fertilizers including Urea (46-0-0), DAP (18-46-0), MOP (0-0-60), SOP, and NPK compound fertilizers sourced from Russia, Belarus, China, Saudi Arabia, and Morocco — key global producers.",
    "specs": [
      {
        "label": "Urea N",
        "value": "≥ 46%"
      },
      {
        "label": "DAP P₂O₅",
        "value": "≥ 46%"
      },
      {
        "label": "MOP K₂O",
        "value": "≥ 60%"
      },
      {
        "label": "Moisture",
        "value": "≤ 0.5%"
      }
    ],
    "applications": [
      "Paddy / Rice",
      "Palm Oil",
      "Corn",
      "Wheat",
      "Vegetables"
    ],
    "packaging": [
      "25kg / 50kg PP Bags",
      "1MT Jumbo Bags",
      "Bulk Vessels"
    ],
    "certification": "IFA / IFDC Standards"
  },
  {
    "slug": "organic-fertilizers",
    "name": "Organic Fertilizers",
    "category": "agricultural-inputs",
    "image": "/assets/images/organic_fertilizers_2.jpg",
    "imageAlt": "Organic compost and fertilizer",
    "scientific": "Compost / Vermicompost / Blood & Bone / Seaweed",
    "description": "Supporting the global shift towards sustainable agriculture, Al Rayees supplies certified organic fertilizers including composted manure, vermicompost, blood & bone meal, seaweed extracts, and fish-based fertilizers for organic farming operations.",
    "specs": [
      {
        "label": "Organic Matter",
        "value": "≥ 30%"
      },
      {
        "label": "N Content",
        "value": "2–8%"
      },
      {
        "label": "Moisture",
        "value": "≤ 25%"
      },
      {
        "label": "pH",
        "value": "6.5–8.0"
      }
    ],
    "applications": [
      "Organic Farming",
      "Horticulture",
      "Soil Rehab",
      "Aquaculture"
    ],
    "packaging": [
      "25kg / 50kg Bags",
      "1MT Jumbo Bags",
      "Liquid IBC"
    ],
    "certification": "OMRI / Organic Certified"
  },
  {
    "slug": "liming-agents",
    "name": "Liming Agents",
    "category": "agricultural-inputs",
    "image": "/assets/images/liming.jpg",
    "imageAlt": "Agricultural lime on soil",
    "scientific": "CaCO₃ / Ca(OH)₂ / CaO — Agricultural Grade",
    "description": "Ground limestone, dolomite, hydrated lime, and quick lime for soil pH correction — essential inputs for improving crop yields in acidic soils. Al Rayees sources from major quarrying nations and supplies to agricultural importers across Southeast Asia and Africa.",
    "specs": [
      {
        "label": "CaCO₃ Purity",
        "value": "≥ 90%"
      },
      {
        "label": "Fineness",
        "value": "≥ 80% @ 100 mesh"
      },
      {
        "label": "Moisture",
        "value": "≤ 3%"
      },
      {
        "label": "TNP",
        "value": "≥ 85%"
      }
    ],
    "applications": [
      "pH Correction",
      "Pasture",
      "Sugarcane",
      "Cereals"
    ],
    "packaging": [
      "25kg / 50kg Bags",
      "1MT Jumbo Bags",
      "Bulk Vessels"
    ],
    "certification": "Agricultural Grade"
  },
  {
    "slug": "herbicides",
    "name": "Herbicides",
    "category": "agricultural-inputs",
    "image": "/assets/images/herbicides.jpg",
    "imageAlt": "Herbicide spraying on crops",
    "scientific": "Glyphosate / Paraquat / 2,4-D — Technical & Formulated",
    "description": "Al Rayees supplies a broad portfolio of herbicide active ingredients and formulated products for pre-emergence and post-emergence weed control in major crops. All products come with full regulatory documentation and safety data sheets (SDS/MSDS).",
    "specs": [
      {
        "label": "Form",
        "value": "Technical / EC / WP / SC"
      },
      {
        "label": "Purity",
        "value": "≥ 95% (Technical)"
      },
      {
        "label": "Shelf Life",
        "value": "2 Years"
      },
      {
        "label": "Compliance",
        "value": "FAO Specs"
      }
    ],
    "applications": [
      "Rice",
      "Palm Oil",
      "Rubber",
      "Corn",
      "Soybean"
    ],
    "packaging": [
      "1L / 5L / 20L HDPE Cans",
      "200L Drums",
      "25kg Bags (WP)"
    ],
    "certification": "FAO / WHO Compliant"
  },
  {
    "slug": "insecticides",
    "name": "Insecticides",
    "category": "agricultural-inputs",
    "image": "/assets/images/insecticides.jpg",
    "imageAlt": "Crop protection spraying",
    "scientific": "Pyrethroids / Organophosphates / Neonicotinoids",
    "description": "A comprehensive range of insecticide active ingredients and finished formulations for control of major agricultural pests. Products include synthetic pyrethroids (Cypermethrin, Lambda-cyhalothrin), Chlorpyrifos, Imidacloprid, and biopesticide options.",
    "specs": [
      {
        "label": "Form",
        "value": "EC / WP / SC / GR"
      },
      {
        "label": "Purity",
        "value": "≥ 93% (Technical)"
      },
      {
        "label": "Shelf Life",
        "value": "2 Years"
      },
      {
        "label": "Compliance",
        "value": "FAO Specs"
      }
    ],
    "applications": [
      "Rice Pests",
      "Bollworm",
      "Aphids",
      "Thrips",
      "Storage"
    ],
    "packaging": [
      "1L / 5L HDPE",
      "200L Drums",
      "25kg / 50kg Bags"
    ],
    "certification": "FAO / WHO Compliant"
  },
  {
    "slug": "fungicides",
    "name": "Fungicides",
    "category": "agricultural-inputs",
    "image": "/assets/images/fungicides.jpg",
    "imageAlt": "Healthy crops protected by fungicides",
    "scientific": "Triazoles / Benzimidazoles / Strobilurins",
    "description": "Al Rayees supplies a full spectrum of systemic and contact fungicides for the control of fungal diseases in food and cash crops. Key active ingredients include Mancozeb, Tebuconazole, Azoxystrobin, Propiconazole, and Chlorothalonil.",
    "specs": [
      {
        "label": "Form",
        "value": "WP / SC / EC"
      },
      {
        "label": "Purity",
        "value": "≥ 90% (Technical)"
      },
      {
        "label": "Shelf Life",
        "value": "2 Years"
      },
      {
        "label": "Standard",
        "value": "FAO / CIPAC"
      }
    ],
    "applications": [
      "Blast Disease",
      "Blight",
      "Mildew",
      "Rust",
      "Seed Treatment"
    ],
    "packaging": [
      "1L / 5L / 20L HDPE Cans",
      "25kg Bags",
      "200L Drums"
    ],
    "certification": "CIPAC / FAO Compliant"
  },
  {
    "slug": "metal-scrap",
    "name": "Metal Scrap",
    "category": "scrap",
    "image": "/assets/images/metal_scrap_placeholder.svg",
    "imageAlt": "Metal scrap (placeholder image)",
    "scientific": "Ferrous & non-ferrous mixed scrap",
    "description": "General metal scrap supplied in bulk for steel mills, foundries and recycling plants. Material grade and specification are confirmed per shipment. Sold by the metric ton; fractional tons are accepted.",
    "specs": [
      { "label": "Material", "value": "Mixed metal scrap" },
      { "label": "Unit", "value": "Metric Ton (MT)" },
      { "label": "Minimum order", "value": "1 MT" },
      { "label": "Grade", "value": "Confirmed per shipment" }
    ],
    "applications": ["Steel mills", "Foundries", "Recycling"],
    "packaging": ["Bulk Vessels", "Containers", "Loose / Baled"],
    "certification": ""
  }
];

export function getProductBySlug(slug) {
  return products.find((p) => p.slug === slug) || null;
}

export function getCategoryLabel(id) {
  return (categories.find((c) => c.id === id) || {}).label || '';
}
