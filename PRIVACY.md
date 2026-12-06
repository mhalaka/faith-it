# Data protection

Religious practice, prayer, journals, connections and activity are sensitive. The Phase 1 public surface has no tracking, advertisements or user event analytics. Operational logs deliberately omit request bodies and database exception details from the public service. Hosting access logs, if enabled later, need independent retention and redaction controls.

Account records are isolated by database policy and feature grants. Journal and private prayer data are modeled as ciphertext. Private object names remain opaque and receive no public ACL. No ordinary content operator can query user schemas. Later notifications and analytics must use approved coarse metadata, and AI retrieval must be restricted to verified sourced content by default.

Local-only stays local. Opt-in cloud journaling will require independent authenticated client encryption, device-aware key handling, meaningful PIN protection, recovery warnings and tested deletion/export. A browser key is vulnerable to compromised code while unlocked. Lost keys can make ciphertext unrecoverable unless the user set up an authorized recovery mechanism. Backups preserve encrypted entries and must observe deletion and retention policy. [Offline sync](OFFLINE_SYNC.md) · [Security](SECURITY.md)
