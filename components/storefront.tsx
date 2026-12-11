"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { AnnouncementBar } from "./announcement-bar";
import { AccountDialog, type CustomerProfile } from "./account-dialog";
import { AdminPanel } from "./admin-panel";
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
  isRestrictedAcaiOption,
  money,
  whatsappNumber,
  type CartItem,
  type PaymentMethod,
  type Product,
  type ProductOption,
} from "../lib/catalog";
import { getCartSnapshot, getServerCartSnapshot, parseCart, subscribeToCart } from "../lib/cart";
import {
  defaultAdminStoreData,
  parseAdminStoreData,
  parseWhatsAppRequests,
  type WhatsAppRequest,
} from "../lib/admin-data";
import {
  getAdminStoreSnapshot,
  getRequestsSnapshot,
  getServerAdminStoreSnapshot,
  getServerRequestsSnapshot,
  subscribeToAdminStore,
  subscribeToRequests,
} from "../lib/admin-store";
import { getSupabaseClient } from "../lib/supabase-client";
import {
  cacheAdminStore,
  cacheWhatsAppRequests,
  loadAdminDataAndMigrateLocal,
  loadPublicStorefront,
  loadSupabaseProfile,
  saveSupabaseOrder,
  saveSupabaseStorefront,
} from "../lib/supabase-persistence";

export function Storefront() {
  const [lightMode, setLightMode] = useState(false);
  const [activeSection, setActiveSection] = useState("inicio");
  const [accountOpen, setAccountOpen] = useState(false);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminSaveError, setAdminSaveError] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [orderSaving, setOrderSaving] = useState(false);
  const adminStoreSnapshot = useSyncExternalStore(
    subscribeToAdminStore,
    getAdminStoreSnapshot,
    getServerAdminStoreSnapshot,
  );
  const requestsSnapshot = useSyncExternalStore(
    subscribeToRequests,
    getRequestsSnapshot,
    getServerRequestsSnapshot,
  );
  const adminStoreResult = useMemo(() => {
    try {
      return {
        data: parseAdminStoreData(adminStoreSnapshot) ?? defaultAdminStoreData,
        error: "",
      };
    } catch {
      return {
        data: defaultAdminStoreData,
        error: "O catálogo salvo está inválido e não pôde ser carregado.",
      };
    }
  }, [adminStoreSnapshot]);
  const requestsResult = useMemo(() => {
    try {
      return { data: parseWhatsAppRequests(requestsSnapshot), error: "" };
    } catch {
      return {
        data: [] as WhatsAppRequest[],
        error: "O histórico salvo contém dados inválidos e não pôde ser carregado.",
      };
    }
  }, [requestsSnapshot]);
  const adminStore = adminStoreResult.data;
  const requests = requestsResult.data;
  const adminStorageError = adminSaveError || adminStoreResult.error || requestsResult.error;

  const openAdminPanel = useCallback(async () => {
    setAdminSaveError("");
    try {
      await loadAdminDataAndMigrateLocal();
      setAdminOpen(true);
    } catch (error) {
      console.error("Não foi possível carregar o painel administrativo do Supabase.", error);
      setAdminSaveError(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os dados administrativos do Supabase.",
      );
      throw error;
    }
  }, []);

  async function saveAdminStore(nextStore: typeof defaultAdminStoreData) {
    try {
      await saveSupabaseStorefront(nextStore);
      cacheAdminStore(nextStore);
      setAdminSaveError("");
      return true;
    } catch (error) {
      console.error("Não foi possível salvar as configurações administrativas.", error);
      setAdminSaveError(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar as alterações no Supabase.",
      );
      return false;
    }
  }

  useEffect(() => {
    let active = true;
    void loadPublicStorefront()
      .then((store) => {
        if (active && store) cacheAdminStore(store);
      })
      .catch((error: unknown) => {
        console.error("Não foi possível carregar a vitrine do Supabase.", error);
        if (active) {
          setAdminSaveError("Não foi possível carregar o catálogo do Supabase.");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      if (!data.user) return;

      const profile = await loadSupabaseProfile(data.user.id);
      if (!active) return;
      if (profile.role === "admin") {
        await openAdminPanel();
      } else if (profile.latitude !== null && profile.longitude !== null) {
        setCustomerProfile({
          email: profile.email,
          name: profile.name,
          phone: profile.phone,
          location: {
            latitude: profile.latitude,
            longitude: profile.longitude,
          },
        });
      } else {
        throw new Error("O cadastro não possui localização GPS.");
      }
    }

    void restoreSession().catch((error: unknown) => {
      console.error("Não foi possível restaurar a sessão Supabase.", error);
      if (active) {
        setAdminSaveError("Não foi possível restaurar a sessão. Entre novamente.");
      }
    });

    return () => {
      active = false;
    };
  }, [openAdminPanel]);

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

  const [selectedOptions, setSelectedOptions] = useState<Record<number, string>>({});
  const [selectedAddons, setSelectedAddons] = useState<Record<number, string[]>>({});
  const [customizingProductId, setCustomizingProductId] = useState<number | null>(null);
  const cartSnapshot = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getServerCartSnapshot,
  );
  const cart = useMemo(
    () => parseCart(cartSnapshot, adminStore.products, adminStore.addons),
    [cartSnapshot, adminStore.products, adminStore.addons],
  );
  const availableProducts = adminStore.products.filter((product) => product.available);
  const heroProduct =
    availableProducts[0] ?? adminStore.products[0] ?? defaultAdminStoreData.products[0];
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("pix");
  const [orderComplete, setOrderComplete] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");
  const [whatsappOrderUrl, setWhatsappOrderUrl] = useState("");

  function setCart(update: (current: CartItem[]) => CartItem[]) {
    const current = parseCart(getCartSnapshot(), adminStore.products, adminStore.addons);
    const next = update(current);
    window.localStorage.setItem(
      "gracai-cart",
      JSON.stringify(
        next.map((item) => ({
          product: { id: item.product.id },
          optionId: item.option.id,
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
      (item.option.price +
        item.addons.reduce((sum, id) => sum + getAddonPrice(id, adminStore.addons), 0)) *
        item.quantity,
    0,
  );
  const total = subtotal;
  const customizingProduct = adminStore.products.find((product) => product.id === customizingProductId);
  const customizingOption = customizingProduct?.options.find(
    (option) => option.id === selectedOptions[customizingProduct.id],
  );
  const customizationTotal = customizingProduct
    ? (customizingOption?.price ?? 0) +
      (selectedAddons[customizingProduct.id] ?? []).reduce(
        (sum, id) => sum + getAddonPrice(id, adminStore.addons),
        0,
      )
    : 0;

  function addToCart(product: Product, option: ProductOption) {
    if (product.customizable === false) {
      setCart((current) => {
        const existing = current.find(
          (item) => item.product.id === product.id && item.option.id === option.id && item.addons.length === 0,
        );
        if (existing) {
          return current.map((item) =>
            item.product.id === product.id && item.option.id === option.id && item.addons.length === 0
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          );
        }
        return [...current, { product, option, quantity: 1, addons: [] }];
      });
      setCartOpen(true);
      setCheckoutOpen(false);
      setOrderComplete(false);
      return;
    }

    setSelectedOptions((current) => ({ ...current, [product.id]: option.id }));
    setSelectedAddons((current) => ({ ...current, [product.id]: [] }));
    setCustomizingProductId(product.id);
    setCartOpen(true);
    setCheckoutOpen(false);
    setOrderComplete(false);
  }

  function selectOption(productId: number, optionId: string) {
    setSelectedOptions((current) => ({ ...current, [productId]: optionId }));
    const product = adminStore.products.find((item) => item.id === productId);
    if (product && isRestrictedAcaiOption(product, optionId)) {
      setSelectedAddons((current) => ({
        ...current,
        [productId]: (current[productId] ?? []).slice(0, 1),
      }));
    }
  }

  function toggleAddon(productId: number, addonId: string) {
    const product = adminStore.products.find((item) => item.id === productId);
    const optionId = selectedOptions[productId] ?? product?.options[0]?.id ?? "";
    setSelectedAddons((current) => {
      const currentIds = current[productId] ?? [];
      if (currentIds.includes(addonId)) {
        return {
          ...current,
          [productId]: currentIds.filter((id) => id !== addonId),
        };
      }
      if (product && isRestrictedAcaiOption(product, optionId) && currentIds.length >= 1) return current;
      return { ...current, [productId]: [...currentIds, addonId] };
    });
  }

  function confirmAddToCart() {
    const product = adminStore.products.find((item) => item.id === customizingProductId);
    if (!product) return;
    const option = product.options.find((item) => item.id === selectedOptions[product.id]);
    if (!option) return;
    const selected = [...(selectedAddons[product.id] ?? [])]
      .slice(0, isRestrictedAcaiOption(product, option.id) ? 1 : undefined)
      .sort();
    const addonKey = selected.join(",");
    setCart((current) => {
      const existing = current.find(
        (item) =>
          item.product.id === product.id &&
          item.option.id === option.id &&
          [...item.addons].sort().join(",") === addonKey,
      );
      if (existing) {
        return current.map((item) =>
          item.product.id === product.id &&
          item.option.id === option.id &&
          [...item.addons].sort().join(",") === addonKey
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [...current, { product, option, quantity: 1, addons: selected }];
    });
    setCustomizingProductId(null);
  }

  function changeQuantity(productId: number, optionId: string, itemAddons: string[], amount: number) {
    setCart((current) =>
      current
        .map((item) =>
          item.product.id === productId &&
          item.option.id === optionId &&
          [...item.addons].sort().join(",") === [...itemAddons].sort().join(",")
            ? { ...item, quantity: item.quantity + amount }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  async function finishOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (orderSaving) return;
    const formData = new FormData(event.currentTarget);
    const nextOrderNumber = `${Date.now().toString(36).toUpperCase()}-${window.crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const orderLines = cart.map((item) => {
      const itemPrice = item.option.price +
        item.addons.reduce((sum, id) => sum + getAddonPrice(id, adminStore.addons), 0);
      const extras = item.addons.map((id) => getAddonName(id, adminStore.addons)).filter(Boolean);
      return `• ${item.quantity}x ${item.product.name} ${item.option.label} — ${money(itemPrice * item.quantity)}\n  Complementos: ${extras.length ? extras.join(", ") : "Nenhum"}`;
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
      `Retirada: no estabelecimento — ${adminStore.content.location}.`,
      `Total: ${money(total)}`,
    ].join("\n");
    const orderUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    const request: WhatsAppRequest = {
      id: nextOrderNumber,
      createdAt: new Date().toISOString(),
      total,
      items: cart.map((item) => ({
        name: item.product.name,
        optionLabel: item.option.label,
        quantity: item.quantity,
        addons: item.addons.map((id) => getAddonName(id, adminStore.addons) ?? id),
      })),
    };
    setOrderSaving(true);
    setCheckoutError("");
    try {
      await saveSupabaseOrder(
        request,
        String(formData.get("name")).trim(),
        String(formData.get("phone")).trim(),
        paymentMethod,
      );
      cacheWhatsAppRequests([...requests, request]);
      setAdminSaveError("");
    } catch (error) {
      console.error("Não foi possível registrar o pedido no Supabase.", error);
      setCheckoutError("Não foi possível salvar o pedido. Confira a conexão e a configuração do Supabase.");
      return;
    } finally {
      setOrderSaving(false);
    }
    setWhatsappOrderUrl(orderUrl);
    window.location.assign(orderUrl);
    setOrderNumber(nextOrderNumber);
    setOrderComplete(true);
    setCheckoutOpen(false);
    setCart(() => []);
  }

  async function logoutAdmin() {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAdminSaveError("Supabase não está configurado.");
      return;
    }

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setAdminOpen(false);
    } catch (error) {
      console.error("Não foi possível encerrar a sessão administrativa.", error);
      setAdminSaveError("Não foi possível encerrar a sessão. Tente novamente.");
    }
  }

  return (
    <main className={`site-shell ${lightMode ? "theme-light" : ""}`}>
      <AnnouncementBar text={adminStore.content.announcement} />
      <SiteHeader
        activeSection={activeSection}
        accountName={customerProfile?.name ?? null}
        location={adminStore.content.location}
        itemCount={itemCount}
        lightMode={lightMode}
        onOpenAccount={() => setAccountOpen(true)}
        onToggleTheme={() => setLightMode((current) => !current)}
        onOpenCart={() => {
          setCartOpen(true);
          setCheckoutOpen(false);
          setOrderComplete(false);
        }}
      />
      <AccountDialog
        open={accountOpen}
        profile={customerProfile}
        onAdminAccess={openAdminPanel}
        onClose={() => setAccountOpen(false)}
        onProfileChange={setCustomerProfile}
      />
      <HeroSection
        image={heroProduct.image}
        eyebrow={adminStore.content.heroEyebrow}
        title={adminStore.content.heroTitle}
        accent={adminStore.content.heroAccent}
        description={adminStore.content.heroDescription}
        location={adminStore.content.location}
      />
      <BenefitsSection />
      <ProductMenu
        products={availableProducts}
        kicker={adminStore.content.menuKicker}
        title={adminStore.content.menuTitle}
        description={adminStore.content.menuDescription}
        onChooseOption={addToCart}
      />
      <DeliveryBanner
        whatsappNumber={whatsappNumber}
        title={adminStore.content.bannerTitle}
        description={adminStore.content.bannerDescription}
      />
      <SiteFooter whatsappNumber={whatsappNumber} location={adminStore.content.location} />
      {adminOpen && (
        <AdminPanel
          data={adminStore}
          requests={requests}
          storageError={adminStorageError}
          onClose={() => {
            setAdminOpen(false);
          }}
          onLogout={logoutAdmin}
          onSave={saveAdminStore}
        />
      )}
      {cartOpen && (
        <CartDrawer
          cart={cart}
          checkoutOpen={checkoutOpen}
          checkoutError={checkoutError}
          customerName={customerProfile?.name ?? ""}
          customerPhone={customerProfile?.phone ?? ""}
          addons={adminStore.addons}
          customizationTotal={customizationTotal}
          customizingProduct={customizingProduct}
          itemCount={itemCount}
          orderComplete={orderComplete}
          orderNumber={orderNumber}
          orderSaving={orderSaving}
          paymentMethod={paymentMethod}
          selectedAddons={selectedAddons}
          selectedOptions={selectedOptions}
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
          onSelectOption={(optionId) => {
            if (customizingProduct) selectOption(customizingProduct.id, optionId);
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
