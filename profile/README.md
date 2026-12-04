# AnyDB

[![AnyDB.run](https://x-0.kdns.fr/3Q8JMT5itQyUJcKl-RGRCQAfTBYMu21XH5QmTqGm0cg)](https://anydb.run)

One pure-Rust distributed database built on TiKV — natively speaking PostgreSQL 19, MariaDB 13, Oracle, and Valkey 9.

- Shared-nothing per-core architecture with lock-free execution and TiKV native pushdown.
- Unlimited multi-tenancy, million-scale idle connections, and built-in per-tenant metering.
- Drop-in primary or live replica for zero-downtime migration, read offloading, and cross-region backup.
