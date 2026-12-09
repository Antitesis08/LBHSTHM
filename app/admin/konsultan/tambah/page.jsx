import { redirect } from 'next/navigation';
import { requireRole } from '../../../../lib/auth';
import { SYSTEM_ADMIN_ROLES } from '../../../../lib/roles';
import AdminConsultantCreateForm from '../../../../src/components/AdminConsultantCreateForm';

export default async function AddConsultantPage() {
  const { user, error } = await requireRole(SYSTEM_ADMIN_ROLES);
  if (error) redirect('/unauthorized');
  return <AdminConsultantCreateForm />;
}
