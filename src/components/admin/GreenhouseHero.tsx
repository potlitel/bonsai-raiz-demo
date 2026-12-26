import {
  greenhouseKpiCards,
  type GreenhouseAction,
  type GreenhouseKpis,
  type GreenhouseSectionId,
} from '../../lib/greenhouse';

interface GreenhouseHeroProps {
  userName: string;
  kpis: GreenhouseKpis;
  onNavigate: (section: GreenhouseSectionId, action?: GreenhouseAction) => void;
}

function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function GreenhouseHero({ userName, kpis, onNavigate }: GreenhouseHeroProps) {
  const cards = greenhouseKpiCards(kpis);

  return (
    <header className="bonsai-greenhouse-hero">
      <span className="bonsai-greenhouse-hero-orb is-one" aria-hidden="true" />
      <span className="bonsai-greenhouse-hero-orb is-two" aria-hidden="true" />
      <div className="bonsai-greenhouse-hero-top">
        <div className="bonsai-greenhouse-hero-copy">
          <p className="bonsai-greenhouse-eyebrow">
            <span className="icon icon-farm" aria-hidden="true" />
            Administración de {kpis.totalProducts > 0 ? 'la tienda' : 'tu tienda'}
          </p>
          <h1 className="bonsai-greenhouse-title">
            El <span>invernadero</span>
          </h1>
          <p className="bonsai-greenhouse-greeting">
            Hola, {firstNameOf(userName)}. Este es el pulso de tu vivero hoy.
          </p>
        </div>

        <div className="bonsai-greenhouse-quick-actions" aria-label="Acciones rápidas">
          <p className="bonsai-greenhouse-quick-title">Acciones rápidas</p>
          <div className="bonsai-greenhouse-quick-grid">
            <button
              type="button"
              className="tf-btn primary bonsai-greenhouse-quick-action"
              onClick={() => onNavigate('productos', 'nuevo-producto')}
            >
              <span className="icon icon-plus" aria-hidden="true" />
              Nuevo producto
            </button>
            <button
              type="button"
              className="tf-btn primary bonsai-greenhouse-quick-action"
              onClick={() => onNavigate('guias', 'nueva-guia')}
            >
              <span className="icon icon-plus" aria-hidden="true" />
              Nueva guía
            </button>
            <button
              type="button"
              className="tf-btn primary bonsai-greenhouse-quick-action"
              onClick={() => onNavigate('categorias', 'nueva-categoria')}
            >
              <span className="icon icon-plus" aria-hidden="true" />
              Nueva categoría
            </button>
          </div>
        </div>
      </div>

      <ul className="bonsai-greenhouse-kpis" aria-label="Indicadores de la tienda">
        {cards.map((card) => (
          <li key={card.id} className="bonsai-greenhouse-kpi">
            <span className="bonsai-greenhouse-kpi-icon" aria-hidden="true">
              <span className={`icon ${card.icon}`} />
            </span>
            <span className="bonsai-greenhouse-kpi-label">{card.label}</span>
            <strong className="bonsai-greenhouse-kpi-value">{card.value}</strong>
            <span className="bonsai-greenhouse-kpi-detail">{card.detail}</span>
          </li>
        ))}
      </ul>
    </header>
  );
}
