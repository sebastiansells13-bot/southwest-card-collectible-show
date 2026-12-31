# Show desk

A small Cloudflare Worker that adds two things the static site can't do alone:

- **Table holds.** A table request holds its tables for 48 hours, so two vendors can't ask for
  the same one. The organizer confirms or releases each hold.
- **Giveaway drawings.** Free entries at `/giveaway/`, one per email, then a random drawing with
  a ranked list of alternates.

The site ignores it until its address is in the CMS. Requests still arrive by email either way.

## Set it up

You need a Cloudflare account. Run these from this `worker/` folder:

```bash
npx wrangler login
```

```bash
npx wrangler d1 create swccs-show-desk
```

Copy the `database_id` it prints into `wrangler.toml`, then create the tables:

```bash
npx wrangler d1 migrations apply swccs-show-desk --remote
```

```bash
npx wrangler deploy
```

Choose an access key of at least 24 random characters and save it in a password manager. This
asks for it and stores it as a secret:

```bash
npx wrangler secret put ADMIN_TOKEN
```

Open the address `deploy` printed with `/desk` on the end and sign in with the key. Then:

1. In the CMS, under Table Booking, paste the address (without `/desk`) into **Show Desk Address**.
2. Update the **Confirmation Message** there if its wording about holding tables no longer fits.
3. Send a test request from the Vendors page, check it on the desk, and release it.

To turn it off, clear **Show Desk Address**.

## Using it

- **Confirm** keeps a hold from expiring. Add the table under Reserved Tables in the CMS too, so
  the map shows it as Taken with the vendor's name.
- **Release** opens the table again right away.
- Only one giveaway is open at a time. **Close and draw** can't be undone or repeated. If a winner
  can't be reached, use the next alternate.
- Entries are free. Charging for a chance to win is a raffle, which has its own state rules.
- For a new show, change the show date in the CMS. Holds are kept separately for each date.
- Expired holds are deleted daily, and a giveaway's entries 60 days after its drawing
  (`KEEP_DAYS`). If you change that number, change the note on the giveaway page. Release
  confirmed holds when a show is over; they aren't deleted on their own.

## Limits

- One email address or internet connection can hold at most `MAX_TABLES` tables at a time. That
  stops accidents and simple abuse, not a determined person with many connections. The organizer
  can release any hold.
- There's one shared access key. To shut someone out, run the `secret put` command again.

## Developing

```bash
npm run test:worker
```

Run that from the repo root. The code has no dependencies. See [NOTICE.md](NOTICE.md) for where
parts of it come from.
