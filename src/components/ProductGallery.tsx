import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_PRODUCT_IMAGE } from '../lib/product';

interface ProductGalleryProps {
  images: string[];
  name: string;
  badges?: ReactNode;
}

export function ProductGallery({ images, name, badges }: ProductGalleryProps) {
  const list = useMemo(
    () => (images.length > 0 ? images : [DEFAULT_PRODUCT_IMAGE]),
    [images],
  );
  const [active, setActive] = useState(0);

  useEffect(() => {
    setActive(0);
  }, [list]);

  const safeActive = Math.min(active, list.length - 1);
  const current = list[safeActive] ?? DEFAULT_PRODUCT_IMAGE;

  return (
    <div className="bonsai-product-gallery">
      <div className="bonsai-gallery-main">
        {badges && <div className="bonsai-gallery-badges">{badges}</div>}
        <img
          src={current}
          alt={`${name} — imagen ${safeActive + 1} de ${list.length}`}
          width={1200}
          height={800}
          decoding="async"
          fetchPriority="high"
        />
      </div>
      {list.length > 1 && (
        <div
          className="bonsai-gallery-thumbs"
          role="group"
          aria-label={`Imágenes de ${name}`}
        >
          {list.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              className={`bonsai-gallery-thumb${index === safeActive ? ' is-active' : ''}`}
              aria-label={`Ver imagen ${index + 1} de ${list.length} de ${name}`}
              aria-pressed={index === safeActive}
              onClick={() => setActive(index)}
            >
              <img src={image} alt="" width={600} height={400} loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
