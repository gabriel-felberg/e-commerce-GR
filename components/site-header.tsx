import { Icon } from "./icon";

type SiteHeaderProps = {
  activeSection: string;
  itemCount: number;
  lightMode: boolean;
  onToggleTheme: () => void;
  onOpenCart: () => void;
};

export function SiteHeader({
  activeSection,
  itemCount,
  lightMode,
  onToggleTheme,
  onOpenCart,
}: SiteHeaderProps) {
  return (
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
          onClick={onToggleTheme}
          aria-label={lightMode ? "Ativar tema escuro" : "Ativar tema claro"}
          aria-pressed={lightMode}
        >
          <span aria-hidden="true">{lightMode ? "☾" : "☼"}</span>
          <small>{lightMode ? "Escuro" : "Claro"}</small>
        </button>
        <button
          className="cart-button"
          type="button"
          onClick={onOpenCart}
          aria-label={`Abrir sacola, ${itemCount} itens`}
        >
          <Icon name="bag" size={19} />
          <span>Sacola</span>
          <span className="cart-count">{itemCount}</span>
        </button>
      </div>
    </header>
  );
}
