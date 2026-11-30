# src/design-system

Import semua dari `./index.ts`. Panduan lengkap: [`docs/DESIGN_SYSTEM.md`](../../docs/DESIGN_SYSTEM.md).

- `tokens.css`: satu-satunya tempat nilai warna/bayangan mentah. `global.css`: body, latar grid, helper `.ca-sr`, `.ca-mono`, `.ca-num`.
- `components/<Nama>/`: `<Nama>.tsx` + `<Nama>.css`. Kelas berawalan `ca-`.
- `lib/`: format angka/tanggal/PII, logika tabel, tema, util hook.
- Komponen tanpa logika bisnis dan tanpa fetch: data, sort, filter, pagination dikendalikan dari luar lewat props.
