import { Icon } from "./icon";

export function HeroSection({
  image,
  eyebrow,
  title,
  accent,
  description,
  location,
}: {
  image: string;
  eyebrow: string;
  title: string;
  accent: string;
  description: string;
  location: string;
}) {
  return (
    <section className="hero" id="inicio">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot" /> {eyebrow}</div>
        <h1>{title}<br />de <span>{accent}</span></h1>
        <p>{description}</p>
        <div className="hero-actions">
          <a className="button-primary" href="#cardapio">Montar meu copo <Icon name="arrow" size={18} /></a>
          <div className="delivery-time"><Icon name="pin" size={17} /><span>Feito no <strong>{location}</strong></span></div>
        </div>
        <div className="hero-sizes">
          <span>ESCOLHA SEU TAMANHO</span>
          <strong>200 ml <i>·</i> 300 ml <i>·</i> 400 ml <i>·</i> 500 ml</strong>
        </div>
      </div>
      <div className="hero-visual" role="img" aria-label="Açaí GR com frutas frescas">
        <div className="hero-image-shape" style={{ backgroundImage: `linear-gradient(0deg, rgba(14, 5, 23, .12), rgba(14, 5, 23, .02)), url("${image}")` }} />
        <div className="hero-sticker"><span>GR</span><small>SABOR QUE<br />UNE E ACOLHE</small><span className="sticker-heart">♥</span></div>
        <div className="hero-caption"><span className="caption-icon">∞</span><span><strong>Açaí é aqui!</strong><small>feito com carinho pra você</small></span><span className="caption-heart">♥</span></div>
        <span className="hero-sparkle sparkle-one">✳</span><span className="hero-sparkle sparkle-two">✦</span>
      </div>
      <div className="hero-bottom-note"><span>GR</span> <i /> SABOR QUE UNE E ACOLHE</div>
    </section>
  );
}
