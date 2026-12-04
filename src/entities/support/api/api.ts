// Техподдержка (бэкенд: /api/admin/support) — обращения, ответы, внутренние комментарии, операторы, журнал.
import { workBaseApi as api } from '../../../shared/api/workBaseApi'

export type SupportCategory = 'REGISTRATION' | 'VACANCY' | 'JOB_SEARCH' | 'PAYMENT' | 'BONUS' | 'WITHDRAWAL' | 'ACCOUNT' | 'OTHER'
export type SupportStatus = 'NEW' | 'IN_PROGRESS' | 'WAITING_USER' | 'RESOLVED' | 'REJECTED'
export type Page<T> = { content: T[]; totalElements: number; totalPages: number; number: number; size: number }

export type TicketRow = {
	id: number
	category: SupportCategory
	categoryTitle: string
	status: SupportStatus
	telegramId: number
	userName?: string | null
	userPhone?: string | null
	userUsername?: string | null
	assignedId?: number | null
	assignedName?: string | null
	preview: string
	createdAt: string
	updatedAt: string
	firstResponseAt?: string | null
	unread: boolean
	firstResponseOverdue: boolean
	resolveOverdue: boolean
	rating?: number | null
}

export type SupportMessage = {
	id: number
	author: 'USER' | 'OPERATOR' | 'SYSTEM'
	authorName: string
	text?: string | null
	internal: boolean
	createdAt: string
	attachments: { id: number; kind: 'IMAGE' | 'VIDEO'; url?: string | null }[]
}

export type AuditRow = { id: number; adminEmail?: string | null; action: string; details?: string | null; createdAt: string }

export type TicketView = {
	ticket: TicketRow
	reopenCount: number
	ratingComment?: string | null
	messages: SupportMessage[]
	audit: AuditRow[]
}

export type Operator = { id: number; email: string; name: string; role: 'ADMIN' | 'SUPPORT'; active: boolean }

export type SupportStats = {
	newCount: number
	inProgress: number
	waitingUser: number
	resolved: number
	rejected: number
	firstResponseOverdue: number
	resolveOverdue: number
	avgFirstResponseMinutes?: number | null
	avgRating?: number | null
}

export type TicketsArgs = {
	status?: SupportStatus | ''
	category?: SupportCategory | ''
	assignedId?: number | ''
	unassigned?: boolean
	q?: string
	page?: number
	size?: number
}

const clean = (o: Record<string, any>) =>
	Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== undefined && v !== null && v !== false))

const injected = api.enhanceEndpoints({ addTagTypes: ['Support'] }).injectEndpoints({
	endpoints: (build) => ({
		getSupportStats: build.query<SupportStats, void>({
			query: () => ({ url: `/api/admin/support/stats` }),
			providesTags: ['Support'],
		}),
		getSupportTickets: build.query<Page<TicketRow>, TicketsArgs>({
			query: (args) => ({ url: `/api/admin/support/tickets`, params: clean(args) }),
			providesTags: ['Support'],
		}),
		getSupportTicket: build.query<TicketView, number>({
			query: (id) => ({ url: `/api/admin/support/tickets/${id}` }),
			providesTags: ['Support'],
		}),
		replySupport: build.mutation<TicketView, { id: number; text: string; status?: SupportStatus }>({
			query: ({ id, ...body }) => ({ url: `/api/admin/support/tickets/${id}/reply`, method: 'POST', body }),
			invalidatesTags: ['Support'],
		}),
		noteSupport: build.mutation<TicketView, { id: number; text: string }>({
			query: ({ id, ...body }) => ({ url: `/api/admin/support/tickets/${id}/notes`, method: 'POST', body }),
			invalidatesTags: ['Support'],
		}),
		statusSupport: build.mutation<TicketView, { id: number; status: SupportStatus; comment?: string }>({
			query: ({ id, ...body }) => ({ url: `/api/admin/support/tickets/${id}/status`, method: 'POST', body }),
			invalidatesTags: ['Support'],
		}),
		assignSupport: build.mutation<TicketView, { id: number; adminId: number | null }>({
			query: ({ id, adminId }) => ({ url: `/api/admin/support/tickets/${id}/assign`, method: 'POST', body: { adminId } }),
			invalidatesTags: ['Support'],
		}),
		getSupportOperators: build.query<Operator[], void>({
			query: () => ({ url: `/api/admin/support/operators` }),
			providesTags: ['Support'],
		}),
		createSupportOperator: build.mutation<Operator, { email: string; name: string; password: string }>({
			query: (body) => ({ url: `/api/admin/support/operators`, method: 'POST', body }),
			invalidatesTags: ['Support'],
		}),
		setOperatorActive: build.mutation<void, { id: number; active: boolean }>({
			query: ({ id, active }) => ({ url: `/api/admin/support/operators/${id}/active`, method: 'POST', params: { active } }),
			invalidatesTags: ['Support'],
		}),
		getSupportAudit: build.query<Page<AuditRow>, { page?: number; size?: number }>({
			query: (args) => ({ url: `/api/admin/support/audit`, params: clean(args) }),
			providesTags: ['Support'],
		}),
	}),
})

export const {
	useGetSupportStatsQuery,
	useGetSupportTicketsQuery,
	useGetSupportTicketQuery,
	useReplySupportMutation,
	useNoteSupportMutation,
	useStatusSupportMutation,
	useAssignSupportMutation,
	useGetSupportOperatorsQuery,
	useCreateSupportOperatorMutation,
	useSetOperatorActiveMutation,
	useGetSupportAuditQuery,
} = injected
