// ============================================================
//  TES PRODUITS : ajoute, supprime ou modifie un bloc { ... }
//  (pour l'instant un seul produit ; pour en ajouter un, copie le bloc
//   entier de { à }, colle-le juste après et change les valeurs)
//  - slug : l'adresse de la page (minuscules, tirets, sans accent)
//  - price : en centimes (3900 = 39,00 €)
//  - image : un fichier dans public/products/
//  - accent : la couleur de la gamme
//  - stock : 0 = épuisé ; null = stock non suivi
//  - bestseller : true = mis en avant
//  ⚠️ Textes : bénéfices concrets et vérifiables uniquement,
//     aucune promesse de minceur ni de soin médical.
// ============================================================

export type Product = {
  slug: string;
  name: string;
  range: string;
  category: string;
  price: number;
  image: string;
  accent: string;
  short: string;
  description: string;
  benefits: string[];
  ritual: string;
  ingredients: string;
  size: string;
  stock: number | null;
  bestseller?: boolean;
  warning?: string;
};

const lunaR10Composition = "Formule sans eau pour 100 g (100 %) : huile d'amande douce (Prunus Amygdalus Dulcis Oil) 48 %, beurre de karité (Butyrospermum Parkii Butter) 25 %, triglycérides caprylique/caprique (Caprylic/Capric Triglyceride) 17 %, squalane 5 %, cire de candelilla (Euphorbia Cerifera Wax) 4 %, vitamine E (Tocopherol) 1 %.";
const lunaR20Composition = "Formule sans eau pour 100 g (100 %) : beurre de karité (Butyrospermum Parkii Butter) 45 %, huile d'amande douce (Prunus Amygdalus Dulcis Oil) 30 %, triglycérides caprylique/caprique (Caprylic/Capric Triglyceride) 10 %, cire de candelilla (Euphorbia Cerifera Wax) 9 %, squalane 5 %, vitamine E (Tocopherol) 1 %.";
const lunaBodyButterWarning = "À usage externe uniquement. Évitez les yeux, les muqueuses et la peau abîmée. Avant la première utilisation, faites un test de 24 h dans le pli du coude. Contient des fruits à coque (amande, karité). Conservez à l'abri de la chaleur et de la lumière.";

export const products: Product[] = [
  {
    slug: "pack-luna-r10",
    name: "Pack Luna R10",
    range: "Rituel corps",
    category: "Packs",
    price: 9500,
    image: "/products/coffret.svg",
    accent: "#73D9D0",
    short: "Beurre corporel Luna R10 de 100 g avec spatule, gant de massage et carte.",
    description: "Le pack réunit un pot de beurre corporel Luna R10 de 100 g, une spatule en bois, un gant de massage en coton, une carte d'utilisation et une pochette cadeau. Le beurre a une texture souple sans eau, à base d'huile d'amande douce, de beurre de karité, de triglycérides caprylique/caprique, de squalane, de cire de candelilla et de vitamine E. Il nourrit, adoucit et laisse la peau confortable, sans effet gras.",
    benefits: ["Beurre corporel Luna R10", "Spatule en bois et gant de massage en coton", "Carte d'utilisation et pochette cadeau"],
    ritual: "Après la douche, sur peau propre et légèrement humide, prélevez une noisette avec la spatule, faites-la chauffer entre vos paumes, puis massez avec le gant sur les bras, les jambes et le dos jusqu'à absorption, une fois par jour.",
    ingredients: lunaR10Composition,
    size: "100 g + spatule, gant, carte et pochette",
    stock: null,
    warning: lunaBodyButterWarning,
  },
  {
    slug: "pack-luna-r20",
    name: "Pack Luna R20",
    range: "Rituel corps",
    category: "Packs",
    price: 17000,
    image: "/products/coffret.svg",
    accent: "#B7A1E8",
    short: "Beurre corporel Luna R20 de 100 g avec spatule, rouleau de massage et carte.",
    description: "Le pack réunit un pot de beurre corporel Luna R20 de 100 g, une spatule en bois, un rouleau de massage en bois pour les jambes, une carte d'utilisation et une pochette cadeau. Sa texture dense contient davantage de beurre de karité et de cire de candelilla, associés à l'huile d'amande douce, aux triglycérides caprylique/caprique, au squalane et à la vitamine E. Il nourrit et apporte un confort durable aux zones qui tirent, comme les coudes, les genoux et les talons.",
    benefits: ["Beurre corporel Luna R20", "Spatule et rouleau de massage en bois", "Carte d'utilisation et pochette cadeau"],
    ritual: "Prélevez une petite quantité avec la spatule, faites-la chauffer entre vos paumes, puis étalez-la sur peau propre et légèrement humide, une à deux fois par jour. Passez ensuite le rouleau sur les jambes pour un moment de détente.",
    ingredients: lunaR20Composition,
    size: "100 g + spatule, rouleau, carte et pochette",
    stock: null,
    warning: lunaBodyButterWarning,
  },
  {
    slug: "luna-r10",
    name: "Luna R10",
    range: "Soin corporel",
    category: "Beurres corporels",
    price: 8000,
    image: "/products/eclat.svg",
    accent: "#73D9D0",
    short: "Beurre corporel léger sans eau, 100 g, pour peaux normales à sèches.",
    description: "Un beurre corporel léger sans eau, formulé avec de l'huile d'amande douce, du beurre de karité, des triglycérides caprylique/caprique, du squalane, de la cire de candelilla et de la vitamine E.",
    benefits: ["Texture légère", "Pour peaux normales à sèches"],
    ritual: "Après la douche, sur peau propre et encore légèrement humide, faites chauffer une noisette entre les paumes puis massez jusqu'à absorption, une fois par jour.",
    ingredients: lunaR10Composition,
    size: "100 g",
    stock: null,
    warning: lunaBodyButterWarning,
  },
  {
    slug: "luna-r20",
    name: "Luna R20",
    range: "Soin corporel",
    category: "Beurres corporels",
    price: 15000,
    image: "/products/nuit.svg",
    accent: "#B7A1E8",
    short: "Beurre corporel riche sans eau, 100 g, pour peaux très sèches.",
    description: "La version riche de Luna R10, avec davantage de beurre de karité et de cire de candelilla pour une texture plus dense, adaptée aux peaux très sèches.",
    benefits: ["Texture dense", "Pour peaux très sèches"],
    ritual: "Après la douche, sur peau propre et légèrement humide, faites chauffer une petite quantité entre les paumes puis massez jusqu'à absorption. Appliquez une à deux fois par jour, notamment sur les coudes, les genoux et les talons.",
    ingredients: lunaR20Composition,
    size: "100 g",
    stock: null,
    warning: lunaBodyButterWarning,
  },
];

// ---- Ne pas modifier en dessous ----
export const getProduct = (slug: string) => products.find((p) => p.slug === slug);
