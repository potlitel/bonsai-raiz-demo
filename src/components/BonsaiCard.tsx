import type { Category, Product } from '../types';
import { formatUsd } from '../lib/format';

interface BonsaiCardProps {
  product: Product;
  category?: Category;
}

function difficultyLabel(difficulty: Product['difficulty']): string {
  return difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
}

export function BonsaiCard({ product, category }: BonsaiCardProps) {
  const flags =
    product.badges.length > 0 ? product.badges : product.featured === 1 ? ['Destacado'] : [];
  const image = product.images[0] ?? '/images/bonsai/ficus-retusa.jpg';

  return (
    <div className="homeya-box">
      <div className="archive-top">
        <div className="images-group">
          <div className="images-style">
            <img src={image} alt={product.name} width={600} height={400} />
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
        </div>
        <div className="content">
          <div className="h7 text-capitalize fw-7">{product.name}</div>
          <div className="desc">
            <i className="fs-16 icon icon-mapPin" />
            <p>
              {product.species} · {product.ageYears} años
            </p>
          </div>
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
