// WORK KG PRO (бэкенд: /api/admin/pro) — статистика, подписки, платежи, бонусы, ручные действия.
import { workBaseApi as api } from '../../../shared/api/workBaseApi'

export type PlanType = 'THREE_DAYS' | 'ONE_WEEK' | 'ONE_MONTH' | 'THREE_MONTHS' | 'SIX_MONTHS'
export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED' | 'CANCELED' | 'REFUNDED'
export type SubSource = 'PAYMENT' | 'POINTS' | 'ADMIN'

export type Page<T> = { content: T[]; totalElements: number; totalPages: number; number: number; size: number }

export type ProSubscriptionRow = {
	id: number
	userId: number
	telegramId: number
	username?: string | null
	fullName?: string | null
	planType: PlanType
	planTitle: string
	source?: SubSource | null
	startDate: string
	endDate: string
	daysLeft: number
	active: boolean
	grantedBy?: string | null
	paymentId?: string | null
}

export type ProPaymentRow = {
	id: number
	paymentId: string
	transactionId?: string | null
	receiptNumber?: string | null
	userId?: number | null
	telegramId?: number | null
	username?: string | null
	planType: PlanType
	planTitle: string
	amount: number
	currency: string
	status: PaymentStatus
	createdAt: string
	completedAt?: string | null
	renewal?: boolean | null
	bonusPoints?: number | null
	referralPoints?: number | null
	referrerTelegramId?: number | null
	subscriptionEndDate?: string | null
	failureReason?: string | null
}

export type ProBonusRow = {
	id: number
	createdAt: string
	userId: number
	telegramId: number
	username?: string | null
	type: 'PRO_BONUS' | 'REFERRAL_PRO'
	points: number
	description?: string | null
	paymentId?: string | null
	planType?: PlanType | null
}

export type ProActionRow = {
	id: number
	createdAt: string
	adminEmail?: string | null
	userId?: number | null
	telegramId?: number | null
	subscriptionId?: number | null
	action: 'GRANT' | 'DEACTIVATE'
	planType?: PlanType | null
	days?: number | null
	endDateBefore?: string | null
	endDateAfter?: string | null
	reason?: string | null
}

export type ProPlanStats = {
	planType: PlanType
	title: string
	selections: number
	checkouts: number
	sales: number
	renewals: number
	revenue: number
	bonusPoints: number
	referralPoints: number
}

export type ProStats = {
	from: string
	to: string
	pageViews: number
	pageViewUsers: number
	planSelections: number
	planSelectionUsers: number
	checkoutsStarted: number
	successfulPayments: number
	failedPayments: number
	canceledPayments: number
	expiredPayments: number
	pendingPayments: number
	buyers: number
	conversionPct: number
	revenue: number
	renewals: number
	newPurchases: number
	bonusPointsTotal: number
	referralPointsTotal: number
	activeSubscriptions: number
	usersWithExpiredOnly: number
	byPlan: ProPlanStats[]
}

export type SubscriptionsArgs = {
	status?: 'ACTIVE' | 'EXPIRED' | 'ALL'
	planType?: PlanType | ''
	source?: SubSource | ''
	endsWithinDays?: number | ''
	q?: string
	page?: number
	size?: number
}

export type PaymentsArgs = {
	status?: PaymentStatus | ''
	planType?: PlanType | ''
	from?: string
	to?: string
	q?: string
	page?: number
	size?: number
}

export type GrantProRequest = {
	telegramId?: number
	username?: string
	planType: PlanType
	days?: number
	reason?: string
}

// ---------- Бонусная система: финансы, выводы, возвраты ----------
export type LedgerRow = { type: string; wallet: 'CASH' | 'GIFT'; points: number; count: number; som: number }

export type BonusFinance = {
	from: string
	to: string
	pointsPerSom: number
	revenueSom: number
	paidCount: number
	renewalsCount: number
	renewalsSom: number
	referralSalesCount: number
	referralSalesSom: number
	refundsCount: number
	refundsSom: number
	clawbackPoints: number
	clawbackShortfallPoints: number
	proBonusPoints: number
	referralPoints: number
	otherGiftPoints: number
	spentGiftPoints: number
	spentCashPoints: number
	withdrawSucceededCount: number
	withdrawSucceededSom: number
	withdrawInProgressCount: number
	withdrawInProgressSom: number
	withdrawReviewCount: number
	withdrawReviewSom: number
	withdrawRejectedCount: number
	withdrawFailedCount: number
	referralCostSom: number
	proBonusNominalSom: number
	giftRedeemedSom: number
	referralCostPct: number
	proBonusCostPct: number
	totalBonusCostPct: number
	cashBalancePoints: number
	cashLiabilitySom: number
	heldReferralPoints: number
	heldReferralSom: number
	giftBalancePoints: number
	giftNominalSom: number
	usersWithCash: number
	ledger: LedgerRow[]
}

export type WithdrawalStatus = 'PENDING' | 'PROCESSING' | 'SUCCEEDED' | 'FAILED' | 'CANCELED' | 'REVIEW' | 'REJECTED'

export type WithdrawalReviewRow = {
	id: number
	telegramId: number
	username?: string | null
	firstName?: string | null
	amountSom: number
	points?: number | null
	serviceName?: string | null
	recipientPhone: string
	recipientName?: string | null
	status: WithdrawalStatus
	reviewReasons?: string | null
	createdAt: string
	cashBalance: number
	giftBalance: number
	referralBlocked?: boolean | null
	reviewedBy?: string | null
	reviewedAt?: string | null
	errorMessage?: string | null
}

export type RefundResponse = {
	outcome: string
	bonusClawedBack: number
	referralClawedBack: number
	shortfall: number
	subscriptionEndDate?: string | null
}

/** Убираем пустые параметры, чтобы бэкенд не получил planType= */
const clean = (o: Record<string, any>) =>
	Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== undefined && v !== null))

const injectedRtkApi = api
	.enhanceEndpoints({ addTagTypes: ['Pro'] })
	.injectEndpoints({
		endpoints: (build) => ({
			getProStats: build.query<ProStats, { from?: string; to?: string }>({
				query: (args) => ({ url: `/api/admin/pro/stats`, params: clean(args) }),
				providesTags: ['Pro'],
			}),
			getProSubscriptions: build.query<Page<ProSubscriptionRow>, SubscriptionsArgs>({
				query: (args) => ({ url: `/api/admin/pro/subscriptions`, params: clean(args) }),
				providesTags: ['Pro'],
			}),
			getProPayments: build.query<Page<ProPaymentRow>, PaymentsArgs>({
				query: (args) => ({ url: `/api/admin/pro/payments`, params: clean(args) }),
				providesTags: ['Pro'],
			}),
			getProBonuses: build.query<Page<ProBonusRow>, { telegramId?: number | ''; page?: number; size?: number }>({
				query: (args) => ({ url: `/api/admin/pro/bonuses`, params: clean(args) }),
				providesTags: ['Pro'],
			}),
			getProActions: build.query<Page<ProActionRow>, { telegramId?: number | ''; page?: number; size?: number }>({
				query: (args) => ({ url: `/api/admin/pro/actions`, params: clean(args) }),
				providesTags: ['Pro'],
			}),
			grantPro: build.mutation<{ subscriptionId: number; endDate: string }, GrantProRequest>({
				query: (body) => ({ url: `/api/admin/pro/grant`, method: 'POST', body }),
				invalidatesTags: ['Pro'],
			}),
			deactivatePro: build.mutation<void, { id: number; reason?: string }>({
				query: ({ id, reason }) => ({ url: `/api/admin/pro/subscriptions/${id}/deactivate`, method: 'POST', body: { reason } }),
				invalidatesTags: ['Pro'],
			}),
			getBonusFinance: build.query<BonusFinance, { from?: string; to?: string }>({
				query: (args) => ({ url: `/api/admin/pro/finance`, params: clean(args) }),
				providesTags: ['Pro'],
			}),
			getBonusWithdrawals: build.query<Page<WithdrawalReviewRow>, { status?: WithdrawalStatus | 'ALL'; page?: number; size?: number }>({
				query: (args) => ({ url: `/api/admin/pro/withdrawals`, params: clean({ sort: 'createdAt,desc', ...args }) }),
				providesTags: ['Pro'],
			}),
			approveWithdrawal: build.mutation<WithdrawalReviewRow, number>({
				query: (id) => ({ url: `/api/admin/pro/withdrawals/${id}/approve`, method: 'POST' }),
				invalidatesTags: ['Pro'],
			}),
			rejectWithdrawal: build.mutation<WithdrawalReviewRow, { id: number; reason: string }>({
				query: ({ id, reason }) => ({ url: `/api/admin/pro/withdrawals/${id}/reject`, method: 'POST', body: { reason } }),
				invalidatesTags: ['Pro'],
			}),
			refundProPayment: build.mutation<RefundResponse, { paymentId: string; reason: string }>({
				query: ({ paymentId, reason }) => ({
					url: `/api/admin/pro/payments/${encodeURIComponent(paymentId)}/refund`,
					method: 'POST',
					body: { reason },
				}),
				invalidatesTags: ['Pro'],
			}),
			setReferralBlocked: build.mutation<void, { telegramId: number; blocked: boolean; reason?: string }>({
				query: ({ telegramId, blocked, reason }) => ({
					url: `/api/admin/pro/users/${telegramId}/referral-block`,
					method: 'POST',
					params: { blocked },
					body: { reason },
				}),
				invalidatesTags: ['Pro'],
			}),
			// CSV с авторизацией: получаем файл как Blob и сохраняем
			exportProCsv: build.mutation<Blob, { kind: 'subscriptions' | 'payments'; params: Record<string, any> }>({
				query: ({ kind, params }) => ({
					url: `/api/admin/pro/export/${kind}.csv`,
					params: clean(params),
					responseHandler: (r) => r.blob(),
					cache: 'no-cache',
				}),
			}),
		}),
	})

export const {
	useGetProStatsQuery,
	useGetProSubscriptionsQuery,
	useGetProPaymentsQuery,
	useGetProBonusesQuery,
	useGetProActionsQuery,
	useGrantProMutation,
	useDeactivateProMutation,
	useExportProCsvMutation,
	useGetBonusFinanceQuery,
	useGetBonusWithdrawalsQuery,
	useApproveWithdrawalMutation,
	useRejectWithdrawalMutation,
	useRefundProPaymentMutation,
	useSetReferralBlockedMutation,
} = injectedRtkApi
