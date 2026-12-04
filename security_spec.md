# Security Specification — Pulau Angka Firestore Rules (Phase 0 TDD)

## 1. Data Invariants

1. **Default-Deny Safety Net**: Every path not explicitly matched is denied (`allow read, write: if false;`).
2. **Teacher PII Isolation (`/teachers/{teacherUid}`)**: A teacher profile contains PII (`email`) and can ONLY be read, created, or updated by the verified teacher whose `request.auth.uid == teacherUid` and `request.auth.token.email_verified == true` (or bootstrapped admin).
3. **Private Roster Isolation (`/teachers/{teacherUid}/roster/{studentId}`)**: Raw student PINs are stored only in the teacher's private `roster` subcollection. Only the verified parent teacher (`request.auth.uid == teacherUid` and parent `/teachers/$(teacherUid)` exists) can read, list, create, update, or delete roster items.
4. **Capability-Key Student Portal (`/studentPortals/{portalHash}`)**:
   - `portalHash` must be a valid 64-character lowercase SHA-256 hex string (`^[a-f0-9]{64}$`).
   - **No Enumeration (`list` Guard)**: Unauthenticated students can NEVER `list` `/studentPortals`. Only an authenticated, verified teacher may `list` `/studentPortals` where `resource.data.teacherUid == request.auth.uid`.
   - **Single-Document Read (`get`)**: Allowed if the requester knows the exact `portalHash` capability key (`isValidHash(portalHash)`), OR if the requester is the verified teacher who owns the student (`resource.data.teacherUid == request.auth.uid`).
   - **Creation (`create`)**: Only a verified teacher (`request.auth.uid == incoming().teacherUid`) whose `/teachers/$(request.auth.uid)` document exists can create a `/studentPortals/{portalHash}` document.
   - **Tiered Update (`update`)**:
     - *Tier 1 (Owner Teacher)*: Verified teacher where `existing().teacherUid == request.auth.uid` and `incoming().teacherUid == existing().teacherUid` can update student metadata or progress.
     - *Tier 2 (Active Student via Capability Key)*: Someone holding the exact `portalHash` can ONLY update learning progress fields (`tesKilatSelesai`, `streak`, `tokenBebas`, `mingguToken`, `faktaCountLancar`, `totalMenit7Hari`, `fakta`, `sesi`, `pengaturan`, `updatedAt`) when `existing().aktif == true`, while keeping identity fields (`portalHash`, `studentId`, `teacherUid`, `kodeSiswa`, `nama`, `kelas`, `rombel`, `aktif`, `batasMenitSesi`, `createdAt`) strictly immutable and `incoming().updatedAt == request.time`.
5. **Teacher-Only Session Time Limit (`batasMenitSesi`)**: Only the verified owner teacher (or admin) may set or modify `batasMenitSesi` (`int`, `1..180`) on `/teachers/{teacherUid}` and `/studentPortals/{portalHash}`. Students are strictly forbidden from adding or changing `batasMenitSesi`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Payload 1 (Identity Spoofing on Teacher Profile)**: Authenticated user `uid_attacker` creates `/teachers/uid_victim` with `uid: "uid_victim"`. -> `PERMISSION_DENIED`.
2. **Payload 2 (Unverified Email Teacher Creation)**: Authenticated user with `email_verified: false` attempts to create `/teachers/uid_self`. -> `PERMISSION_DENIED`.
3. **Payload 3 (Shadow Field Injection on Teacher Profile)**: Teacher sends `isSuperAdmin: true` alongside required fields on `/teachers/uid_self`. -> `PERMISSION_DENIED`.
4. **Payload 4 (Orphaned Roster Entry)**: Teacher attempts to create `/teachers/uid_self/roster/stu_1` before `/teachers/uid_self` exists. -> `PERMISSION_DENIED`.
5. **Payload 5 (Cross-Teacher Roster Theft)**: Teacher B attempts `get` or `list` on `/teachers/teacherA/roster`. -> `PERMISSION_DENIED`.
6. **Payload 6 (Invalid PIN Format in Roster)**: Teacher creates roster entry with `pin: "12ab"` or `pin: "123456"`. -> `PERMISSION_DENIED`.
7. **Payload 7 (Student Portal Enumeration Attack)**: Unauthenticated or student client executes a collection `list` query on `/studentPortals`. -> `PERMISSION_DENIED`.
8. **Payload 8 (Student Escalating Identity Fields or `batasMenitSesi`)**: Student updating `/studentPortals/{portalHash}` attempts to modify `nama`, `kelas`, `aktif`, `teacherUid`, or `batasMenitSesi`. -> `PERMISSION_DENIED`.
9. **Payload 9 (Update on Deactivated Student Account)**: Student attempts to update progress on `/studentPortals/{portalHash}` when `existing().aktif == false`. -> `PERMISSION_DENIED`.
10. **Payload 10 (Forged Client Timestamp)**: Client sends a hardcoded past or future timestamp in `createdAt` or `updatedAt` instead of `request.time`. -> `PERMISSION_DENIED`.
11. **Payload 11 (Denial-of-Wallet Oversized Array / String)**: Student sends `sesi` array with 500 items (`size() > 60`) or `nama` with 5000 characters. -> `PERMISSION_DENIED`.
12. **Payload 12 (ID / Hash Poisoning)**: Request targets `/studentPortals/not_a_64_char_sha256_hash` or `/teachers/bad$id!`. -> `PERMISSION_DENIED`.
