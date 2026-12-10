"use client";

import { useEffect, useId, useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { AnnouncementBar } from "./announcement-bar";
import { BenefitsSection } from "./benefits-section";
import { CartDrawer } from "./cart-drawer";
import { DeliveryBanner } from "./delivery-banner";
import { HeroSection } from "./hero-section";
import { ProductMenu } from "./product-menu";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import {
  getAddonName,
  getAddonPrice,
  money,
  products,
  whatsappNumber,
  type CartItem,
  type PaymentMethod,
  type Product,
  type Size,
} from "../lib/catalog";
import { getCartSnapshot, getServerCartSnapshot, parseCart, subscribeToCart } from "../lib/cart";

export function Storefront() {
  const generatedOrderId = useId().replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const [lightMode, setLightMode] = useState(false);
  const [activeSection, setActiveSection] = useState("inicio");

  useEffect(() => {
    document.documentElement.dataset.theme = lightMode ? "light" : "dark";
  }, [lightMode]);

  useEffect(() => {
    const sections = ["inicio", "sobre", "cardapio"]
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null);
    let frame = 0;
    const updateActiveSection = () => {
      frame = 0;
      const headerBottom = document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0;
      const activeLine = Math.max(120, headerBottom + 45);
      const currentSection = sections
        .filter((section) => section.getBoundingClientRect().top <= activeLine)
        .at(-1);
      if (currentSection) setActiveSection(currentSection.id);
    };
    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updateActiveSection);
    };

    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const [selectedSizes, setSelectedSizes] = useState<Record<number, Size>>({});
  const [selectedAddons, setSelectedAddons] = useState<Record<number, string[]>>({});
  const [customizingProductId, setCustomizingProductId] = useState<number | null>(null);
  const cartSnapshot = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getServerCartSnapshot,
  );
  const cart = useMemo(() => parseCart(cartSnapshot), [cartSnapshot]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("pix");
  const [orderComplete, setOrderComplete] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");
  const [orderSequence, setOrderSequence] = useState(0);
  const [whatsappOrderUrl, setWhatsappOrderUrl] = useState("");

  function setCart(update: (current: CartItem[]) => CartItem[]) {
    const current = parseCart(getCartSnapshot());
    const next = update(current);
    window.localStorage.setItem(
      "gracai-cart",
      JSON.stringify(
        next.map((item) => ({
          product: { id: item.product.id },
          size: item.size,
          quantity: item.quantity,
          addons: item.addons,
        })),
      ),
    );
    window.dispatchEvent(new Event("gracai-cart-change"));
  }

  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce(
    (total, item) =>
      total +
      (item.product.prices[item.size] +
        item.addons.reduce((sum, id) => sum + getAddonPrice(id), 0)) *
        item.quantity,
    0,
  );
  const total = subtotal;
  const customizingProduct = products.find((product) => product.id === customizingProductId);
  const customizationTotal = customizingProduct
    ? customizingProduct.prices[selectedSizes[customizingProduct.id] ?? "300ml"] +
      (selectedAddons[customizingProduct.id] ?? []).reduce(
        (sum, id) => sum + getAddonPrice(id),
        0,
      )
    : 0;

  function addToCart(product: Product, size: Size) {
    setSelectedSizes((current) => ({ ...current, [product.id]: size }));
    setSelectedAddons((current) => ({ ...current, [product.id]: [] }));
    setCustomizingProductId(product.id);
    setCartOpen(true);
    setCheckoutOpen(false);
    setOrderComplete(false);
  }

  function selectSize(productId: number, size: Size) {
    setSelectedSizes((current) => ({ ...current, [productId]: size }));
    if (size === "200ml") {
      setSelectedAddons((current) => ({
        ...current,
        [productId]: (current[productId] ?? []).slice(0, 1),
      }));
    }
  }

  function toggleAddon(productId: number, addonId: string) {
    const size = selectedSizes[productId] ?? "300ml";
    setSelectedAddons((current) => {
      const currentIds = current[productId] ?? [];
      if (currentIds.includes(addonId)) {
        return {
          ...current,
          [productId]: currentIds.filter((id) => id !== addonId),
        };
      }
      if (size === "200ml" && currentIds.length >= 1) return current;
      return { ...current, [productId]: [...currentIds, addonId] };
    });
  }

  function confirmAddToCart() {
    const product = products.find((item) => item.id === customizingProductId);
    if (!product) return;
    const size = selectedSizes[product.id] ?? "300ml";
    const selected = [...(selectedAddons[product.id] ?? [])]
      .slice(0, size === "200ml" ? 1 : undefined)
      .sort();
    const addonKey = selected.join(",");
    setCart((current) => {
      const existing = current.find(
        (item) =>
          item.product.id === product.id &&
          item.size === size &&
          [...item.addons].sort().join(",") === addonKey,
      );
      if (existing) {
        return current.map((item) =>
          item.product.id === product.id &&
          item.size === size &&
          [...item.addons].sort().join(",") === addonKey
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [...current, { product, size, quantity: 1, addons: selected }];
    });
    setCustomizingProductId(null);
  }

  function changeQuantity(productId: number, size: Size, itemAddons: string[], amount: number) {
    setCart((current) =>
      current
        .map((item) =>
          item.product.id === productId &&
          item.size === size &&
          [...item.addons].sort().join(",") === [...itemAddons].sort().join(",")
            ? { ...item, quantity: item.quantity + amount }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  function finishOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const nextOrderNumber = `${generatedOrderId}-${orderSequence + 1}`;
    const orderLines = cart.map((item) => {
      const itemPrice = item.product.prices[item.size] +
        item.addons.reduce((sum, id) => sum + getAddonPrice(id), 0);
      const extras = item.addons.map(getAddonName).filter(Boolean);
      return `• ${item.quantity}x ${item.product.name} ${item.size} — ${money(itemPrice * item.quantity)}\n  Complementos: ${extras.length ? extras.join(", ") : "Nenhum"}`;
    });
    const paymentLabel =
      paymentMethod === "pix" ? "Pix" : paymentMethod === "card" ? "Cartão" : "Dinheiro";
    const message = [
      `Pedido #${nextOrderNumber} · GR Açaí 💜`,
      `Nome: ${formData.get("name")}`,
      `Celular: ${formData.get("phone")}`,
      "",
      "Itens:",
      ...orderLines,
      "",
      `Forma de pagamento: ${paymentLabel} (na retirada)`,
      "Retirada: no estabelecimento — Morro da Caixa d’água.",
      `Total: ${money(total)}`,
    ].join("\n");
    const orderUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    setWhatsappOrderUrl(orderUrl);
    window.location.assign(orderUrl);
    setOrderNumber(nextOrderNumber);
    setOrderSequence((sequence) => sequence + 1);
    setOrderComplete(true);
    setCheckoutOpen(false);
    setCart(() => []);
  }

  return (
    <main className={`site-shell ${lightMode ? "theme-light" : ""}`}>
      <AnnouncementBar />
      <SiteHeader
        activeSection={activeSection}
        itemCount={itemCount}
        lightMode={lightMode}
        onToggleTheme={() => setLightMode((current) => !current)}
        onOpenCart={() => {
          setCartOpen(true);
          setCheckoutOpen(false);
          setOrderComplete(false);
        }}
      />
      <HeroSection image={products[0].image} />
      <BenefitsSection />
      <ProductMenu product={products[0]} onChooseSize={(size) => addToCart(products[0], size)} />
      <DeliveryBanner whatsappNumber={whatsappNumber} />
      <SiteFooter whatsappNumber={whatsappNumber} />
      {cartOpen && (
        <CartDrawer
          cart={cart}
          checkoutOpen={checkoutOpen}
          customizationTotal={customizationTotal}
          customizingProduct={customizingProduct}
          itemCount={itemCount}
          orderComplete={orderComplete}
          orderNumber={orderNumber}
          paymentMethod={paymentMethod}
          selectedAddons={selectedAddons}
          selectedSizes={selectedSizes}
          subtotal={subtotal}
          total={total}
          whatsappOrderUrl={whatsappOrderUrl}
          onChangeQuantity={changeQuantity}
          onClose={() => setCartOpen(false)}
          onCloseCheckout={() => setCheckoutOpen(false)}
          onCloseCustomization={() => setCustomizingProductId(null)}
          onFinishOrder={finishOrder}
          onOpenCheckout={() => setCheckoutOpen(true)}
          onPaymentMethodChange={setPaymentMethod}
          onSelectSize={(size) => {
            if (customizingProduct) selectSize(customizingProduct.id, size);
          }}
          onToggleAddon={(addonId) => {
            if (customizingProduct) toggleAddon(customizingProduct.id, addonId);
          }}
          onConfirmAddToCart={confirmAddToCart}
          onBackToStore={() => {
            setCartOpen(false);
            setOrderComplete(false);
          }}
        />
      )}
    </main>
  );
}
