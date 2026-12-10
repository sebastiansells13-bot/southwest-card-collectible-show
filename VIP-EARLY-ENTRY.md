# VIP early entry (removed Dec 2026)

The client dropped VIP early entry for the February 27-28, 2027 show but may bring it
back for a later one. This file records exactly how it worked so it can be restored.

## How to restore

1. Easiest: `git revert <REMOVAL_SHA>` (the commit that removed it). Reverting brings
   back the code, CMS fields, i18n key, CSS and docs wording.
2. Then put the VIP data back on the show that offers it (see "Data" below).
3. If the revert conflicts (files drifted), rebuild by hand from the snippets below.
4. Run `npm run build`; check the event page, home hero, Visit page, the `.ics` and
   `/llms.txt`.

Removal commit: `<REMOVAL_SHA>`

## Data (what the Feb 2027 show had)

`src/events/2027-02-27-winter-show.md` front matter:

```yaml
time: 11 AM – 6 PM
endTime: 12 PM – 5 PM
vipTime: 10 AM – 11 AM
endVipTime: 11 AM – 12 PM
```

Spanish body (`bodyEs`) hours paragraph:

```html
<p><strong>Horario:</strong> el sábado, entrada VIP anticipada de 10 a 11 AM y entrada general gratis de 11 AM a 6 PM. El domingo, entrada VIP de 11 AM a mediodía y entrada general gratis de 12 a 5 PM.</p>
```

English Markdown body:

```md
**Hours:** Saturday, VIP early entry 10–11 AM, then free general entry 11 AM – 6 PM. Sunday, VIP early entry 11 AM – noon, then free general entry 12–5 PM.
```

(The removal commit kept the same sentences minus the VIP parts.)

## CMS fields (`.pages.yml`, events collection, right after `endTime`)

```yaml
      - name: vipTime
        label: VIP Early Entry
        type: string
        description: Optional, e.g. 10 AM – 11 AM. Shown as "VIP early entry" next to the hours. For a multi-day show, the first day's VIP hours.
      - name: endVipTime
        label: Last Day VIP Early Entry (multi-day shows)
        type: string
        description: Only if the last day's VIP hours are different, e.g. 11 AM – 12 PM.
```

## i18n (`src/_data/i18n.json`, in the `event.*` group)

```json
  "event.vipEarly": { "en": "VIP early entry", "es": "Entrada VIP anticipada" },
```

## Rendering

Everything visitor-facing goes through the `eventHours` macro in
`src/_includes/macros/event-when.njk`, which the event page (`layouts/event.njk`), the
home hero (`index.njk`), event cards and the Visit page all call with the event's data.
So VIP showed on all of those except "inline" mode (event cards).

Macro doc comment before removal:

```njk
  eventHours(d, date, mode) takes the event's data (time, endDate, endTime,
  vipTime, endVipTime) and its first date. `time` is general-entry hours.
  When the last day's hours differ (endTime / endVipTime), each day gets its
  own line labelled with the weekday ("Sat 11 AM – 6 PM"). VIP early entry
  goes on its own line. mode: "block" (default, lines with <br>), "inline"
  (one line, for event cards) or "hero" (each day in the hero's ruled box).
```

Per-day detection (a VIP last-day time alone could trigger per-day lines):

```njk
{%- set perDay = d.endDate and (d.endTime or d.endVipTime) -%}
```

The VIP block, after the general hours and before the `{%- endif -%}` that closes
`{% if not d.time %}...{% else %}`:

```njk
{%- if d.vipTime and mode != "inline" -%}
{{ sep | safe }}<small class="hours-vip"><span class="hours-vip__label" data-i18n="event.vipEarly">VIP early entry</span>{% if perDay %} <span class="nowrap">{{ dayLabel(firstIso) }} {{ d.vipTime }}</span> · <span class="nowrap">{{ dayLabel(lastIso) }} {{ d.endVipTime or d.vipTime }}</span>{% else %} <span class="nowrap">{{ d.vipTime }}</span>{% endif %}</small>
{%- endif -%}
```

### Event page (`src/_includes/layouts/event.njk`, line ~22)

```njk
<div><dt data-i18n="event.time">Time</dt><dd>{{ eventHours({ time: time, endDate: endDate, endTime: endTime, vipTime: vipTime, endVipTime: endVipTime }, page.date) }}</dd></div>
```

### Calendar (.ics, `src/shows-ics.njk`)

Inside the per-day loop, first line after `{%- for day in times.days %}`:

```njk
{%- set vip = ((show.data.endVipTime or show.data.vipTime) if (loop.last and not loop.first) else show.data.vipTime) %}
```

and the DESCRIPTION line:

```njk
DESCRIPTION:{{ (entryText + (("VIP early entry / Entrada VIP anticipada " + vip + ". ") if vip else "") + url) | icsText | safe }}
```

(Now it is `{{ (entryText + url) | icsText | safe }}`, same as the all-day branch.)

`eventTimes` (calendar times, Google links, countdown) only reads
`date, time, endDate, endTime`, so it never knew about VIP and needed no change.
No JSON-LD, FAQ or `src/_data/*.json` mentioned VIP.

### llms.txt (`src/llms.txt.njk`, line 20)

Appended at the end of the next-event line:

```njk
{% if next.data.vipTime %}; VIP early entry {{ next.data.vipTime | safe }}{% if next.data.endDate and next.data.endVipTime %} ({{ next.data.endDate | weekdayShort }} {{ next.data.endVipTime | safe }}){% endif %}{% endif %}
```

## CSS (`src/_includes/css/components.scss`)

Home hero block, after the `&__time > span + br + span` rule (its comment then read
"Two-day show: each day sits on its own ruled line, VIP early entry below."):

```scss
  &__time .hours-vip__label {
    display: block;
  }

  &__time .hours-vip {
    display: inline-block;
    margin-top: 0.6rem;
    font-family: $font-heading;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    font-size: clamp(0.85rem, 3vw, 1rem);
    color: $color-accent-hot;
  }
```

Shared rule after `.hours-day time` (comment then read "Show hours: per-day lines and
the VIP early-entry note (event page, Visit page, event cards)."):

```scss
.hours-vip {
  font-size: 0.9em;
  color: $color-accent-hot;
}
```

## Docs wording

`AGENTS.md` (Events bullet):

```
`endTime` is the last day's hours when they differ, and `vipTime`/`endVipTime` add a
"VIP early entry" line. `eventTimes(date, time, endDate, endTime)` returns `days`
```

`CMS-GUIDE.md` (Shows & Trade Days):

```
Hours means general entry; if VIP gets in early, put that in **VIP Early Entry** (and
**Last Day VIP Early Entry** if it differs), e.g. "10 AM – 11 AM".
```
