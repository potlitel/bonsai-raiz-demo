import { useState, type MouseEvent } from 'react';
import { Link } from 'react-router';
import { formatUsd } from '../lib/format';
import {
  difficultyLabel,
  productFlags,
  productImage,
  productSubtitle,
} from '../lib/product';
import { useCart } from '../state/CartContext';
import { useToast } from '../state/ToastContext';
import type { Category, Product } from '../types';
import { FavoriteButton } from './FavoriteButton';

interface BonsaiCardProps {
  product: Product;
  category?: Category;
  variant?: 'default' | 'lg' | 'list';
}

function flagClass(flag: string, index: number): string {
  if (flag.toLocaleLowerCase('es') === 'agotado') return 'bonsai-flag-out';
  return index === 0 ? 'success' : 'style-1';
}

export function BonsaiCard({ product, category, variant = 'default' }: BonsaiCardProps) {
  const { add } = useCart();
  const { toast } = useToast();
  const [adding, setAdding] = useState(false);

  const baseFlags = productFlags(product);
  const flags =
    product.stock <= 0 && !baseFlags.some((flag) => flag.toLocaleLowerCase('es') === 'agotado')
      ? ['Agotado', ...baseFlags]
      : baseFlags;
  const image = productImage(product);
  const detailLink = `/producto/${product.slug}`;
  const title = product.name;
  const subtitle = productSubtitle(product);
  const inStock = product.stock > 0;
  const iconSize = variant === 'lg' ? 'w-40' : variant === 'list' ? 'w-28' : 'w-32';

  const handleQuickAdd = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!inStock || adding) return;
    setAdding(true);
    try {
      await add(product.id, 1);
      toast.success(`${product.name} se agregó al carrito.`);
    } catch {
      // CartProvider ya informa el error mediante toast.
    } finally {
      setAdding(false);
    }
  };

  const quickAddLabel = !inStock ? 'Agotado' : adding ? 'Agregando…' : 'Agregar';
  const quickAddButton = (
    <button
      type="button"
      className="bonsai-quick-add"
      disabled={!inStock || adding}
      aria-label={
        inStock
          ? `Agregar ${title} al carrito`
          : `${title} está agotado y no se puede agregar`
      }
      onClick={(event) => {
        void handleQuickAdd(event);
      }}
    >
      {inStock && <span className="icon icon-plus" aria-hidden="true" />}
      <span>{quickAddLabel}</span>
    </button>
  );

  const topActions = (
    <ul className="d-flex gap-4">
      <li className={`box-icon ${iconSize}`} aria-hidden="true">
        <span className="icon icon-arrLeftRight" />
      </li>
      <li>
        <FavoriteButton
          productId={product.id}
          productName={title}
          className={`box-icon ${iconSize} bonsai-card-favorite`}
        />
      </li>
      <li className={`box-icon ${iconSize}`} aria-hidden="true">
        <span className="icon icon-eye" />
      </li>
    </ul>
  );

  const metaList = (
    <ul className="meta-list">
      <li className="item">
        <i className="icon icon-ruler" aria-hidden="true" />
        <span>{product.heightCm} cm</span>
      </li>
      <li className="item">
        <i className="icon icon-calendar" aria-hidden="true" />
        <span>{product.ageYears} años</span>
      </li>
      <li className="item">
        <i className="icon icon-star" aria-hidden="true" />
        <span>{difficultyLabel(product.difficulty)}</span>
      </li>
    </ul>
  );

  if (variant === 'lg') {
    return (
      <div className="homeya-box lg bonsai-card">
        <div className="archive-top">
          <div className="images-group">
            <Link to={detailLink} className="bonsai-card-cover" aria-label={`Ver detalle de ${title}`}>
              <div className="images-style">
                <img src={image} alt={title} width={1200} height={800} loading="lazy" decoding="async" />
              </div>
              <div className="bottom">
                <span className="flag-tag style-2">{category?.name ?? 'Bonsái'}</span>
              </div>
            </Link>
            <div className="top">
              <ul className="d-flex gap-8">
                {flags.map((flag, index) => (
                  <li key={flag} className={`flag-tag ${flagClass(flag, index)} style-3`}>
                    {flag}
                  </li>
                ))}
              </ul>
              {topActions}
            </div>
          </div>
          <div className="content">
            <h5 className="text-capitalize">
              <Link to={detailLink} className="link">
                {title}
              </Link>
            </h5>
            <div className="desc">
              <i className="icon icon-mapPin" aria-hidden="true" />
              <p>{subtitle}</p>
            </div>
            <p className="note">{product.description}</p>
            {metaList}
          </div>
        </div>
        <div className="archive-bottom d-flex justify-content-between align-items-center">
          <div className="d-flex gap-8 align-items-center">
            <span className="body-2">{product.pot}</span>
          </div>
          <div className="d-flex align-items-center bonsai-card-buy">
            <h6>{formatUsd(product.priceCents)}</h6>
            {quickAddButton}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'list') {
    const listFlags =
      product.stock <= 0
        ? ['Agotado', ...flags.filter((flag) => flag.toLocaleLowerCase('es') !== 'agotado')].slice(0, 2)
        : flags.slice(0, 2);

    return (
      <div className="homeya-box list-style-1 bonsai-card bonsai-property-list-card">
        <div className="images-group">
          <Link to={detailLink} className="bonsai-card-cover" aria-label={`Ver detalle de ${title}`}>
            <div className="images-style">
              <img src={image} alt={title} width={600} height={400} loading="lazy" decoding="async" />
            </div>
            <div className="bottom">
              <span className="flag-tag style-2">{category?.name ?? 'Bonsái'}</span>
            </div>
          </Link>
          <div className="top">
            <ul className="d-flex gap-4 flex-wrap flex-column">
              {listFlags.map((flag, index) => (
                <li key={flag} className={`flag-tag ${flagClass(flag, index)}`}>
                  {flag}
                </li>
              ))}
            </ul>
            {topActions}
          </div>
        </div>
        <div className="content">
          <div className="archive-top">
            <div className="h7 text-capitalize fw-7">
              <Link to={detailLink} className="link">
                {title}
              </Link>
            </div>
            <div className="desc">
              <i className="icon icon-mapPin" aria-hidden="true" />
              <p>{subtitle}</p>
            </div>
            {metaList}
          </div>
          <div className="d-flex justify-content-between align-items-center bonsai-card-list-bottom">
            <div className="d-flex gap-8 align-items-center">
              <span>{product.pot}</span>
            </div>
            <div className="d-flex align-items-center bonsai-card-buy">
              <div className="h7 fw-7">{formatUsd(product.priceCents)}</div>
              {quickAddButton}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="homeya-box bonsai-card">
      <div className="archive-top">
        <div className="images-group">
          <Link to={detailLink} className="bonsai-card-cover" aria-label={`Ver detalle de ${title}`}>
            <div className="images-style">
              <img src={image} alt={title} width={600} height={400} loading="lazy" decoding="async" />
            </div>
            <div className="bottom">
              <span className="flag-tag style-2">{category?.name ?? 'Bonsái'}</span>
            </div>
          </Link>
          <div className="top">
            <ul className="d-flex gap-8">
              {flags.map((flag, index) => (
                <li key={flag} className={`flag-tag ${flagClass(flag, index)}`}>
                  {flag}
                </li>
              ))}
            </ul>
            {topActions}
          </div>
        </div>
        <div className="content">
          <div className="h7 text-capitalize fw-7">
            <Link to={detailLink} className="link">
              {title}
            </Link>
          </div>
          <div className="desc">
            <i className="fs-16 icon icon-mapPin" aria-hidden="true" />
            <p>{subtitle}</p>
          </div>
          {metaList}
        </div>
      </div>
      <div className="archive-bottom d-flex justify-content-between align-items-center">
        <div className="d-flex gap-8 align-items-center">
          <span className="caption-1">{product.pot}</span>
        </div>
        <div className="d-flex align-items-center bonsai-card-buy">
          <h6>{formatUsd(product.priceCents)}</h6>
          {quickAddButton}
        </div>
      </div>
    </div>
  );
}
