import type { ArticleBlock } from '../types';

interface ArticleBodyProps {
  blocks: ArticleBlock[];
  className?: string;
}

/** Renderiza los bloques de una guía como texto literal, sin interpretar HTML. */
export function ArticleBody({ blocks, className }: ArticleBodyProps) {
  return (
    <div className={`bonsai-greenhouse-article-body${className ? ` ${className}` : ''}`}>
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          return (
            <h2 key={index} className="bonsai-greenhouse-article-heading">
              {block.text ?? ''}
            </h2>
          );
        }
        if (block.type === 'list') {
          return (
            <ul key={index} className="bonsai-greenhouse-article-list">
              {(block.items ?? []).map((item, itemIndex) => (
                <li key={itemIndex}>{item}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index} className="bonsai-greenhouse-article-paragraph">
            {block.text ?? ''}
          </p>
        );
      })}
    </div>
  );
}
