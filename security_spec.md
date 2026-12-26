# NVD Hub Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: User email addresses reside exclusively in `/users/{uid}/private/account` and are readable/writable only by `uid == request.auth.uid`. `/profiles/{uid}` never contains email or phone fields.
2. **Verified Identity**: All reads/writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, `senderId`, `createdBy`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **Master Gate for Subcollections**: Every DM message requires the caller to be in the parent `/directMessages/{dmId}.participants` list. Every channel message/vote/reaction requires the parent `/channels/{channelId}` to exist.
5. **No Shadow Fields**: Create enforces `keys().hasAll(...) && keys().hasOnly(...)`. Update enforces `affectedKeys().hasOnly(...)` AND wraps the full update inside `isValid[Entity](incoming())`.
6. **Bounded Payloads**: All strings and arrays have explicit `.size()` checks so clients cannot exceed document quotas or inject junk IDs.
7. **One Vote Per User**: Both `sosVotes/{uid}` and `pollVotes/{uid}` bind the document ID to `request.auth.uid`, eliminating duplicate-vote inflation.

## 2. Dirty Dozen Attack Payloads (All Must Yield `PERMISSION_DENIED`)
1. Unauthenticated read of `/profiles/{uid}`
2. Unverified email write to `/profiles/{uid}` (`email_verified: false`)
3. Reading another student's `/users/{otherUid}/private/account` (PII leak)
4. Shadow field injection on profile create (`isAdmin: true`)
5. Spoofed `senderId` on `/channels/ch-ap-calc/messages/{id}`
6. Reading or listing another pair's `/directMessages/{dmId}/messages`
7. Modifying another user's homework item in `/users/{otherUid}/homework/{id}`
8. Forged client `createdAt` timestamp (not `request.time`)
9. Junk 200-char document ID in `/channels/{badId}`
10. Over-limit message text (> 1200 chars) or flipbook array (> 3 frames)
11. Voting under another user's UID in `/polls/poll-daily-1/votes/{otherUid}`
12. Mutating `senderId` or `channelId` during message `update`
