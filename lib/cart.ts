import {
  addons,
  isRestrictedAcaiOption,
  products,
  type CartItem,
} from "./catalog";

export function subscribeToCart(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener("gracai-cart-change", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("gracai-cart-change", onChange);
  };
}

export function getCartSnapshot() {
  return window.localStorage.getItem("gracai-cart") ?? "[]";
}

export function getServerCartSnapshot() {
  return "[]";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseCart(
  snapshot: string,
  catalogProducts = products,
  catalogAddons = addons,
): CartItem[] {
  try {
    const stored: unknown = JSON.parse(snapshot);
    if (!Array.isArray(stored)) return [];

    return stored.flatMap((entry): CartItem[] => {
      if (!isRecord(entry) || !isRecord(entry.product)) return [];
      const productId = entry.product.id;
      const product = catalogProducts.find((candidate) => candidate.id === productId);
      const optionId =
        typeof entry.optionId === "string"
          ? entry.optionId
          : typeof entry.size === "string"
            ? `size-${entry.size}`
            : "";
      const option = product?.options.find((candidate) => candidate.id === optionId);
      if (
        !product ||
        !option ||
        typeof entry.quantity !== "number" ||
        !Number.isInteger(entry.quantity) ||
        entry.quantity < 1
      ) {
        return [];
      }

      return [{
        product,
        option,
        quantity: entry.quantity,
        addons: Array.isArray(entry.addons)
          ? [...new Set(entry.addons.filter(
              (id): id is string =>
                typeof id === "string" && catalogAddons.some((addon) => addon.id === id),
            ))].slice(0, isRestrictedAcaiOption(product, option.id) ? 1 : undefined)
          : [],
      }];
    });
  } catch {
    return [];
  }
}
