import type { BenefitItem } from '../../types';

interface BenefitsSectionProps {
  benefits: BenefitItem[];
}

export function BenefitsSection({ benefits }: BenefitsSectionProps) {
  if (benefits.length === 0) return null;

  return (
    <section className="flat-section flat-benefit bg-surface">
      <div className="container">
        <div className="box-title text-center wow fadeInUpSmall" data-wow-delay=".2s" data-wow-duration="2000ms">
          <div className="text-subtitle text-primary">Nuestros beneficios</div>
          <h4 className="mt-4">Por qué elegir Bonsái &amp; Raíz</h4>
        </div>
        <div className="wrap-benefit wow fadeInUpSmall" data-wow-delay=".2s" data-wow-duration="2000ms">
          {benefits.map((benefit) => (
            <div className="box-benefit" key={benefit.id}>
              <div className="icon-box">
                <span className={`icon ${benefit.icon}`} />
              </div>
              <div className="content text-center">
                <h6 className="title">{benefit.title}</h6>
                <p className="description">{benefit.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
