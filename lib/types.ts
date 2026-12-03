export type WrappedUser = {
  id: number;
  username: string;
  name: string;
  avatarUrl: string | null;
  webUrl: string;
};

export type ProjectStat = {
  id: number;
  name: string;
  path: string;
  webUrl: string | null;
  contributions: number;
  commits: number;
};

export type LanguageStat = {
  name: string;
  share: number;
};

export type CommitTypeStat = {
  type: string;
  count: number;
};

export type Wrapped = {
  year: number;
  host: string;
  timeZone: string;
  generatedAt: string;
  user: WrappedUser;
  totals: {
    contributions: number;
    commits: number;
    pushes: number;
    branchesCreated: number;
    mrsOpened: number;
    mrsMerged: number;
    mrsApproved: number;
    comments: number;
    issuesOpened: number;
    issuesClosed: number;
    projects: number;
  };
  days: Record<string, number>;
  activeDays: number;
  longestStreak: { length: number; start: string | null; end: string | null };
  busiestDay: { date: string | null; count: number };
  months: number[];
  commitMonths: number[];
  weekdays: number[];
  hours: number[];
  lateNightShare: number;
  weekendShare: number;
  projects: ProjectStat[];
  languages: LanguageStat[];
  commitTypes: CommitTypeStat[];
  favoriteWord: { word: string; count: number } | null;
  mergeTime: { medianHours: number; fastestMinutes: number; sample: number } | null;
  reviewedMrs: number | null;
  code: {
    additions: number;
    deletions: number;
    commits: number;
    biggest: { title: string; additions: number; deletions: number; project: string } | null;
  } | null;
  truncated: boolean;
};

export type Progress = {
  step: string;
  ratio: number;
};
