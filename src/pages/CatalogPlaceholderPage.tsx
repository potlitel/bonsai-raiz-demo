import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';

export function CatalogPlaceholderPage() {
  const [searchParams] = useSearchParams();

  useEffect(() => {
    document.title = 'Catálogo — Bonsái & Raíz';
  }, []);

  const filters: Array<{ label: string; value: string }> = [];
  const category = searchParams.get('category');
  const difficulty = searchParams.get('difficulty');
  const q = searchParams.get('q');
  const min = searchParams.get('min');
  const max = searchParams.get('max');
  const heightMin = searchParams.get('heightMin');
  const heightMax = searchParams.get('heightMax');
  const age = searchParams.get('age');
  const pot = searchParams.get('pot');
  const species = searchParams.get('species');
  if (category) filters.push({ label: 'Categoría', value: category });
  if (difficulty) filters.push({ label: 'Dificultad', value: difficulty });
  if (q) filters.push({ label: 'Búsqueda', value: q });
  if (min || max) filters.push({ label: 'Precio (USD)', value: `${min ?? '—'} – ${max ?? '—'}` });
  if (heightMin || heightMax) {
    filters.push({ label: 'Altura (cm)', value: `${heightMin ?? '—'} – ${heightMax ?? '—'}` });
  }
  if (age) filters.push({ label: 'Edad', value: age });
  if (pot) filters.push({ label: 'Maceta', value: pot });
  if (species) filters.push({ label: 'Especies', value: species });

  return (
    <section className="flat-section">
      <div className="container">
        <div className="text-center bonsai-notice">
          <div className="text-subtitle text-primary">Catálogo</div>
          <h1 className="h4 mt-4">Catálogo de bonsáis</h1>
          <p className="mt-12 text-variant-1">
            Esta vista estará disponible en la siguiente fase. Mientras tanto, puedes volver a la
            portada para explorar los destacados.
          </p>
          {filters.length > 0 && (
            <div className="bonsai-placeholder-list" aria-label="Filtros recibidos">
              {filters.map((filter) => (
                <span className="bonsai-placeholder-chip" key={filter.label}>
                  {filter.label}: {filter.value}
                </span>
              ))}
            </div>
          )}
          <Link to="/" className="tf-btn primary mt-20">
            Volver al inicio
          </Link>
        </div>
      </div>
    </section>
  );
}
