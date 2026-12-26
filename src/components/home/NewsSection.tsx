import { Link } from 'react-router';
import { articlePublishedDate, sortPublishedArticles } from '../../lib/editorial';
import { formatDate } from '../../lib/format';
import type { Article } from '../../types';

interface NewsSectionProps {
  articles: Article[];
}

export function NewsSection({ articles }: NewsSectionProps) {
  const latest = sortPublishedArticles(articles).slice(0, 3);
  if (latest.length === 0) return null;

  return (
    <section className="flat-section-v3 flat-latest-new bg-surface">
      <div className="container">
        <div className="box-title text-center wow fadeIn" data-wow-delay=".2s" data-wow-duration="2000ms">
          <div className="text-subtitle text-primary">Guías de cuidado</div>
          <h4 className="mt-4">Consejos para tu bonsái</h4>
        </div>
        <div className="row">
          {latest.map((article, index) => (
            <div className="box col-lg-4 col-md-6" key={article.id}>
              <Link
                to={`/guias/${article.slug}`}
                className="flat-blog-item hover-img wow fadeIn"
                data-wow-delay={`${0.2 + index * 0.2}s`}
                data-wow-duration="2000ms"
              >
                <div className="img-style">
                  <img
                    src={article.image}
                    alt={`Portada de la guía: ${article.title}`}
                    width={1200}
                    height={800}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="date-post">{formatDate(articlePublishedDate(article))}</span>
                </div>
                <div className="content-box">
                  <div className="post-author">
                    <span className="fw-6">{article.author}</span>
                    <span>{article.category}</span>
                  </div>
                  <h6 className="title">{article.title}</h6>
                  <p className="description">{article.excerpt}</p>
                </div>
              </Link>
            </div>
          ))}
        </div>
        <div className="text-center mt-20">
          <Link to="/guias" className="tf-btn secondary">
            Ver todas las guías
          </Link>
        </div>
      </div>
    </section>
  );
}
