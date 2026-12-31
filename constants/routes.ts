/**
 * @file routes.ts
 * @description Centralized navigation paths for the application.
 * Use these constants to avoid hardcoded strings and ensure type safety.
 */

export const ROUTES = {
  /**
   * Public Routes (Non-Authenticated)
   */
  PUBLIC: {
    LANDING: "/(public)/landing",
    SIGN_IN: "/(public)/sign-in",
    REGISTER: "/(public)/register",
    FORGOT_PASSWORD: "/(public)/forgot-password",
    RESET_PASSWORD: "/(public)/reset-password",
    VERIFY_OTP: "/(public)/verify-otp",
  },

  /**
   * Main Tab Routes
   */
  TABS: {
    HOME: "/(auth)/(tabs)",
    SELF_CARE: "/(auth)/(tabs)/self-care",
    TOOLS: "/(auth)/(tabs)/tools",
    SETTINGS: "/(auth)/(tabs)/settings",
  },

  /**
   * Feature-Specific Routes (Authenticated)
   */
  AUTH: {
    // Habit
    CREATE_HABIT: "/(auth)/habit/createHabit",
    HABIT_DETAIL: "/(auth)/habit/habitDetail",

    // Tools
    TOOLS_MEAL_WEEKLY: "/(auth)/tools/mealWeeklyView",
    TOOLS_MEAL_CREATION: "/(auth)/tools/mealCreation",
    TOOLS_PROTOCOL_TEMPLATES: "/(auth)/tools/protocolTemplates",
    TOOLS_PROTOCOL_TEMPLATE_DETAIL: "/(auth)/tools/protocolTemplateDetail",
    TOOLS_PROTOCOL_TEMPLATE_PROTOCOLS: "/(auth)/tools/protocolTemplateProtocols",
    CREATE_PROTOCOL: "/(auth)/habit/createProtocol",
    TOOLS_ARTICLE_LIST: "/(auth)/tools/articleList",
    TOOLS_SCRIBBLE_DETAIL: "/(auth)/tools/scribbleDetail",
    TOOLS_MEAL_PLANNER: "/(auth)/tools/mealPlanner",
    TOOLS_CREATE_SCRIBBLE: "/(auth)/tools/createScribble",
    TOOLS_SCRIBBLE_LIST: "/(auth)/tools/scribbleList",
    TOOLS_BODY_ARCHITECTURE: "/(auth)/tools/bodyArchitecture",
    TOOLS_CALORIE_CALC: "/(auth)/tools/calorieCalculator",
    TOOLS_RECIPE: "/(auth)/tools/recipe",
    TOOLS_RECIPE_DETAIL: "/(auth)/tools/recipeDetail",
    TOOLS_ARTICLE_DETAIL: "/(auth)/tools/articleDetail",
    TOOLS_WISDOM: "/(auth)/tools/wisdom",
    TOOLS_WISDOM_DETAIL: "/(auth)/tools/wisdom/[wisdomId]",
    TOOLS_WISDOM_SAVED: "/(auth)/tools/wisdom-saved",

    // Self Care
    SELF_CARE_SLEEP: "/(auth)/self-care/sleep",
    SELF_CARE_REFLECTIONS: "/(auth)/self-care/reflections",
    SELF_CARE_REFLECTION_DETAIL:
      "/(auth)/self-care/reflections/detail/[journalSlug]",
    SELF_CARE_REFLECTION_ENTRY: "/(auth)/self-care/reflections/[journalId]",
    SELF_CARE_REFLECTION_SUBMISSION:
      "/(auth)/self-care/reflections/submission",
    SELF_CARE_REFLECTION_ARCHIVE: "/(auth)/self-care/reflections/archive",
    SELF_CARE_AFFIRMATION: "/(auth)/self-care/affirmation",
    SELF_CARE_CREATE_AFFIRMATION: "/(auth)/self-care/create-affirmation",
    SELF_CARE_BREATHWORK: "/(auth)/self-care/breathwork",
    SELF_CARE_BREATHWORK_DETAIL:
      "/(auth)/self-care/breathwork/[breathworkId]",
    SELF_CARE_BREATHWORK_SESSION:
      "/(auth)/self-care/breathwork/session/[breathworkId]",
    SELF_CARE_MEDITATION: "/(auth)/self-care/meditation",
    SELF_CARE_MEDITATION_DETAIL: "/(auth)/self-care/meditation/detail/[meditationId]",
    SELF_CARE_MEDITATION_PLAYER: "/(auth)/self-care/meditation/player/[meditationId]",
    SELF_CARE_SOUNDSCAPE: "/(auth)/self-care/soundscape",
    SELF_CARE_SOUNDSCAPE_DETAIL: "/(auth)/self-care/soundscape/detail/[soundscapeSlug]",
    SELF_CARE_SOUNDSCAPE_PLAYER: "/(auth)/self-care/soundscape/player/[soundscapeSlug]",
    SELF_CARE_CALORIE_THRESHOLD: "/(auth)/self-care/calorie-threshold",
    SELF_CARE_BODY_ARCHITECTURE: "/(auth)/self-care/body-architecture",
    SELF_CARE_VITALS_TRENDS: "/(auth)/self-care/vitals-trends",
    SELF_CARE_WORKOUT_SESSION: "/(auth)/self-care/workoutSession",
    SELF_CARE_WORKOUT: "/(auth)/self-care/workout",
    SELF_CARE_CREATE_WORKOUT_PLAN: "/(auth)/self-care/createWorkoutPlan",
    SELF_CARE_WORKOUT_ROUTINES: "/(auth)/self-care/workoutRoutines",
    SELF_CARE_WORKOUT_PLAN_DETAIL: "/(auth)/self-care/workoutPlan/[planId]",
    SELF_CARE_VITALS: "/(auth)/self-care/vitals",
    SELF_CARE_PROTEIN: "/(auth)/self-care/protein",

    // Check-in
    CHECK_IN_SLEEP: "/(auth)/check-in/sleep",
    CHECK_IN_MEDITATION: "/(auth)/check-in/meditation",
    CHECK_IN_MEDITATION_ANCHOR: "/(auth)/check-in/meditation-anchor",
    CHECK_IN_WATER: "/(auth)/check-in/water",

    // Billing
    BILLING_UPGRADE: "/(auth)/billing/upgrade",
    BILLING_CHOOSE_METHOD: "/(auth)/billing/choosePaymentMethod",
    BILLING_REVIEW_SUMMARY: "/(auth)/billing/reviewPaymentSummary",

    // Onboarding
    ONBOARDING_WELCOME: "/(auth)/onboarding/welcome",
    ONBOARDING_QUESTIONS: "/(auth)/onboarding/questions",

    // Others
    COACH: "/(auth)/coach",
    REWARDS: "/(auth)/rewards",
    ADVANCED_SETTINGS: "/(auth)/advanced-settings",
    NOTIFICATIONS: "/(auth)/notifications",
    STATISTICS_DETAILS: "/(auth)/statistics/details",
    SUCCESS_STATE: "/(auth)/state/success",
  },
} as const;

/**
 * Type helper for Route constants
 */
export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];
