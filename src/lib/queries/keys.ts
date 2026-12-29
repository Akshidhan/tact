export type LeaderboardScope = "weekly" | "all_time";

/**
 * Shared TanStack Query keys and matching Next.js Cache Components tags.
 * Kept free of client-only / server-only imports so both layers can reuse it.
 */
export const queryKeys = {
  profile: {
    all: ["profile"] as const,
    me: () => [...queryKeys.profile.all, "me"] as const,
    subscription: () => [...queryKeys.profile.all, "subscription"] as const,
    progress: () => [...queryKeys.profile.all, "progress"] as const,
  },
  machines: {
    all: ["machines"] as const,
    templates: (category?: string) =>
      [...queryKeys.machines.all, "templates", category ?? "all"] as const,
    userList: () => [...queryKeys.machines.all, "user"] as const,
  },
  routines: {
    all: ["routines"] as const,
    list: (includeArchived = false) =>
      [...queryKeys.routines.all, "list", { includeArchived }] as const,
    detail: (routineId: string) =>
      [...queryKeys.routines.all, "detail", routineId] as const,
    exercises: (muscleGroup?: string) =>
      [...queryKeys.routines.all, "exercises", muscleGroup ?? "all"] as const,
  },
  workouts: {
    all: ["workouts"] as const,
    sessions: (limit = 30) =>
      [...queryKeys.workouts.all, "sessions", { limit }] as const,
    active: () => [...queryKeys.workouts.all, "active"] as const,
    sessionSets: (sessionId: string) =>
      [...queryKeys.workouts.all, "sets", sessionId] as const,
    lastExerciseSets: (exerciseIds: readonly string[]) =>
      [
        ...queryKeys.workouts.all,
        "last-sets",
        [...exerciseIds].sort().join(","),
      ] as const,
  },
  metrics: {
    all: ["body-metrics"] as const,
    list: (limit = 90) => [...queryKeys.metrics.all, "list", { limit }] as const,
  },
  notifications: {
    all: ["notifications"] as const,
    prefs: () => [...queryKeys.notifications.all, "prefs"] as const,
    dailyQuote: (dateKey: string) =>
      [...queryKeys.notifications.all, "daily-quote", dateKey] as const,
  },
  leaderboard: {
    all: ["leaderboard"] as const,
    board: (scope: LeaderboardScope, limit = 50) =>
      [...queryKeys.leaderboard.all, scope, { limit }] as const,
  },
} as const;

export const cacheTags = {
  machineTemplates: "catalog:machine-templates",
  dailyQuotes: "catalog:daily-quotes",
  userProfile: (userId: string) => `user:${userId}:profile`,
  userSubscription: (userId: string) => `user:${userId}:subscription`,
  userProgress: (userId: string) => `user:${userId}:progress`,
  userMachines: (userId: string) => `user:${userId}:machines`,
  userRoutines: (userId: string) => `user:${userId}:routines`,
  userWorkouts: (userId: string) => `user:${userId}:workouts`,
  userMetrics: (userId: string) => `user:${userId}:metrics`,
} as const;
