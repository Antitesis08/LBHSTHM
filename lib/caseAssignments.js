/**
 * Helper untuk mendukung penugasan lebih dari 1 Advokat/Petugas (`CaseAdvocate`)
 * dan lebih dari 1 Mahasiswa Praktikan (`CasePractitioner`) pada satu perkara,
 * sambil tetap menjaga kompatibilitas dengan `Case.consultantId` dan `Case.assignedPractitionerId`.
 */

export function advocateCaseWhere(consultantProfileId) {
  return {
    OR: [
      { consultantId: consultantProfileId },
      { caseAdvocates: { some: { consultantId: consultantProfileId } } },
    ],
  };
}

export function isAdvocateAssignedToCase(caseRecord, userId) {
  if (!caseRecord || !userId) return false;
  if (caseRecord.consultant?.userId === userId) return true;
  if (Array.isArray(caseRecord.caseAdvocates)) {
    return caseRecord.caseAdvocates.some((ca) => ca.consultant?.userId === userId);
  }
  return false;
}

export function getCaseAdvocateList(caseRecord) {
  const map = new Map();
  if (Array.isArray(caseRecord?.caseAdvocates)) {
    caseRecord.caseAdvocates.forEach((ca) => {
      const c = ca.consultant;
      if (!c) return;
      map.set(c.id, {
        id: c.id,
        userId: c.userId || c.user?.id || null,
        name: c.user?.name || 'Petugas',
        type: c.type || null,
        division: c.division || null,
      });
    });
  }
  if (caseRecord?.consultant?.id && !map.has(caseRecord.consultant.id)) {
    const c = caseRecord.consultant;
    map.set(c.id, {
      id: c.id,
      userId: c.userId || c.user?.id || null,
      name: c.user?.name || 'Petugas',
      type: c.type || null,
      division: c.division || null,
    });
  }
  return Array.from(map.values());
}

export function getCaseAdvocateUserIds(caseRecord) {
  const ids = getCaseAdvocateList(caseRecord)
    .map((a) => a.userId)
    .filter(Boolean);
  return [...new Set(ids)];
}

export function getCasePractitionerList(caseRecord) {
  const map = new Map();
  if (Array.isArray(caseRecord?.casePractitioners)) {
    caseRecord.casePractitioners.forEach((cp) => {
      const p = cp.practitioner;
      if (!p) return;
      map.set(p.id, {
        id: p.id,
        name: p.name,
        nim: p.nim,
        angkatan: p.angkatan || null,
        selectionStatus: p.selectionStatus || null,
      });
    });
  }
  if (caseRecord?.practitioner?.id && !map.has(caseRecord.practitioner.id)) {
    const p = caseRecord.practitioner;
    map.set(p.id, {
      id: p.id,
      name: p.name,
      nim: p.nim,
      angkatan: p.angkatan || null,
      selectionStatus: p.selectionStatus || null,
    });
  }
  return Array.from(map.values());
}
