export type Size = "200ml" | "300ml" | "400ml" | "500ml";
export type PaymentMethod = "pix" | "card" | "cash";

export type ProductOption = {
  id: string;
  label: string;
  price: number;
};

export type Product = {
  id: number;
  name: string;
  description: string;
  options: ProductOption[];
  image: string;
  category?: string;
  available?: boolean;
  customizable?: boolean;
};

export type CartItem = {
  product: Product;
  option: ProductOption;
  quantity: number;
  addons: string[];
};

export type AddonCategory = "sauce" | "complement" | "fruit";
export type Addon = {
  id: string;
  name: string;
  price: number;
  category: AddonCategory;
};

const bowlImage = "/gr-acai-bowl.jpeg";
const bowlOptions: ProductOption[] = [
  { id: "size-200ml", label: "200 ml", price: 10 },
  { id: "size-300ml", label: "300 ml", price: 16 },
  { id: "size-400ml", label: "400 ml", price: 19 },
  { id: "size-500ml", label: "500 ml", price: 22 },
];

export const whatsappNumber = "5527988389620";

export const products: Product[] = [
  {
    id: 1,
    name: "GR Açaí tradicional",
    description: "Cremoso, refrescante e cheio de sabor.",
    options: bowlOptions,
    image: bowlImage,
  },
  {
    id: 2,
    name: "Morango & açaí",
    description: "Açaí geladinho com morango fresquinho.",
    options: bowlOptions,
    image: bowlImage,
  },
  {
    id: 3,
    name: "Banana & granola",
    description: "A combinação cremosa que dá vontade de repetir.",
    options: bowlOptions,
    image: bowlImage,
  },
  {
    id: 4,
    name: "Açaí tropical",
    description: "Escolha suas frutas e monte do seu jeito.",
    options: bowlOptions,
    image: bowlImage,
  },
  {
    id: 5,
    name: "Paçoca & leite em pó",
    description: "Uma mistura cremosa com gostinho de infância.",
    options: bowlOptions,
    image: bowlImage,
  },
  {
    id: 6,
    name: "Açaí com confeti",
    description: "Colorido, docinho e cheio de personalidade.",
    options: bowlOptions,
    image: bowlImage,
  },
];

export const sizeOptions: Size[] = ["200ml", "300ml", "400ml", "500ml"];

export const sizeCardTitles: Record<Size, string> = {
  "200ml": "Pitadinha de alegria",
  "300ml": "Clássico da casa",
  "400ml": "Uma pausa bem servida",
  "500ml": "Copão da felicidade",
};

export const sizeDescriptions: Record<Size, string> = {
  "200ml": "Sua dose leve de açaí cremoso pra matar a vontade e adoçar o dia.",
  "300ml": "Nosso clássico na medida certa, cremoso do começo ao fim.",
  "400ml": "Mais colheradas pra curtir e espaço pra caprichar nos complementos.",
  "500ml": "Pra aproveitar sem pressa, até a última colherada.",
};

export const sizeCardImages: Record<Size, string> = {
  "200ml": "/acai-card-200.jpg",
  "300ml": "/acai-card-300.jpg",
  "400ml": "/acai-card-400.jpg",
  "500ml": "/acai-card-500.jpg",
};

export const addons: Addon[] = [
  { id: "calda", name: "Calda de morango", price: 0, category: "sauce" },
  { id: "calda-chocolate", name: "Calda de chocolate", price: 0, category: "sauce" },
  { id: "chocolate", name: "Chocolate bits", price: 0, category: "complement" },
  { id: "chantilly", name: "Chantilly", price: 0, category: "complement" },
  { id: "condensado", name: "Leite condensado", price: 0, category: "sauce" },
  { id: "pacoca", name: "Paçoca", price: 0, category: "complement" },
  { id: "leite-em-po", name: "Leite em pó", price: 0, category: "complement" },
  { id: "confeti", name: "Confeti", price: 0, category: "complement" },
  { id: "granola", name: "Granola", price: 0, category: "complement" },
  { id: "nutella", name: "Nutella original", price: 4, category: "complement" },
  { id: "banana", name: "Banana", price: 0, category: "fruit" },
  { id: "uva", name: "Uva", price: 0, category: "fruit" },
  { id: "morango", name: "Morango", price: 0, category: "fruit" },
  { id: "manga", name: "Manga", price: 0, category: "fruit" },
];

export const addonCategories: { id: AddonCategory; title: string }[] = [
  { id: "sauce", title: "Caldas" },
  { id: "complement", title: "Complementos" },
  { id: "fruit", title: "Frutas" },
];

export const money = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const isRestrictedAcaiOption = (product: Product, optionId: string) =>
  product.category === "Açaí" && optionId === "size-200ml";

export const getAddonPrice = (id: string, catalog: Addon[] = addons) =>
  catalog.find((addon) => addon.id === id)?.price ?? 0;

export const getAddonName = (id: string, catalog: Addon[] = addons) =>
  catalog.find((addon) => addon.id === id)?.name;
