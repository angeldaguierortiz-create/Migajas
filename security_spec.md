# Security Spec — Migaja Firestore Rules

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`ingredients`, `recipes`, `movements`, `cashEntries`) strictly belongs to `userId` (`ownerId == request.auth.uid`) and requires a verified email (`request.auth.token.email_verified == true`).
2. `createdAt` and `ownerId` are immutable after document creation; `createdAt` and `updatedAt` must match server `request.time`.
3. Every document ID (`userId`, `ingredientId`, `recipeId`, `movementId`, `entryId`) must satisfy `^[a-zA-Z0-9_-]+$` and `size() <= 128`.
4. All strings enforce explicit `.size()` bounds and all lists (`Recipe.items`) enforce `.size() <= 50`.
5. Unlisted / shadow fields are rejected via `keys().hasAll(...) && keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read or write on `/users/u1/ingredients/ing1`.
2. Authenticated user `u2` attempting `get` or `list` on `/users/u1/recipes`.
3. User `u1` creating an ingredient with `ownerId: "u2"` (identity spoofing).
4. User `u1` creating a document with unverified email (`email_verified: false`).
5. Shadow field injection: creating a recipe with an extra field `isAdmin: true`.
6. Oversized document ID (`1500` chars) on `/users/u1/ingredients/{id}`.
7. Client-forged `createdAt` timestamp not equal to `request.time`.
8. Mutating `ownerId` or `createdAt` during an `update` on `/users/u1/ingredients/ing1`.
9. Injecting a `Recipe.items` array exceeding `50` elements.
10. Setting `bcvRate <= 0` or `baseYield <= 0` or negative `amountUsd`.
11. Deleting or updating another user's `/users/u1/cashEntries/c1`.
12. Passing an unknown `CashEntry.type` or `Ingredient.kind` outside allowed enums.
