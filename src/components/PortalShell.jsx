import TopNavbar from './TopNavbar';
import PageTransition from './PageTransition';

export default function PortalShell({ role, userName, children }) {
  return (
    <div className="portal-shell">
      <TopNavbar role={role} userName={userName} />
      <main className="portal-main">
        <div className="portal-content">
          <PageTransition>{children}</PageTransition>
        </div>
      </main>
    </div>
  );
}
