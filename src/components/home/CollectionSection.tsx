import { Link } from 'react-router';
import { BonsaiCard } from '../BonsaiCard';
import type { Category, Product } from '../../types';

interface CollectionSectionProps {
  products: Product[];
  categories: Category[];
}

export function CollectionSection({ products, categories }: CollectionSectionProps) {
  const collection = products.filter((product) => product.featured === 1).slice(0, 4);
  if (collection.length === 0) return null;

  const [main, ...rest] = collection;
  const categoryById = (id: string) => categories.find((category) => category.id === id);

  return (
    <section className="flat-section flat-property">
      <div className="container">
        <div className="box-title style-1 wow fadeInUpSmall" data-wow-delay=".2s" data-wow-duration="2000ms">
          <div className="box-left">
            <div className="text-subtitle text-primary">Colección</div>
            <h4 className="mt-4">Bonsáis de colección</h4>
          </div>
          <Link to="/catalogo" className="tf-btn primary size-1">
            Ver todos
          </Link>
        </div>
        <div className="wrap-property">
          <div className="box-left wow fadeInLeftSmall" data-wow-delay=".2s" data-wow-duration="2000ms">
            <BonsaiCard product={main} category={categoryById(main.categoryId)} variant="lg" />
          </div>
          <div className="box-right wow fadeInRightSmall" data-wow-delay=".2s" data-wow-duration="2000ms">
            {rest.map((product) => (
              <BonsaiCard
                key={product.id}
                product={product}
                category={categoryById(product.categoryId)}
                variant="list"
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
