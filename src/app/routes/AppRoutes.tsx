import { createBrowserRouter, Navigate } from 'react-router-dom'

import { BaseLayout } from '#app/layout/BaseLayout.tsx'
import AuthorizedGuard from '#app/routes/AuthorizedGuard.tsx'
// import { LazyLoading } from '#app/routes/LazyLoader.tsx'
import UnauthorizedGuard from '#app/routes/UnauthorizedGuard.tsx'

import { keyPaths } from '#shared/consts/routing.ts'
import { lazyWithRetry } from '#shared/lib/lazyWithRetry.ts'

// Импорт страниц
import LoginPage from '#pages/LoginPage'

// Импорт фич (форм)
// import { ForgotPasswordForm } from '#features/authentication copy/forgot-password/ui/ForgotPasswordForm'
// import { ResetPasswordForm } from '#features/authentication copy/reset-password/ui/ResetPasswordForm'
import { Dashboard } from '#pages/Dashboard'
import { Applications } from '#pages/Application/Applications'
import { Vacancies } from '#pages/Vacancies/Vacancies'
import { Users } from '#pages/Users/Users'
import { Payouts } from '#pages/Payouts'
import { Settings } from '#pages/Settings'
import { Subscriptions } from '#pages/Subscriptions/Subscriptions'
import { Points } from '#pages/Points/Points'
import { Social } from '#pages/SocialTask/Social'
import { FeedbackPage } from '#pages/Feedback/Feedback'
import { Categories } from '#pages/Categories/Categories'
import { SeriesDetails, SeriesList } from '#pages/Series/SeriesPage'
import { ProPage } from '#pages/Pro/ProPage'
import { SupportPage } from '#pages/Support/SupportPage'
import { OverviewPage } from '#pages/Ops/OverviewPage'
import { StaffPage } from '#pages/Ops/StaffPage'
import { AuditPage } from '#pages/Ops/AuditPage'
import { SeekersPage } from '#pages/Ops/SeekersPage'
import { EmployersPage } from '#pages/Ops/EmployersPage'
import { VacanciesOpsPage } from '#pages/Ops/VacanciesOpsPage'
import { GigsOpsPage } from '#pages/Ops/GigsOpsPage'
import { ServicesOpsPage } from '#pages/Ops/ServicesOpsPage'
import { ModerationPage } from '#pages/Ops/ModerationPage'
import { FinanceControlPage } from '#pages/Ops/FinanceControlPage'
import { SettingsPage } from '#pages/Ops/SettingsPage'
import { BroadcastPage } from '#pages/Broadcast/BroadcastPage'

const ErrorFallback = lazyWithRetry(
	() => import('#shared/ui/error-fallback/ErrorFallback'),
)

export const buildAppRoutes = () =>
	createBrowserRouter([
		{
			ErrorBoundary: ErrorFallback,
			children: [
				// --- Публичные роуты (Только для НЕавторизованных) ---
				{
					path: keyPaths.login(),
					element: (
						<AuthorizedGuard>
							<LoginPage />
						</AuthorizedGuard>
					),
				},
				// {
				// 	path: keyPaths.forgotPassword(),
				// 	element: (
				// 		<AuthorizedGuard>
				// 			<ForgotPasswordForm />
				// 		</AuthorizedGuard>
				// 	),
				// },
				// {
				// 	path: keyPaths.resetPassword(),
				// 	element: (
				// 		<AuthorizedGuard>
				// 			<ResetPasswordForm />
				// 		</AuthorizedGuard>
				// 	),
				// },

				// --- Защищенные роуты (Только для авторизованных) ---
				{
					path: '',
					element: (
						<UnauthorizedGuard>
							<BaseLayout />
						</UnauthorizedGuard>
					),
					children: [
						{
							index: true,
							element: <Navigate to={keyPaths.dashboard()} />,
						},
						{
							path: keyPaths.dashboard(),
							element: <OverviewPage />,
						},
						{
							path: keyPaths.analytics(),
							element: <Dashboard />,
						},
						{
							path: keyPaths.staff(),
							element: <StaffPage />,
						},
						{
							path: keyPaths.audit(),
							element: <AuditPage />,
						},
						{
							path: keyPaths.seekers(),
							element: <SeekersPage />,
						},
						{
							path: keyPaths.employers(),
							element: <EmployersPage />,
						},
						{
							path: keyPaths.opsVacancies(),
							element: <VacanciesOpsPage />,
						},
						{
							path: keyPaths.opsGigs(),
							element: <GigsOpsPage />,
						},
						{
							path: keyPaths.opsServices(),
							element: <ServicesOpsPage />,
						},
						{
							path: keyPaths.moderation(),
							element: <ModerationPage />,
						},
						{
							path: keyPaths.financeControl(),
							element: <FinanceControlPage />,
						},
						{
							path: keyPaths.settings(),
							element: <SettingsPage />,
						},

						// Questionnaires / Applications
						{
							path: keyPaths.questionnaires(),
							element: <Applications />,
						},
						{
							path: keyPaths.questionnaireDetails(),
							element: <Applications />, // Обычно здесь детальная страница, если она есть
						},

						// Vacancies
						{
							path: keyPaths.vacancies(),
							element: <Vacancies />,
						},
						{
							path: keyPaths.createVacancy(),
							element: <Vacancies />, // Либо отдельный компонент CreateVacancy
						},
						{
							path: keyPaths.editVacancy(),
							element: <Vacancies />,
						},
						{
							path: keyPaths.vacancyDetails(),
							element: <Vacancies />,
						},

						// Users
						{
							path: keyPaths.users(),
							element: <Users />,
						},
						{
							path: keyPaths.userDetails(),
							element: <Users />,
						},

						// Other modules
						{
							path: keyPaths.subscriptions(),
							element: <Subscriptions />,
						},
						{
							path: keyPaths.feedback(),
							element: <FeedbackPage />,
						},
						{
							path: keyPaths.points(),
							element: <Points />,
						},
						{
							path: keyPaths.categories(),
							element: <Categories />,
						},
						{
							path: keyPaths.socialNetworks(),
							element: <Social />,
						},
						{
							path: keyPaths.broadcast(),
							element: <BroadcastPage />,
						},
						{
							path: keyPaths.pro(),
							element: <ProPage />,
						},
						{
							path: keyPaths.support(),
							element: <SupportPage />,
						},
						{
							path: keyPaths.series(),
							element: <SeriesList />,
						},
						{
							path: keyPaths.seriesDetails(),
							element: <SeriesDetails />,
						},
						{
							path: keyPaths.payouts(),
							element: <Payouts />,
						},
						{
							path: keyPaths.profileSettings(),
							element: <Settings />,
						},

						// 404
						{
							path: '*',
							element: <div>Страница не найдена</div>,
						},
					],
				},
			],
		},
	])
