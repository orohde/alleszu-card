# Alles zu? Card

A dashboard card for Home Assistant for the one glance before leaving the house or going to bed: **are all doors, windows, gates and locks closed?** The card finds them on its own, says “All closed” in green or names what is open and for how long. *Alles zu?* is German for “everything closed?”.

*Deutsch: [README.de.md](README.de.md)* · Website: [worldgate.de](https://worldgate.de/en/home-assistant-en/)

![Three things are open: they are listed with the time, everything else follows as small chips](docs/card-en.png)

## Why?

A list of twenty window contacts answers the question “is everything closed?” only after reading twenty lines. And every new contact has to be added to the dashboard by hand. This card turns it around: one answer at the top, the exceptions below it, and the complete list only as small print. New contacts appear by themselves.

## What it shows

**The answer**

- Green with a tick: **All closed**.
- Red with a warning sign: **3 open**.
- Below it how many things were checked, and how many of them are not reporting at the moment.

**What is open**

- One row for each open door, window or gate and each lock that is not locked – with how long it has been that way. The most recent one is at the top.
- The time keeps counting: “just now”, “for 12 min”, “for 3 h”, “for 2 days”.

**Everything at a glance**

- All doors, windows, gates and locks as small chips, grouped by kind: green when closed, red when open, grey with a question mark when the device is not reporting.
- This list can be switched off; then the card only shows the answer and what is open.

![Everything closed: a green tick and the list of what was checked](docs/card-closed-en.png)

The card only shows. A tap on a row or a chip opens the usual Home Assistant dialog with history; nothing is locked, unlocked, opened or closed from the card itself.

Also: German and English, following the language set in Home Assistant. A visual editor – no YAML required.

## What the card finds

Without any configuration the card takes everything Home Assistant itself marks as a door, window, gate or lock:

| Kind | Entities | Counts as open |
|---|---|---|
| Doors | `binary_sensor` with device class `door`; `cover` with device class `door` | sensor `on`; cover anything but `closed` |
| Windows | `binary_sensor` with device class `window` or `opening`; `cover` with device class `window` | sensor `on`; cover anything but `closed` |
| Gates | `binary_sensor` with device class `garage_door`; `cover` with device class `garage` or `gate` | sensor `on`; cover anything but `closed` |
| Locks | every `lock` entity; `binary_sensor` with device class `lock` | lock anything but `locked` or `locking`; sensor `on` |

Left out are hidden entities and those Home Assistant files under configuration or diagnostics.

If a sensor is missing from the card, it most likely has no device class yet. That is set in the entity's settings under “Show as”.

## Installation

### Marketplace (Home Assistant 2026.11 and later) or HACS

[![Open in Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=orohde&repository=alleszu-card&category=plugin)

1. Open **Settings → Marketplace** (older versions: HACS).
2. Choose **Add from link** (HACS: *Custom repositories*) and enter `orohde/alleszu-card`, type *Dashboard*.
3. Install **Alles zu? Card** and reload the browser.

### By hand

1. Copy `alleszu-card.js` to `/config/www/`.
2. Under **Settings → Dashboards → Resources** add `/local/alleszu-card.js?v=1` as a *JavaScript module*.
3. Increase the number after `?v=` after every update, otherwise the browser keeps the old file for up to a month.

Then add the **Alles zu?** card to a dashboard. It works straight away; the editor is only needed to leave something out or to add something.

## Configuration

Everything can be set in the visual editor. As YAML:

```yaml
type: custom:alleszu-card
```

That is a complete configuration. With everything that can be set:

```yaml
type: custom:alleszu-card
title: Before leaving
label: outer_shell                   # only entities or devices with this label
exclude:                             # leave out
  - binary_sensor.wardrobe_door
include:                             # include as well
  - binary_sensor.letterbox_flap
locks: true                          # show locks
show_all: true                       # list everything as chips
colors:
  ok: "#43a047"
  open: "#e53935"
  unknown: "#8a8a8a"
```

### All options

| Option | Default | Meaning |
|---|---|---|
| `title` | – | Small title above the answer |
| `label` | – | Only take entities that carry this label themselves or through their device; one label or a list. Empty: everything the card finds |
| `exclude` | `[]` | Entities to leave out, such as a wardrobe door or a car's own door contacts |
| `include` | `[]` | Entities to include although the card would not find them. Without a matching device class they are listed under doors |
| `locks` | `true` | Show locks |
| `show_all` | `true` | List all devices as chips below |
| `colors` | see above | `ok`, `open`, `unknown` |

## A few honest remarks

- A device that is `unavailable` or `unknown` does not count as open. It is counted separately (“1 not reporting”) and shown in grey, and the round badge at the top turns grey with a question mark as long as nothing is open. “All closed” with a grey badge therefore means: nothing reports open, but not everything reports.
- “For 3 h” is the time since the state last changed. After a restart of Home Assistant or a short loss of connection this time can start again.
- A cover that is opening or closing counts as open until it reports `closed`.
- A lock that reports a jam counts as not locked.
- The card does not know which windows are meant to be open. A window left ajar on purpose is listed like any other; put it under `exclude` if that bothers you.
- Labels are read from the entity and from its device, not from the area.

## Notes

- The card follows the states immediately and updates the times once a minute.
- New contacts and locks appear without reloading.
- It has no dependencies and needs no build step: a single JavaScript file.

## License

MIT.
