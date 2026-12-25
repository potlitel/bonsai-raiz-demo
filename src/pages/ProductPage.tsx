import { useEffect, useState, type MouseEvent } from 'react';
import { Link, useParams } from 'react-router';
import { FavoriteButton } from '../components/FavoriteButton';
import { ProductGallery } from '../components/ProductGallery';
import { QuantityControl } from '../components/QuantityControl';
import { BonsaiCard } from '../components/BonsaiCard';
import { formatUsd } from '../lib/format';
import {
  difficultyLabel,
  productFlags,
  productImages,
} from '../lib/product';
import { commerceErrorMessage } from '../state/commerceError';
import { useCart } from '../state/CartContext';
import { useStore } from '../state/StoreContext';
import { useToast } from '../state/ToastContext';
import type { Product } from '../types';

type LoadStatus = 'loading' | 'ready' | 'notfound' | 'error';

export function ProductPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { status: storeStatus, categories, repositories, settings, retry } = useStore();
  const { add } = useCart();
  const { toast } = useToast();

  const [loadStatus, setLoadStatus] = useState<LoadStatus>('loading');
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    setQty(1);
    setAdding(false);
    window.scrollTo({ top: 0 });

    if (!slug) {
      setProduct(null);
      setRelated([]);
      setLoadError(null);
      setLoadStatus('notfound');
      return undefined;
    }
    if (storeStatus === 'error') {
      setProduct(null);
      setRelated([]);
      setLoadError('No se pudo abrir el almacenamiento local.');
      setLoadStatus('error');
      return undefined;
    }
    if (storeStatus !== 'ready' || !repositories) {
      setProduct(null);
      setRelated([]);
      setLoadError(null);
      setLoadStatus('loading');
      return undefined;
    }

    let cancelled = false;
    setLoadStatus('loading');
    setProduct(null);
    setRelated([]);
    setLoadError(null);

    const load = async () => {
      try {
        const found = await repositories.products.getBySlug(slug);
        if (cancelled) return;
        if (!found) {
          setLoadStatus('notfound');
          return;
        }
        let relatedProducts: Product[] = [];
        try {
          relatedProducts = await repositories.products.listRelated(
            found.categoryId,
            found.id,
            4,
          );
        } catch {
          relatedProducts = [];
        }
        if (cancelled) return;
        setProduct(found);
        setRelated(relatedProducts);
        setLoadStatus('ready');
      } catch (error) {
        if (cancelled) return;
        setProduct(null);
        setRelated([]);
        setLoadError(commerceErrorMessage(error, 'No se pudo cargar el bonsái.'));
        setLoadStatus('error');
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [slug, storeStatus, repositories, reloadTick]);

  useEffect(() => {
    if (loadStatus === 'ready' && product) {
      document.title = `${product.name} — ${settings.name}`;
    } else if (loadStatus === 'notfound') {
      document.title = `Bonsái no encontrado — ${settings.name}`;
    } else if (loadStatus === 'loading') {
      document.title = `Cargando bonsái — ${settings.name}`;
    } else {
      document.title = `Error — ${settings.name}`;
    }
  }, [loadStatus, product, settings.name]);

  if (loadStatus === 'loading') {
    return (
      <section className="flat-section bonsai-product-page">
        <div className="container">
          <div className="bonsai-loading" role="status" aria-live="polite">
            <p className="h6 fw-5">Cargando bonsái…</p>
          </div>
        </div>
      </section>
    );
  }

  if (loadStatus === 'notfound') {
    return (
      <section className="flat-section bonsai-product-page">
        <div className="container">
          <div className="bonsai-notice" role="status">
            <div className="text-subtitle text-primary">Producto no disponible</div>
            <h1 className="h4 mt-4">Bonsái no encontrado</h1>
            <p className="mt-12 text-variant-1">
              No encontramos este bonsái en el catálogo. Puede que el enlace haya cambiado o que
              el ejemplar ya no esté disponible.
            </p>
            <Link to="/catalogo" className="tf-btn primary mt-20">
              Volver al catálogo
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (loadStatus === 'error' || !product) {
    return (
      <section className="flat-section bonsai-product-page">
        <div className="container">
          <div className="bonsai-notice" role="alert">
            <h1 className="h4">No se pudo cargar el bonsái</h1>
            <p className="mt-12 text-variant-1">{loadError}</p>
            <button
              type="button"
              className="tf-btn primary mt-20"
              onClick={() => {
                if (storeStatus === 'error') retry();
                else setReloadTick((value) => value + 1);
              }}
            >
              Reintentar
            </button>
          </div>
        </div>
      </section>
    );
  }

  const category = categories.find((item) => item.id === product.categoryId);
  const inStock = product.stock > 0;
  const flags = productFlags(product);
  const galleryBadges = (
    <>
      {flags.map((flag, index) => (
        <span
          key={flag}
          className={`flag-tag ${index === 0 ? 'success' : 'style-1'}`}
        >
          {flag}
        </span>
      ))}
      {!inStock && <span className="flag-tag bonsai-flag-out">Agotado</span>}
    </>
  );

  const specs = [
    { icon: 'icon-categories', label: 'Especie', value: product.species },
    { icon: 'icon-calendar', label: 'Edad', value: `${product.ageYears} años` },
    { icon: 'icon-ruler', label: 'Altura', value: `${product.heightCm} cm` },
    { icon: 'icon-package', label: 'Maceta', value: product.pot },
    {
      icon: 'icon-star',
      label: 'Dificultad',
      value: difficultyLabel(product.difficulty),
    },
  ];

  const handleAddToCart = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (!inStock || adding) return;
    setAdding(true);
    try {
      await add(product.id, qty);
      toast.success(
        qty === 1
          ? `${product.name} se agregó al carrito.`
          : `${qty} unidades de ${product.name} se agregaron al carrito.`,
      );
    } catch {
      // CartProvider ya informa el error mediante toast.
    } finally {
      setAdding(false);
    }
  };

  return (
    <>
      <section className="flat-section bonsai-product-page">
        <div className="container">
          <nav className="bonsai-breadcrumb" aria-label="Migas de pan">
            <Link to="/">Inicio</Link>
            <span aria-hidden="true">/</span>
            <Link to="/catalogo">Catálogo</Link>
            {category && (
              <>
                <span aria-hidden="true">/</span>
                <Link to={`/catalogo?category=${encodeURIComponent(category.slug)}`}>
                  {category.name}
                </Link>
              </>
            )}
            <span aria-hidden="true">/</span>
            <span className="bonsai-breadcrumb-current" aria-current="page">
              {product.name}
            </span>
          </nav>

          <div className="row">
            <div className="col-lg-7">
              <ProductGallery
                key={product.id}
                images={productImages(product)}
                name={product.name}
                badges={galleryBadges}
              />
            </div>
            <div className="col-lg-5">
              <div className="bonsai-product-summary">
                <div className="bonsai-product-badges">
                  {flags.map((flag, index) => (
                    <span
                      key={flag}
                      className={`flag-tag ${index === 0 ? 'success' : 'style-1'}`}
                    >
                      {flag}
                    </span>
                  ))}
                  {!inStock && <span className="flag-tag bonsai-flag-out">Agotado</span>}
                </div>
                <h1 className="bonsai-product-title">{product.name}</h1>
                <p className="bonsai-product-meta">
                  {product.species} · {product.ageYears} años · {product.heightCm} cm
                </p>

                <div className="bonsai-product-price-row">
                  <span className="bonsai-product-price">{formatUsd(product.priceCents)}</span>
                  {typeof product.compareAtCents === 'number' &&
                    product.compareAtCents > product.priceCents && (
                      <span className="bonsai-compare-price">
                        <span className="visually-hidden">Precio anterior: </span>
                        {formatUsd(product.compareAtCents)}
                      </span>
                    )}
                </div>

                <div className="bonsai-product-stock">
                  <span className={`flag-tag ${inStock ? 'success' : 'bonsai-flag-out'}`}>
                    {inStock ? `En stock: ${product.stock}` : 'Agotado'}
                  </span>
                  {category && (
                    <span className="caption-1 text-variant-1">Categoría: {category.name}</span>
                  )}
                </div>

                <p className="bonsai-product-description">{product.description}</p>

                <div className="bonsai-product-actions">
                  {inStock && (
                    <QuantityControl
                      value={qty}
                      min={1}
                      max={product.stock}
                      onChange={setQty}
                      disabled={adding}
                      label={`Cantidad de ${product.name}`}
                      decreaseLabel={`Disminuir cantidad de ${product.name}`}
                      increaseLabel={`Aumentar cantidad de ${product.name}`}
                    />
                  )}
                  <button
                    type="button"
                    className="tf-btn primary bonsai-product-add"
                    disabled={!inStock || adding}
                    onClick={(event) => {
                      void handleAddToCart(event);
                    }}
                  >
                    {adding ? 'Agregando…' : inStock ? 'Agregar al carrito' : 'Agotado'}
                  </button>
                  <FavoriteButton
                    productId={product.id}
                    productName={product.name}
                    className="tf-btn bonsai-favorite-detail"
                    showLabel
                  />
                </div>

                {!inStock && (
                  <p className="caption-1 text-variant-1 mt-12">
                    Este bonsái está agotado por el momento. Podés explorar otros ejemplares del
                    catálogo.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="bonsai-product-details-grid">
            <div className="bonsai-product-block">
              <h2 className="title h5">Descripción y ficha técnica</h2>
              <p>{product.description}</p>
              <h3 className="title h5 bonsai-spec-heading">Ficha técnica</h3>
              <div className="bonsai-spec-list">
                {specs.map((item) => (
                  <div className="bonsai-spec-item" key={item.label}>
                    <span className="bonsai-spec-icon" aria-hidden="true">
                      <span className={`icon ${item.icon}`} />
                    </span>
                    <span className="bonsai-spec-text">
                      <span className="bonsai-spec-label">{item.label}</span>
                      <span className="bonsai-spec-value">{item.value}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bonsai-care-card">
              <h2 className="title h5 bonsai-care-card-title">
                <span className="icon icon-support" aria-hidden="true" />
                <span>Cuidados</span>
              </h2>
              <p>
                {product.care ??
                  'Luz natural abundante, riego moderado cuando el sustrato empiece a secarse y protección frente a heladas.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="flat-section flat-recommended bonsai-related-section">
          <div className="container">
            <div className="text-center bonsai-related-title">
              <div className="text-subtitle text-primary">Seguí explorando</div>
              <h2 className="h4 mt-4">Bonsáis relacionados</h2>
            </div>
            <div className="row">
              {related.map((item) => (
                <div key={item.id} className="col-xl-3 col-lg-6 col-md-6">
                  <BonsaiCard
                    product={item}
                    category={categories.find((entry) => entry.id === item.categoryId)}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
