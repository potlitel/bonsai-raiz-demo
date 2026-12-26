import { ExportImportPanel } from '../ExportImportPanel';

interface DataSectionProps {
  onDataChanged: () => Promise<void>;
}

export function DataSection({ onDataChanged }: DataSectionProps) {
  return (
    <section className="bonsai-greenhouse-section" aria-labelledby="greenhouse-data-title">
      <div className="bonsai-greenhouse-section-head">
        <div>
          <p className="bonsai-greenhouse-card-eyebrow">Respaldo</p>
          <h2 id="greenhouse-data-title" className="bonsai-greenhouse-section-title">
            Datos de la tienda
          </h2>
          <p className="bonsai-greenhouse-section-lead">
            Todo vive en el IndexedDB de este navegador. Exportá un respaldo JSON para mover
            tus datos o importá una copia compatible con el esquema v2 (también acepta
            respaldos v1).
          </p>
        </div>
      </div>
      <ExportImportPanel onDataChanged={onDataChanged} />
    </section>
  );
}
