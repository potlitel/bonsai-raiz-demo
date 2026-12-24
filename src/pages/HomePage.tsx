import { BonsaiCard } from '../components/BonsaiCard';
import { useStore } from '../state/StoreContext';

export function HomePage() {
  const { status, error, products, categories, settings, retry } = useStore();

  if (status === 'loading') {
    return (
      <section className="flat-section flat-recommended">
        <div className="container">
          <div className="bonsai-loading" role="status" aria-live="polite">
            <p className="h6 fw-5">Cargando catálogo de bonsáis…</p>
          </div>
        </div>
      </section>
    );
  }

  if (status === 'error') {
    return (
      <section className="flat-section flat-recommended">
        <div className="container">
          <div className="bonsai-notice" role="alert">
            <h1 className="h5 fw-7">No se pudo abrir el almacenamiento local</h1>
            <p>
              Este demo necesita IndexedDB disponible en el navegador para guardar el catálogo y
              tus datos.
            </p>
            <p className="bonsai-notice-detail">{error}</p>
            <button type="button" className="tf-btn primary" onClick={retry}>
              Reintentar
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="flat-section flat-recommended">
      <div className="container">
        <div className="text-center">
          <div className="text-subtitle text-primary">Bonsáis de autor</div>
          <h1 className="h4 mt-4">{settings.name}</h1>
          <p className="mt-12 caption-1 text-variant-1">
            Bonsáis cultivados con calma, enviados con cuidado.
          </p>
        </div>
        <div className="row mt-4">
          {products.map((product) => (
            <div key={product.id} className="col-xl-4 col-lg-6 col-md-6">
              <BonsaiCard
                product={product}
                category={categories.find((category) => category.id === product.categoryId)}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
