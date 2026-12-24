import { Link } from 'react-router';
import type { Category, Product } from '../types';
import { formatUsd } from '../lib/format';

interface BonsaiCardProps {
  product: Product;
  category?: Category;
  variant?: 'default' | 'lg' | 'list';
}

function difficultyLabel(difficulty: Product['difficulty']): string {
  return difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
}

function cardFlags(product: Product): string[] {
  if (product.badges.length > 0) return product.badges;
  return product.featured === 1 ? ['Destacado'] : [];
}

export function BonsaiCard({ product, category, variant = 'default' }: BonsaiCardProps) {
  const flags = cardFlags(product);
  const image = product.images[0] ?? '/images/bonsai/ficus-retusa.jpg';
  const catalogLink = `/catalogo?category=${category?.slug ?? ''}`;
  const title = product.name;
  const subtitle = `${product.species} · ${product.ageYears} años`;
  const metaList = (
    <ul className="meta-list">
      <li className="item">
        <i className="icon icon-ruler" />
        <span>{product.heightCm} cm</span>
      </li>
      <li className="item">
        <i className="icon icon-calendar" />
        <span>{product.ageYears} años</span>
      </li>
      <li className="item">
        <i className="icon icon-star" />
        <span>{difficultyLabel(product.difficulty)}</span>
      </li>
    </ul>
  );

  if (variant === 'lg') {
    return (
      <div className="homeya-box lg">
        <div className="archive-top">
          <Link to={catalogLink} className="images-group" aria-label={`Ver ${title} en el catálogo`}>
            <div className="images-style">
              <img src={image} alt={title} width={1200} height={800} />
            </div>
            <div className="top">
              <ul className="d-flex gap-8">
                {flags.map((flag, index) => (
                  <li key={flag} className={`flag-tag ${index === 0 ? 'success' : 'style-1'} style-3`}>
                    {flag}
                  </li>
                ))}
              </ul>
              <ul className="d-flex gap-4" aria-hidden="true">
                <li className="box-icon w-40">
                  <span className="icon icon-arrLeftRight" />
                </li>
                <li className="box-icon w-40">
                  <span className="icon icon-heart" />
                </li>
                <li className="box-icon w-40">
                  <span className="icon icon-eye" />
                </li>
              </ul>
            </div>
            <div className="bottom">
              <span className="flag-tag style-2">{category?.name ?? 'Bonsái'}</span>
            </div>
          </Link>
          <div className="content">
            <h5 className="text-capitalize">
              <Link to={catalogLink} className="link">
                {title}
              </Link>
            </h5>
            <div className="desc">
              <i className="icon icon-mapPin" />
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
          <div className="d-flex align-items-center">
            <h6>{formatUsd(product.priceCents)}</h6>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'list') {
    return (
      <div className="homeya-box list-style-1">
        <Link to={catalogLink} className="images-group" aria-label={`Ver ${title} en el catálogo`}>
          <div className="images-style">
            <img src={image} alt={title} width={600} height={400} />
          </div>
          <div className="top">
            <ul className="d-flex gap-4 flex-wrap flex-column">
              {flags.slice(0, 2).map((flag, index) => (
                <li key={flag} className={`flag-tag ${index === 0 ? 'success' : 'style-1'}`}>
                  {flag}
                </li>
              ))}
            </ul>
            <ul className="d-flex gap-4" aria-hidden="true">
              <li className="box-icon w-28">
                <span className="icon icon-arrLeftRight" />
              </li>
              <li className="box-icon w-28">
                <span className="icon icon-heart" />
              </li>
              <li className="box-icon w-28">
                <span className="icon icon-eye" />
              </li>
            </ul>
          </div>
          <div className="bottom">
            <span className="flag-tag style-2">{category?.name ?? 'Bonsái'}</span>
          </div>
        </Link>
        <div className="content">
          <div className="archive-top">
            <div className="h7 text-capitalize fw-7">
              <Link to={catalogLink} className="link">
                {title}
              </Link>
            </div>
            <div className="desc">
              <i className="icon icon-mapPin" />
              <p>{subtitle}</p>
            </div>
            {metaList}
          </div>
          <div className="d-flex justify-content-between align-items-center">
            <div className="d-flex gap-8 align-items-center">
              <span>{product.pot}</span>
            </div>
            <div className="d-flex align-items-center">
              <div className="h7 fw-7">{formatUsd(product.priceCents)}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="homeya-box">
      <div className="archive-top">
        <Link to={catalogLink} className="images-group" aria-label={`Ver ${title} en el catálogo`}>
          <div className="images-style">
            <img src={image} alt={title} width={600} height={400} />
          </div>
          <div className="top">
            <ul className="d-flex gap-8">
              {flags.map((flag, index) => (
                <li key={flag} className={`flag-tag ${index === 0 ? 'success' : 'style-1'}`}>
                  {flag}
                </li>
              ))}
            </ul>
            <ul className="d-flex gap-4" aria-hidden="true">
              <li className="box-icon w-32">
                <span className="icon icon-arrLeftRight" />
              </li>
              <li className="box-icon w-32">
                <span className="icon icon-heart" />
              </li>
              <li className="box-icon w-32">
                <span className="icon icon-eye" />
              </li>
            </ul>
          </div>
          <div className="bottom">
            <span className="flag-tag style-2">{category?.name ?? 'Bonsái'}</span>
          </div>
        </Link>
        <div className="content">
          <div className="h7 text-capitalize fw-7">
            <Link to={catalogLink} className="link">
              {title}
            </Link>
          </div>
          <div className="desc">
            <i className="fs-16 icon icon-mapPin" />
            <p>{subtitle}</p>
          </div>
          {metaList}
        </div>
      </div>
      <div className="archive-bottom d-flex justify-content-between align-items-center">
        <div className="d-flex gap-8 align-items-center">
          <span className="caption-1">{product.pot}</span>
        </div>
        <div className="d-flex align-items-center">
          <h6>{formatUsd(product.priceCents)}</h6>
        </div>
      </div>
    </div>
  );
}
