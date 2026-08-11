// SIP Tracker — scoring configuration.
// All point values, caps, and tier thresholds live here so the system
// can be tuned without touching app logic.
//
// Each habit has:
//   name     — clean, title-case label shown on the Tracker (and History)
//   detail   — optional descriptive text shown in brackets on the Pillars screen,
//              e.g. name "Diet" + detail "Home-cooked meals" -> "Diet (Home-cooked meals)"
//   refLabel — optional full override for the Pillars screen label, used instead of
//              "name (detail)" when the reference copy isn't a bracketed aside
//              (e.g. Tracker "Skincare" -> Pillars "Skincare Routine")
//   points   — point value
//   group    — optional; habits sharing a group are mutually exclusive (radio style)
//   tag      — optional small label (e.g. "weekend")

const SIP_CONFIG = {
  maxScore: 15.0,

  tiers: [
    { id: "gold",   name: "Gold",   emoji: "🥇", min: 13.5 },
    { id: "silver", name: "Silver", emoji: "🥈", min: 11.0 },
    { id: "bronze", name: "Bronze", emoji: "🥉", min: 8.0 },
    { id: "missed", name: "Missed", emoji: "⬜", min: 0 },
  ],

  pillars: [
    {
      id: "fitness",
      name: "Fitness",
      emoji: "💪",
      cap: 5.0,
      habits: [
        { id: "fitness-stretch",  name: "Morning Stretch", detail: "10-15 min mobility routine",              points: 0.5 },
        { id: "fitness-weights",  name: "Weights",         detail: "Kettlebells/resistance session",          points: 2.0 },
        { id: "fitness-cycle",    name: "Commute Cycle",   detail: "Cycling to/from work — intense effort",   points: 2.0 },
        { id: "fitness-walk",     name: "Walk",            detail: "20-30 min deliberate walk, any day",      points: 1.0 },
        { id: "fitness-mobility", name: "Mobility/Yoga",   detail: "Dedicated session, separate from morning stretch", points: 1.0 },
        { id: "fitness-cardio",   name: "Cardio",          detail: "Run or sport session — high effort, high reward", points: 4.0 },
      ],
    },
    {
      id: "health",
      name: "Health",
      emoji: "🌿",
      cap: 3.0,
      habits: [
        { id: "health-diet",      name: "Diet",               detail: "Home-cooked meals / controlled calories", points: 1.0 },
        { id: "health-alcfree",   name: "Alcohol-Free",                                                          points: 2.0, group: "health-alcohol" },
        { id: "health-conscious", name: "Conscious Drinking", detail: "planned, not excessive",                  points: 1.0, group: "health-alcohol" },
        { id: "health-skincare",  name: "Skincare",           refLabel: "Skincare Routine",                      points: 0.5 },
        { id: "health-meditation", name: "Meditation",        detail: "short mindfulness/breathing session",     points: 0.5 },
      ],
    },
    {
      id: "finance",
      name: "Finance",
      emoji: "💷",
      cap: 3.0,
      habits: [
        { id: "finance-noimpulse",   name: "No Excess",            detail: "No impulse purchases",  points: 3.0 },
        { id: "finance-categorised", name: "Tracked Spend",        detail: "Logged & categorised",  points: 0.5 },
        { id: "finance-intelligent", name: "Intelligent Spending", detail: "Deliberate, good value", points: 0.5 },
      ],
    },
    {
      id: "growth",
      name: "Growth",
      emoji: "📖",
      cap: 2.0,
      habits: [
        { id: "growth-reading",   name: "Reading",           detail: "30+ min, intentional", points: 1.0 },
        { id: "growth-gardening", name: "Gardening",                                         points: 1.0 },
        { id: "growth-hobby",     name: "Personal Projects", detail: "Hobby / side project", points: 1.0 },
        { id: "growth-admin",     name: "Personal Admin",    detail: "Organisation",         points: 1.0 },
      ],
    },
    {
      id: "sleep",
      name: "Sleep",
      emoji: "😴",
      cap: 2.0,
      habits: [
        { id: "sleep-bed10", name: "10pm Bed", points: 2.0, group: "sleep-bedtime" },
        { id: "sleep-bed11", name: "11pm Bed", points: 1.0, group: "sleep-bedtime" },
      ],
    },
  ],
};

// One-time-per-load id migration for habits that were renamed/repillared but are
// conceptually the same activity, so existing logged days keep scoring correctly.
// Applied on load in app.js; ids with no entry here are left as-is (see LEGACY_HABIT_LABELS
// for ids that were genuinely removed rather than renamed).
const SIP_ID_MIGRATIONS = {
  "health-stretch":  "fitness-stretch",
  "health-strength": "fitness-weights",
  "health-cycle":    "fitness-cycle",
  "health-walk":     "fitness-walk",
  "recovery-cooked":   "health-diet",
  "recovery-alcfree":  "health-alcfree",
  "recovery-limited":  "health-conscious",
  "recovery-skincare": "health-skincare",
};

// Friendly labels for habit ids that no longer exist in any pillar (removed, not renamed),
// so old logged days can still show what was ticked instead of silently dropping it.
// Covers removals across the app's whole history, not just this update.
const SIP_LEGACY_HABIT_LABELS = {
  "health-steps":     "10K Steps",
  "health-padel":     "Padel/Sport",
  "health-run":       "Run",
  "recovery-sauna":   "Sauna/Swim",
  "recovery-baking":  "Baking/Creative Cooking",
  "sleep-early":      "Early Wake",
  "sleep-winddown":   "Wind-Down Routine",
  "finance-admin":    "Financial Admin",
  "finance-deferred": "Deferred Spending",
  "growth-deepwork":  "Focused Deep Work Block",
  "growth-family":    "Undivided Family Time",
  "growth-creative":  "Baking/Creative Project",
};
