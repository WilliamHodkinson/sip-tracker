// SIP Tracker — scoring configuration.
// All point values, caps, and tier thresholds live here so the system
// can be tuned without touching app logic.
//
// Each habit has:
//   name    — clean, title-case label shown on the Tracker (and History)
//   detail  — optional descriptive text shown in brackets on the Pillars screen
//   points  — point value
//   group   — optional; habits sharing a group are mutually exclusive (radio style)
//   tag     — optional small label (e.g. "weekend")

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
      id: "health",
      name: "Health",
      emoji: "💪",
      cap: 5.0,
      habits: [
        { id: "health-stretch",  name: "Morning Stretch",        detail: "Mobility routine, 10–15 min", points: 0.5 },
        { id: "health-steps",    name: "10K Steps",                                                     points: 0.5 },
        { id: "health-strength", name: "Kettlebells/Resistance", detail: "Strength session, 20–30 min", points: 1.0 },
        { id: "health-cycle",    name: "Commute Cycle",          detail: "Bike to work",                points: 1.0 },
        { id: "health-run",      name: "Run",                                                           points: 2.0 },
        { id: "health-padel",    name: "Padel/Sport",                                                   points: 2.0 },
        { id: "health-walk",     name: "Walk",                   detail: "Family time",                 points: 1.0 },
      ],
    },
    {
      id: "recovery",
      name: "Recovery",
      emoji: "🌿",
      cap: 3.0,
      habits: [
        { id: "recovery-skincare", name: "Skincare Routine",                                                  points: 0.5 },
        { id: "recovery-cooked",   name: "Diet",               detail: "Home-cooked meals / controlled calories", points: 1.0 },
        { id: "recovery-alcfree",  name: "Alcohol-Free",                                                      points: 2.0, group: "recovery-alcohol" },
        { id: "recovery-limited",  name: "Conscious Drinking", detail: "Planned, not excessive",              points: 1.0, group: "recovery-alcohol" },
        { id: "recovery-sauna",    name: "Sauna/Swim",         detail: "Deliberate wind-down",                points: 1.0, tag: "weekend" },
      ],
    },
    {
      id: "finance",
      name: "Finance",
      emoji: "💷",
      cap: 3.0,
      habits: [
        { id: "finance-noimpulse",   name: "No Excess",            detail: "No impulse purchases",  points: 2.0 },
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
        { id: "growth-reading",   name: "Reading",           detail: "30+ min, intentional", points: 0.5 },
        { id: "growth-gardening", name: "Gardening",                                         points: 0.5 },
        { id: "growth-hobby",     name: "Personal Projects", detail: "Hobby / side project", points: 0.5 },
        { id: "growth-admin",     name: "Personal Admin",    detail: "Organisation",         points: 0.5 },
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
