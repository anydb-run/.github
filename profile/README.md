# AnyDB

[![anydb.run](https://raw.githubusercontent.com/anydb-run/site/main/res/minify/badge_site.svg)](https://anydb.run)

One pure-Rust distributed database built on TiKV — natively speaking PostgreSQL 19, MariaDB 13, Oracle, and Valkey 9.

- Shared-nothing per-core architecture with lock-free execution and TiKV native pushdown.
- Unlimited multi-tenancy, million-scale idle connections, and built-in per-tenant metering.
- Drop-in primary or live replica for zero-downtime migration, read offloading, and cross-region backup.