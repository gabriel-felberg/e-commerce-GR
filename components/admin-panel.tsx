"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  addonCategories,
  money,
  type ProductOption,
} from "../lib/catalog";
import {
  type AdminStoreData,
  type ManagedAddon,
  type ManagedProduct,
  type StorePageContent,
  type WhatsAppRequest,
} from "../lib/admin-data";

type AdminPanelProps = {
  data: AdminStoreData;
  requests: WhatsAppRequest[];
  storageError: string;
  onClose: () => void;
  onLogout: () => void;
  onSave: (data: AdminStoreData) => Promise<boolean>;
};

type AdminTab = "inicio" | "produtos" | "ingredientes" | "pagina";

const categoryNames = {
  sauce: "Calda",
  complement: "Complemento",
  fruit: "Fruta",
};

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function readPrice(formData: FormData, field: string) {
  const price = Number(formData.get(field));
  return Number.isFinite(price) && price >= 0 ? price : null;
}

function isAddonCategory(value: FormDataEntryValue | null): value is ManagedAddon["category"] {
  return value === "sauce" || value === "complement" || value === "fruit";
}

function readProductOptions(formData: FormData): ProductOption[] | null {
  const ids = formData.getAll("optionId");
  const labels = formData.getAll("optionLabel");
  const rawPrices = formData.getAll("optionPrice");
  if (!ids.length || ids.length !== labels.length || ids.length !== rawPrices.length) return null;

  const options: ProductOption[] = [];
  for (let index = 0; index < ids.length; index += 1) {
    const id = ids[index];
    const label = labels[index];
    const price = Number(rawPrices[index]);
    if (
      typeof id !== "string" ||
      typeof label !== "string" ||
      !label.trim() ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return null;
    }
    options.push({ id, label: label.trim(), price });
  }

  return new Set(options.map((option) => option.id)).size === options.length ? options : null;
}

function ProductFields({ product }: { product?: ManagedProduct }) {
  const [options, setOptions] = useState<ProductOption[]>(() =>
    product?.options.map((option) => ({ ...option })) ?? [
      { id: "unit", label: "Unidade", price: 0 },
    ],
  );

  function updateOption(optionId: string, field: "label" | "price", value: string) {
    setOptions((current) =>
      current.map((option) =>
        option.id === optionId
          ? {
              ...option,
              [field]: field === "price" ? Number(value) : value,
            }
          : option,
      ),
    );
  }

  function addOption() {
    setOptions((current) => [
      ...current,
      {
        id: `option-${Date.now()}-${current.length}`,
        label: `Opção ${current.length + 1}`,
        price: 0,
      },
    ]);
  }

  return (
    <>
      <label>
        Nome do produto
        <input name="name" defaultValue={product?.name ?? ""} required />
      </label>
      <label>
        Categoria
        <select name="category" defaultValue={product?.category ?? "Açaí"}>
          <option value="Açaí">Açaí</option>
          <option value="Bebidas">Bebidas</option>
          <option value="Sobremesas">Sobremesas</option>
          <option value="Salgados">Salgados</option>
          <option value="Outros">Outros</option>
        </select>
      </label>
      <label>
        Descrição
        <input name="description" defaultValue={product?.description ?? ""} required />
      </label>
      <label>
        Caminho ou URL da imagem
        <input name="image" defaultValue={product?.image ?? "/gr-acai-bowl.jpeg"} required />
      </label>
      <div className="admin-option-grid">
        {options.map((option) => (
          <div className="admin-option-field" key={option.id}>
            <input type="hidden" name="optionId" value={option.id} />
            <label>
              Nome ou tamanho
              <input
                name="optionLabel"
                value={option.label}
                onChange={(event) => updateOption(option.id, "label", event.target.value)}
                required
              />
            </label>
            <label>
              Preço · R$
              <input
                name="optionPrice"
                type="number"
                min="0"
                step="0.01"
                value={option.price}
                onChange={(event) => updateOption(option.id, "price", event.target.value)}
                required
              />
            </label>
            <button
              className="admin-delete-button"
              type="button"
              disabled={options.length === 1}
              onClick={() => setOptions((current) => current.filter((entry) => entry.id !== option.id))}
            >
              Remover opção
            </button>
          </div>
        ))}
        <button className="admin-secondary-button" type="button" onClick={addOption}>
          + Adicionar opção
        </button>
      </div>
      <label className="admin-checkbox">
        <input name="available" type="checkbox" defaultChecked={product?.available ?? true} />
        Mostrar na vitrine
      </label>
      <label className="admin-checkbox">
        <input name="customizable" type="checkbox" defaultChecked={product?.customizable ?? false} />
        Permitir escolher ingredientes
      </label>
    </>
  );
}

export function AdminPanel({
  data,
  requests,
  storageError,
  onClose,
  onLogout,
  onSave,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>("inicio");
  const [feedback, setFeedback] = useState("");
  const [toast, setToast] = useState("");
  const [newProductFormKey, setNewProductFormKey] = useState(0);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  function showToast(message: string) {
    setFeedback("");
    setToast(message);
  }

  async function updateProduct(event: FormEvent<HTMLFormElement>, productId: number) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const options = readProductOptions(formData);
    if (!options) {
      setFeedback("Adicione ao menos uma opção com nome e preço válido.");
      return;
    }

    const nextProducts = data.products.map((product) =>
      product.id === productId
        ? {
            ...product,
            name: String(formData.get("name")).trim(),
            category: String(formData.get("category")).trim(),
            description: String(formData.get("description")).trim(),
            image: String(formData.get("image")).trim(),
            options,
            available: formData.has("available"),
            customizable: formData.has("customizable"),
          }
        : product,
    );
    if (await onSave({ ...data, products: nextProducts })) {
      form.closest("details")?.removeAttribute("open");
      showToast("Produto atualizado.");
    } else {
      setFeedback("Não foi possível salvar as alterações.");
    }
  }

  async function addProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(event.currentTarget);
    const options = readProductOptions(formData);
    if (!options) {
      setFeedback("Adicione ao menos uma opção com nome e preço válido.");
      return;
    }

    const name = String(formData.get("name")).trim();
    const category = String(formData.get("category")).trim();
    const description = String(formData.get("description")).trim();
    const image = String(formData.get("image")).trim();
    if (!name || !category || !description || !image) {
      setFeedback("Preencha todos os campos do novo produto.");
      return;
    }

    const product: ManagedProduct = {
      id: Math.max(0, ...data.products.map((item) => item.id)) + 1,
      name,
      category,
      description,
      image,
      options,
      available: formData.has("available"),
      customizable: formData.has("customizable"),
    };
    const saved = await onSave({ ...data, products: [...data.products, product] });
    if (saved) {
      form.reset();
      setNewProductFormKey((key) => key + 1);
      showToast("Produto adicionado à vitrine.");
    } else {
      setFeedback("Não foi possível salvar o produto.");
    }
  }

  async function updateAddon(event: FormEvent<HTMLFormElement>, addonId: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const price = readPrice(formData, "price");
    const name = String(formData.get("name")).trim();
    const category = formData.get("category");
    if (price === null || !name || !isAddonCategory(category)) {
      setFeedback("Confira o nome e o preço do ingrediente.");
      return;
    }

    const nextAddons = data.addons.map((addon) =>
      addon.id === addonId
        ? {
            ...addon,
            name,
            price,
            category,
            available: formData.has("available"),
          }
        : addon,
    );
    if (await onSave({ ...data, addons: nextAddons })) {
      form.closest("details")?.removeAttribute("open");
      showToast("Ingrediente atualizado.");
    } else {
      setFeedback("Não foi possível salvar o ingrediente.");
    }
  }

  async function addAddon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const price = readPrice(formData, "price");
    const name = String(formData.get("name")).trim();
    const category = formData.get("category");
    if (price === null || !name || !isAddonCategory(category)) {
      setFeedback("Informe o nome e um preço válido para o ingrediente.");
      return;
    }

    const addon: ManagedAddon = {
      id: `ingrediente-${Date.now()}`,
      name,
      price,
      category,
      available: formData.has("available"),
    };
    const form = event.currentTarget;
    const saved = await onSave({ ...data, addons: [...data.addons, addon] });
    if (saved) {
      form.reset();
      showToast("Ingrediente adicionado.");
    } else {
      setFeedback("Não foi possível salvar o ingrediente.");
    }
  }

  async function updatePageContent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const content: StorePageContent = {
      announcement: String(formData.get("announcement")).trim(),
      heroEyebrow: String(formData.get("heroEyebrow")).trim(),
      heroTitle: String(formData.get("heroTitle")).trim(),
      heroAccent: String(formData.get("heroAccent")).trim(),
      heroDescription: String(formData.get("heroDescription")).trim(),
      location: String(formData.get("location")).trim(),
      menuKicker: String(formData.get("menuKicker")).trim(),
      menuTitle: String(formData.get("menuTitle")).trim(),
      menuDescription: String(formData.get("menuDescription")).trim(),
      bannerTitle: String(formData.get("bannerTitle")).trim(),
      bannerDescription: String(formData.get("bannerDescription")).trim(),
    };
    if (Object.values(content).some((value) => !value)) {
      setFeedback("Preencha os campos de conteúdo antes de salvar.");
      return;
    }

    setFeedback(
      await onSave({ ...data, content })
        ? "Textos principais atualizados na vitrine."
        : "Não foi possível salvar o conteúdo da página.",
    );
  }

  async function deleteProduct(productId: number) {
    setFeedback(
      await onSave({ ...data, products: data.products.filter((product) => product.id !== productId) })
        ? "Produto removido da vitrine."
        : "Não foi possível remover o produto.",
    );
  }

  async function deleteAddon(addonId: string) {
    setFeedback(
      await onSave({ ...data, addons: data.addons.filter((addon) => addon.id !== addonId) })
        ? "Ingrediente removido do cadastro."
        : "Não foi possível remover o ingrediente.",
    );
  }

  const itemCount = requests.reduce(
    (total, request) => total + request.items.reduce((sum, item) => sum + item.quantity, 0),
    0,
  );
  const estimatedTotal = requests.reduce((total, request) => total + request.total, 0);
  const todayKey = localDateKey(new Date());
  const todayRequests = requests.filter((request) => localDateKey(new Date(request.createdAt)) === todayKey).length;
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const key = localDateKey(date);
    return {
      key,
      label: date.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", ""),
      count: requests.filter((request) => localDateKey(new Date(request.createdAt)) === key).length,
    };
  });
  const maxDailyRequests = Math.max(1, ...days.map((day) => day.count));
  const productCounts = new Map<string, number>();
  for (const request of requests) {
    for (const item of request.items) {
      productCounts.set(item.name, (productCounts.get(item.name) ?? 0) + item.quantity);
    }
  }
  const popularProducts = [...productCounts.entries()].sort((first, second) => second[1] - first[1]);

  return (
    <div className="admin-backdrop">
      <section className="admin-shell" role="dialog" aria-modal="true" aria-labelledby="admin-title">
        <header className="admin-topbar">
          <a className="brand" href="#inicio" aria-label="GR Açaí - início" onClick={onClose}>
            <span className="brand-image" role="img" aria-label="Logo original GR Açaí" />
            <span className="brand-lockup"><strong>GR <em>AÇAÍ</em></strong><small>PAINEL ADMINISTRATIVO</small></span>
          </a>
          <div className="admin-top-actions">
            <button type="button" className="admin-secondary-button" onClick={onClose}>Ver loja</button>
            <button type="button" className="admin-secondary-button" onClick={onLogout}>Sair</button>
          </div>
        </header>

        <div className="admin-content">
          <div className="admin-page-heading">
            <div>
              <span className="admin-kicker">ÁREA DA LOJA</span>
              <h1 id="admin-title">{tab === "inicio" ? "Visão geral" : tab === "produtos" ? "Produtos da vitrine" : tab === "ingredientes" ? "Ingredientes disponíveis" : "Conteúdo da página"}</h1>
              <p>Gerencie o catálogo e acompanhe os pedidos preparados para o WhatsApp.</p>
            </div>
            <nav className="admin-tabs" aria-label="Seções administrativas">
              <button type="button" className={tab === "inicio" ? "admin-tab selected" : "admin-tab"} onClick={() => setTab("inicio")}>Início</button>
              <button type="button" className={tab === "produtos" ? "admin-tab selected" : "admin-tab"} onClick={() => setTab("produtos")}>Produtos</button>
              <button type="button" className={tab === "ingredientes" ? "admin-tab selected" : "admin-tab"} onClick={() => setTab("ingredientes")}>Ingredientes</button>
              <button type="button" className={tab === "pagina" ? "admin-tab selected" : "admin-tab"} onClick={() => setTab("pagina")}>Página</button>
            </nav>
          </div>

          <p className="admin-storage-note">
            Catálogo e pedidos sincronizados com o Supabase. Solicitações enviadas ao WhatsApp não são vendas confirmadas.
          </p>
          {storageError && <p className="admin-error" role="alert">{storageError}</p>}
          {feedback && <p className="admin-error" role="alert">{feedback}</p>}
          {toast && <div className="admin-toast" role="status" aria-live="polite">{toast}</div>}

          {tab === "inicio" && (
            <>
              <section className="admin-stats">
                <article className="admin-stat-card"><span>Pedidos preparados hoje</span><strong>{todayRequests}</strong><small>Enviados para abrir o WhatsApp</small></article>
                <article className="admin-stat-card"><span>Itens solicitados</span><strong>{itemCount}</strong><small>Itens em solicitações registradas no Supabase</small></article>
                <article className="admin-stat-card"><span>Valor estimado</span><strong>{money(estimatedTotal)}</strong><small>Não representa pagamento confirmado</small></article>
              </section>
              <div className="admin-dashboard-grid">
                <section className="admin-card">
                  <div className="admin-card-heading">
                    <div><h2>Solicitações nos últimos 7 dias</h2><p>Pedidos preparados para enviar pelo WhatsApp</p></div>
                    <span className="admin-chart-total">{requests.length} no total</span>
                  </div>
                  <div className="admin-chart" role="img" aria-label="Gráfico de solicitações de pedidos nos últimos sete dias">
                    {days.map((day) => (
                      <div className="admin-chart-column" key={day.key}>
                        <strong>{day.count}</strong>
                        <div className="admin-chart-track">
                          <span style={{ height: `${Math.max(4, (day.count / maxDailyRequests) * 100)}%` }} />
                        </div>
                        <small>{day.label}</small>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="admin-card">
                  <div className="admin-card-heading">
                    <div><h2>O que foi pedido</h2><p>Quantidade por produto</p></div>
                  </div>
                  {popularProducts.length ? (
                    <ul className="admin-popular-list">
                      {popularProducts.slice(0, 6).map(([name, count]) => (
                        <li key={name}><span>{name}</span><strong>{count} un.</strong></li>
                      ))}
                    </ul>
                  ) : <p className="admin-empty">Os pedidos registrados aparecerão aqui.</p>}
                </section>
              </div>
              <section className="admin-card admin-orders">
                <div className="admin-card-heading"><div><h2>Pedidos recentes</h2><p>Itens incluídos em cada solicitação</p></div></div>
                {requests.length ? (
                  <div className="admin-table-wrap">
                    <table>
                      <thead><tr><th>Data</th><th>Itens pedidos</th><th>Valor estimado</th></tr></thead>
                      <tbody>
                        {[...requests].reverse().slice(0, 10).map((request) => (
                          <tr key={request.id}>
                            <td>{new Date(request.createdAt).toLocaleString("pt-BR")}</td>
                            <td>
                              {request.items.map((item) =>
                                `${item.quantity}× ${item.name} (${item.optionLabel})${item.addons.length ? ` · + ${item.addons.join(", ")}` : ""}`,
                              ).join(", ")}
                            </td>
                            <td>{money(request.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <p className="admin-empty">Nenhum pedido registrado ainda. Os próximos pedidos preparados para o WhatsApp aparecerão aqui.</p>}
              </section>
            </>
          )}

          {tab === "produtos" && (
            <div className="admin-manage-grid">
              <section className="admin-card">
                <div className="admin-card-heading"><div><h2>Produtos cadastrados</h2><p>Ative ou edite os itens que aparecem na vitrine.</p></div></div>
                <div className="admin-editor-list">
                  {data.products.map((product) => (
                    <details className="admin-editor" key={product.id}>
                      <summary>
                        <span>{product.name}</span>
                        <small>{product.available ? "Na vitrine" : "Oculto"} · {product.category}</small>
                      </summary>
                      <form className="admin-form" onSubmit={(event) => updateProduct(event, product.id)}>
                        <ProductFields key={product.id} product={product} />
                        <div className="admin-form-actions">
                          <button className="admin-save-button" type="submit">Salvar produto</button>
                          <button className="admin-delete-button" type="button" onClick={() => deleteProduct(product.id)}>Remover</button>
                        </div>
                      </form>
                    </details>
                  ))}
                </div>
              </section>
              <section className="admin-card">
                <div className="admin-card-heading"><div><h2>Adicionar produto</h2><p>Cadastre novas opções para expandir sua vitrine.</p></div></div>
                <form className="admin-form" onSubmit={addProduct}>
                  <ProductFields key={newProductFormKey} />
                  <button className="admin-save-button" type="submit">Adicionar à vitrine</button>
                </form>
              </section>
            </div>
          )}

          {tab === "ingredientes" && (
            <div className="admin-manage-grid">
              <section className="admin-card">
                <div className="admin-card-heading"><div><h2>Ingredientes cadastrados</h2><p>Desative o que acabou ou altere preço e categoria.</p></div></div>
                <div className="admin-editor-list">
                  {data.addons.map((addon) => (
                    <details className="admin-editor" key={addon.id}>
                      <summary><span>{addon.name}</span><small>{addon.available ? "Disponível" : "Indisponível"} · {categoryNames[addon.category]}</small></summary>
                      <form className="admin-form" onSubmit={(event) => updateAddon(event, addon.id)}>
                        <label>Nome<input name="name" defaultValue={addon.name} required /></label>
                        <label>Categoria
                          <select name="category" defaultValue={addon.category}>
                            {addonCategories.map((category) => <option value={category.id} key={category.id}>{category.title}</option>)}
                          </select>
                        </label>
                        <label>Preço adicional · R$
                          <input name="price" type="number" min="0" step="0.01" defaultValue={addon.price} required />
                        </label>
                        <label className="admin-checkbox"><input name="available" type="checkbox" defaultChecked={addon.available} />Disponível para pedidos</label>
                        <div className="admin-form-actions">
                          <button className="admin-save-button" type="submit">Salvar ingrediente</button>
                          <button className="admin-delete-button" type="button" onClick={() => deleteAddon(addon.id)}>Remover</button>
                        </div>
                      </form>
                    </details>
                  ))}
                </div>
              </section>
              <section className="admin-card">
                <div className="admin-card-heading"><div><h2>Novo ingrediente</h2><p>Adicione caldas, complementos ou frutas.</p></div></div>
                <form className="admin-form" onSubmit={addAddon}>
                  <label>Nome<input name="name" placeholder="Ex.: creme de avelã" required /></label>
                  <label>Categoria
                    <select name="category" defaultValue="complement">
                      {addonCategories.map((category) => <option value={category.id} key={category.id}>{category.title}</option>)}
                    </select>
                  </label>
                  <label>Preço adicional · R$<input name="price" type="number" min="0" step="0.01" defaultValue="0" required /></label>
                  <label className="admin-checkbox"><input name="available" type="checkbox" defaultChecked />Disponível para pedidos</label>
                  <button className="admin-save-button" type="submit">Adicionar ingrediente</button>
                </form>
              </section>
            </div>
          )}

          {tab === "pagina" && (
            <section className="admin-card admin-content-editor">
              <div className="admin-card-heading"><div><h2>Textos principais</h2><p>Atualize as mensagens que aparecem na página inicial.</p></div></div>
              <form className="admin-form admin-page-form" onSubmit={updatePageContent}>
                <label>Faixa de anúncio<input name="announcement" defaultValue={data.content.announcement} required /></label>
                <label>Chamada do topo<input name="heroEyebrow" defaultValue={data.content.heroEyebrow} required /></label>
                <label>Título principal<input name="heroTitle" defaultValue={data.content.heroTitle} required /></label>
                <label>Palavra em destaque<input name="heroAccent" defaultValue={data.content.heroAccent} required /></label>
                <label>Descrição principal<textarea name="heroDescription" defaultValue={data.content.heroDescription} required /></label>
                <label>Localização exibida na loja<input name="location" defaultValue={data.content.location} required /></label>
                <label>Chamada do cardápio<input name="menuKicker" defaultValue={data.content.menuKicker} required /></label>
                <label>Título do cardápio<input name="menuTitle" defaultValue={data.content.menuTitle} required /></label>
                <label>Descrição do cardápio<textarea name="menuDescription" defaultValue={data.content.menuDescription} required /></label>
                <label>Título do banner de pedido<textarea name="bannerTitle" defaultValue={data.content.bannerTitle} required /></label>
                <label>Descrição do banner<textarea name="bannerDescription" defaultValue={data.content.bannerDescription} required /></label>
                <button className="admin-save-button" type="submit">Salvar conteúdo da página</button>
              </form>
            </section>
          )}
        </div>
      </section>
    </div>
  );
}
