# Inviscid
### Your website’s health, at a glance.

Inviscid is a website uptime monitor that allows people to check the current status of their website of choice. Simply add a URL, and Inviscid will check it every 30 seconds, tracking the website's uptime and response time, and showing an alert when it goes down or comes back up. Using our organizations feature, users can share monitors with their team, allowing multiple people to track real-time updates of multiple websites in one page.

**Group Name:** Patrick Krill

**Members:** Christopher Bernard, Victor Del Rio Foces, Pranav Kulkarni, Sameer Sethuram, Jamil Torres

## Tech Stack

**Course Technologies**
- **React (Vite):** used for the entire frontend implementation.
- **Redis:** caches monitor lists, uptime summaries, and uptime histories so that pages can load faster.
- **Socket.IO:** allows for real-time incident updates of monitors under an organization to be sent to that organization live.
- **Firebase Auth:** the basis of our sign-up, sign-in, and user sessions.

**Independent Technologies**
- **Prometheus:** runs the website checks on a schedule and stores the results for 7 days.
- **Docker:** runs Prometheus, Redis, and our website probe with one command.

**Also used:**
- **Express:** used for backend routing.
- **MongoDB:** allows us to store multiple collections consisting of users, organizations, monitors, etc.
- **Tailwind CSS:** for styling Inviscid.

## Setup

### 1. Install the following:
- Node.js 24
- Docker Desktop: must be running

*Ports Used:* 3000, 5173, 6379, and 9090. These must be open.

### 2. Check `.env` files:
The following environment files are included in our code submission, but are not on GitHub.

| File | Contains |
| --- | --- |
| `client/.env` | `VITE_FIREBASE_KEY`, `VITE_FIREBASE_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_SENDER_ID`, `VITE_FIREBASE_APP_ID` |
| `server/.env` | `MONGODB_URI`, `GOOGLE_APPLICATION_CREDENTIALS` (set to `./config/serviceAccountKey.json`) |
| `server/config/serviceAccountKey.json` | Firebase service account key |
| `.env` (root folder) | `PROMETHEUS_URL` (optional, defaults to `http://127.0.0.1:9090`), `DISCORD_WEBHOOK_URL` (only for Discord alerts) |

#### Discord Webhook URL Instructions for Desktop
1. Click your server name at the top-left, or right-click the server and open **Server Settings.**
2. Select **Integrations** (under **Apps** if shown), then open **Webhooks**.
3. Click **New Webhook / Create Webhook**, then select the webhook to rename it, swap the avatar, or change the channel.
4. Click **Copy Webhook URL** and **Save Changes**
5. Paste the link in the root folder's `.env` file as `DISCORD_WEBHOOK_URL`.

### 3. Install packages, start Docker, and seed the database
Run the following starting from the root folder:

```
npm i
cd server
npm i
npm run seed
cd ../client
npm i
cd ..
docker compose up -d --build
```

### 4. Run the application
Run the following commands in their own terminals starting from the root folder.

#### 1. Start the API and Socket.IO servers
```
cd server
npm start
```

#### 2. Run the frontend
```
cd client
npm run dev
```

#### 3. Tell Prometheus which websites to check
```
npm run monitoring:sync
```

#### 4. Opens and resolves incidents
```
npm run monitoring:incidents
```

#### 5. Sends Discord alerts (optional, needs `DISCORD_WEBHOOK_URL`)    
```
npm run monitoring:notifications
```

After these steps, open **http://localhost:5173**, but beware of the fact that monitors can take about a minute to show data.

To stop the application, press Ctrl+C in each terminal and run `docker compose stop`.

## Testing out the application

**Signed out capabilities**
- **Quick Check:** enter any public URL, including `https://` to receive a one-time check.
- **Public Orgs:** view the seeded organizations Hidden Leaf Village and Soul Society.

**Signed in capabilities**
- Use the following test account: `sammyseth@example.com`, password is in our submission notes.
- Or, sign up with a new account. Every new account gets access to a Personal Organization to add monitors to.

*The seeded users are sample data and cannot sign in.*

**To see a live incident:** add a monitor for `https://httpbun.com/status/503` and stay on the organization page. An incident opens after 3 failed checks in a row, which takes about 2 minutes.

## Inviscid Features:
- Monitor pages with status, uptime, response time, and a history chart.
- Organizations with email-based invites and the following roles: owner, admin, member.
- Public organizations that allow anyone to view them, including signed out users.
- Live incident updates for each organization's page.
- Weekly PDF uptime reports.
- An Account page to change your username, reset your password, or delete your account.

## Known limitations:
- All checks run from one region ('local'), every 30 seconds.
- Checks do not follow redirects, meaning that a site that redirects shows as down. To fix this, use its final URL (for example, `https://www.google.com`).
- Discord alerts go to a single channel set in the root's `.env` file. Email, Slack, and Discord settings can be saved for each organization, but are not used to send alerts yet.
- We planned to use AWS for emails and report storage, but did not get to it unfortunately. Reports are created when you download them.