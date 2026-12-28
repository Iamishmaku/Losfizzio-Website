import type { Allergen } from "./allergens";
import type { Topping } from "./menu";
import type { Localized } from "@/i18n/config";

/**
 * Ingredienti che si possono scegliere quando si aggiunge un piatto dal gestionale.
 * Sono già tradotti nelle 6 lingue; allergeni, vegetariano e piccante sono proposti in automatico
 * (e il titolare può correggerli).
 */
export interface Ingredient {
  name: Localized;
  allergens?: Allergen[];
  topping?: Topping;
  meat?: boolean;
  fish?: boolean;
  spicy?: boolean;
}

export const ingredients: Record<string, Ingredient> = {
  pomodoro: {
    name: { it: "pomodoro", en: "tomato", de: "Tomaten", pl: "pomidory", sk: "paradajky", cs: "rajčata" },
    topping: "tomato",
  },
  mozzarella: {
    name: {
      it: "mozzarella",
      en: "mozzarella",
      de: "Mozzarella",
      pl: "mozzarella",
      sk: "mozzarella",
      cs: "mozzarella",
    },
    allergens: ["latte"],
    topping: "mozzarella",
  },
  bufala: {
    name: {
      it: "mozzarella di bufala",
      en: "buffalo mozzarella",
      de: "Büffelmozzarella",
      pl: "mozzarella z mleka bawolego",
      sk: "byvolia mozzarella",
      cs: "buvolí mozzarella",
    },
    allergens: ["latte"],
    topping: "bufala",
  },
  basilico: {
    name: { it: "basilico", en: "basil", de: "Basilikum", pl: "bazylia", sk: "bazalka", cs: "bazalka" },
    topping: "basil",
  },
  origano: {
    name: { it: "origano", en: "oregano", de: "Oregano", pl: "oregano", sk: "oregano", cs: "oregano" },
  },
  aglio: {
    name: { it: "aglio", en: "garlic", de: "Knoblauch", pl: "czosnek", sk: "cesnak", cs: "česnek" },
    topping: "garlic",
  },
  peperoncino: {
    name: { it: "peperoncino", en: "chilli", de: "Chili", pl: "chili", sk: "čili", cs: "chilli" },
    topping: "chili",
    spicy: true,
  },
  "salamino-piccante": {
    name: {
      it: "salamino piccante",
      en: "spicy salami",
      de: "scharfe Salami",
      pl: "pikantne salami",
      sk: "pikantná saláma",
      cs: "pikantní salám",
    },
    topping: "salami",
    meat: true,
    spicy: true,
  },
  "salame-dolce": {
    name: {
      it: "salame dolce",
      en: "mild salami",
      de: "milde Salami",
      pl: "łagodne salami",
      sk: "jemná saláma",
      cs: "jemný salám",
    },
    topping: "salami",
    meat: true,
  },
  "prosciutto-cotto": {
    name: {
      it: "prosciutto cotto",
      en: "cooked ham",
      de: "Kochschinken",
      pl: "szynka gotowana",
      sk: "varená šunka",
      cs: "dušená šunka",
    },
    topping: "ham",
    meat: true,
  },
  "prosciutto-crudo": {
    name: {
      it: "prosciutto crudo",
      en: "cured ham",
      de: "Rohschinken",
      pl: "szynka dojrzewająca",
      sk: "sušená šunka",
      cs: "sušená šunka",
    },
    topping: "ham",
    meat: true,
  },
  speck: {
    name: { it: "speck", en: "speck", de: "Speck", pl: "speck", sk: "speck", cs: "speck" },
    topping: "speck",
    meat: true,
  },
  pancetta: {
    name: {
      it: "pancetta",
      en: "pancetta",
      de: "Bauchspeck",
      pl: "pancetta",
      sk: "pancetta",
      cs: "pancetta",
    },
    topping: "bacon",
    meat: true,
  },
  bacon: {
    name: { it: "bacon", en: "bacon", de: "Bacon", pl: "bekon", sk: "slanina", cs: "slanina" },
    topping: "bacon",
    meat: true,
  },
  salsiccia: {
    name: {
      it: "salsiccia",
      en: "Italian sausage",
      de: "Salsiccia",
      pl: "kiełbasa salsiccia",
      sk: "klobása salsiccia",
      cs: "klobása salsiccia",
    },
    topping: "salsiccia",
    meat: true,
  },
  "salsiccia-trentina": {
    name: {
      it: "salsiccia trentina",
      en: "Trentino sausage",
      de: "Trentiner Wurst",
      pl: "kiełbasa z Trydentu",
      sk: "tridentská klobása",
      cs: "tridentská klobása",
    },
    topping: "salsiccia",
    meat: true,
  },
  wurstel: {
    name: { it: "würstel", en: "frankfurter", de: "Würstchen", pl: "parówki", sk: "párok", cs: "párek" },
    topping: "sausage",
    meat: true,
  },
  bresaola: {
    name: { it: "bresaola", en: "bresaola", de: "Bresaola", pl: "bresaola", sk: "bresaola", cs: "bresaola" },
    meat: true,
  },
  kebab: {
    name: {
      it: "carne di kebab",
      en: "kebab meat",
      de: "Kebabfleisch",
      pl: "mięso kebab",
      sk: "kebabové mäso",
      cs: "kebabové maso",
    },
    topping: "kebab",
    meat: true,
  },
  pollo: {
    name: {
      it: "pollo",
      en: "chicken",
      de: "Hähnchen",
      pl: "kurczak",
      sk: "kuracie mäso",
      cs: "kuřecí maso",
    },
    meat: true,
  },
  tonno: {
    name: { it: "tonno", en: "tuna", de: "Thunfisch", pl: "tuńczyk", sk: "tuniak", cs: "tuňák" },
    allergens: ["pesce"],
    topping: "tuna",
    fish: true,
  },
  acciughe: {
    name: {
      it: "acciughe",
      en: "anchovies",
      de: "Sardellen",
      pl: "anchois",
      sk: "ančovičky",
      cs: "ančovičky",
    },
    allergens: ["pesce"],
    topping: "anchovy",
    fish: true,
  },
  salmone: {
    name: { it: "salmone", en: "salmon", de: "Lachs", pl: "łosoś", sk: "losos", cs: "losos" },
    allergens: ["pesce"],
    topping: "salmon",
    fish: true,
  },
  gamberi: {
    name: { it: "gamberi", en: "prawns", de: "Garnelen", pl: "krewetki", sk: "krevety", cs: "krevety" },
    allergens: ["crostacei"],
    topping: "shrimp",
    fish: true,
  },
  uovo: {
    name: { it: "uovo", en: "egg", de: "Ei", pl: "jajko", sk: "vajce", cs: "vejce" },
    allergens: ["uova"],
    topping: "egg",
  },
  gorgonzola: {
    name: {
      it: "gorgonzola",
      en: "gorgonzola",
      de: "Gorgonzola",
      pl: "gorgonzola",
      sk: "gorgonzola",
      cs: "gorgonzola",
    },
    allergens: ["latte"],
    topping: "gorgonzola",
  },
  grana: {
    name: { it: "grana", en: "grana cheese", de: "Grana", pl: "ser grana", sk: "syr grana", cs: "sýr grana" },
    allergens: ["latte"],
    topping: "grana",
  },
  parmigiano: {
    name: {
      it: "parmigiano",
      en: "parmesan",
      de: "Parmesan",
      pl: "parmezan",
      sk: "parmezán",
      cs: "parmazán",
    },
    allergens: ["latte"],
    topping: "grana",
  },
  ricotta: {
    name: { it: "ricotta", en: "ricotta", de: "Ricotta", pl: "ricotta", sk: "ricotta", cs: "ricotta" },
    allergens: ["latte"],
    topping: "ricotta",
  },
  taleggio: {
    name: { it: "taleggio", en: "taleggio", de: "Taleggio", pl: "taleggio", sk: "taleggio", cs: "taleggio" },
    allergens: ["latte"],
    topping: "cheese",
  },
  provola: {
    name: { it: "provola", en: "provola", de: "Provola", pl: "provola", sk: "provola", cs: "provola" },
    allergens: ["latte"],
    topping: "cheese",
  },
  edamer: {
    name: { it: "edamer", en: "edam", de: "Edamer", pl: "edam", sk: "eidam", cs: "eidam" },
    allergens: ["latte"],
    topping: "cheese",
  },
  "formaggi-misti": {
    name: {
      it: "formaggi misti",
      en: "mixed cheeses",
      de: "verschiedene Käsesorten",
      pl: "mieszanka serów",
      sk: "zmes syrov",
      cs: "směs sýrů",
    },
    allergens: ["latte"],
    topping: "cheese",
  },
  panna: {
    name: { it: "panna", en: "cream", de: "Sahne", pl: "śmietanka", sk: "smotana", cs: "smetana" },
    allergens: ["latte"],
  },
  funghi: {
    name: {
      it: "funghi champignon",
      en: "mushrooms",
      de: "Champignons",
      pl: "pieczarki",
      sk: "šampiňóny",
      cs: "žampiony",
    },
    topping: "mushroom",
  },
  porcini: {
    name: {
      it: "funghi porcini",
      en: "porcini mushrooms",
      de: "Steinpilze",
      pl: "borowiki",
      sk: "dubáky",
      cs: "hřiby",
    },
    topping: "porcini",
  },
  carciofi: {
    name: {
      it: "carciofi",
      en: "artichokes",
      de: "Artischocken",
      pl: "karczochy",
      sk: "artičoky",
      cs: "artyčoky",
    },
    topping: "artichoke",
  },
  peperoni: {
    name: { it: "peperoni", en: "peppers", de: "Paprika", pl: "papryka", sk: "paprika", cs: "paprika" },
    topping: "pepper",
  },
  cipolla: {
    name: { it: "cipolla", en: "onion", de: "Zwiebeln", pl: "cebula", sk: "cibuľa", cs: "cibule" },
    topping: "onion",
  },
  olive: {
    name: { it: "olive", en: "olives", de: "Oliven", pl: "oliwki", sk: "olivy", cs: "olivy" },
    topping: "olive",
  },
  capperi: {
    name: { it: "capperi", en: "capers", de: "Kapern", pl: "kapary", sk: "kapary", cs: "kapary" },
    topping: "capers",
  },
  melanzane: {
    name: { it: "melanzane", en: "aubergine", de: "Auberginen", pl: "bakłażan", sk: "baklažán", cs: "lilek" },
    topping: "eggplant",
  },
  zucchine: {
    name: { it: "zucchine", en: "courgettes", de: "Zucchini", pl: "cukinia", sk: "cuketa", cs: "cuketa" },
    topping: "zucchini",
  },
  spinaci: {
    name: { it: "spinaci", en: "spinach", de: "Spinat", pl: "szpinak", sk: "špenát", cs: "špenát" },
    topping: "spinach",
  },
  rucola: {
    name: { it: "rucola", en: "rocket", de: "Rucola", pl: "rukola", sk: "rukola", cs: "rukola" },
    topping: "rocket",
  },
  radicchio: {
    name: {
      it: "radicchio",
      en: "radicchio",
      de: "Radicchio",
      pl: "radicchio",
      sk: "čakanka",
      cs: "čekanka",
    },
    topping: "radicchio",
  },
  pomodorini: {
    name: {
      it: "pomodorini",
      en: "cherry tomatoes",
      de: "Kirschtomaten",
      pl: "pomidorki koktajlowe",
      sk: "cherry paradajky",
      cs: "cherry rajčata",
    },
    topping: "cherrytomato",
  },
  asparagi: {
    name: { it: "asparagi", en: "asparagus", de: "Spargel", pl: "szparagi", sk: "špargľa", cs: "chřest" },
    topping: "asparagus",
  },
  mais: {
    name: { it: "mais", en: "sweetcorn", de: "Mais", pl: "kukurydza", sk: "kukurica", cs: "kukuřice" },
    topping: "corn",
  },
  patate: {
    name: { it: "patate", en: "potatoes", de: "Kartoffeln", pl: "ziemniaki", sk: "zemiaky", cs: "brambory" },
    topping: "potato",
  },
  patatine: {
    name: {
      it: "patatine fritte",
      en: "fries",
      de: "Pommes frites",
      pl: "frytki",
      sk: "hranolky",
      cs: "hranolky",
    },
    topping: "fries",
  },
  rosmarino: {
    name: { it: "rosmarino", en: "rosemary", de: "Rosmarin", pl: "rozmaryn", sk: "rozmarín", cs: "rozmarýn" },
    topping: "rosemary",
  },
  noci: {
    name: {
      it: "noci",
      en: "walnuts",
      de: "Walnüsse",
      pl: "orzechy włoskie",
      sk: "vlašské orechy",
      cs: "vlašské ořechy",
    },
    allergens: ["fruttaGuscio"],
    topping: "walnut",
  },
  insalata: {
    name: {
      it: "insalata verde",
      en: "green salad",
      de: "Blattsalat",
      pl: "sałata",
      sk: "hlávkový šalát",
      cs: "hlávkový salát",
    },
  },
  carote: { name: { it: "carote", en: "carrots", de: "Karotten", pl: "marchew", sk: "mrkva", cs: "mrkev" } },
  nutella: {
    name: { it: "Nutella", en: "Nutella", de: "Nutella", pl: "Nutella", sk: "Nutella", cs: "Nutella" },
    allergens: ["latte", "fruttaGuscio", "soia"],
    topping: "nutella",
  },
};
