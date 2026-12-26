import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { BackToTop } from './BackToTop';
import { DemoBanner } from './DemoBanner';
import { Footer } from './Footer';
import { Header } from './Header';
import { Preloader } from './Preloader';
import { SkipLink } from './SkipLink';

export function StorefrontLayout() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const id = decodeURIComponent(location.hash.slice(1));
      const timer = window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo({ top: 0 });
    return undefined;
  }, [location.key, location.pathname, location.hash]);

  return (
    <>
      <SkipLink />
      <Preloader />
      <div id="wrapper">
        <div id="pagee" className="clearfix">
          <DemoBanner />
          <Header />
          <main id="main" tabIndex={-1}>
            <Outlet />
          </main>
          <Footer />
        </div>
      </div>
      <BackToTop />
    </>
  );
}
