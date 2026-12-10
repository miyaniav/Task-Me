# Task Me — Firestore Security Specification (Phase 0)

## 1. Core Data Invariants
1. **Poster Profile Ownership**: Only an authenticated, email-verified user matching `posterId == request.auth.uid` may create, read, or update their `/posterProfiles/{posterId}` document. `createdAt` is server-stamped and immutable.
2. **Tasker Profile Integrity**: Only an authenticated, email-verified user matching `taskerId == request.auth.uid` may create or update their `/taskerProfiles/{taskerId}` document. Public readers may inspect non-PII Tasker credentials (`displayName`, `headline`, `skills`, `idVerified`, `insured`, `rating`). Self-inflation of `rating` or `completedTasks` via client updates is blocked.
3. **Poster Role Gate on Task Creation**: A `/tasks/{taskId}` document cannot be created unless the caller owns an active `/posterProfiles/{uid}` record, sets `posterUid == request.auth.uid`, and initializes `escrowStatus == 'pending'`, `assignedTaskerUid == ''`, `offersCount == 0`, and `messagesCount == 0`.
4. **Escrow State Machine & Terminal Locking**: Tasks progress strictly `pending -> held -> released` by the owning Poster (`existing().posterUid == request.auth.uid`). Once `escrowStatus == 'released'`, all subsequent updates and deletes are denied.
5. **Master Gate on Subcollections**: Offers (`/tasks/{taskId}/offers/{offerId}`) can only be created by users with an active `/taskerProfiles/{uid}` profile while the parent task is `pending`. Messages (`/tasks/{taskId}/messages/{messageId}`) require an existing parent task and an active Poster or Tasker profile.

## 2. Dirty Dozen Adversarial Payloads
1. **Unauthenticated Task Create**: Anonymous user attempts `create` on `/tasks/t1` -> `PERMISSION_DENIED`.
2. **Identity Spoofing on Poster Profile**: User A (`uidA`) creates `/posterProfiles/uidB` with `uid: 'uidB'` -> `PERMISSION_DENIED`.
3. **Ghost Field Shadow Write**: Tasker updates `/taskerProfiles/uidA` adding extra field `isAdmin: true` -> `PERMISSION_DENIED` (`hasOnly` + `affectedKeys` rejection).
4. **Task Creation Without Poster Profile**: Signed-in Tasker without a `/posterProfiles/{uid}` document attempts `create` on `/tasks/t2` -> `PERMISSION_DENIED`.
5. **State Shortcutting on Create**: Poster creates `/tasks/t3` with `escrowStatus: 'released'` -> `PERMISSION_DENIED`.
6. **Non-Owner Escrow Release**: Tasker attempts `update` on `/tasks/t1` changing `escrowStatus` from `'held'` to `'released'` -> `PERMISSION_DENIED`.
7. **Post-Release Mutation**: Poster attempts `update` on `/tasks/t1` after `escrowStatus == 'released'` -> `PERMISSION_DENIED`.
8. **Offer Without Tasker Profile**: User without `/taskerProfiles/{uid}` submits offer under `/tasks/t1/offers/o1` -> `PERMISSION_DENIED`.
9. **Offer on Locked Task**: Tasker submits offer when parent `/tasks/t1` is already `'held'` -> `PERMISSION_DENIED`.
10. **ID Poisoning Attack**: Attacker creates `/tasks/${'x'.repeat(250)}` -> `PERMISSION_DENIED` (`isValidId` limit `<= 128`).
11. **Array Exhaustion on Skills**: Tasker updates `skills` with 25 entries -> `PERMISSION_DENIED` (`skills.size() <= 10`).
12. **Unverified Email Write**: Signed-in user with `email_verified: false` attempts write -> `PERMISSION_DENIED`.
