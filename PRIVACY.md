# Data protection

Religious practice, prayer, journals, connections and activity are sensitive. Faith It collects no advertising or behavioral analytics. Operational logs omit request bodies and database exception details. Hosting access logs need independent retention and redaction controls.

Account records are isolated by database policy and feature grants. Journal and private prayer data are modeled as ciphertext. Private object names remain opaque and receive no public ACL. No ordinary content operator can query user schemas. Later notifications and analytics must use approved coarse metadata, and AI retrieval must be restricted to verified sourced content by default.

## Accounts and younger users

Onboarding is skippable. Patron saint, home church, photo and age range are optional. Photos and profile fields use owner-only APIs. The age range is a coarse self-report and stores no birth date. Younger users and accounts without a reported age are constrained to private visibility, no incoming friend requests and no community notifications. Adults can save their preferences. Fellowship must establish age assurance and server-side contact rules before enabling any adult-to-youth interactions.

Account export includes the currently implemented profile, settings, identity email, photo and device metadata. It excludes authentication secrets. Deletion locks local access, deletes the provider identity and purges application records using database relationships. Provider logs, backups and potentially required payment retention have separate retention policies. Preferences and the generic offline shell may remain on a browser after a server-side revocation until the offline permit expires. Local logout removes the permit immediately.

## Journal key design

Local-only is the default, and selecting encrypted cloud storage expresses a preference for future entries. Never automatically migrate or upload a local-only vault. When journaling ships, give each vault a randomly generated authenticated-encryption key and encrypt entries and attachments separately with unique nonces and associated metadata for account, vault, record, schema and key version. Wrap the vault key with a memory-hard, salted passphrase derivation such as Argon2id or a device-assisted key when available. A short PIN alone cannot protect cloud ciphertext against offline guessing.

Keep plaintext, vault keys and search indexes on authorized clients. Require explicit opt-in and separate recovery setup for cloud sync, and encrypt on the device before sending. A separate, user-held recovery key or verified device transfer can restore access. Loss of every approved key and recovery mechanism can make entries unrecoverable. A compromised origin can access data while unlocked, so test key rotation, logout, export, recovery and device isolation before enabling the journal. [Offline sync](OFFLINE_SYNC.md) · [Security](SECURITY.md)

Navigation and widget choices persist with the account. Search reads localized feature names and published content titles. Private journals, prayers, goals and notifications stay outside the search corpus. Inbox rows carry a generic template key and timestamps. The shell API and personal dashboard stay online and are excluded from service-worker storage.
