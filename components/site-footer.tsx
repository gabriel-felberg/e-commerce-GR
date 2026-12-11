export function SiteFooter({
  whatsappNumber,
  location,
}: {
  whatsappNumber: string;
  location: string;
}) {
  return (
    <footer className="site-footer">
      <a className="brand footer-brand" href="#inicio" aria-label="GR Açaí">
        <span className="brand-image" role="img" aria-label="Logo original GR Açaí" />
        <span className="brand-lockup"><strong>GR <em>AÇAÍ</em></strong><small>SABOR QUE UNE E ACOLHE</small></span>
      </a>
      <p>Um negócio que acredita na inclusão, no amor e no acolhimento. 💜</p>
      <a className="footer-whatsapp" href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noreferrer">
        (27) 98838-9620 · {location}
      </a>
      <span>© 2026 GR Açaí. Feito com carinho.</span>
      <div className="photo-credit">
        Créditos das fotos (recortadas): <a href="https://commons.wikimedia.org/wiki/File:Acai_bowl_%2843779425762%29.jpg" target="_blank" rel="noreferrer">Ella Olsson</a> · <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a>; <a href="https://commons.wikimedia.org/wiki/File:A%C3%A7a%C3%AD_na_tigela_2.jpg" target="_blank" rel="noreferrer">Melsj</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>; <a href="https://commons.wikimedia.org/wiki/File:Acai_Berry_Bowl_%2834046937903%29.jpg" target="_blank" rel="noreferrer">A Healthier Michigan</a> · <a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noreferrer">CC BY-SA 2.0</a>; <a href="https://commons.wikimedia.org/wiki/File:Acai_bowl,_fresh_fruit_(42965870152).jpg" target="_blank" rel="noreferrer">T. Tseng</a> · <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a>. Via Wikimedia Commons.
      </div>
    </footer>
  );
}
