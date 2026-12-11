import {
  money,
  sizeCardImages,
  sizeCardTitles,
  sizeOptions,
  type Product,
  type ProductOption,
} from "../lib/catalog";
import { Icon } from "./icon";

type ProductMenuProps = {
  products: Product[];
  kicker: string;
  title: string;
  description: string;
  onChooseOption: (product: Product, option: ProductOption) => void;
};

export function ProductMenu({
  products,
  kicker,
  title,
  description,
  onChooseOption,
}: ProductMenuProps) {
  return (
    <section className="menu-section" id="cardapio">
      <div className="section-heading">
        <div>
          <div className="section-kicker">{kicker}</div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      <div className="product-grid">
        {products.some((product) => product.options.length) ? products.flatMap((product) =>
          product.options.map((option) => {
            const legacySize =
              product.id === 1
                ? sizeOptions.find((size) => option.id === `size-${size}`)
                : undefined;
            const hasLegacySize = legacySize !== undefined;
            return (
            <article className="product-card" key={`${product.id}-${option.id}`}>
              <div
                className="product-image"
                style={{ backgroundImage: `url("${legacySize ? sizeCardImages[legacySize] : product.image}")` }}
                role="img"
                aria-label={`${product.name}, ${option.label}`}
              >
                <span className="product-badge">
                  {hasLegacySize ? option.label : product.category ?? option.label}
                </span>
              </div>
              <div className="product-details">
                <h3>{product.name}</h3>
                <p>{legacySize ? `${sizeCardTitles[legacySize]} · ${product.description}` : product.description}</p>
                <div className="product-card-footer">
                  <div className="product-price">
                    <small>{hasLegacySize ? "preço do copo" : `${option.label} · preço`}</small>
                    <strong>{money(option.price)}</strong>
                  </div>
                  <button
                    className="add-button"
                    type="button"
                    onClick={() => onChooseOption(product, option)}
                    aria-label={`Adicionar ${product.name} · ${option.label}`}
                  >
                    <Icon name="plus" size={19} />
                    <span>
                      {product.customizable === false
                        ? "Adicionar"
                        : hasLegacySize
                          ? "Montar copo"
                          : "Personalizar"}
                    </span>
                  </button>
                </div>
              </div>
            </article>
            );
          }),
        ) : (
          <div className="empty-search">
            <span>✿</span>
            <h3>Estamos atualizando a vitrine</h3>
            <p>Volte em breve para conferir os produtos disponíveis.</p>
          </div>
        )}
      </div>
    </section>
  );
}
