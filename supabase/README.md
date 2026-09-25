# BarberX ERP — Supabase backend

Everything in this folder is plain SQL. The Next.js app **runs without it** in
demo mode (seeded mock data), so you can apply these migrations whenever you
are ready.

## What gets created

| Migration | Contents |
|---|---|
| `20260101000000_extensions_and_enums.sql` | `pgcrypto`, 6 enums (`user_role`, `transfer_status`, `transaction_status`, `payment_method`, `return_reason`, `return_status`) |
| `20260101000100_core_tables.sql` | `branches`, `users`, `attendances`, `product_categories`, `products`, `branch_inventory` |
| `20260101000200_supply_chain_tables.sql` | `vendors`, `purchase_orders(+items)`, `purchase_returns(+items)`, `stock_transfers(+items)` |
| `20260101000300_sales_crm_quality_tables.sql` | `customers`, `barber_haircut_notes`, `commission_tiers`, `transactions(+items)`, `cash_reconciliations`, `audit_logs`, `customer_ratings`, `sop_inspections` |
| `20260101000400_finance_assets_tables.sql` | `chart_of_accounts`, `journal_entries(+items)`, `assets` + depreciation helpers |
| `20260101000500_indexes.sql` | Performance + RLS-predicate indexes |
| `20260101000600_functions_and_triggers.sql` | auth helpers, privilege-escalation guard, append-only audit log, PIN hashing / verification / lockout |
| `20260101000700_rls_policies.sql` | Row Level Security for all 26 tables |
| `20260101000800_storage_buckets.sql` | `attendance-selfies`, `barber-portfolio`, `rtv-evidence` buckets + object policies |

26 tables total. `assets` is the one table the PRD required but the TRD DDL
omitted; it is defined in migration 5.

## Apply the migrations

### Option A — Supabase CLI (recommended, versioned + repeatable)

```bash
npx supabase login
npx supabase init            # creates supabase/config.toml (once)
npx supabase link --project-ref <your-project-ref>
npx supabase db push         # applies every migration in order
```

Seed the reference data (branches, CoA, commission tiers, products, assets):

```bash
psql "$DATABASE_URL" -f supabase/seed.sql
# or paste supabase/seed.sql into the Supabase SQL editor
```

### Option B — SQL editor

Open **Supabase Dashboard → SQL Editor** and run each migration file in
filename order, then `seed.sql`. Every file is guarded (`if not exists`,
`on conflict do nothing`, `drop policy if exists`) so re-running is safe.

## Environment variables

Copy `.env.example` to `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service role key>   # server only
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

`.env.local` is gitignored. `SUPABASE_SERVICE_ROLE_KEY` must never be exposed
to the browser and must never be prefixed with `NEXT_PUBLIC_`.

## Auth model

Two sign-in paths coexist:

1. **Email + password** — managers, area managers, super admin. Standard
   Supabase Auth (`signInWithPassword`).
2. **6-digit PIN** — fast lane for cashiers and barbers on shared tablets.
   A PIN cannot be exchanged for a session in the browser, so the flow is:

   ```
   client → server action (service role) → public.verify_pin(identifier, pin)
          → status OK? → auth.admin.generateLink({ type: 'magiclink' })
          → supabase.auth.verifyOtp({ type: 'magiclink', token_hash })
          → session written to httpOnly cookies
   ```

   `verify_pin` is `SECURITY DEFINER`, revoked from `anon`/`authenticated`,
   granted only to `service_role`. It hashes with bcrypt (`pgcrypto`) and locks
   the account for 15 minutes after 5 wrong attempts, writing
   `LOGIN_PIN_SUCCESS` / `LOGIN_PIN_FAILED` / `LOGIN_PIN_BLOCKED` rows to
   `audit_logs` (the function never raises on a wrong PIN, so the audit row is
   committed rather than rolled back).

### Create staff accounts & PINs

1. Create the auth user (Dashboard → Authentication → Users, or
   `supabase.auth.admin.createUser`) with metadata:

   ```json
   {
     "full_name": "Andi Wijaya",
     "role": "BRANCH_MANAGER",
     "branch_id": "b0000000-0000-4000-8000-000000000001",
     "employee_code": "AW-001",
     "phone": "081200000801"
   }
   ```

   The `on_auth_user_created` trigger mirrors this into `public.users`.

2. Set the PIN:

   ```sql
   select public.set_user_pin(
     (select id from auth.users where email = 'andi.wijaya@barberx.id'),
     '246810'
   );
   ```

3. Sign in at `/login` → **PIN 6-Digit** tab using email, phone or employee
   code + PIN.

## Branch isolation (RLS)

Every payload table carries `branch_id`, and policies are evaluated through
`SECURITY DEFINER` helpers so there is no recursion and no per-query round
trip:

| Helper | Meaning |
|---|---|
| `can_read_branch(uuid)` | Super Admin / Area Manager: any branch. Otherwise own branch only. |
| `can_operate_branch(uuid)` | Super Admin: any. Otherwise own branch (cashier POS writes). |
| `can_manage_branch(uuid)` | Super Admin / Area Manager: any. Branch Manager: own branch. |

`transactions` and `branch_inventory` — the two tables named in the
requirement — are locked to these helpers for every command, so a cashier at
Suderiman cannot read or write Kemang's numbers even with a tampered client.

Other hardening in the same migration:

- `audit_logs` is append-only: no UPDATE/DELETE policy **and** a trigger that
  raises on both.
- A `BEFORE UPDATE` trigger on `users` blocks role / branch / `is_active` /
  `employee_code` changes unless the caller is Super Admin (or a trusted
  server-side context where `auth.uid()` is null), closing the obvious
  self-escalation hole in the "edit my own profile" policy.

## Regenerating TypeScript types

Once the project is linked:

```bash
npm run types:gen
```

This writes `lib/supabase/types.generated.ts`. The app currently hand-types
what it needs in `lib/types/workspace.ts`, so this is optional but recommended
before building the Phase 3 POS data layer.
