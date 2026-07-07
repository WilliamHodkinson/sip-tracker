// SIP Tracker — scoring configuration.
// All point values, caps, and tier thresholds live here so the system
// can be tuned without touching app logic.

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
        { id: "health-stretch",  name: "Morning stretch/mobility routine (10–15 min)", points: 0.5 },
        { id: "health-steps",    name: "10K steps",                                    points: 0.5 },
        { id: "health-strength", name: "Kettlebells/strength session (20–30 min)",     points: 1.0 },
        { id: "health-cycle",    name: "Commute cycle (bike to work)",                 points: 1.0 },
        { id: "health-run",      name: "Run",                                          points: 1.5 },
        { id: "health-padel",    name: "Padel/sport",                                  points: 1.5 },
        { id: "health-walk",     name: "Walk (family time)",                           points: 1.0 },
      ],
    },
    {
      id: "recovery",
      name: "Recovery",
      emoji: "🌿",
      cap: 3.0,
      habits: [
        { id: "recovery-skincare", name: "Skincare routine",                                     points: 0.5 },
        { id: "recovery-cooked",   name: "Home-cooked meals (day)",                              points: 1.0 },
        { id: "recovery-alcfree",  name: "Alcohol-free day",                                     points: 1.5 },
        { id: "recovery-limited",  name: "Limited drinking (1–2 drinks, no late continuation)",  points: 1.0 },
        { id: "recovery-sauna",    name: "Sauna/swim/deliberate wind-down",                      points: 1.0 },
        { id: "recovery-baking",   name: "Baking/creative cooking",                              points: 1.0 },
      ],
    },
    {
      id: "finance",
      name: "Finance",
      emoji: "💷",
      cap: 3.0,
      habits: [
        { id: "finance-noimpulse",   name: "No excess/impulse purchases",                points: 1.0 },
        { id: "finance-categorised", name: "Categorised spending (reviewed/logged)",     points: 0.75 },
        { id: "finance-intelligent", name: "Intelligent spending (deliberate, good value)", points: 0.75 },
        { id: "finance-deferred",    name: "Deferred spending (resisted a want)",        points: 1.0 },
        { id: "finance-admin",       name: "Financial admin (bills, budget review)",     points: 1.0 },
      ],
    },
    {
      id: "growth",
      name: "Growth",
      emoji: "📖",
      cap: 2.0,
      habits: [
        { id: "growth-reading",  name: "Reading (15–20+ min, intentional)", points: 0.5 },
        { id: "growth-admin",    name: "Personal admin/organisation",       points: 0.5 },
        { id: "growth-deepwork", name: "Focused deep work block",           points: 0.75 },
        { id: "growth-family",   name: "Undivided family time",             points: 0.75 },
        { id: "growth-creative", name: "Baking/creative project",           points: 1.0 },
      ],
    },
    {
      id: "sleep",
      name: "Sleep",
      emoji: "😴",
      cap: 2.0,
      habits: [
        { id: "sleep-winddown", name: "Wind-down routine followed (no screens, 30 min before bed)", points: 0.75 },
        { id: "sleep-bed10",    name: "In bed by 10pm",                          points: 0.75 },
        { id: "sleep-bed11",    name: "In bed by 11pm with reading",             points: 0.5 },
        { id: "sleep-early",    name: "Early wake (5:30am routine, office days)", points: 0.5 },
      ],
    },
  ],
};
