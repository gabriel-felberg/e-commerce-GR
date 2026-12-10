import {
  money,
  sizeCardImages,
  sizeCardTitles,
  sizeDescriptions,
  sizeOptions,
  type Product,
  type Size,
} from "../lib/catalog";
import { Icon } from "./icon";

type ProductMenuProps = {
  product: Product;
  onChooseSize: (size: Size) => void;
};

export function ProductMenu({ product, onChooseSize }: ProductMenuProps) {
  return (
    <section className="menu-section" id="cardapio">
      <div className="section-heading">
        <div>
          <div className="section-kicker">AÇAÍ É AQUI!</div>
          <h2>O mesmo açaí. <span>Seu tamanho ideal.</span></h2>
          <p>Escolha o tamanho do copo e personalize com seus adicionais favoritos.</p>
        </div>
      </div>
      <div className="product-grid">
        {sizeOptions.map((size) => (
          <article className="product-card" key={size}>
            <div
              className="product-image"
              style={{ backgroundImage: `url("${sizeCardImages[size]}")` }}
              role="img"
              aria-label={`Açaí com frutas frescas, ${size.replace("ml", " ml")}`}
            >
              <span className="product-badge">{size.replace("ml", " ml")}</span>
            </div>
            <div className="product-details">
              <h3>{sizeCardTitles[size]}</h3>
              <p>{sizeDescriptions[size]}</p>
              <div className="product-card-footer">
                <div className="product-price">
                  <small>preço do copo</small>
                  <strong>{money(product.prices[size])}</strong>
                </div>
                <button
                  className="add-button"
                  type="button"
                  onClick={() => onChooseSize(size)}
                  aria-label={`Montar ${product.name} de ${size.replace("ml", " ml")}`}
                >
                  <Icon name="plus" size={19} />
                  <span>Montar copo</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
