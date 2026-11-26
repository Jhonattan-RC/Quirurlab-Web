# QUIRURLAB S.A.S. — Firestore Security Specification

## 1. Data Invariants
1. **Admin Authority**: Only verified Google accounts matching the bootstrapped owner email (`jhonatantiko@gmail.com` with `email_verified == true`) or listed in `/admins/{uid}` (with `email_verified == true`) may create, update, or delete `/products`, `/siteConfig`, or `/admins`, or read/list/update/delete `/quotes`.
2. **Public Storefront Catalog & Config**: `/products` and `/siteConfig/main` contain non-PII public commercial data and are readable by storefront visitors, but strictly immutable to non-admins.
3. **PII Isolation on Quotes**: `/quotes/{quoteId}` contains customer PII (`fullName`, `phone`, `email`, `organization`, `city`). Public visitors may only `create` a validated quote starting in `status == 'nuevo'` with server timestamp (`request.time`). Non-admins can never `get`, `list`, `update`, or `delete` any quote.
4. **Temporal & Immutability Integrity**: `createdAt` on `/quotes` and `/admins` must equal `request.time` on creation and cannot be altered on updates; `updatedAt` must equal `request.time` on every write.
5. **Path & Size Hardening**: Every single-document ID path variable must match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string and array field has strict size bounds and exact allowlisted keys (`hasAll` + `hasOnly`).

## 2. The Dirty Dozen Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Product Price Tampering**: `UPDATE /products/okmeter-match-combo` with `{ "unitPriceCop": 1 }` as anonymous user -> DENIED (`isAdmin()` required).
2. **Spoofed Unverified Admin Email**: `UPDATE /siteConfig/main` with token `{ email: "jhonatantiko@gmail.com", email_verified: false }` -> DENIED (`email_verified == true` required).
3. **Self-Assigned Admin Escalation**: `CREATE /admins/<attackerUid>` with `{ "email": "attacker@evil.com", "role": "admin" }` as non-admin -> DENIED.
4. **Quote PII Blanket Read**: `GET /quotes/COT-QL-261125-1234` as anonymous or regular authenticated user -> DENIED (admin-only PII isolation).
5. **Quote PII Scraping List**: `LIST /quotes` as non-admin authenticated user -> DENIED.
6. **Shadow Field Injection on Quote Create**: `CREATE /quotes/q1` with valid quote fields plus ghost field `"isApproved": true` -> DENIED (`hasOnly` key whitelist).
7. **State Shortcutting on Quote Create**: `CREATE /quotes/q2` with `"status": "cerrado"` instead of `"nuevo"` -> DENIED.
8. **Backdated Timestamp Forgery**: `CREATE /quotes/q3` with client-supplied `createdAt` != `request.time` -> DENIED.
9. **ID Poisoning / Oversized Path ID**: `CREATE /quotes/<150-char-junk-id>` -> DENIED (`isValidId()`).
10. **Denial-of-Wallet Oversized Payload**: `CREATE /quotes/q4` with `notes` > 1000 chars or `items.size() > 50` -> DENIED.
11. **Value Poisoning on Admin Product Update**: `UPDATE /products/okmeter-match-combo` with `unitPriceCop: -500` or `category: "invalid"` -> DENIED (`isValidProduct()` runs on all updates).
12. **Immutable Field Mutation on Quote Update**: `UPDATE /quotes/q1` modifying `createdAt` or `quoteCode` -> DENIED (`affectedKeys().hasOnly(['status', 'notes', 'updatedAt'])`).
