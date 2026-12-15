import { Icon } from "./icon";

export function DeliveryBanner({
  whatsappNumber,
  title,
  description,
}: {
  whatsappNumber: string;
  title: string;
  description: string;
}) {
  return (
    <section className="delivery-banner" id="entrega">
      <div className="banner-sun">✳</div>
      <div>
        <span className="banner-kicker">SABOR QUE UNE E ACOLHE</span>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <a
        href="#cardapio"
        rel="noreferrer"
        className="button-light"
      >
        Pedir pelo cardápio <Icon name="arrow" size={18} />
      </a>
      <span className="banner-flower">✿</span>
    </section>
  );
}
