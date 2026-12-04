/**
 * Phase 0 TDD Security Rules Specification Runner for Pulau Angka
 * Verifies all Dirty Dozen adversarial payloads against firestore.rules invariants.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Teacher Profile',
    collection: '/teachers/uid_victim',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'uid_victim', nama: 'Guru Palsu', email: 'spoof@example.com' },
  },
  {
    id: 2,
    name: 'Unverified Email Teacher Creation',
    collection: '/teachers/uid_self',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'uid_self', nama: 'Belum Verifikasi', email: 'unverified@example.com' },
  },
  {
    id: 3,
    name: 'Shadow Field Injection on Teacher Profile',
    collection: '/teachers/uid_self',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'uid_self', nama: 'Guru', email: 'guru@example.com', isAdmin: true },
  },
  {
    id: 4,
    name: 'Orphaned Roster Entry Without Parent Teacher Document',
    collection: '/teachers/uid_self/roster/stu_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Cross-Teacher Roster Theft',
    collection: '/teachers/teacher_a/roster/stu_1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Invalid PIN Format in Roster',
    collection: '/teachers/uid_self/roster/stu_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { pin: '999999' },
  },
  {
    id: 7,
    name: 'Unauthenticated Student Portal Enumeration Attack',
    collection: '/studentPortals',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Student Escalating Identity Fields in Portal',
    collection: '/studentPortals/a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { nama: 'Diubah Paksa', kelas: 6 },
  },
  {
    id: 9,
    name: 'Update on Deactivated Student Account',
    collection: '/studentPortals/a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { streak: 99 },
  },
  {
    id: 10,
    name: 'Forged Client Timestamp on Portal Update',
    collection: '/studentPortals/a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { updatedAt: '2099-01-01T00:00:00Z' },
  },
  {
    id: 11,
    name: 'Denial-of-Wallet Oversized Session List',
    collection: '/studentPortals/a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { sesiCount: 500 },
  },
  {
    id: 12,
    name: 'ID / Capability Hash Poisoning',
    collection: '/studentPortals/invalid_hash_id',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
];
