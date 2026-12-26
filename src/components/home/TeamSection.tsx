import type { TeamMember } from '../../types';

interface TeamSectionProps {
  team: TeamMember[];
}

export function TeamSection({ team }: TeamSectionProps) {
  return (
    <section className="flat-section flat-agents" id="nosotros">
      <div className="container">
        <div className="box-title text-center wow fadeIn" data-wow-delay=".2s" data-wow-duration="2000ms">
          <div className="text-subtitle text-primary">Nuestro equipo</div>
          <h4 className="mt-4">Conoce a nuestros cultivadores</h4>
        </div>
        {team.length > 0 && (
          <div className="row">
            {team.map((member, index) => (
              <div className="box col-lg-3 col-sm-6" key={member.id}>
                <div
                  className="box-agent hover-img wow fadeIn"
                  data-wow-delay={`${0.2 + index * 0.2}s`}
                  data-wow-duration="2000ms"
                >
                  <div className="box-img img-style">
                    <img
                      src={member.image || undefined}
                      alt={member.alt}
                      width={300}
                      height={300}
                      loading="lazy"
                      decoding="async"
                    />
                    <ul className="agent-social" aria-hidden="true">
                      <li>
                        <span className="icon icon-facebook" />
                      </li>
                      <li>
                        <span className="icon icon-linkedin" />
                      </li>
                      <li>
                        <span className="icon icon-twitter" />
                      </li>
                      <li>
                        <span className="icon icon-instagram" />
                      </li>
                    </ul>
                  </div>
                  <div className="content">
                    <div className="info">
                      <h6 className="link">{member.name}</h6>
                      <p className="mt-4 text-variant-1">{member.role}</p>
                    </div>
                    <span className="icon-phone" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
