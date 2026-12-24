import { Outlet } from 'react-router';
import { Footer } from './Footer';
import { Header } from './Header';

export function StorefrontLayout() {
  return (
    <div id="wrapper">
      <div id="pagee" className="clearfix">
        <Header />
        <main id="main">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}
