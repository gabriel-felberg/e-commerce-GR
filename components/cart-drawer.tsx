import { useState, type FormEvent } from "react";
import {
  addonCategories,
  getAddonName,
  getAddonPrice,
  isRestrictedAcaiOption,
  money,
  type CartItem,
  type PaymentMethod,
  type Product,
} from "../lib/catalog";
import type { ManagedAddon } from "../lib/admin-data";
import { formatBrazilianPhone } from "../lib/customer-validation";
import { Icon } from "./icon";

type CartDrawerProps = {
  cart: CartItem[];
  checkoutOpen: boolean;
  customerName: string;
  customerPhone: string;
  addons: ManagedAddon[];
  customizationTotal: number;
  customizingProduct: Product | undefined;
  itemCount: number;
  orderComplete: boolean;
  orderNumber: string;
  orderSaving: boolean;
  paymentMethod: PaymentMethod;
  selectedAddons: Record<number, string[]>;
  selectedOptions: Record<number, string>;
  subtotal: number;
  total: number;
  whatsappOrderUrl: string;
  onChangeQuantity: (
    productId: number,
    optionId: string,
    itemAddons: string[],
    amount: number,
  ) => void;
  onClose: () => void;
  onCloseCheckout: () => void;
  onCloseCustomization: () => void;
  onFinishOrder: (event: FormEvent<HTMLFormElement>) => void;
  onOpenCheckout: () => void;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  onSelectOption: (optionId: string) => void;
  onToggleAddon: (addonId: string) => void;
  onConfirmAddToCart: () => void;
  onBackToStore: () => void;
};

export function CartDrawer({
  cart,
  checkoutOpen,
  customerName,
  customerPhone,
  addons,
  customizationTotal,
  customizingProduct,
  itemCount,
  orderComplete,
  orderNumber,
  orderSaving,
  paymentMethod,
  selectedAddons,
  selectedOptions,
  subtotal,
  total,
  whatsappOrderUrl,
  onChangeQuantity,
  onClose,
  onCloseCheckout,
  onCloseCustomization,
  onFinishOrder,
  onOpenCheckout,
  onPaymentMethodChange,
  onSelectOption,
  onToggleAddon,
  onConfirmAddToCart,
  onBackToStore,
}: CartDrawerProps) {
  const [phone, setPhone] = useState(() => formatBrazilianPhone(customerPhone));
  const selectedOptionId = customizingProduct
    ? selectedOptions[customizingProduct.id] ?? customizingProduct.options[0]?.id ?? ""
    : "";
  const selectedProductAddons = customizingProduct
    ? selectedAddons[customizingProduct.id] ?? []
    : [];

  return (
    <div
      className="drawer-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <div className="drawer-header">
          <div>
            <span className="drawer-kicker">
              {orderComplete ? "PEDIDO PRONTO" : checkoutOpen ? "QUASE LÁ!" : customizingProduct ? "MONTE DO SEU JEITO" : "SEU PEDIDO"}
            </span>
            <h2 id="drawer-title">
              {orderComplete ? "Que delícia!" : checkoutOpen ? "Finalizar pedido" : customizingProduct ? "Personalize seu pedido" : "Sua sacola"}
            </h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Fechar sacola">
            <Icon name="close" />
          </button>
        </div>

        {orderComplete ? (
          <div className="order-success">
            <div className="success-icon"><Icon name="check" size={32} /></div>
            <h3>Quase lá!</h3>
            <p>A mensagem do pedido está pronta para abrir no WhatsApp. Toque em enviar para confirmar. Se a janela não abrir, use o botão abaixo.</p>
            <div className="order-number">
              <span>NÚMERO DO PEDIDO</span>
              <strong>#{orderNumber}</strong>
            </div>
            <div className="success-delivery">
              <Icon name="pin" />
              <span>Retirada<strong>No estabelecimento</strong></span>
            </div>
            <a className="checkout-button whatsapp-send" href={whatsappOrderUrl} target="_blank" rel="noopener noreferrer">
              Abrir WhatsApp e enviar pedido <Icon name="arrow" size={18} />
            </a>
            <button className="back-to-cart" type="button" onClick={onBackToStore}>Voltar para a loja</button>
          </div>
        ) : customizingProduct ? (
          <div className="customizer">
            <p className="customizer-product">
              {customizingProduct.name}
              <span>{customizingProduct.description}</span>
            </p>
            <fieldset className="customizer-sizes">
              <legend>Escolha uma opção</legend>
              <div className="size-picker">
                {customizingProduct.options.map((option) => (
                  <button
                    type="button"
                    key={option.id}
                    className={selectedOptionId === option.id ? "size-active" : ""}
                    onClick={() => onSelectOption(option.id)}
                    aria-pressed={selectedOptionId === option.id}
                  >
                    {option.label} · {money(option.price)}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="customizer-addons">
              <legend>Escolha seus adicionais</legend>
              <p>
                {customizingProduct.category === "Açaí"
                  ? isRestrictedAcaiOption(customizingProduct, selectedOptionId)
                    ? "Nesta opção, escolha 1 item entre caldas, complementos e frutas. Nos tamanhos maiores, escolha à vontade."
                    : "Combine caldas, complementos e frutas à vontade."
                  : "Escolha os ingredientes disponíveis para personalizar este produto."}
              </p>
              {addonCategories.map((category) => {
                const categoryAddons = addons.filter(
                  (addon) => addon.category === category.id && addon.available,
                );
                if (!categoryAddons.length) return null;

                return (
                  <div className="addon-category" key={category.id}>
                    <h3>{category.title}</h3>
                    <div className="addon-grid">
                      {categoryAddons.map((addon) => {
                      const selected = selectedProductAddons.includes(addon.id);
                      const limitReached =
                        isRestrictedAcaiOption(customizingProduct, selectedOptionId) &&
                        selectedProductAddons.length >= 1;
                      return (
                        <label
                          className={`addon-option ${selected ? "addon-selected" : ""} ${limitReached && !selected ? "addon-disabled" : ""}`}
                          key={addon.id}
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            disabled={limitReached && !selected}
                            onChange={() => onToggleAddon(addon.id)}
                          />
                          <span className="addon-check"><Icon name="check" size={13} /></span>
                          <span>{addon.name}</span>
                          <small>{addon.price ? `+ ${money(addon.price)}` : "grátis"}</small>
                        </label>
                      );
                      })}
                    </div>
                  </div>
                );
              })}
            </fieldset>
            <button className="checkout-button" type="button" onClick={onConfirmAddToCart}>
              Adicionar ao pedido · {money(customizationTotal)} <Icon name="arrow" size={18} />
            </button>
            <button className="back-to-cart" type="button" onClick={onCloseCustomization}>Voltar ao cardápio</button>
          </div>
        ) : checkoutOpen ? (
          <form className="checkout-form" noValidate onSubmit={onFinishOrder}>
            <button className="back-to-cart" type="button" onClick={onCloseCheckout}>← Voltar à sacola</button>
            <div className="checkout-summary">
              <span>{itemCount} {itemCount === 1 ? "item" : "itens"} no pedido</span>
              <strong>{money(total)}</strong>
            </div>
            <label>Seu nome<input name="name" autoComplete="name" defaultValue={customerName} placeholder="Como podemos te chamar?" required /></label>
            <label>
              Celular
              <input
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={15}
                value={phone}
                onChange={(event) => setPhone(formatBrazilianPhone(event.currentTarget.value))}
                placeholder="(27) 99999-9999"
                required
              />
            </label>
            <fieldset className="payment-options">
              <legend>Como prefere pagar?</legend>
              <label className={`payment-option ${paymentMethod === "pix" ? "payment-selected" : ""}`}>
                <input type="radio" name="payment" value="pix" checked={paymentMethod === "pix"} onChange={() => onPaymentMethodChange("pix")} />
                <span className="payment-symbol pix-symbol">◆</span>
                <span><strong>Pix</strong><small>Na retirada</small></span>
                <span className="radio-dot" />
              </label>
              <label className={`payment-option ${paymentMethod === "card" ? "payment-selected" : ""}`}>
                <input type="radio" name="payment" value="card" checked={paymentMethod === "card"} onChange={() => onPaymentMethodChange("card")} />
                <span className="payment-symbol">▤</span>
                <span><strong>Cartão</strong><small>Na retirada</small></span>
                <span className="radio-dot" />
              </label>
              <label className={`payment-option ${paymentMethod === "cash" ? "payment-selected" : ""}`}>
                <input type="radio" name="payment" value="cash" checked={paymentMethod === "cash"} onChange={() => onPaymentMethodChange("cash")} />
                <span className="payment-symbol">R$</span>
                <span><strong>Dinheiro</strong><small>Na retirada</small></span>
                <span className="radio-dot" />
              </label>
            </fieldset>
            <p className="payment-disclaimer">Ao finalizar, o WhatsApp abre com os dados do pedido. Confirme tocando em enviar. A retirada e o pagamento são feitos no estabelecimento.</p>
            <button className="checkout-button" type="submit" disabled={orderSaving}>
              {orderSaving ? "Salvando pedido..." : "Enviar pedido pelo WhatsApp"}
              {!orderSaving && <Icon name="arrow" size={18} />}
            </button>
            <p className="secure-note">♡ Você confirma o pedido direto com a nossa equipe.</p>
          </form>
        ) : cart.length ? (
          <>
            <div className="free-delivery-progress">
              <div className="free-delivery-copy">
                <Icon name="pin" size={17} />
                <span>Retirada dos pedidos no estabelecimento</span>
              </div>
            </div>
            <div className="cart-items">
              {cart.map((item) => {
                const unitPrice = item.option.price + item.addons.reduce(
                  (sum, id) => sum + getAddonPrice(id, addons),
                  0,
                );
                return (
                  <div className="cart-item" key={`${item.product.id}-${item.option.id}-${item.addons.join("-")}`}>
                    <div className="cart-item-image" style={{ backgroundImage: `url("${item.product.image}")` }} />
                    <div className="cart-item-info">
                      <h3>{item.product.name}</h3>
                      <span>{item.option.label} · {money(unitPrice)}</span>
                      {item.addons.length > 0 && (
                        <small className="cart-item-addons">
                          {item.addons.map((id) => getAddonName(id, addons)).filter(Boolean).join(", ")}
                        </small>
                      )}
                      <div className="quantity-control">
                        <button
                          type="button"
                          onClick={() => onChangeQuantity(item.product.id, item.option.id, item.addons, -1)}
                          aria-label={`Remover uma unidade de ${item.product.name}`}
                        >
                          <Icon name="minus" size={14} />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => onChangeQuantity(item.product.id, item.option.id, item.addons, 1)}
                          aria-label={`Adicionar uma unidade de ${item.product.name}`}
                        >
                          <Icon name="plus" size={14} />
                        </button>
                      </div>
                    </div>
                    <strong className="cart-item-total">{money(unitPrice * item.quantity)}</strong>
                  </div>
                );
              })}
            </div>
            <div className="cart-bottom">
              <a className="keep-shopping" href="#cardapio" onClick={onClose}>← Continuar escolhendo</a>
              <div className="price-row"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
              <div className="price-row"><span>Retirada</span><strong>No estabelecimento</strong></div>
              <div className="price-row total-row"><span>Total</span><strong>{money(total)}</strong></div>
              <button type="button" className="checkout-button" onClick={onOpenCheckout}>
                Continuar para retirada <Icon name="arrow" size={18} />
              </button>
              <p className="secure-note">♡ Feito com carinho no Morro da Caixa d’água.</p>
            </div>
          </>
        ) : (
          <div className="empty-cart">
            <span className="empty-bag"><Icon name="bag" size={28} /></span>
            <h3>Sua sacola está esperando</h3>
            <p>Escolha seu açaí favorito e ele aparece aqui.</p>
            <button className="checkout-button" type="button" onClick={onClose}>
              Explorar cardápio <Icon name="arrow" size={18} />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
