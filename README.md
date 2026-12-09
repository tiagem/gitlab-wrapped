<div align="center">

# Merged.

**Your year on GitLab, played back as a story.**

Contributions, streaks, your busiest hours, merge requests, reviews, lines of code and the languages you shipped in, told in a dozen full-screen slides with a generated soundtrack. It ends with a printed year receipt you can save and share.

[![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![GitLab API](https://img.shields.io/badge/GitLab-REST%20API%20v4-fc6d26?logo=gitlab&logoColor=white)](https://docs.gitlab.com/api/rest/)
[![License: MIT](https://img.shields.io/badge/License-MIT-2fd8a0.svg)](LICENSE)

<img src="docs/screenshots/home.png" width="240" alt="Landing page with a username field and a Play my year button" />
<img src="docs/screenshots/slide-big.png" width="240" alt="Slide showing 1,014 contributions in 2026" />
<img src="docs/screenshots/slide-receipt.png" width="240" alt="Year receipt summarizing the year's numbers" />

</div>

## Contents

- [Features](#features)
- [The story](#the-story)
- [Quick start](#quick-start)
- [Personal mode and team mode](#personal-mode-and-team-mode)
- [Deploying](#deploying)
- [What the numbers mean](#what-the-numbers-mean)
- [Privacy](#privacy)
- [Project structure](#project-structure)
- [License](#license)

## Features

- **Story-style slides** with segmented progress bars, tap or arrow-key navigation, and hold or space to pause.
- **Native-feeling gestures on phones:** swipe between slides with the finger tracked 1:1, and drag down to close.
- **Generated soundtrack** built with the Web Audio API. There are no audio files, and the music picks up energy as the story builds.
- **Lines of code** added and deleted across your most active projects, plus your biggest commit.
- **A year archetype** based on when and how you work, such as *The Daylight Reviewer* or *The Night Owl Shipper*.
- **A printed year receipt** in four paper colors, saved as a PNG or shared through the phone's share sheet.
- **Works with any GitLab:** gitlab.com or a self-managed instance, including ones behind a VPN.
- **A demo story:** type `demo` as the username to see it with sample data, no token needed.
- **A custom icon set** drawn for the project ([`icons.yaml`](icons.yaml)).

## The story

| Big number | Consistency | Your clock | Lines of code | Archetype |
| :---: | :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/slide-big.png" width="150" alt="Total contributions" /> | <img src="docs/screenshots/slide-calendar.png" width="150" alt="Active days and longest streak" /> | <img src="docs/screenshots/slide-rhythm.png" width="150" alt="Activity by hour and weekday" /> | <img src="docs/screenshots/slide-code.png" width="150" alt="Lines added and deleted" /> | <img src="docs/screenshots/slide-archetype.png" width="150" alt="Year archetype" /> |

The full story, in order:

1. **Intro:** your avatar, your handle and the year.
2. **The big number:** total contributions, commits, pushes and projects.
3. **Consistency:** a year of activity as a dot calendar, your longest streak and your biggest day.
4. **Month by month:** every month of the year, with your best one called out.
5. **Your clock:** activity by hour and by weekday.
6. **Merge requests:** opened, merged and approved, how long they waited to merge, and how many you reviewed.
7. **Talking it through:** comments on merge requests and issues, and issues opened and closed.
8. **Commit messages:** commit types (`feat`, `fix`, `chore`…) and your favorite word.
9. **Lines of code:** added, deleted, the net change and your biggest commit.
10. **Where you lived:** the projects you spent the year in.
11. **Languages:** what you wrote it in.
12. **Archetype:** your year, summed up as a persona and a level.
13. **Receipt:** everything on one shareable slip.

## Quick start

You need Node.js 20.9 or newer.

```bash
git clone https://github.com/tiagem/gitlab-wrapped.git
cd gitlab-wrapped
npm install
npm run dev
```

Open http://localhost:3000, then do one of these:

- Type `demo` and press **Play my year** to see the sample story.
- Enter your username, your GitLab URL and a [personal access token](https://docs.gitlab.com/user/profile/personal_access_tokens/) with the `read_api` scope.

| Script | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server with Turbopack. |
| `npm run build` | Builds for production. |
| `npm start` | Serves the production build. |
| `npm run lint` | Runs ESLint. |

## Personal mode and team mode

### Personal mode (default)

With no server configuration, each person enters their GitLab URL and their own `read_api` token. The browser calls the GitLab API directly, and the token is kept in that browser's `localStorage`. Nothing passes through the server. This also means it works with GitLab instances that are only reachable on a VPN.

### Team mode

Set these environment variables on the server so people only need to type a username. Links such as `/?u=jane` then open someone's story directly.

| Variable | Example | Notes |
| --- | --- | --- |
| `GITLAB_URL` | `https://gitlab.example.com` | Your GitLab instance. The server must be able to reach it. |
| `GITLAB_TOKEN` | `glpat-…` | A `read_api` token from a bot or service account that can see your team's projects. Don't use a personal token. |
| `ACCESS_CODE` | `tanuki-2026` | Optional. When set, people type this team code once before they can look anyone up. |
| `TIME_ZONE` | `Europe/Lisbon` | Optional fallback. The browser normally sends its own time zone. |

> [!WARNING]
> Without `ACCESS_CODE`, anyone who can open the site can look up any username the token can see, including the names of private projects. Set a team code, or keep the deployment private.

For local development, put the variables in `.env.local`. It's ignored by git.

```bash
GITLAB_URL=https://gitlab.example.com
GITLAB_TOKEN=glpat-...
ACCESS_CODE=tanuki-2026
```

## Deploying

Merged is a standard Next.js app, so it runs anywhere Next.js does.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Ftiagem%2Fgitlab-wrapped)

Deployed with no environment variables, it runs in personal mode and the server never sees a token. Add the [team mode variables](#team-mode) only if you want username-only lookups.

To host it yourself:

```bash
npm run build
npm start
```

## What the numbers mean

- **Contributions** count the events GitLab records for you in the year: pushes, merge request and issue activity, approvals and comments.
- **Commits** add up `commit_count` from your push events.
- **Commit messages** use the latest commit title of each push, which is what the events API exposes.
- **Lines of code** come from commits you authored on the default branch of your six most active projects. Merge commits are skipped, and the scan stops after about 12 seconds so the story never waits too long.
- **Languages** combine each project's language breakdown, weighted by how active you were in it.
- **Merge time** is the median time from opening a merge request to merging it.
- Everything is limited to the projects the token can see. GitLab keeps events for three years.

The data comes from these GitLab REST API v4 endpoints: `/users`, `/users/:id/events`, `/merge_requests`, `/projects/:id`, `/projects/:id/languages` and `/projects/:id/repository/commits`.

## Privacy

- Nothing is stored. Every story is computed on the fly from the GitLab API.
- In personal mode, the token stays in your browser and goes only to your GitLab instance.
- In team mode, results are cached in memory for 15 minutes to spare the API, and are never written anywhere.
- Avatars go through a small proxy, limited to known avatar hosts, so the receipt can be exported as an image.

## Project structure

```text
app/
  page.tsx            Landing page and story entry point
  api/wrapped/        Team mode: streams progress and the result as NDJSON
  api/avatar/         Avatar proxy, limited to an allowlist of hosts
components/
  Home.tsx            Landing page, token and team code fields
  Story.tsx           Story player: progress bars, gestures, transitions
  slides.tsx          The individual slides
  Summary.tsx         Year receipt, image export and share link
  fx.tsx              Text effects, marquee and confetti
  icons/              Custom SVG icon set (sources in icons/source)
lib/
  gitlab.ts           GitLab API client and year aggregation
  insights.ts         Personas, levels and formatting
  music.ts            Generated Web Audio soundtrack
  demo.ts             Sample data for the demo story
  client.ts           Browser-side loading for personal and team mode
icons.yaml            Design rules for the icon set
```

Built with [Next.js](https://nextjs.org), [React](https://react.dev), [Tailwind CSS](https://tailwindcss.com), [Motion](https://motion.dev) and [html-to-image](https://github.com/bubkoo/html-to-image).

## License

[MIT](LICENSE) © 2026 Tiago Miguel

Merged is an independent project. It isn't affiliated with or endorsed by GitLab Inc. GitLab is a trademark of GitLab Inc.
