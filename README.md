# Mentalism prototype

Needs Node 18+. No packages to install.

    npm start

## Two phones on the same Wi-Fi
Find your computer's local IP (e.g. 192.168.1.20).
- Performer: http://192.168.1.20:3000/p/1234 (open this first; it claims the room)
- Spectator: http://192.168.1.20:3000/s/1234

## Install on Android
After deploying, open `https://YOUR-APP.onrender.com/p/1234` in Chrome, then menu > Add to Home screen > Install.

## Deploy (Render)
Push to GitHub, create a Web Service, build command `npm install`, start command `npm start`.
Use one instance: rooms are held in memory. Vercel's serverless functions don't suit this design.

## Performer controls
| Action | Result |
|---|---|
| Swipe 1 below the number | Suit: Up ♠, Right ♥, Down ♣, Left ♦ |
| Swipes 2 and 3 | Value (table below) |
| Hold the number area, release | Speech on/off (says "on") |
| Hold ⋯ | Hidden panel: spectator link, search/article mode, custom force |
| Hold Reset | Clears the room and sends the spectator to Google (Wikipedia in article mode) |

| Swipe 2 \ Swipe 3 | Up | Right | Down | Left |
|---|---|---|---|---|
| Up | A | 2 | 3 | 4 |
| Right | 5 | 6 | 7 | 8 |
| Down | 9 | 10 | J | Q |
| Left | K | K | K | K |

Example: Right, Right, Down = 7 of hearts.

A normal tap on Reset only clears the count.

## Reveals
Hold ⋯ to set a photo link, answer, city map or YouTube link. Save as preset for one-tap use. Queue before the spectator searches (search mode). Maps and videos show the OpenStreetMap and YouTube players.

## Limits
- The spectator page also leaves if the phone locks or they switch apps.
- The redirect replaces the current tab entry, but the address can remain in browser history.
- Room codes are only 4 digits. The first performer to join owns the room until the server restarts or it sits idle for 6 hours.
- If your performer phone clears site data, use a new code.
