# Security Specification & Threat Model

## 1. Data Invariants
- `users`: Every user document ID matches `request.auth.uid`. Role must be one of `['student', 'staff', 'admin']`.
- `complaints`: Created only by signed in students (or admins), `studentId` must match `request.auth.uid`. `status` starts at `'Reported'`.
- `complaints` updates:
  - Admins can assign staff (`assignedStaffId`, `assignedStaffName`, `status`), update status, or add notes.
  - Assigned staff can update `status` and `staffNotes`.
  - Students cannot modify someone else's complaint or arbitrarily force statuses without permissions.
- `notifications`: Readable by recipient `userId == request.auth.uid`. Created on state changes.
- `notices`: Read-only for general residents; created/updated by admins.

## 2. The Dirty Dozen Payloads (Rejection Targets)
1. **Unauthenticated Read**: Attempting to read `/complaints/xyz` without Firebase Auth.
2. **Identity Spoofing in Complaint**: Sending `studentId: "attacker_id"` when authenticated as `"victim_id"`.
3. **Ghost Field Poisoning**: Inserting unexpected privilege keys like `isAdmin: true` inside a complaint document.
4. **ID Poisoning Attack**: Passing a 2MB string as `complaintId`.
5. **Direct Status Escalation by Student**: A student updating their complaint status directly to "Resolved".
6. **Non-Assigned Staff Tampering**: A staff member updating a complaint assigned to a different technician.
7. **Notice Defacement**: A student attempting to create or overwrite a `/notices/123` document.
8. **Malicious Role Escalation**: User updating another user's profile document `/users/victimUid`.
9. **Volumetric Overflow Payload**: Description exceeding 2000 characters.
10. **Notification Hijacking**: Listing notifications belonging to another user (`userId != request.auth.uid`).
11. **Arbitrary Category Injection**: Creating a complaint with category "CryptoMining".
12. **Blanket Query Scraping**: Running arbitrary unindexed collection scans without user-bound conditions.
