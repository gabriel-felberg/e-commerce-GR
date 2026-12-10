import { Icon } from "./icon";

export function DeliveryBanner({ whatsappNumber }: { whatsappNumber: string }) {
  return (
    <section className="delivery-banner" id="entrega">
      <div className="banner-sun">✳</div>
      <div>
        <span className="banner-kicker">SABOR QUE UNE E ACOLHE</span>
        <h2>Bateu vontade?<br />Chama o GR Açaí no WhatsApp!</h2>
        <p>Faça seu pedido pelo WhatsApp e retire no estabelecimento.</p>
      </div>
      <a
        href={`https://wa.me/${whatsappNumber}?text=Oi%2C%20GR%20A%C3%A7a%C3%AD!%20Quero%20fazer%20um%20pedido.`}
        target="_blank"
        rel="noreferrer"
        className="button-light"
      >
        Pedir pelo WhatsApp <Icon name="arrow" size={18} />
      </a>
      <span className="banner-flower">✿</span>
    </section>
  );
}
