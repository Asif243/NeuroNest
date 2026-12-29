# Royal Indigo & Fresh Mint UI audit

## Centralized tokens

`client/src/index.css` owns the exact brand primitives, light/dark surfaces, readable text colors, state colors, chart palette, focus rings, radius and shadows. Tailwind v4 `@theme inline` exposes them as reusable utilities. The old marketing/admin color overrides were removed; page scopes and portalled controls now inherit the same theme.

Primary buttons use solid indigo; secondary buttons use the indigo surface; wellness buttons use pale mint with dark mint text. Cards use solid white/slate surfaces, 16px corners, consistent borders and restrained shadows. Gradients remain only in selected hero/AI/decorative elements. The favicon now matches the NeuroNest network mark.

`--primary-text` uses Light Indigo in dark mode so links and labels are more readable without changing the required button fill. The requested #94A3B8 muted primitive remains available; small functional light-mode labels use Body Text for readability. Warning, danger, and success text have separate darker/lighter foreground tokens. Dark productivity chart strokes use Light Indigo for contrast on slate.

## Themes and coverage

Existing localStorage theme preferences and the startup theme script are preserved. Theme controls are available on public navigation, auth pages, the student topbar and the admin layout. Native controls follow `color-scheme`. Reduced-motion preferences are respected by page/reveal/card/count animations.

The full browser audit checked 86 page/theme/viewport combinations at 1440px, 768px and 390px, with no runtime exceptions or horizontal document overflow. Additional final checks covered 36 combinations after refinements and public/auth pages at 360px in both themes. Test data was temporary and removed afterward; application data was not replaced with fixtures.

Screenshots and machine-readable results are local-only in `.deploy/`, excluded from Git and Vercel uploads. UI source changes preserve existing routes, APIs, schemas, form validation, analytics calculations and integration behavior.

## Remaining fixed colors

- Centralized palette values in `index.css` are intentional design tokens.
- GoogleButton retains Google's official multicolor mark.
- `public/favicon.svg` is a standalone SVG and repeats the official Indigo/white/Soft Mint colors because it cannot inherit application CSS.
- Neutral shadow channels and the decorative SVG noise mask are visual-only, not competing brand palettes.

## Validation and limits

Production TypeScript/Vite builds passed. All 29 backend regression tests passed. The available lint command completed with four warnings: two existing Fast Refresh export warnings in Button/Badge and two existing Pomodoro effect-dependency warnings. Timer behavior was preserved rather than changed as part of a color transformation. No claim of exhaustive assistive-technology or WCAG certification is made.

## Modified frontend files

The list below includes the frontend files updated in this working change set (some also include the functional fixes requested earlier in the session):

- `client/index.html`
- `client/public/favicon.svg`
- `client/src/App.tsx`
- `client/src/AppProviders.tsx`
- `client/src/components/admin/StudentDetailDialog.tsx`
- `client/src/components/admin/StudentsTable.tsx`
- `client/src/components/dashboard/ClassroomWidget.tsx`
- `client/src/components/dashboard/MiniCalendar.tsx`
- `client/src/components/dashboard/StatCard.tsx`
- `client/src/components/goals/GoalCard.tsx`
- `client/src/components/goals/GoalFormDialog.tsx`
- `client/src/components/layout/AdminLayout.tsx`
- `client/src/components/layout/AuthLayout.tsx`
- `client/src/components/layout/PublicNavbar.tsx`
- `client/src/components/layout/Sidebar.tsx`
- `client/src/components/layout/Topbar.tsx`
- `client/src/components/shared/AnimatedHeadline.tsx`
- `client/src/components/shared/Aurora.tsx`
- `client/src/components/shared/AvatarUploader.tsx`
- `client/src/components/shared/ComingSoonOverlay.tsx`
- `client/src/components/shared/CommandPalette.tsx`
- `client/src/components/shared/CountUp.tsx`
- `client/src/components/shared/FeaturePageHeader.tsx`
- `client/src/components/shared/FullscreenLoader.tsx`
- `client/src/components/shared/GradientBlobs.tsx`
- `client/src/components/shared/Logo.tsx`
- `client/src/components/shared/PageTransition.tsx`
- `client/src/components/shared/RadialProgress.tsx`
- `client/src/components/shared/Reveal.tsx`
- `client/src/components/shared/ThemeToggle.tsx`
- `client/src/components/shared/TiltCard.tsx`
- `client/src/components/tasks/TaskFormDialog.tsx`
- `client/src/components/ui/avatar.tsx`
- `client/src/components/ui/badge.tsx`
- `client/src/components/ui/button.tsx`
- `client/src/components/ui/card.tsx`
- `client/src/components/ui/checkbox.tsx`
- `client/src/components/ui/dialog.tsx`
- `client/src/components/ui/input.tsx`
- `client/src/components/ui/progress.tsx`
- `client/src/components/ui/select.tsx`
- `client/src/components/ui/switch.tsx`
- `client/src/components/ui/tabs.tsx`
- `client/src/components/ui/textarea.tsx`
- `client/src/features/advanced/api.ts`
- `client/src/features/auth/api.ts`
- `client/src/features/classroom/api.ts`
- `client/src/features/classroom/hooks.ts`
- `client/src/features/tasks/api.ts`
- `client/src/features/tasks/hooks.ts`
- `client/src/index.css`
- `client/src/pages/NotFoundPage.tsx`
- `client/src/pages/admin/AdminLoginPage.tsx`
- `client/src/pages/admin/AdminPage.tsx`
- `client/src/pages/auth/ForgotPasswordPage.tsx`
- `client/src/pages/auth/LoginPage.tsx`
- `client/src/pages/auth/RegisterPage.tsx`
- `client/src/pages/auth/ResetPasswordPage.tsx`
- `client/src/pages/auth/VerifyEmailPage.tsx`
- `client/src/pages/calendar/CalendarPage.tsx`
- `client/src/pages/classroom/ClassroomPage.tsx`
- `client/src/pages/dashboard/DashboardPage.tsx`
- `client/src/pages/dashboard/ProfilePage.tsx`
- `client/src/pages/dashboard/SettingsPage.tsx`
- `client/src/pages/feedback/FeedbackPage.tsx`
- `client/src/pages/marketing/AboutPage.tsx`
- `client/src/pages/marketing/ContactPage.tsx`
- `client/src/pages/marketing/FeaturesPage.tsx`
- `client/src/pages/marketing/LandingPage.tsx`
- `client/src/pages/marketing/PortalSelectPage.tsx`
- `client/src/pages/marketing/PricingPage.tsx`
- `client/src/pages/notifications/NotificationsPage.tsx`
- `client/src/pages/productivity/AnalyticsPage.tsx`
- `client/src/pages/productivity/PomodoroPage.tsx`
- `client/src/pages/productivity/WeeklyReportsPage.tsx`
- `client/src/pages/tasks/TasksPage.tsx`
- `client/src/pages/wellness/AIPlannerPage.tsx`
- `client/src/pages/wellness/AIWellnessPage.tsx`
- `client/src/pages/wellness/ChatbotPage.tsx`
- `client/src/pages/wellness/MoodTrackerPage.tsx`
- `client/src/pages/wellness/StressTrackerPage.tsx`
- `client/src/pages/wellness/StudyRecommendationsPage.tsx`
- `client/src/store/themeStore.ts`
- `client/src/types/index.ts`
