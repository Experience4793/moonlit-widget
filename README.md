# ☾ moonlit

A little gothic "today" card for the macOS desktop: the date, the moon phase, the weather and today's calendar, with four crayon-doodle friends, lace edges, and stars and moons in the background. Black and white, and it follows light/dark mode.

## Install

Paste this into Terminal:

```sh
curl -fsSL https://raw.githubusercontent.com/Experience4793/moonlit-widget/main/install.sh | bash
```

It installs [Übersicht](https://tracesof.net/uebersicht/) (the free app that draws desktop widgets) if it isn't there, asks for your name and city, and puts the card on your desktop. Run the same line again to update; your settings are kept.

- Drag the card anywhere, and it stays there.
- Click **Allow** when macOS asks about your calendar.
- To start it with your Mac: Übersicht's menu bar icon → *Launch Übersicht when I log in*.

## Settings

`~/Library/Application Support/Übersicht/widgets/moonlit.widget/config.env`: name, city (or LAT/LON), and calendars to hide.

## Remove

```sh
rm -rf ~/Library/Application\ Support/Übersicht/widgets/moonlit.widget
```

## Credits

Fonts: [Gaegu](https://fonts.google.com/specimen/Gaegu) and [UnifrakturMaguntia](https://fonts.google.com/specimen/UnifrakturMaguntia), both under the SIL Open Font License (see `moonlit.widget/fonts`). Weather from [Open-Meteo](https://open-meteo.com).
