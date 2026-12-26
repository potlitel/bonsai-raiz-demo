import { Link } from 'react-router';
import { useCountUp } from '../../hooks/useCountUp';
import type { CounterItem, ServiceItem } from '../../types';

interface ServicesCountersProps {
  services: ServiceItem[];
  counters: CounterItem[];
  /** La vista previa administrativa muestra el valor final sin animación. */
  animateCounters?: boolean;
}

function Counter({ item, animate }: { item: CounterItem; animate: boolean }) {
  const { ref, value } = useCountUp(item.value, 2000);
  const shown = animate ? value : item.value;
  return (
    <div className="counter-box">
      <div className="count-number">
        <div className="number" ref={ref} data-speed="2000" data-to={item.value} data-inviewport="yes">
          {shown}
        </div>
      </div>
      <div className="title-count">{item.label}</div>
    </div>
  );
}

export function ServicesCounters({
  services,
  counters,
  animateCounters = true,
}: ServicesCountersProps) {
  if (services.length === 0 && counters.length === 0) return null;

  return (
    <section className="flat-section">
      <div className="container">
        <div className="box-title style-1 wow fadeInUpSmall" data-wow-delay=".2s" data-wow-duration="2000ms">
          <div className="box-left">
            <div className="text-subtitle text-primary">Nuestros servicios</div>
            <h4 className="mt-4">Qué hacemos</h4>
          </div>
          <Link to="/catalogo" className="btn-view">
            <span className="text">Ver catálogo</span> <span className="icon icon-arrow-right2" />
          </Link>
        </div>
        {services.length > 0 && (
          <div className="flat-service wrap-service wow fadeInUpSmall" data-wow-delay=".4s" data-wow-duration="2000ms">
            {services.map((service) => (
              <div className="box-service hover-btn-view" key={service.id}>
                <div className="icon-box">
                  <span className={`icon ${service.icon}`} />
                </div>
                <div className="content">
                  <h6 className="title">{service.title}</h6>
                  <p className="description">{service.description}</p>
                  <Link to="/catalogo" className="btn-view style-1">
                    <span className="text">Ver más</span> <span className="icon icon-arrow-right2" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
        {counters.length > 0 && (
          <div className="flat-counter tf-counter wrap-counter wow fadeInUpSmall" data-wow-delay=".4s" data-wow-duration="2000ms">
            {counters.map((item) => (
              <Counter key={item.id} item={item} animate={animateCounters} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
