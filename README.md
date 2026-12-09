<h1 align="center">
  <img src="docs/logo.svg" alt="Merged logo" width="56" valign="middle" /> Merged
</h1>

<p align="center">
  <img src="https://img.shields.io/badge/license-MIT-ff6a2b?style=flat" alt="License: MIT" />
  <img src="https://img.shields.io/badge/Next.js-16-110d1a?style=flat&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/GitLab-gitlab.com%20%26%20self--managed-6b4eff?style=flat&logo=gitlab&logoColor=white" alt="Works with gitlab.com and self-managed GitLab" />
</p>

<h2 align="center">Your year on GitLab, played back as a story.</h2>

<p align="center">
  Every push, review and late-night merge request, told in a dozen full-screen slides with its own soundtrack. At the end you get a receipt to post in the team chat.
</p>

<h3 align="center"><a href="#get-started"><ins>Get started</ins></a> &nbsp;·&nbsp; <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Ftiagem%2Fgitlab-wrapped"><ins>Deploy your own →</ins></a></h3>

<p align="center">
  <img src="docs/screenshots/hero.png" alt="Five slides from a Merged story: total contributions, activity by hour, the year receipt, lines of code and the year archetype" width="960" />
</p>

## Features

<table>
<tr>
<td width="55%" valign="middle">

### A story, not a dashboard

Tap or swipe through full-screen slides with progress bars, hold to pause, and drag down to close. A soundtrack generated in the browser builds up as the story goes.

</td>
<td width="45%" align="center">
  <img src="docs/screenshots/story.gif" alt="The demo story playing from the intro through each slide to the receipt" width="260" />
</td>
</tr>
<tr>
<td width="55%" valign="middle">

### Your clock

When you actually work: activity by hour and weekday, your busiest month and your longest streak.

</td>
<td width="45%" align="center">
  <img src="docs/screenshots/slide-rhythm.png" alt="A bar chart of activity by hour, peaking at 11:00, with Wednesday highlighted" width="260" />
</td>
</tr>
<tr>
<td width="55%" valign="middle">

### Lines of code

Lines added and deleted across your most active projects, and the single commit that changed the most.

</td>
<td width="45%" align="center">
  <img src="docs/screenshots/slide-code.png" alt="48,213 lines added and 31,907 deleted, with the biggest commit" width="260" />
</td>
</tr>
<tr>
<td width="55%" valign="middle">

### Your archetype

Your year summed up as a persona, such as *The Daylight Reviewer* or *The Night Owl Shipper*, with a level from *Warming up* to *Legend*.

</td>
<td width="45%" align="center">
  <img src="docs/screenshots/slide-archetype.png" alt="The archetype slide reading You are The Daylight Reviewer, level Powerhouse" width="260" />
</td>
</tr>
<tr>
<td width="55%" valign="middle">

### A receipt to share

Everything on one printed slip, in four paper colors. Save it as an image or send it through the phone's share sheet.

</td>
<td width="45%" align="center">
  <img src="docs/screenshots/slide-receipt.png" alt="A printed year receipt listing contributions, commits, merge requests and lines of code" width="260" />
</td>
</tr>
</table>

**Also in the box:** merge request stats and median merge time, reviews and comments, commit types and your favorite word, top projects and languages, and a `demo` username to try it without a token.

## Get started

```bash
git clone https://github.com/tiagem/gitlab-wrapped.git
cd gitlab-wrapped
npm install
npm run dev
```

Open http://localhost:3000 and type `demo` to see the sample story. For your own year, enter your username, your GitLab URL and a [personal access token](https://docs.gitlab.com/user/profile/personal_access_tokens/) with the `read_api` scope.

The token stays in your browser, which talks to GitLab directly. Nothing is stored and nothing goes through the server, so it also works with GitLab instances behind a VPN.

<details>
<summary><b>Team mode:</b> look people up by username only</summary>

<br />

Set these on the server, and people only need to type a username. Links like `/?u=jane` open someone's story directly.

| Variable | Notes |
| --- | --- |
| `GITLAB_URL` | Your GitLab instance, such as `https://gitlab.example.com`. |
| `GITLAB_TOKEN` | A `read_api` token from a bot or service account, not a personal one. |
| `ACCESS_CODE` | Optional team code people type once before they can look anyone up. |
| `TIME_ZONE` | Optional fallback, such as `Europe/Lisbon`. Browsers send their own. |

Without `ACCESS_CODE`, anyone who can open the site can look up anyone the token can see, including private project names.

</details>

<details>
<summary><b>How the numbers are counted</b></summary>

<br />

- **Contributions** are the events GitLab records for you in the year: pushes, merge request and issue activity, approvals and comments.
- **Commits** add up `commit_count` from your push events.
- **Lines of code** come from commits you authored on the default branch of your six most active projects, without merge commits.
- **Languages** combine each project's language breakdown, weighted by how active you were in it.
- Only projects the token can see are counted, and GitLab keeps events for three years.

</details>

## License

[MIT](LICENSE). Merged is an independent project, not affiliated with GitLab Inc.
