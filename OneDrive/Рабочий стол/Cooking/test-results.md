# Test Run Results

- Date: 2026-07-06
- Project: Cooking
- Dependency install command: `npm.cmd install --no-audit --no-fund`
- Test command: `npm.cmd test`

## Installation result

```text
up to date in 2s
```

## Test output

```text
> cooking-studio-app@1.0.0 test
> node --test tests/booking-logic.test.js tests/migrations.test.js tests/json-data.test.js

✔ slot is available when status is available and seats remain (1.2826ms)
✔ slot is unavailable when no seats left or slot cancelled (0.1731ms)
✔ availability state explains why a slot cannot be booked (0.7419ms)
✔ allergies are trimmed and empty lines removed (0.2745ms)
✔ rental selections validate against availability (0.2816ms)
✔ buildBookingPayload skips empty selections and cleans allergies (0.2816ms)
✔ booking status labels are readable (0.1876ms)
✔ cancellation reasons are normalized before storage (0.1515ms)
✔ booking form JSON has the expected booking flow contract (1.5852ms)
✔ my bookings JSON exposes the booking list contract (0.5465ms)
✔ slots list JSON contains the slot catalog contract (0.4138ms)
﹣ migration script completes successfully (2435.4718ms) # SKIP

ℹ tests 12
ℹ pass 11
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 2804.1384
```

## Summary

- Passed: 11
- Failed: 0
- Skipped: 1
