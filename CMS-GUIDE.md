# Editing your website

You can update the Southwest Card & Collectible Show website yourself — no code needed.

## 1. Log in

1. Go to **https://app.pagescms.org/edit/sebastiansells13-bot/southwest-card-collectible-show**
2. Sign in with your GitHub account (your developer will add you to the project first)

## 2. What you can edit

- **Shows & Trade Days** — add each new show or trade day: name, date, hours, venue,
  address, flyer and a few highlight bullets. Leave **Entry Price** blank for a free
  show; for a paid one enter the amount (e.g. 2) and an optional Entry Note such as
  "Kids 12 & under free" — the show page, home page, calendar invite and Google listing
  all pick it up. The next upcoming event is featured on the
  home page automatically, and past events move to "Past events" on their own.
  Before a show, add giveaway flyers and the vendor map under **Flyers & Maps** — they
  appear on the show page. After a show, add **Recap Photos** (and a photo credit) to it: they appear on the
  show page, and the most recent show's photos appear on the home page too. Upcoming
  shows get "Add to calendar" buttons and a countdown on the home page automatically,
  as long as Hours looks like "10 AM – 5 PM". Don't know the hours yet? Leave Hours
  blank: the site shows "Hours coming soon" and calendar invites are all-day until you fill it in.
  For a show that runs more than one day, set **Last Day** to the final day; the hours
  then apply to each day. If the last day has different hours, put them in **Last Day
  Hours** and the site lists each day separately (and calendars get one entry per day).
  (VIP early entry was removed in Dec 2026; see VIP-EARLY-ENTRY.md to restore.)
- **News** — announcements and recaps (basically your Instagram posts). Each one has a
  title, short summary, date, image and text.
- **Home Page** — the intro paragraph, the three perks and the "Giving back" section.
  The "What's on the floor" numbers count themselves (see Table Booking below).
- **Table Booking (Pick-a-Table)** — this is where you open and close vendor sign-ups.
  - **Taking Vendor Requests** is the on/off switch. Turn it ON when you're ready to
    take vendors for the next show: the floor map and request form appear on the
    Vendors page. Turn it OFF and they disappear; vendors see your "Message While
    Closed" instead (and the "Banner While Closed", e.g. "Tables are SOLD OUT").
  - When you confirm a vendor, add their table under **Reserved Tables** (number,
    status "Taken", vendor name) and it gets a red X on the map about a minute
    later, once the site rebuilds. Use "Pending" while you're waiting on payment
    (striped on the map). Nothing changes on the map by itself when a request comes
    in or when you reply to it: the map only follows this list.
  - Also pick **What They Sell** for each Taken table. The "What's on the floor"
    numbers on the home page count Taken tables by that choice, so they go up on
    their own as you book vendors (Pending tables don't count yet). With no tables
    taken, the home page says tables are just opening up.
  - **Table Prices** is the price line shown above the map (currently $150 for an
    8 ft table with two chairs for the weekend).
  - **Note About Taken Tables** is the line under the map key (and on the home page)
    saying Taken tables are held by sponsors and returning sponsors. Blank hides it.
  - Vendor rules (setup times, payments, cancellations, what's allowed, taxes) live in
    **Vendors Page → Table Details & Vendor Policies**, one card each. Set the
    **Second Payment Due Date** there for every new show; typing `{balanceDue}` in a
    card's text fills it in.
  - For a new show, update the show name and date and clear Reserved Tables to start
    with a blank map (and reset "What's on the floor" to zero).
  - Table requests arrive by email at **tables@swccshows.com**, which forwards to
    swccshow@gmail.com. Each one lists the tables, the vendor's contact details, what
    they sell and the link they'd like on their **Vendor Directory** listing; replying
    goes straight to the vendor. Copy that link into the vendor's Instagram or Website
    field under Vendor Directory.
  - **Show Desk Address** is a developer setting, blank for now. Once it's set, a request
    holds its tables for 48 hours: they show as striped "Requested" right away and nobody
    else can ask for them. Confirm or release holds on the show desk page. You still add
    booked tables to **Reserved Tables**, and still get every request by email.
- **Giveaways** — with the show desk set up, start a giveaway there and send people to
  swccshows.com/giveaway/ (a QR code at the door works well). It takes one free entry
  per email, then draws the winners and a list of alternates at random.
- **Vendors Page** — the intro, the official show map image and the FAQ.
- **Vendor Directory** — the shops that set up at your shows, with their specialty,
  Instagram and website. Add new vendors as they book; the page has search and filters.
- **Plan Your Visit Page** — the "What to bring" list and the visitor FAQ.
- **Sponsors** — under **Sponsors by Show**, one entry per show: pick the show's
  date, then add its sponsors (name, level, logo, link) and sponsor flyers. The
  Sponsors page gets a section for each show, upcoming first. A sponsor that's in
  several shows is added to each. When a sponsor has a link, their whole box on the
  site is clickable and opens it. Add an upcoming show with no sponsors yet and the
  page invites shops to sponsor it. The **Sponsor Packages Page** section sets the packages, prices and perks shown at
  /sponsors/packages/ (prices say "Contact us" until you fill them in). The same section has a **Pricing
  Note**, the **Sign-up Deadline Text** (update it for each show) and the **Reply Time**
  shown under the packages, plus the stats row (visitor count, tables, followers) and
  a "First pick of vendor tables" perk on each package. That page has
  a sponsor inquiry form: inquiries arrive at tables@swccshows.com (if sending fails, the
  visitor gets a button that emails the same details there; sponsoring is by form or email only), with the
  package they want and the link for their Sponsors page listing (add it as the
  sponsor's Website or Instagram Link).
- **About Page** — your story.
- **Contact & Social Links** — Instagram, Discord, and optional email/phone.

## 3. Spanish

Visitors can switch the whole site to Spanish with the **EN / ES** button at the top.
Most fields have a matching **(Spanish)** field right below the English one. Fill it in
and Spanish visitors see your translation; leave it blank and they see the English
text. If you change the English, update the Spanish too.

## 4. Making a change

1. Click the section you want (e.g. "Shows & Trade Days")
2. Click an item to edit it, or **Add** to create a new one
3. Fill in the fields and click **Save**

The site updates itself 1–3 minutes after you save. Refresh the page if you don't see
it yet.

## 5. Tips

- **Announcing a new show?** Add it under Shows & Trade Days, then add a News post with
  the flyer. When tables sell out, turn off "Taking Vendor Requests" and set the closed banner to "Tables are SOLD OUT".
- **Images**: use the upload button. Your Instagram flyers work great as-is. Keep files
  under ~1MB — the site compresses them further when it publishes.
- **Flyers and maps with names on them** (vendors, sponsors, rules): type the names and
  details in the post too. Blind visitors, and anyone who can't read small print in a
  picture, only get what's in the text. Use **Image Description** to say what the image
  is, like "Mini TCG Show vendor map; the vendors are listed below".

## 6. Getting help

If something looks wrong after saving, contact your developer rather than editing files
directly on GitHub.
