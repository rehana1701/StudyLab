# Security Specification — StudySprint

## 1. Data Invariants
1. **Student Profile Isolation (PII)**: Documents under `/users/{userId}` contain `email` and `displayName` and are strictly readable (`get`) and writable only by the authenticated, email-verified user whose `request.auth.uid == userId`. Collection-level `list` on `/users` is strictly denied.
2. **Master Gate Relational Integrity**: Subcollection records (`/users/{userId}/sessions/{sessionId}`, `/users/{userId}/exams/{examId}`, `/users/{userId}/focusApps/{appId}`) cannot be created or updated unless the parent `/users/{userId}` document exists and `request.auth.uid == userId`.
3. **Owner Immutability & Server Timestamps**: `ownerId`, `uid`, and `createdAt` must equal `request.auth.uid` / `request.time` at creation and cannot be modified on updates. `updatedAt` must equal `request.time`.
4. **Volumetric & Type Bounds**:
   - `minutes` is strictly `> 0 && <= 1440`.
   - `confidence` is an integer between `1` and `5`.
   - `weeklyGoalHours` is `> 0 && <= 168`.
   - `date` and `examDate` strictly match `^\d{4}-\d{2}-\d{2}$`.
   - `url` strictly matches `^https?://.+` and `<= 300` chars.
5. **No Shadow Fields**: Both `create` and `update` enforce `keys().hasAll(...)`, `keys().hasOnly(...)`, and `affectedKeys().hasOnly(...)`.

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write**: `request.auth == null` reading `/users/student1/sessions`.
2. **Unverified email write**: `request.auth.token.email_verified == false` creating a session.
3. **Cross-student read**: `studentB` (`uid: 'b'`) reading `studentA`'s profile `/users/a` or sessions `/users/a/sessions`.
4. **Collection scraping**: Listing `/users` to enumerate student emails.
5. **Identity spoofing**: `studentA` creating `/users/a/sessions/s1` with `ownerId: 'b'`.
6. **Shadow / ghost field injection**: Creating a session with extra field `isAdmin: true` or `role: 'teacher'`.
7. **Orphaned subcollection write**: Writing `/users/a/sessions/s1` before `/users/a` exists.
8. **ID poisoning**: Writing `/users/a/sessions/${'x'.repeat(200)}` or invalid characters `../bad`.
9. **Negative / excessive minutes**: Creating a session with `minutes: -30` or `minutes: 9999`.
10. **Invalid confidence**: Creating a session with `confidence: 6` or `confidence: "high"`.
11. **Timestamp spoofing**: Creating a session with client-supplied past/future `createdAt` instead of `request.time`.
12. **Immutable owner tampering**: Updating a session's `ownerId` or `createdAt` field.
