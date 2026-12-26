import type { Article } from '../types';
import { formatDate } from '../lib/format';
import { ArticleBody } from './ArticleBody';

interface GuideArticleViewProps {
  article: Article;
  /** El detalle público usa `h1`; la vista previa administrativa usa `h2`. */
  titleTag?: 'h1' | 'h2';
  className?: string;
}

/**
 * Presentación compartida entre el detalle público de una guía y la vista
 * previa administrativa, para que ambas muestren exactamente lo mismo.
 */
export function GuideArticleView({
  article,
  titleTag = 'h1',
  className,
}: GuideArticleViewProps) {
  const TitleTag = titleTag;
  return (
    <article
      className={`bonsai-greenhouse-guide-article${className ? ` ${className}` : ''}`}
    >
      <header className="bonsai-greenhouse-guide-article-head">
        <p className="bonsai-greenhouse-guide-article-category">
          {article.category.trim() || 'Guía de cuidado'}
        </p>
        <TitleTag className="bonsai-greenhouse-guide-article-title">{article.title}</TitleTag>
        {article.excerpt.trim() && (
          <p className="bonsai-greenhouse-guide-article-excerpt">{article.excerpt}</p>
        )}
        <div className="bonsai-greenhouse-guide-article-meta">
          {article.author.trim() && <span>Por {article.author}</span>}
          {article.publishedAt ? (
            <time dateTime={article.publishedAt}>
              {formatDate(article.publishedAt)}
            </time>
          ) : (
            <span>Borrador sin publicar</span>
          )}
          {article.readTime && <span>{article.readTime} de lectura</span>}
        </div>
      </header>

      {article.image.trim() && (
        <figure className="bonsai-greenhouse-guide-article-figure">
          <img
            src={article.image}
            alt={`Portada de la guía: ${article.title}`}
            width={1200}
            height={800}
            decoding="async"
          />
        </figure>
      )}

      {article.body.length > 0 ? (
        <ArticleBody blocks={article.body} />
      ) : (
        <p className="bonsai-greenhouse-guide-article-empty">
          Esta guía todavía no tiene bloques de contenido.
        </p>
      )}
    </article>
  );
}
