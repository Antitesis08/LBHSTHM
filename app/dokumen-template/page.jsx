import { redirect } from 'next/navigation';
import { prisma } from '../../lib/prisma';
import { requireRole } from '../../lib/auth';
import { getRoleHome, ROLE_LABELS, SYSTEM_ADMIN_ROLES } from '../../lib/roles';
import { mergeDocumentTemplates } from '../../lib/documentTemplates';
import TopNavbar from '../../src/components/TopNavbar';
import DocumentTemplatesClient from './DocumentTemplatesClient';

export default async function DocumentTemplatesPage() {
  const { user, error } = await requireRole([...SYSTEM_ADMIN_ROLES, 'SEKRETARIS']);
  if (error) redirect('/unauthorized');

  let templates = mergeDocumentTemplates([]);
  try {
    const rows = await prisma.documentTemplate.findMany();
    templates = mergeDocumentTemplates(rows);
  } catch {
    templates = mergeDocumentTemplates([]);
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <TopNavbar role={user.role} userName={user.name} />
      <main className="app-content">
        <DocumentTemplatesClient
          initialTemplates={templates}
          homeHref={getRoleHome(user.role)}
          homeLabel={`Dashboard ${ROLE_LABELS[user.role] || ''}`.trim()}
        />
      </main>
    </div>
  );
}
