import {
  addons,
  products,
  sizeOptions,
  type Addon,
  type AddonCategory,
  type Product,
  type ProductOption,
  type Size,
} from "./catalog";

export type ManagedProduct = Product & {
  category: string;
  available: boolean;
  customizable: boolean;
};

export type ManagedAddon = Addon & {
  available: boolean;
};

export type StorePageContent = {
  announcement: string;
  heroEyebrow: string;
  heroTitle: string;
  heroAccent: string;
  heroDescription: string;
  location: string;
  menuKicker: string;
  menuTitle: string;
  menuDescription: string;
  bannerTitle: string;
  bannerDescription: string;
};

export type StoreOpeningDay = {
  weekday: number;
  open: boolean;
  opensAt: string;
  closesAt: string;
};

export type AdminStoreData = {
  products: ManagedProduct[];
  addons: ManagedAddon[];
  content: StorePageContent;
  openingHours: StoreOpeningDay[];
};

export type WhatsAppRequest = {
  id: string;
  createdAt: string;
  total: number;
  items: {
    name: string;
    optionLabel: string;
    quantity: number;
    addons: string[];
  }[];
};

export const adminStoreStorageKey = "gracai-admin-store";
export const requestsStorageKey = "gracai-whatsapp-requests";

export const defaultAdminStoreData: AdminStoreData = {
  products: products.map((product) => ({
    ...product,
    category: "Açaí",
    available: product.id === 1,
    customizable: true,
  })),
  addons: addons.map((addon) => ({ ...addon, available: true })),
  openingHours: Array.from({ length: 7 }, (_, weekday) => ({
    weekday,
    open: true,
    opensAt: "09:00",
    closesAt: "22:00",
  })),
  content: {
    announcement: "Bateu vontade de açaí? Chama a gente no WhatsApp",
    heroEyebrow: "O GR AÇAÍ CHEGOU",
    heroTitle: "Bateu vontade",
    heroAccent: "açaí?",
    heroDescription:
      "Cremoso, refrescante e cheio de sabor. Feito com carinho pra compartilhar com quem você ama.",
    location: "Morro da Caixa d’água",
    menuKicker: "AÇAÍ É AQUI!",
    menuTitle: "Escolha sua opção favorita.",
    menuDescription: "Escolha uma opção disponível e personalize com seus adicionais favoritos.",
    bannerTitle: "Bateu vontade? Peça seu açaí!",
    bannerDescription: "Faça seu pedido por no nosso cardápio e retire no estabelecimento.",
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isSize(value: unknown): value is Size {
  return typeof value === "string" && sizeOptions.some((size) => size === value);
}

function isAddonCategory(value: unknown): value is AddonCategory {
  return value === "sauce" || value === "complement" || value === "fruit";
}

function isLegacyPrices(value: unknown): value is Record<Size, number> {
  return (
    isRecord(value) &&
    sizeOptions.every(
      (size) => typeof value[size] === "number" && Number.isFinite(value[size]) && value[size] >= 0,
    )
  );
}

function parseProductOptions(value: Record<string, unknown>): ProductOption[] {
  const rawOptions = value.options;
  if (Array.isArray(rawOptions)) {
    const options = rawOptions.map((option): ProductOption => {
      if (
        !isRecord(option) ||
        typeof option.id !== "string" ||
        !option.id.trim() ||
        typeof option.label !== "string" ||
        !option.label.trim() ||
        typeof option.price !== "number" ||
        !Number.isFinite(option.price) ||
        option.price < 0
      ) {
        throw new Error("O catálogo salvo contém uma opção de produto inválida.");
      }

      return { id: option.id, label: option.label, price: option.price };
    });
    if (!options.length || new Set(options.map((option) => option.id)).size !== options.length) {
      throw new Error("Cada produto precisa ter opções únicas e ao menos uma opção.");
    }
    return options;
  }

  const legacyPrices = value.prices;
  if (isLegacyPrices(legacyPrices)) {
    return sizeOptions.map((size) => ({
      id: `size-${size}`,
      label:
        isRecord(value.optionLabels) && typeof value.optionLabels[size] === "string"
          ? value.optionLabels[size]
          : size.replace("ml", " ml"),
      price: legacyPrices[size],
    }));
  }

  throw new Error("O catálogo salvo contém um produto sem opções válidas.");
}

function parseManagedProduct(value: unknown): ManagedProduct {
  if (!isRecord(value)) {
    throw new Error("O catálogo salvo contém um produto inválido.");
  }

  const options = parseProductOptions(value);
  if (
    typeof value.id !== "number" ||
    !Number.isInteger(value.id) ||
    typeof value.name !== "string" ||
    typeof value.description !== "string" ||
    typeof value.image !== "string" ||
    typeof value.category !== "string" ||
    typeof value.available !== "boolean" ||
    typeof value.customizable !== "boolean"
  ) {
    throw new Error("O catálogo salvo contém um produto inválido.");
  }

  return {
    id: value.id,
    name: value.name,
    description: value.description,
    image: value.image,
    options,
    category: value.category,
    available: value.available,
    customizable: value.customizable,
  };
}

function parseManagedAddon(value: unknown): ManagedAddon {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    typeof value.price !== "number" ||
    !Number.isFinite(value.price) ||
    value.price < 0 ||
    !isAddonCategory(value.category) ||
    typeof value.available !== "boolean"
  ) {
    throw new Error("O catálogo salvo contém um ingrediente inválido.");
  }

  return {
    id: value.id,
    name: value.name,
    price: value.price,
    category: value.id === "condensado" && value.category === "complement" ? "sauce" : value.category,
    available: value.available,
  };
}

function parsePageContent(value: unknown): StorePageContent {
  if (!isRecord(value)) {
    throw new Error("O conteúdo da página salvo está inválido.");
  }

  const readString = (key: keyof StorePageContent) => {
    const field = value[key];
    if (typeof field !== "string") {
      throw new Error("O conteúdo da página salvo está inválido.");
    }
    return field;
  };

  return {
    announcement: readString("announcement"),
    heroEyebrow: readString("heroEyebrow"),
    heroTitle: readString("heroTitle"),
    heroAccent: readString("heroAccent"),
    heroDescription: readString("heroDescription"),
    location: readString("location"),
    menuKicker: readString("menuKicker"),
    menuTitle: readString("menuTitle"),
    menuDescription: readString("menuDescription"),
    bannerTitle: readString("bannerTitle"),
    bannerDescription: readString("bannerDescription"),
  };
}

function parseOpeningHours(value: unknown): StoreOpeningDay[] {
  if (value === undefined) return defaultAdminStoreData.openingHours ?? [];
  if (!Array.isArray(value) || value.length !== 7) {
    throw new Error("Os horários de funcionamento salvos estão inválidos.");
  }
  const days = value.map((entry): StoreOpeningDay => {
    if (
      !isRecord(entry) || !Number.isInteger(entry.weekday) ||
      typeof entry.weekday !== "number" || entry.weekday < 0 || entry.weekday > 6 ||
      typeof entry.open !== "boolean" ||
      typeof entry.opensAt !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(entry.opensAt) ||
      typeof entry.closesAt !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(entry.closesAt)
    ) throw new Error("Os horários de funcionamento salvos estão inválidos.");
    return { weekday: entry.weekday, open: entry.open, opensAt: entry.opensAt, closesAt: entry.closesAt };
  });
  if (new Set(days.map((day) => day.weekday)).size !== 7) {
    throw new Error("Os dias de funcionamento salvos estão inválidos.");
  }
  return days.sort((a, b) => a.weekday - b.weekday);
}

export function parseAdminStoreData(snapshot: string | null): AdminStoreData | null {
  if (!snapshot) return null;

  const value: unknown = JSON.parse(snapshot);
  if (
    !isRecord(value) ||
    !Array.isArray(value.products) ||
    !Array.isArray(value.addons)
  ) {
    throw new Error("Os dados administrativos salvos estão inválidos.");
  }

  return {
    products: value.products.map(parseManagedProduct),
    addons: value.addons.map(parseManagedAddon),
    content: parsePageContent(value.content),
    openingHours: parseOpeningHours(value.openingHours),
  };
}

export function parseWhatsAppRequests(snapshot: string | null): WhatsAppRequest[] {
  if (!snapshot) return [];

  const value: unknown = JSON.parse(snapshot);
  if (!Array.isArray(value)) {
    throw new Error("O histórico de pedidos salvo está inválido.");
  }

  return value.map((entry): WhatsAppRequest => {
    if (
      !isRecord(entry) ||
      typeof entry.id !== "string" ||
      typeof entry.createdAt !== "string" ||
      !Number.isFinite(Date.parse(entry.createdAt)) ||
      typeof entry.total !== "number" ||
      !Number.isFinite(entry.total) ||
      entry.total < 0 ||
      !Array.isArray(entry.items)
    ) {
      throw new Error("O histórico contém um pedido inválido.");
    }

    const items = entry.items.map((item) => {
      if (
        !isRecord(item) ||
        typeof item.name !== "string" ||
        (item.optionLabel !== undefined && typeof item.optionLabel !== "string") ||
        (item.sizeLabel !== undefined && typeof item.sizeLabel !== "string") ||
        (item.optionLabel === undefined &&
          item.sizeLabel === undefined &&
          !isSize(item.size)) ||
        typeof item.quantity !== "number" ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        !Array.isArray(item.addons) ||
        !item.addons.every((addon) => typeof addon === "string")
      ) {
        throw new Error("O histórico contém um item de pedido inválido.");
      }

      return {
        name: item.name,
        optionLabel:
          typeof item.optionLabel === "string"
            ? item.optionLabel
            : typeof item.sizeLabel === "string"
              ? item.sizeLabel
              : String(item.size),
        quantity: item.quantity,
        addons: item.addons,
      };
    });

    return {
      id: entry.id,
      createdAt: entry.createdAt,
      total: entry.total,
      items,
    };
  });
}
