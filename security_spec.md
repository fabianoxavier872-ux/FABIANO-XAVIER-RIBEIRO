# Security Specification: Task Management App

## 1. Data Invariants
- **Identity Invariant**: A task can only be created, read, updated, or deleted by its designated `ownerId`, which must match the user's authenticated `uid`.
- **Category Invariant**: A category can only be created, read, updated, or deleted by its designated `ownerId` (matching the user's `uid`).
- **Temporal Invariant**: The fields `createdAt` (for both tasks and categories) and `updatedAt` (for tasks) must be locked to the server-determined timestamp (`request.time`) at creation/update time respectively.
- **Type/Size Invariant**: Task titles must be between 1 and 100 characters. Category names must be between 1 and 30 characters. Priority must be restricted to standard enums (`low`, `medium`, `high`). Status must be strictly `pending` or `completed`.
- **System Integrity (Immortal fields)**: Once created, fields like `id`, `ownerId`, and `createdAt` cannot be altered.

---

## 2. The "Dirty Dozen" Payloads (Aesthetic Malicious Payloads)

### Payload 1: Task Creation with Spoofed `ownerId`
Attempt to create a task under another user's account name.
```json
{
  "id": "task_spoof_123",
  "title": "Hack Task",
  "status": "pending",
  "ownerId": "victim_user_uid",
  "createdAt": "2026-05-29T00:00:00Z",
  "updatedAt": "2026-05-29T00:00:00Z"
}
```
*Expected Result:* `PERMISSION_DENIED` - Owner ID must match authenticating user's ID.

### Payload 2: Category Creation with Empty/Missing fields
Attempt to create a category without mandatory properties like color.
```json
{
  "id": "cat_empty_123",
  "name": "Invalid Category"
}
```
*Expected Result:* `PERMISSION_DENIED` - Missing required fields or schema mismatch.

### Payload 3: Injecting Ghost Fields (The Shadow Update)
Attempt to write extra fields that are not part of our task schema.
```json
{
  "id": "task_ghost_123",
  "title": "Valid Title",
  "status": "pending",
  "ownerId": "attacker_uid",
  "createdAt": "2026-05-29T00:00:00Z",
  "updatedAt": "2026-05-29T00:00:00Z",
  "isPremiumPrivileged": true,
  "bypassSecurity": "yes_please"
}
```
*Expected Result:* `PERMISSION_DENIED` - Rejected by strict key validation (only allowed schema properties).

### Payload 4: Invalid Priority Enum Input
Attempt to set an unsupported priority.
```json
{
  "id": "task_enum_123",
  "title": "Nice Task",
  "status": "pending",
  "priority": "super-urgent-and-extreme",
  "ownerId": "attacker_uid",
  "createdAt": "2026-05-29T00:00:00Z",
  "updatedAt": "2026-05-29T00:00:00Z"
}
```
*Expected Result:* `PERMISSION_DENIED` - Schema validation failure for enum fields.

### Payload 5: Denying Immutable Field Modification (`ownerId`)
An attacker attempts to re-assign a task's owner to highjack account access or move tasks off their dashboard.
```json
// Existing data: { id: "t1", ownerId: "attacker_uid", title: "My Task", ... }
// Update payload:
{
  "id": "t1",
  "ownerId": "victim_uid",
  "title": "My Task",
  "status": "pending",
  "createdAt": "2026-05-29T00:00:00Z",
  "updatedAt": "2026-05-29T00:00:00Z"
}
```
*Expected Result:* `PERMISSION_DENIED` - Cannot update `ownerId` attribute once established.

### Payload 6: Massive String Denial of Wallet Attack
Attempt to inject a 10MB string into the title field to inflate database costs.
```json
{
  "id": "task_ddos",
  "title": "<10MB of 'A' characters...>",
  "status": "pending",
  "ownerId": "attacker_uid",
  "createdAt": "2026-05-29T00:00:00Z",
  "updatedAt": "2026-05-29T00:00:00Z"
}
```
*Expected Result:* `PERMISSION_DENIED` - Size limitations exceeded (title size <= 100).

### Payload 7: Reading Tasks Without Authenticating
An unauthenticated guest attempts to fetch the tasks collection.
*Expected Result:* `PERMISSION_DENIED` - Authentication required (`request.auth != null`).

### Payload 8: Client Spoofed Timestamps
Attempt to send a manual future timestamp for `createdAt` to avoid server temporal alignment.
```json
{
  "id": "task_timestamp",
  "title": "Task with Fake Date",
  "status": "pending",
  "ownerId": "attacker_uid",
  "createdAt": "2030-01-01T00:00:00Z",
  "updatedAt": "2026-05-29T00:00:00Z"
}
```
*Expected Result:* `PERMISSION_DENIED` - Timestamps must equal `request.time`.

### Payload 9: Deleting Someone Else's Task
Attacker attempts to issue a delete call against a document belonging to a target victim.
`DELETE /tasks/victim_task_id` (by auth user `attacker_uid`)
*Expected Result:* `PERMISSION_DENIED` - Resource ownership mismatch.

### Payload 10: Task Status Shortcutting to Terminal State with Shadow Properties
Attempt to mark a task as completed while slipping in a change to an immutable field (`createdAt`).
```json
{
  "id": "task_123",
  "title": "Task",
  "status": "completed",
  "ownerId": "attacker_uid",
  "createdAt": "2026-05-30T00:00:00Z", // Aligned differently than existing
  "updatedAt": "2026-05-29T00:00:00Z"
}
```
*Expected Result:* `PERMISSION_DENIED` - Immutable key restriction failed.

### Payload 11: Malicious ID Poisoning Path Attempt
Attempt to create a task with a long, character-poisoned path variable ID.
`CREATE /tasks/invalid-id-%20-injection-!@#$`
*Expected Result:* `PERMISSION_DENIED` - Document ID fails format/regex check `isValidId()`.

### Payload 12: Collection Reading with Blanket Claims
Attempting a broad read across `/categories` without filtering by user identifier.
`GET /categories` (without `where("ownerId", "==", uid)`)
*Expected Result:* `PERMISSION_DENIED` - Blanket read queries are blocked unless explicitly filtered on data/membership.

---

## 3. Test Runner (Representation)
We will enforce these policies directly inside our `firestore.rules` file to mathematically block all the payloads listed above. Run ESLint recommended rules plugins over them to confirm zero security holes.
