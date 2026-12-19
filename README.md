# Better Vision Staff Training & Certification Portal

Staff training hub for Better Vision Singapore and Malaysia luxury eyewear maisons.

## What staff can do

- Open training decks with speaker notes for all seven completed brands
- Watch campaign films in the browser
- Sit a 12-question certification quiz; results persist for HQ

## HQ

`/admin` is protected by `BV_TRAINING_ADMIN_PASSWORD`. Staff hub and quiz submission stay public.

Singapore (`S$`) and Malaysia (`RM`) retail prices stay separate. Internal cost prices are never shown. Closed store `SVC` is excluded from the store list.

## Local run

```bash
npm install
env -u DATABASE_URL npm run dev
```

Large slide and video files live in `public/__cursor/assets` and are published through app storage.
