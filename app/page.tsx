"use client";

import { useEffect, useId, useMemo, useState, useSyncExternalStore } from "react";

type Size = "200ml" | "300ml" | "400ml" | "500ml";
type PaymentMethod = "pix" | "card" | "cash";

type Product = {
  id: number;
  name: string;
  description: string;
  prices: Record<Size, number>;
  image: string;
};

type CartItem = {
  product: Product;
  size: Size;
  quantity: number;
  addons: string[];
};

type AddonCategory = "sauce" | "complement" | "fruit";
type Addon = { id: string; name: string; price: number; category: AddonCategory };

const bowlImage =
  "/gr-acai-bowl.jpeg";
const whatsappNumber = "5527988389620";
const bowlPrices: Record<Size, number> = {
  "200ml": 10,
  "300ml": 16,
  "400ml": 19,
  "500ml": 22,
};
const products: Product[] = [
  {
    id: 1,
    name: "GR Açaí tradicional",
    description: "Cremoso, refrescante e cheio de sabor.",
    prices: bowlPrices,
    image: bowlImage,
  },
  {
    id: 2,
    name: "Morango & açaí",
    description: "Açaí geladinho com morango fresquinho.",
    prices: bowlPrices,
    image: bowlImage,
  },
  {
    id: 3,
    name: "Banana & granola",
    description: "A combinação cremosa que dá vontade de repetir.",
    prices: bowlPrices,
    image: bowlImage,
  },
  {
    id: 4,
    name: "Açaí tropical",
    description: "Escolha suas frutas e monte do seu jeito.",
    prices: bowlPrices,
    image: bowlImage,
  },
  {
    id: 5,
    name: "Paçoca & leite em pó",
    description: "Uma mistura cremosa com gostinho de infância.",
    prices: bowlPrices,
    image: bowlImage,
  },
  {
    id: 6,
    name: "Açaí com confeti",
    description: "Colorido, docinho e cheio de personalidade.",
    prices: bowlPrices,
    image: bowlImage,
  },
];

const sizeOptions: Size[] = ["200ml", "300ml", "400ml", "500ml"];
const sizeCardTitles: Record<Size, string> = {
  "200ml": "Pitadinha de alegria",
  "300ml": "Clássico da casa",
  "400ml": "Uma pausa bem servida",
  "500ml": "Copão da felicidade",
};
const sizeDescriptions: Record<Size, string> = {
  "200ml": "Sua dose leve de açaí cremoso pra matar a vontade e adoçar o dia.",
  "300ml": "Nosso clássico na medida certa, cremoso do começo ao fim.",
  "400ml": "Mais colheradas pra curtir e espaço pra caprichar nos complementos.",
  "500ml": "Pra aproveitar sem pressa, até a última colherada.",
};
const sizeCardImages: Record<Size, string> = {
  "200ml": "/acai-card-200.jpg",
  "300ml": "/acai-card-300.jpg",
  "400ml": "/acai-card-400.jpg",
  "500ml": "/acai-card-500.jpg",
};
const addons: Addon[] = [
  { id: "calda", name: "Calda de morango", price: 0, category: "sauce" },
  { id: "calda-chocolate", name: "Calda de chocolate", price: 0, category: "sauce" },
  { id: "chocolate", name: "Chocolate bits", price: 0, category: "complement" },
  { id: "chantilly", name: "Chantilly", price: 0, category: "complement" },
  { id: "condensado", name: "Leite condensado", price: 0, category: "complement" },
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
const addonCategories: { id: AddonCategory; title: string }[] = [
  { id: "sauce", title: "Caldas" },
  { id: "complement", title: "Complementos" },
  { id: "fruit", title: "Frutas" },
];
const money = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function subscribeToCart(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener("gracai-cart-change", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("gracai-cart-change", onChange);
  };
}

function getCartSnapshot() {
  return window.localStorage.getItem("gracai-cart") ?? "[]";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseCart(snapshot: string): CartItem[] {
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

function getServerCartSnapshot() {
  return "[]";
}

function Icon({
  name,
  size = 20,
}: {
  name: "bag" | "pin" | "plus" | "minus" | "close" | "arrow" | "check" | "clock" | "leaf" | "sparkles";
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  const paths = {
    bag: <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    minus: <path d="M5 12h14" />,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    leaf: <><path d="M20 4c-9 0-15 4-15 11a5 5 0 0 0 5 5c7 0 11-6 10-16Z" /><path d="M5 20c2-5 5-8 10-11" /></>,
    sparkles: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z" /><path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1L19 14Z" /></>,
  };

  return <svg {...common}>{paths[name]}</svg>;
}

export default function Home() {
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
      if (currentSection) {
        setActiveSection(currentSection.id);
      }
    };
    const scheduleUpdate = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(updateActiveSection);
      }
    };
    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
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
        item.addons.reduce(
          (sum, id) => sum + (addons.find((addon) => addon.id === id)?.price ?? 0),
          0,
        )) *
        item.quantity,
    0,
  );
  const total = subtotal;
  const customizingProduct = products.find(
    (product) => product.id === customizingProductId,
  );
  const customizationTotal = customizingProduct
    ? customizingProduct.prices[selectedSizes[customizingProduct.id] ?? "300ml"] +
      (selectedAddons[customizingProduct.id] ?? []).reduce(
        (sum, id) => sum + (addons.find((addon) => addon.id === id)?.price ?? 0),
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

  function finishOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const nextOrderNumber = `${generatedOrderId}-${orderSequence + 1}`;
    const orderLines = cart.map((item) => {
      const itemPrice =
        item.product.prices[item.size] +
        item.addons.reduce(
          (sum, id) => sum + (addons.find((addon) => addon.id === id)?.price ?? 0),
          0,
        );
      const extras = item.addons
        .map((id) => addons.find((addon) => addon.id === id)?.name)
        .filter(Boolean);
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
      <div className="announcement">
        <Icon name="sparkles" size={15} />
        <span>Bateu vontade de açaí? Chama a gente no WhatsApp</span>
      </div>

      <header className="site-header">
        <a className="brand" href="#inicio" aria-label="GR Açaí - início">
          <span className="brand-image" role="img" aria-label="Logo original GR Açaí" />
          <span className="brand-lockup"><strong>GR <em>AÇAÍ</em></strong><small>SABOR QUE UNE E ACOLHE</small></span>
        </a>
        <nav className="desktop-nav" aria-label="Navegação principal">
          <a className={activeSection === "inicio" ? "nav-active" : ""} href="#inicio" aria-current={activeSection === "inicio" ? "location" : undefined}>Início</a>
          <a className={activeSection === "cardapio" ? "nav-active" : ""} href="#cardapio" aria-current={activeSection === "cardapio" ? "location" : undefined}>Nosso cardápio</a>
          <a className={activeSection === "sobre" ? "nav-active" : ""} href="#sobre" aria-current={activeSection === "sobre" ? "location" : undefined}>Nossa essência</a>
        </nav>
        <div className="header-actions">
          <a className="location-link" href="#entrega">
            <Icon name="pin" size={17} />
            <span>Estamos no <strong>Morro da Caixa d’água</strong></span>
          </a>
          <button
            className="theme-toggle"
            type="button"
            onClick={() => setLightMode((current) => !current)}
            aria-label={lightMode ? "Ativar tema escuro" : "Ativar tema claro"}
            aria-pressed={lightMode}
          >
            <span aria-hidden="true">{lightMode ? "☾" : "☼"}</span>
            <small>{lightMode ? "Escuro" : "Claro"}</small>
          </button>
          <button
            className="cart-button"
            type="button"
            onClick={() => {
              setCartOpen(true);
              setCheckoutOpen(false);
              setOrderComplete(false);
            }}
            aria-label={`Abrir sacola, ${itemCount} itens`}
          >
            <Icon name="bag" size={19} />
            <span>Sacola</span>
            <span className="cart-count">{itemCount}</span>
          </button>
        </div>
      </header>

      <section className="hero" id="inicio">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> O GR AÇAÍ CHEGOU</div>
          <h1>Bateu vontade<br />de <span>açaí?</span></h1>
          <p>Cremoso, refrescante e cheio de sabor. Feito com carinho pra compartilhar com quem você ama.</p>
          <div className="hero-actions">
            <a className="button-primary" href="#cardapio">Montar meu copo <Icon name="arrow" size={18} /></a>
            <div className="delivery-time"><Icon name="pin" size={17} /><span>Feito no <strong>Morro da Caixa d’água</strong></span></div>
          </div>
          <div className="hero-sizes">
            <span>ESCOLHA SEU TAMANHO</span>
            <strong>200 ml <i>·</i> 300 ml <i>·</i> 400 ml <i>·</i> 500 ml</strong>
          </div>
        </div>
        <div className="hero-visual" role="img" aria-label="Açaí GR com frutas frescas">
          <div className="hero-image-shape" style={{ backgroundImage: `linear-gradient(0deg, rgba(14, 5, 23, .12), rgba(14, 5, 23, .02)), url("${products[0].image}")` }} />
          <div className="hero-sticker"><span>GR</span><small>SABOR QUE<br />UNE E ACOLHE</small><span className="sticker-heart">♥</span></div>
          <div className="hero-caption"><span className="caption-icon">∞</span><span><strong>Açaí é aqui!</strong><small>feito com carinho pra você</small></span><span className="caption-heart">♥</span></div>
          <span className="hero-sparkle sparkle-one">✳</span><span className="hero-sparkle sparkle-two">✦</span>
        </div>
        <div className="hero-bottom-note"><span>GR</span> <i /> SABOR QUE UNE E ACOLHE</div>
      </section>

      <section className="benefits" id="sobre" aria-label="Nossos diferenciais">
        <div className="benefit-item"><span className="benefit-icon benefit-purple">✿</span><span><strong>Ingredientes de qualidade</strong><small>Selecionados com carinho</small></span></div>
        <div className="benefit-item"><span className="benefit-icon benefit-orange">❄</span><span><strong>Açaí sempre geladinho</strong><small>Refrescante de verdade</small></span></div>
        <div className="benefit-item"><span className="benefit-icon benefit-green">♡</span><span><strong>Feito com carinho</strong><small>Um momento mais doce</small></span></div>
        <div className="benefit-item"><span className="benefit-icon benefit-pink">✣</span><span><strong>Inclusão e acolhimento</strong><small>Um negócio feito para unir</small></span></div>
      </section>

      <section className="menu-section" id="cardapio">
        <div className="section-heading">
          <div><div className="section-kicker">AÇAÍ É AQUI!</div><h2>O mesmo açaí. <span>Seu tamanho ideal.</span></h2><p>Escolha o tamanho do copo e personalize com seus adicionais favoritos.</p></div>
        </div>
        <div className="product-grid">
          {sizeOptions.map((size) => {
            const product = products[0];
            return (
              <article className="product-card" key={size}>
                <div className="product-image" style={{ backgroundImage: `url("${sizeCardImages[size]}")` }} role="img" aria-label={`Açaí com frutas frescas, ${size.replace("ml", " ml")}`}>
                  <span className="product-badge">{size.replace("ml", " ml")}</span>
                </div>
                <div className="product-details">
                  <h3>{sizeCardTitles[size]}</h3>
                  <p>{sizeDescriptions[size]}</p>
                  <div className="product-card-footer">
                    <div className="product-price"><small>preço do copo</small><strong>{money(product.prices[size])}</strong></div>
                    <button className="add-button" type="button" onClick={() => addToCart(product, size)} aria-label={`Montar ${product.name} de ${size.replace("ml", " ml")}`}><Icon name="plus" size={19} /><span>Montar copo</span></button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="delivery-banner" id="entrega">
        <div className="banner-sun">✳</div>
        <div><span className="banner-kicker">SABOR QUE UNE E ACOLHE</span><h2>Bateu vontade?<br />Chama o GR Açaí no WhatsApp!</h2><p>Faça seu pedido pelo WhatsApp e retire no estabelecimento.</p></div>
        <a href={`https://wa.me/${whatsappNumber}?text=Oi%2C%20GR%20A%C3%A7a%C3%AD!%20Quero%20fazer%20um%20pedido.`} target="_blank" rel="noreferrer" className="button-light">Pedir pelo WhatsApp <Icon name="arrow" size={18} /></a>
        <span className="banner-flower">✿</span>
      </section>

      <footer className="site-footer">
        <a className="brand footer-brand" href="#inicio" aria-label="GR Açaí"><span className="brand-image" role="img" aria-label="Logo original GR Açaí" /><span className="brand-lockup"><strong>GR <em>AÇAÍ</em></strong><small>SABOR QUE UNE E ACOLHE</small></span></a>
        <p>Um negócio que acredita na inclusão, no amor e no acolhimento. 💜</p>
        <a className="footer-whatsapp" href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noreferrer">(27) 98838-9620 · Morro da Caixa d’água</a>
        <span>© 2026 GR Açaí. Feito com carinho.</span>
        <div className="photo-credit">
          Créditos das fotos (recortadas): <a href="https://commons.wikimedia.org/wiki/File:Acai_bowl_%2843779425762%29.jpg" target="_blank" rel="noreferrer">Ella Olsson</a> · <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a>; <a href="https://commons.wikimedia.org/wiki/File:A%C3%A7a%C3%AD_na_tigela_2.jpg" target="_blank" rel="noreferrer">Melsj</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>; <a href="https://commons.wikimedia.org/wiki/File:Acai_Berry_Bowl_%2834046937903%29.jpg" target="_blank" rel="noreferrer">A Healthier Michigan</a> · <a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noreferrer">CC BY-SA 2.0</a>; <a href="https://commons.wikimedia.org/wiki/File:Acai_bowl,_fresh_fruit_(42965870152).jpg" target="_blank" rel="noreferrer">T. Tseng</a> · <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a>. Via Wikimedia Commons.
        </div>
      </footer>

      {cartOpen && <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }}>
        <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
          <div className="drawer-header">
            <div><span className="drawer-kicker">{orderComplete ? "PEDIDO PRONTO" : checkoutOpen ? "QUASE LÁ!" : customizingProduct ? "MONTE DO SEU JEITO" : "SEU PEDIDO"}</span><h2 id="drawer-title">{orderComplete ? "Que delícia!" : checkoutOpen ? "Finalizar pedido" : customizingProduct ? "Personalize seu açaí" : "Sua sacola"}</h2></div>
            <button type="button" className="icon-button" onClick={() => setCartOpen(false)} aria-label="Fechar sacola"><Icon name="close" /></button>
          </div>
          {orderComplete ? (
            <div className="order-success"><div className="success-icon"><Icon name="check" size={32} /></div><h3>Quase lá!</h3><p>A mensagem do pedido está pronta para abrir no WhatsApp. Toque em enviar para confirmar. Se a janela não abrir, use o botão abaixo.</p><div className="order-number"><span>NÚMERO DO PEDIDO</span><strong>#{orderNumber}</strong></div><div className="success-delivery"><Icon name="pin" /><span>Retirada<strong>No estabelecimento</strong></span></div><a className="checkout-button whatsapp-send" href={whatsappOrderUrl} target="_blank" rel="noopener noreferrer">Abrir WhatsApp e enviar pedido <Icon name="arrow" size={18} /></a><button className="back-to-cart" type="button" onClick={() => { setCartOpen(false); setOrderComplete(false); }}>Voltar para a loja</button></div>
          ) : customizingProduct ? (
            <div className="customizer">
              <p className="customizer-product">{customizingProduct.name}<span>{customizingProduct.description}</span></p>
              <fieldset className="customizer-sizes"><legend>Escolha o tamanho</legend><div className="size-picker">{sizeOptions.map((size) => <button type="button" key={size} className={(selectedSizes[customizingProduct.id] ?? "300ml") === size ? "size-active" : ""} onClick={() => selectSize(customizingProduct.id, size)} aria-pressed={(selectedSizes[customizingProduct.id] ?? "300ml") === size}>{size} · {money(customizingProduct.prices[size])}</button>)}</div></fieldset>
              <fieldset className="customizer-addons">
                <legend>Escolha seus adicionais</legend>
                <p>{(selectedSizes[customizingProduct.id] ?? "300ml") === "200ml" ? "No copo de 200 ml, escolha 1 item entre caldas, complementos e frutas. A partir de 300 ml, escolha à vontade." : "A partir de 300 ml, combine caldas, complementos e frutas à vontade."} Nutella original + R$ 4,00.</p>
                {addonCategories.map((category) => (
                  <div className="addon-category" key={category.id}>
                    <h3>{category.title}</h3>
                    <div className="addon-grid">
                      {addons.filter((addon) => addon.category === category.id).map((addon) => {
                        const selected = (selectedAddons[customizingProduct.id] ?? []).includes(addon.id);
                        const limitReached = (selectedSizes[customizingProduct.id] ?? "300ml") === "200ml" && (selectedAddons[customizingProduct.id] ?? []).length >= 1;
                        return (
                          <label className={`addon-option ${selected ? "addon-selected" : ""} ${limitReached && !selected ? "addon-disabled" : ""}`} key={addon.id}>
                            <input type="checkbox" checked={selected} disabled={limitReached && !selected} onChange={() => toggleAddon(customizingProduct.id, addon.id)} />
                            <span className="addon-check"><Icon name="check" size={13} /></span>
                            <span>{addon.name}</span>
                            <small>{addon.price ? `+ ${money(addon.price)}` : "grátis"}</small>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </fieldset>
              <button className="checkout-button" type="button" onClick={confirmAddToCart}>Adicionar ao pedido · {money(customizationTotal)} <Icon name="arrow" size={18} /></button>
              <button className="back-to-cart" type="button" onClick={() => setCustomizingProductId(null)}>Voltar ao cardápio</button>
            </div>
          ) : checkoutOpen ? (
            <form className="checkout-form" onSubmit={finishOrder}>
              <button className="back-to-cart" type="button" onClick={() => setCheckoutOpen(false)}>← Voltar à sacola</button>
              <div className="checkout-summary"><span>{itemCount} {itemCount === 1 ? "item" : "itens"} no pedido</span><strong>{money(total)}</strong></div>
              <label>Seu nome<input name="name" autoComplete="name" placeholder="Como podemos te chamar?" required /></label>
              <label>Celular<input name="phone" type="tel" autoComplete="tel" placeholder="(27) 99999-9999" required /></label>
              <fieldset className="payment-options"><legend>Como prefere pagar?</legend>
                <label className={`payment-option ${paymentMethod === "pix" ? "payment-selected" : ""}`}><input type="radio" name="payment" value="pix" checked={paymentMethod === "pix"} onChange={() => setPaymentMethod("pix")} /><span className="payment-symbol pix-symbol">◆</span><span><strong>Pix</strong><small>Na retirada</small></span><span className="radio-dot" /></label>
                <label className={`payment-option ${paymentMethod === "card" ? "payment-selected" : ""}`}><input type="radio" name="payment" value="card" checked={paymentMethod === "card"} onChange={() => setPaymentMethod("card")} /><span className="payment-symbol">▤</span><span><strong>Cartão</strong><small>Na retirada</small></span><span className="radio-dot" /></label>
                <label className={`payment-option ${paymentMethod === "cash" ? "payment-selected" : ""}`}><input type="radio" name="payment" value="cash" checked={paymentMethod === "cash"} onChange={() => setPaymentMethod("cash")} /><span className="payment-symbol">R$</span><span><strong>Dinheiro</strong><small>Na retirada</small></span><span className="radio-dot" /></label>
              </fieldset>
              <p className="payment-disclaimer">Ao finalizar, o WhatsApp abre com os dados do pedido. Confirme tocando em enviar. A retirada e o pagamento são feitos no estabelecimento.</p>
              <button className="checkout-button" type="submit">Enviar pedido pelo WhatsApp <Icon name="arrow" size={18} /></button>
              <p className="secure-note">♡ Você confirma o pedido direto com a nossa equipe.</p>
            </form>
          ) : cart.length ? (
            <>
              <div className="free-delivery-progress"><div className="free-delivery-copy"><Icon name="pin" size={17} /><span>Retirada dos pedidos no estabelecimento</span></div></div>
              <div className="cart-items">{cart.map((item) => { const unitPrice = item.product.prices[item.size] + item.addons.reduce((sum, id) => sum + (addons.find((addon) => addon.id === id)?.price ?? 0), 0); return <div className="cart-item" key={`${item.product.id}-${item.size}-${item.addons.join("-")}`}><div className="cart-item-image" style={{ backgroundImage: `url("${item.product.image}")` }} /><div className="cart-item-info"><h3>{item.product.name}</h3><span>{item.size} · {money(unitPrice)}</span>{item.addons.length > 0 && <small className="cart-item-addons">{item.addons.map((id) => addons.find((addon) => addon.id === id)?.name).filter(Boolean).join(", ")}</small>}<div className="quantity-control"><button type="button" onClick={() => changeQuantity(item.product.id, item.size, item.addons, -1)} aria-label={`Remover uma unidade de ${item.product.name}`}><Icon name="minus" size={14} /></button><span>{item.quantity}</span><button type="button" onClick={() => changeQuantity(item.product.id, item.size, item.addons, 1)} aria-label={`Adicionar uma unidade de ${item.product.name}`}><Icon name="plus" size={14} /></button></div></div><strong className="cart-item-total">{money(unitPrice * item.quantity)}</strong></div>; })}</div>
              <div className="cart-bottom"><a className="keep-shopping" href="#cardapio" onClick={() => setCartOpen(false)}>← Continuar escolhendo</a><div className="price-row"><span>Subtotal</span><strong>{money(subtotal)}</strong></div><div className="price-row"><span>Retirada</span><strong>No estabelecimento</strong></div><div className="price-row total-row"><span>Total</span><strong>{money(total)}</strong></div><button type="button" className="checkout-button" onClick={() => setCheckoutOpen(true)}>Continuar para retirada <Icon name="arrow" size={18} /></button><p className="secure-note">♡ Feito com carinho no Morro da Caixa d’água.</p></div>
            </>
          ) : <div className="empty-cart"><span className="empty-bag"><Icon name="bag" size={28} /></span><h3>Sua sacola está esperando</h3><p>Escolha seu açaí favorito e ele aparece aqui.</p><button className="checkout-button" type="button" onClick={() => setCartOpen(false)}>Explorar cardápio <Icon name="arrow" size={18} /></button></div>}
        </aside>
      </div>}
    </main>
  );
}
