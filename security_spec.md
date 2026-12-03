# Planify Security Specification (Phase 1)

## Data Invariants
1. Every document under `/users/{userId}` belongs strictly to the authenticated user whose `request.auth.uid == userId`.
2. All writes and subcollection reads/queries require verified email (`request.auth.token.email_verified == true`).
3. Root user list queries (`/users`) are forbidden to prevent PII enumeration.
4. `uid`, `email`, and `createdAt` on `/users/{userId}` are immutable after creation; `updatedAt` must equal `request.time`.
5. Every subcollection document (`tasks`, `habits`, `habit_logs`, `goals`, `milestones`, `journals`, `workouts`, `activities`, `sleep_records`, `notes`, `collections`, `checklists`, `reviews`) requires parent `/users/{userId}` existence on creation, strict `userId == request.auth.uid` ownership, bounded strings/arrays, and `request.time` timestamps.

## Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read** of `/users/userA`.
2. **Cross-user read** of `/users/userB` while signed in as `userA`.
3. **User collection list query** (`collection(db, 'users')`) by any authenticated user.
4. **Unverified email write** to `/users/userA` when `email_verified == false`.
5. **Identity spoofing on create** (`/users/userA` with `uid: 'userB'`).
6. **Shadow field injection** on `/users/userA` create/update (e.g., `isAdmin: true` or `role: 'admin'`).
7. **Immutable field tampering** on `/users/userA` update (`uid`, `email`, or `createdAt` modified).
8. **Client timestamp forgery** on `/users/userA` create/update (`createdAt` or `updatedAt` != `request.time`).
9. **Oversized string / Denial-of-Wallet** on `profile.bio` (> 280 chars) or `profile.fullName` (> 80 chars).
10. **Unbounded array** on `profile.focusAreas` (> 6 items) or invalid element type.
11. **ID poisoning** on `/users/userA/tasks/bad$id` with characters outside `^[a-zA-Z0-9_-]+$`.
12. **Orphaned subcollection write** on `/users/userA/tasks/task1` when `/users/userA` parent does not exist, or `list` query without `where('userId', '==', uid)`.
