import { addons, products, sizeOptions, type CartItem, type Size } from "./catalog";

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

export function parseCart(snapshot: string): CartItem[] {
  try {
    const stored: unknown = JSON.parse(snapshot);
    if (!Array.isArray(stored)) return [];

    return stored.flatMap((entry): CartItem[] => {
      if (!isRecord(entry) || !isRecord(entry.product)) return [];
      const productId = entry.product.id;
      const product = products.find((candidate) => candidate.id === productId);
      if (
        !product ||
        typeof entry.size !== "string" ||
        !sizeOptions.some((size) => size === entry.size) ||
        typeof entry.quantity !== "number" ||
        !Number.isInteger(entry.quantity) ||
        entry.quantity < 1
      ) {
        return [];
      }

      return [{
        product,
        size: entry.size as Size,
        quantity: entry.quantity,
        addons: Array.isArray(entry.addons)
          ? [...new Set(entry.addons.filter(
              (id): id is string =>
                typeof id === "string" && addons.some((addon) => addon.id === id),
            ))].slice(0, entry.size === "200ml" ? 1 : undefined)
          : [],
      }];
    });
  } catch {
    return [];
  }
}
