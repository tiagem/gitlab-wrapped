# Merged

**Live:** https://gitlab-wrapped.vercel.app

Your year on GitLab, played back as a story: contributions, streaks, busiest month, your clock, merge requests, reviews, commit messages, projects and languages. It ends with a printed "year receipt" you can save and share. Each story has its own generated soundtrack (Web Audio, no audio files).

Built with Next.js, Motion and the GitLab REST API (`/users/:id/events`, `/merge_requests`, `/projects/:id/languages`).

## Two ways to run it

### Team mode (recommended)

Set these environment variables on the deployment, then redeploy:

| Variable | Example | Notes |
| --- | --- | --- |
| `GITLAB_URL` | `https://gitlab.yourcompany.com` | Your GitLab instance. Must be reachable from the server. |
| `GITLAB_TOKEN` | `glpat-…` | A token with the `read_api` scope. Use an account that can see the projects your team works on, ideally a bot user. |
| `ACCESS_CODE` | `tanuki-2026` | Optional. When set, people type this team code once before they can look anyone up. |
| `TIME_ZONE` | `Europe/Lisbon` | Optional fallback. The browser sends its own time zone. |

Everyone then only types their username, and links like `/?u=jane` open their story directly.

Without `ACCESS_CODE`, anyone who can open the site can look up any username the token can see, including the names of private projects. Set a team code if that matters for your team.

### Personal mode

Without `GITLAB_URL`, the page asks for a GitLab URL and a personal access token (`read_api`). The browser calls GitLab directly and the token is kept in `localStorage`, so it also works for instances behind a VPN.

Type `demo` as the username to see a story with sample data.

## Development

```bash
npm install
npm run dev
```

Optional `.env.local`:

```bash
GITLAB_URL=https://gitlab.yourcompany.com
GITLAB_TOKEN=glpat-...
```

## What the numbers mean

- **Contributions** count the events GitLab records for you in the year: pushes, merge request and issue activity, approvals and comments.
- **Commits** add up `commit_count` from your push events to branches.
- **Commit messages** look at the latest commit title of each push (that is what the events API exposes).
- **Languages** combine each project's language breakdown, weighted by how active you were in it.
- Events only include projects the token can see, and GitLab keeps events for three years.
