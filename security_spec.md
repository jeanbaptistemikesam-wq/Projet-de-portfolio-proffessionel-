# Security Specification — JeanBaptiste Mike Sam Portfolio

## 1. Data Invariants
1. Only the single verified administrator (`jeanbaptistemikesam@gmail.com` with `email_verified == true`) can create, update, or delete portfolio content (`siteProfile`, `photos`, `services`, `experience`, `testimonials`, `articles`).
2. Only the verified administrator can read (`get`, `list`), mark as read (`update`), or delete (`delete`) documents in `/messages/{messageId}` (strict PII isolation).
3. Public visitors may create a contact message in `/messages/{messageId}` ONLY with valid schema, bounded lengths, valid email regex, `read == false`, `createdAt == request.time`, and zero extra shadow fields.
4. Draft blog articles (`published == false`) are strictly private to the administrator; public `get` and `list` queries on `/articles` must satisfy `resource.data.published == true`.
5. Every `createdAt` field is immutable after creation (`incoming().createdAt == existing().createdAt`).
6. Every timestamp on create/update must equal `request.time`.
7. Document IDs on single-document operations must satisfy `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
8. Every image/CV URL must be empty or begin with `https://` (`imageUrl` on photos is required HTTPS).
9. Cloudinary API secret stays strictly in server-side `process.env`; `/api/cloudinary/*` routes verify the caller's Firebase ID token and enforce `email_verified === true` and `email === ADMIN_EMAIL`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Unverified Admin Spoof**: Sign in with email `jeanbaptistemikesam@gmail.com`, `email_verified: false` -> write `/photos/p1` -> EXPECTED: `PERMISSION_DENIED`.
2. **Non-Admin Content Write**: Sign in as `attacker@example.com` (`email_verified: true`) -> write `/services/s1` -> EXPECTED: `PERMISSION_DENIED`.
3. **Public PII Read (`list`)**: Unauthenticated `list` on `/messages` -> EXPECTED: `PERMISSION_DENIED`.
4. **Non-Admin PII Read (`get`)**: Authenticated `attacker@example.com` `get` on `/messages/m1` -> EXPECTED: `PERMISSION_DENIED`.
5. **Shadow Field Injection on Contact**: Public `create` `/messages/m2` with extra field `isAdmin: true` -> EXPECTED: `PERMISSION_DENIED`.
6. **Pre-Marked Read Message**: Public `create` `/messages/m3` with `read: true` -> EXPECTED: `PERMISSION_DENIED`.
7. **Client Timestamp Forgery**: Public `create` `/messages/m4` with `createdAt` set to past date -> EXPECTED: `PERMISSION_DENIED`.
8. **Oversized Payload DoS**: Public `create` `/messages/m5` with `body` length 5000 chars -> EXPECTED: `PERMISSION_DENIED`.
9. **JavaScript URI Injection**: Admin `create` `/photos/p2` with `imageUrl: "javascript:alert(1)"` -> EXPECTED: `PERMISSION_DENIED`.
10. **Draft Article Leak**: Public `get` `/articles/draft1` where `published == false` -> EXPECTED: `PERMISSION_DENIED`.
11. **ID Poisoning**: Admin `create` `/photos/bad$id!with*spaces` -> EXPECTED: `PERMISSION_DENIED`.
12. **Immortal Field Mutation**: Admin `update` `/photos/p1` changing `createdAt` -> EXPECTED: `PERMISSION_DENIED`.
