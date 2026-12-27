// Операционная часть админки (бэкенд: /api/admin/ops): текущий сотрудник и права, Dashboard,
// сотрудники и их статистика, единый журнал действий.
import { workBaseApi as api } from '../../../shared/api/workBaseApi'

export type StaffRole = 'ADMIN' | 'SENIOR_OPERATOR' | 'OPERATOR'
export type Page<T> = { content: T[]; totalElements: number; totalPages: number; number: number; size: number }

export type Me = { id: number; email: string; name: string; role: StaffRole; permissions: string[] }

export type DashboardData = {
	from: string
	to: string
	bucket: 'DAY' | 'WEEK' | 'MONTH'
	users: number
	jobSeekers: number
	employers: number
	activeVacancies: number
	activeGigs: number
	activeOffers: number
	activePro: number
	openTickets: number
	newTickets: number
	registrationsToday: number
	registrationsInPeriod: number
	resumesInPeriod: number
	vacanciesInPeriod: number
	gigsInPeriod: number
	offersInPeriod: number
	ticketsInPeriod: number
	series: { period: string; values: Record<string, number> }[]
}

export type Staff = {
	id: number
	email: string
	name: string
	role: StaffRole
	active: boolean
	blockedReason?: string | null
	createdAt?: string | null
	lastLogin?: string | null
	extraPermissions?: string[]
}

export type StaffStats = {
	adminId: number
	name: string
	email: string
	role: StaffRole
	active: boolean
	resumesCreated: number
	vacanciesCreated: number
	vacanciesPublished: number
	gigsCreated: number
	offersCreated: number
	companiesCreated: number
	ticketsReplied: number
	ticketsResolved: number
	avgFirstResponseMinutes?: number | null
	slaShare?: number | null
	avgRating?: number | null
	ratedTickets: number
	moderationDecisions: number
	complaints: number
	errors: number
	totalActions: number
	activeDays: number
	quality?: number | null
	qualityParts: string
}
export type StaffActivity = {
	adminId: number
	daily: { day: string; actions: number }[]
	errors: { at: string; who?: string | null; action: string; entityType: string; entityId?: number | null; summary?: string | null }[]
}

export type AuditRow = {
	id: number
	adminId?: number | null
	adminEmail?: string | null
	adminRole?: string | null
	action: string
	entityType?: string | null
	entityId?: number | null
	summary?: string | null
	changes?: string | null
	createdAt: string
}

const clean = (o: Record<string, any>) =>
	Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== undefined && v !== null))

const injected = api.enhanceEndpoints({ addTagTypes: ['Ops'] }).injectEndpoints({
	endpoints: (build) => ({
		getMe: build.query<Me, void>({ query: () => ({ url: `/api/admin/ops/me` }), providesTags: ['Ops'] }),
		getOpsDashboard: build.query<DashboardData, { from?: string; to?: string; bucket: string }>({
			query: (args) => ({ url: `/api/admin/ops/dashboard`, params: clean(args) }),
		}),
		getStaff: build.query<Staff[], void>({ query: () => ({ url: `/api/admin/ops/staff` }), providesTags: ['Ops'] }),
		createStaff: build.mutation<Staff, { email: string; name: string; password: string; role: StaffRole }>({
			query: (body) => ({ url: `/api/admin/ops/staff`, method: 'POST', body }),
			invalidatesTags: ['Ops'],
		}),
		updateStaff: build.mutation<Staff, { id: number; name?: string; role?: StaffRole; permissions?: string[] }>({
			query: ({ id, ...body }) => ({ url: `/api/admin/ops/staff/${id}`, method: 'PATCH', body }),
			invalidatesTags: ['Ops'],
		}),
		blockStaff: build.mutation<Staff, { id: number; reason: string }>({
			query: ({ id, reason }) => ({ url: `/api/admin/ops/staff/${id}/block`, method: 'POST', body: { reason } }),
			invalidatesTags: ['Ops'],
		}),
		unblockStaff: build.mutation<Staff, number>({
			query: (id) => ({ url: `/api/admin/ops/staff/${id}/unblock`, method: 'POST' }),
			invalidatesTags: ['Ops'],
		}),
		resetStaffPassword: build.mutation<void, { id: number; password: string }>({
			query: ({ id, password }) => ({ url: `/api/admin/ops/staff/${id}/password`, method: 'POST', body: { password } }),
		}),
		getStaffStats: build.query<StaffStats[], { from?: string; to?: string }>({
			query: (args) => ({ url: `/api/admin/ops/staff/stats`, params: clean(args) }),
			providesTags: ['Ops'],
		}),
		getStaffActivity: build.query<StaffActivity, { id: number; from?: string; to?: string }>({
			query: ({ id, ...args }) => ({ url: `/api/admin/ops/staff/${id}/activity`, params: clean(args) }),
			providesTags: ['Ops'],
		}),
		getGrantablePermissions: build.query<Record<string, string>, void>({
			query: () => ({ url: `/api/admin/ops/staff/permissions` }),
			keepUnusedDataFor: 3600,
		}),
		getAudit: build.query<
			Page<AuditRow>,
			{ adminId?: number | ''; entityType?: string; action?: string; from?: string; to?: string; q?: string; page?: number; size?: number }
		>({
			query: (args) => ({ url: `/api/admin/ops/audit`, params: clean(args) }),
			providesTags: ['Ops'],
		}),
	}),
})

export const {
	useGetMeQuery,
	useGetOpsDashboardQuery,
	useGetStaffQuery,
	useCreateStaffMutation,
	useUpdateStaffMutation,
	useBlockStaffMutation,
	useUnblockStaffMutation,
	useResetStaffPasswordMutation,
	useGetStaffStatsQuery,
	useGetStaffActivityQuery,
	useGetGrantablePermissionsQuery,
	useGetAuditQuery,
} = injected

export const ROLE_TITLE: Record<StaffRole, string> = {
	ADMIN: 'Администратор',
	SENIOR_OPERATOR: 'Старший оператор',
	OPERATOR: 'Оператор',
}

// ---------- Соискатели и работодатели (этап 2) ----------
export type Ref = { id: number; name: string; parentId?: number | null }
export type Dictionary = { cities: Ref[]; categories: Ref[]; subcategories: Ref[] }
export type Person = { userId: number; telegramId?: number | null; name?: string | null; username?: string | null; phone?: string | null; registered: boolean; createdAt?: string }
export type Owner = { userId?: number | null; fullName?: string; phone?: string }
export type HistoryItem = { at: string; who?: string | null; action: string; summary?: string | null; changes?: string | null }
export type ResumeStatus = 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'PAUSED' | 'ARCHIVED' | 'REJECTED'
export type CompanyStatus = 'ACTIVE' | 'PENDING_REVIEW' | 'BLOCKED' | 'ARCHIVED'
export type ConsentMethod = 'CALL' | 'IN_PERSON' | 'MESSAGE'

export type ResumeRow = {
	id: number
	name: string
	phone?: string | null
	city?: string | null
	category?: string | null
	subcategory?: string | null
	experience?: number | null
	age?: number | null
	status: ResumeStatus
	visible: boolean
	owner: Person
	createdByAdminId?: number | null
	createdByName?: string | null
	createdAt: string
	updatedAt?: string | null
}
export type ResumeView = {
	row: ResumeRow
	cityId?: number
	categoryId?: number
	subcategoryId?: number
	education?: string | null
	gender?: string | null
	desiredSalary?: string | null
	workSchedule?: string | null
	description?: string | null
	photoUrl?: string | null
	moderationComment?: string | null
	consentMethod?: string | null
	consentConfirmedAt?: string | null
	history: HistoryItem[]
}
export type ResumeRequest = {
	owner?: Owner
	name: string
	phone?: string
	cityId?: number
	categoryId?: number
	subcategoryId?: number
	experience?: number | null
	education?: string
	age?: number | null
	gender?: string | null
	desiredSalary?: string
	workSchedule?: string
	description?: string
	consentMethod?: ConsentMethod
	consentConfirmed?: boolean
}
export type CompanyRow = {
	id: number
	name: string
	contactName?: string | null
	contactPhone?: string | null
	city?: string | null
	sphere?: string | null
	status: CompanyStatus
	verified: boolean
	activeVacancies: number
	owner: Person
	createdByAdminId?: number | null
	createdByName?: string | null
	createdAt?: string
}
export type CompanyView = {
	row: CompanyRow
	cityId?: number | null
	address?: string | null
	about?: string | null
	type?: string | null
	statusComment?: string | null
	consentMethod?: string | null
	consentConfirmedAt?: string | null
	history: HistoryItem[]
}
export type CompanyRequest = {
	owner?: Owner
	name: string
	contactName: string
	contactPhone: string
	cityId?: number | null
	address?: string
	sphere?: string
	about?: string
	type?: string
	consentMethod?: ConsentMethod
	consentConfirmed?: boolean
}

const profiles = api.enhanceEndpoints({ addTagTypes: ['OpsProfiles', 'Categories'] }).injectEndpoints({
	endpoints: (build) => ({
		getDictionary: build.query<Dictionary, void>({ query: () => ({ url: `/api/admin/ops/dictionary` }), providesTags: ['Categories'], keepUnusedDataFor: 60 }),
		searchPeople: build.query<Person[], string>({ query: (q) => ({ url: `/api/admin/ops/people`, params: { q } }) }),
		getOpsResumes: build.query<Page<ResumeRow>, { q?: string; status?: string; cityId?: number | ''; categoryId?: number | ''; byOperators?: boolean; page?: number; size?: number }>({
			query: (args) => ({ url: `/api/admin/ops/resumes`, params: clean({ ...args, byOperators: args.byOperators || undefined }) }),
			providesTags: ['OpsProfiles'],
		}),
		getOpsResume: build.query<ResumeView, number>({ query: (id) => ({ url: `/api/admin/ops/resumes/${id}` }), providesTags: ['OpsProfiles'] }),
		createOpsResume: build.mutation<ResumeView, ResumeRequest>({
			query: (body) => ({ url: `/api/admin/ops/resumes`, method: 'POST', body }),
			invalidatesTags: ['OpsProfiles'],
		}),
		updateOpsResume: build.mutation<ResumeView, { id: number; body: ResumeRequest }>({
			query: ({ id, body }) => ({ url: `/api/admin/ops/resumes/${id}`, method: 'PUT', body }),
			invalidatesTags: ['OpsProfiles'],
		}),
		resumeStatus: build.mutation<ResumeView, { id: number; action: string; comment?: string }>({
			query: ({ id, ...body }) => ({ url: `/api/admin/ops/resumes/${id}/status`, method: 'POST', body }),
			invalidatesTags: ['OpsProfiles'],
		}),
		resumePhoto: build.mutation<ResumeView, { id: number; file: File }>({
			query: ({ id, file }) => {
				const body = new FormData()
				body.append('file', file)
				return { url: `/api/admin/ops/resumes/${id}/photo`, method: 'POST', body }
			},
			invalidatesTags: ['OpsProfiles'],
		}),
		getOpsCompanies: build.query<Page<CompanyRow>, { q?: string; status?: string; verified?: string; cityId?: number | ''; page?: number; size?: number }>({
			query: (args) => ({ url: `/api/admin/ops/companies`, params: clean(args) }),
			providesTags: ['OpsProfiles'],
		}),
		getOpsCompany: build.query<CompanyView, number>({ query: (id) => ({ url: `/api/admin/ops/companies/${id}` }), providesTags: ['OpsProfiles'] }),
		createOpsCompany: build.mutation<CompanyView, CompanyRequest>({
			query: (body) => ({ url: `/api/admin/ops/companies`, method: 'POST', body }),
			invalidatesTags: ['OpsProfiles'],
		}),
		updateOpsCompany: build.mutation<CompanyView, { id: number; body: CompanyRequest }>({
			query: ({ id, body }) => ({ url: `/api/admin/ops/companies/${id}`, method: 'PUT', body }),
			invalidatesTags: ['OpsProfiles'],
		}),
		companyStatus: build.mutation<CompanyView, { id: number; action: string; comment?: string }>({
			query: ({ id, ...body }) => ({ url: `/api/admin/ops/companies/${id}/status`, method: 'POST', body }),
			invalidatesTags: ['OpsProfiles'],
		}),
	}),
})

export const {
	useGetDictionaryQuery,
	useLazySearchPeopleQuery,
	useGetOpsResumesQuery,
	useGetOpsResumeQuery,
	useCreateOpsResumeMutation,
	useUpdateOpsResumeMutation,
	useResumeStatusMutation,
	useResumePhotoMutation,
	useGetOpsCompaniesQuery,
	useGetOpsCompanyQuery,
	useCreateOpsCompanyMutation,
	useUpdateOpsCompanyMutation,
	useCompanyStatusMutation,
} = profiles

export const CONSENT_TITLE: Record<ConsentMethod, string> = {
	CALL: 'По телефону',
	IN_PERSON: 'Лично',
	MESSAGE: 'В переписке',
}

// ---------- Вакансии (этап 3) ----------
export type VacancyStatus = 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'PAUSED' | 'EXPIRED' | 'ARCHIVED' | 'REJECTED'
export type VacancyRow = {
	id: number
	title: string
	companyName?: string | null
	companyId?: number | null
	city?: string | null
	subcategory?: string | null
	salary?: string | null
	status: VacancyStatus
	visible: boolean
	responses: number
	owner: Person
	createdByAdminId?: number | null
	createdByName?: string | null
	createdAt: string
	expiresAt?: string | null
}
export type VacancyView = {
	row: VacancyRow
	cityId?: number
	district?: string | null
	address?: string | null
	categoryId?: number
	subcategoryId?: number
	headcount?: number | null
	salaryFrom?: number | null
	salaryTo?: number | null
	schedule?: string | null
	requirements?: string | null
	experience?: number | null
	duties?: string | null
	phone?: string | null
	additionalInfo?: string | null
	moderationComment?: string | null
	consentMethod?: string | null
	publishedAt?: string | null
	history: HistoryItem[]
}
export type VacancyRequest = {
	companyId?: number | null
	owner?: Owner
	companyName?: string
	title: string
	cityId?: number
	district?: string
	address?: string
	categoryId?: number
	subcategoryId?: number
	headcount?: number | null
	salaryFrom?: number | null
	salaryTo?: number | null
	schedule?: string
	requirements?: string
	experience?: number | null
	duties?: string
	phone?: string
	additionalInfo?: string
	consentMethod?: ConsentMethod
	consentConfirmed?: boolean
}
export type ResponseRow = {
	id: number
	applicantName?: string | null
	applicantUsername?: string | null
	resumeName?: string | null
	phone?: string | null
	message?: string | null
	status?: string | null
	createdAt: string
}

const vacanciesApi = api.enhanceEndpoints({ addTagTypes: ['OpsVacancies'] }).injectEndpoints({
	endpoints: (build) => ({
		getOpsVacancies: build.query<Page<VacancyRow>, { q?: string; status?: string; cityId?: number | ''; companyId?: number | ''; byOperators?: boolean; page?: number; size?: number }>({
			query: (args) => ({ url: `/api/admin/ops/vacancies`, params: clean({ ...args, byOperators: args.byOperators || undefined }) }),
			providesTags: ['OpsVacancies'],
		}),
		getOpsVacancy: build.query<VacancyView, number>({ query: (id) => ({ url: `/api/admin/ops/vacancies/${id}` }), providesTags: ['OpsVacancies'] }),
		getVacancyResponses: build.query<ResponseRow[], number>({ query: (id) => ({ url: `/api/admin/ops/vacancies/${id}/responses` }) }),
		createOpsVacancy: build.mutation<VacancyView, VacancyRequest>({
			query: (body) => ({ url: `/api/admin/ops/vacancies`, method: 'POST', body }),
			invalidatesTags: ['OpsVacancies'],
		}),
		updateOpsVacancy: build.mutation<VacancyView, { id: number; body: VacancyRequest }>({
			query: ({ id, body }) => ({ url: `/api/admin/ops/vacancies/${id}`, method: 'PUT', body }),
			invalidatesTags: ['OpsVacancies'],
		}),
		vacancyStatus: build.mutation<VacancyView, { id: number; action: string; comment?: string }>({
			query: ({ id, ...body }) => ({ url: `/api/admin/ops/vacancies/${id}/status`, method: 'POST', body }),
			invalidatesTags: ['OpsVacancies'],
		}),
		extendVacancy: build.mutation<VacancyView, { id: number; days: number }>({
			query: ({ id, days }) => ({ url: `/api/admin/ops/vacancies/${id}/extend`, method: 'POST', body: { days } }),
			invalidatesTags: ['OpsVacancies'],
		}),
	}),
})

export const {
	useGetOpsVacanciesQuery,
	useGetOpsVacancyQuery,
	useGetVacancyResponsesQuery,
	useCreateOpsVacancyMutation,
	useUpdateOpsVacancyMutation,
	useVacancyStatusMutation,
	useExtendVacancyMutation,
} = vacanciesApi

// ---------- Разовые задания и услуги (этап 4) ----------
export type CategoryRef = { code: string; title: string; active: boolean }
/** Для формы: видимые категории и та, что уже стоит у объявления */
export const pickable = (list: CategoryRef[] | undefined, current?: string) => (list || []).filter((c) => c.active || c.code === current)
export type ListingCategories = { gig: CategoryRef[]; service: CategoryRef[] }
export type ListingPhoto = { id: number; url: string }
export type ListingContact = {
	userId: number
	name?: string | null
	username?: string | null
	phone?: string | null
	channel: 'PHONE' | 'WHATSAPP' | 'TELEGRAM' | 'BOT'
	times: number
	firstAt: string
	lastAt: string
}
export const CHANNEL_TITLE: Record<ListingContact['channel'], string> = {
	PHONE: 'Звонок',
	WHATSAPP: 'WhatsApp',
	TELEGRAM: 'Telegram',
	BOT: 'Через бота',
}

export type GigStatus =
	| 'NEW'
	| 'PENDING_REVIEW'
	| 'ACTIVE'
	| 'HAS_RESPONSES'
	| 'EXECUTOR_CHOSEN'
	| 'IN_PROGRESS'
	| 'DONE'
	| 'CANCELLED'
	| 'ARCHIVED'
	| 'REJECTED'
	| 'BLOCKED'
export type PayUnit = 'TOTAL' | 'HOUR' | 'SHIFT'
export type GigRow = {
	id: number
	title: string
	category?: string | null
	categoryTitle?: string | null
	city?: string | null
	workDate: string
	pay: number
	payUnit: PayUnit
	status: GigStatus
	visible: boolean
	responses: number
	owner: Person
	createdByAdminId?: number | null
	createdByName?: string | null
	createdAt: string
}
export type GigView = {
	row: GigRow
	cityId?: number
	district?: string | null
	address?: string | null
	description?: string | null
	requirements?: string | null
	timeText?: string | null
	peopleCount?: string | null
	urgent: boolean
	phone?: string | null
	statusComment?: string | null
	consentMethod?: string | null
	photos: ListingPhoto[]
	history: HistoryItem[]
}
export type GigRequest = {
	companyId?: number | null
	owner?: Owner
	title: string
	category?: string
	description?: string
	cityId?: number
	district?: string
	address?: string
	workDate?: string
	timeText?: string
	peopleCount?: number | null
	pay?: number | null
	payUnit?: PayUnit
	urgent?: boolean
	phone?: string
	requirements?: string
	consentMethod?: ConsentMethod
	consentConfirmed?: boolean
}

export type ServiceStatus = 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'PAUSED' | 'ARCHIVED' | 'REJECTED' | 'BLOCKED'
export type PriceUnit = 'HOUR' | 'VISIT' | 'SHIFT'
export type ServiceRow = {
	id: number
	title: string
	category?: string | null
	categoryTitle?: string | null
	displayName?: string | null
	city?: string | null
	price: string
	status: ServiceStatus
	visible: boolean
	requests: number
	rating?: number | null
	reviews: number
	owner: Person
	createdByAdminId?: number | null
	createdByName?: string | null
	createdAt: string
}
export type ReviewRow = {
	dealId: number
	author?: string | null
	work?: string | null
	stars?: number | null
	punctual?: number | null
	quality?: number | null
	communication?: number | null
	text?: string | null
	status: string
	at: string
}
export type ServiceView = {
	row: ServiceRow
	cityId?: number
	district?: string | null
	description?: string | null
	phone?: string | null
	price?: number | null
	priceUnit?: PriceUnit
	experience?: string | null
	days: string[]
	scheduleNote?: string | null
	skills: string[]
	statusComment?: string | null
	consentMethod?: string | null
	photos: ListingPhoto[]
	reviewList: ReviewRow[]
	history: HistoryItem[]
}
export type ServiceRequest = {
	companyId?: number | null
	owner?: Owner
	title: string
	category?: string
	description?: string
	displayName?: string
	cityId?: number
	district?: string
	phone?: string
	price?: number | null
	priceUnit?: PriceUnit
	experience?: string
	days: string[]
	scheduleNote?: string
	skills?: string[]
	consentMethod?: ConsentMethod
	consentConfirmed?: boolean
}

type ListArgs = { q?: string; status?: string; category?: string; cityId?: number | ''; byOperators?: boolean; page?: number; size?: number }
const photoBody = (file: File) => {
	const body = new FormData()
	body.append('file', file)
	return body
}

const listingsApi = api.enhanceEndpoints({ addTagTypes: ['OpsGigs', 'OpsServices', 'Categories'] }).injectEndpoints({
	endpoints: (build) => ({
		getListingCategories: build.query<ListingCategories, void>({ query: () => ({ url: `/api/admin/ops/listing-categories` }), providesTags: ['Categories'], keepUnusedDataFor: 60 }),

		getOpsGigs: build.query<Page<GigRow>, ListArgs>({
			query: (args) => ({ url: `/api/admin/ops/gigs`, params: clean({ ...args, byOperators: args.byOperators || undefined }) }),
			providesTags: ['OpsGigs'],
		}),
		getOpsGig: build.query<GigView, number>({ query: (id) => ({ url: `/api/admin/ops/gigs/${id}` }), providesTags: ['OpsGigs'] }),
		getGigResponses: build.query<ListingContact[], number>({ query: (id) => ({ url: `/api/admin/ops/gigs/${id}/responses` }), providesTags: ['OpsGigs'] }),
		createOpsGig: build.mutation<GigView, GigRequest>({
			query: (body) => ({ url: `/api/admin/ops/gigs`, method: 'POST', body }),
			invalidatesTags: ['OpsGigs'],
		}),
		updateOpsGig: build.mutation<GigView, { id: number; body: GigRequest }>({
			query: ({ id, body }) => ({ url: `/api/admin/ops/gigs/${id}`, method: 'PUT', body }),
			invalidatesTags: ['OpsGigs'],
		}),
		deleteOpsGig: build.mutation<void, number>({
			query: (id) => ({ url: `/api/admin/ops/gigs/${id}`, method: 'DELETE' }),
			invalidatesTags: (_r, e) => (e ? [] : ['OpsGigs', 'Categories']),
		}),
		gigStatus: build.mutation<GigView, { id: number; action: string; comment?: string }>({
			query: ({ id, ...body }) => ({ url: `/api/admin/ops/gigs/${id}/status`, method: 'POST', body }),
			invalidatesTags: ['OpsGigs'],
		}),
		addGigPhoto: build.mutation<GigView, { id: number; file: File }>({
			query: ({ id, file }) => ({ url: `/api/admin/ops/gigs/${id}/photos`, method: 'POST', body: photoBody(file) }),
			invalidatesTags: ['OpsGigs'],
		}),
		deleteGigPhoto: build.mutation<GigView, { id: number; photoId: number }>({
			query: ({ id, photoId }) => ({ url: `/api/admin/ops/gigs/${id}/photos/${photoId}`, method: 'DELETE' }),
			invalidatesTags: ['OpsGigs'],
		}),

		getOpsServices: build.query<Page<ServiceRow>, ListArgs>({
			query: (args) => ({ url: `/api/admin/ops/services`, params: clean({ ...args, byOperators: args.byOperators || undefined }) }),
			providesTags: ['OpsServices'],
		}),
		getOpsService: build.query<ServiceView, number>({ query: (id) => ({ url: `/api/admin/ops/services/${id}` }), providesTags: ['OpsServices'] }),
		getServiceRequests: build.query<ListingContact[], number>({
			query: (id) => ({ url: `/api/admin/ops/services/${id}/requests` }),
			providesTags: ['OpsServices'],
		}),
		createOpsService: build.mutation<ServiceView, ServiceRequest>({
			query: (body) => ({ url: `/api/admin/ops/services`, method: 'POST', body }),
			invalidatesTags: ['OpsServices'],
		}),
		updateOpsService: build.mutation<ServiceView, { id: number; body: ServiceRequest }>({
			query: ({ id, body }) => ({ url: `/api/admin/ops/services/${id}`, method: 'PUT', body }),
			invalidatesTags: ['OpsServices'],
		}),
		deleteOpsService: build.mutation<void, number>({
			query: (id) => ({ url: `/api/admin/ops/services/${id}`, method: 'DELETE' }),
			invalidatesTags: (_r, e) => (e ? [] : ['OpsServices', 'Categories']),
		}),
		serviceStatus: build.mutation<ServiceView, { id: number; action: string; comment?: string }>({
			query: ({ id, ...body }) => ({ url: `/api/admin/ops/services/${id}/status`, method: 'POST', body }),
			invalidatesTags: ['OpsServices'],
		}),
		addServicePhoto: build.mutation<ServiceView, { id: number; file: File }>({
			query: ({ id, file }) => ({ url: `/api/admin/ops/services/${id}/photos`, method: 'POST', body: photoBody(file) }),
			invalidatesTags: ['OpsServices'],
		}),
		deleteServicePhoto: build.mutation<ServiceView, { id: number; photoId: number }>({
			query: ({ id, photoId }) => ({ url: `/api/admin/ops/services/${id}/photos/${photoId}`, method: 'DELETE' }),
			invalidatesTags: ['OpsServices'],
		}),
	}),
})

export const {
	useGetListingCategoriesQuery,
	useGetOpsGigsQuery,
	useGetOpsGigQuery,
	useGetGigResponsesQuery,
	useCreateOpsGigMutation,
	useUpdateOpsGigMutation,
	useDeleteOpsGigMutation,
	useGigStatusMutation,
	useAddGigPhotoMutation,
	useDeleteGigPhotoMutation,
	useGetOpsServicesQuery,
	useGetOpsServiceQuery,
	useGetServiceRequestsQuery,
	useCreateOpsServiceMutation,
	useUpdateOpsServiceMutation,
	useDeleteOpsServiceMutation,
	useServiceStatusMutation,
	useAddServicePhotoMutation,
	useDeleteServicePhotoMutation,
} = listingsApi

// ---------- Модерация (этап 5) ----------
export type TargetType = 'VACANCY' | 'RESUME' | 'GIG' | 'SERVICE' | 'COMPANY' | 'USER'
export type CaseKind = 'COMPLAINT' | 'SUSPICIOUS' | 'DUPLICATE'
export type CaseStatus = 'OPEN' | 'ESCALATED' | 'RESOLVED' | 'DISMISSED'
export type Decision = 'APPROVE' | 'FIX' | 'REJECT' | 'BLOCK' | 'DISMISS'
export const TARGET_TITLE: Record<TargetType, string> = {
	VACANCY: 'Вакансия',
	RESUME: 'Анкета',
	GIG: 'Задание',
	SERVICE: 'Услуга',
	COMPANY: 'Компания',
	USER: 'Пользователь',
}
export const DECISION_TITLE: Record<Decision, string> = {
	APPROVE: 'Нарушений нет',
	FIX: 'На исправление',
	REJECT: 'Отклонено',
	BLOCK: 'Заблокировано',
	DISMISS: 'Необоснованно',
}
export type CaseRow = {
	id: number
	kind: CaseKind
	targetType: TargetType
	targetId: number
	targetTitle: string
	targetStatus: string
	targetVisible: boolean
	ownerName?: string | null
	reason: string
	reasonTitle: string
	details?: string | null
	status: CaseStatus
	priority: 'NORMAL' | 'HIGH'
	complaintsCount: number
	decision?: Decision | null
	resolvedByName?: string | null
	resolvedAt?: string | null
	createdAt: string
}
export type TargetInfo = {
	type: TargetType
	id: number
	exists: boolean
	title: string
	text?: string | null
	status: string
	visible: boolean
	owner?: Person | null
	ownerUserId?: number | null
	phone?: string | null
	createdAt?: string | null
}
export type ComplaintRow = { id: number; reporter: Person; reason: string; reasonTitle: string; text?: string | null; createdAt: string }
export type CaseView = {
	row: CaseRow
	target: TargetInfo
	complaints: ComplaintRow[]
	related: CaseRow[]
	escalatedByName?: string | null
	escalatedAt?: string | null
	escalateComment?: string | null
	decisionComment?: string | null
	blockUntil?: string | null
	authorBanned: boolean
	history: HistoryItem[]
}
export type ReviewItem = { type: TargetType; id: number; title: string; ownerName?: string | null; createdByName?: string | null; comment?: string | null; createdAt: string }
export type ModerationCounts = { complaints: number; suspicious: number; duplicates: number; escalated: number; pendingReview: number }

const moderationApi = api.enhanceEndpoints({ addTagTypes: ['Moderation', 'OpsVacancies', 'OpsProfiles', 'OpsGigs', 'OpsServices'] }).injectEndpoints({
	endpoints: (build) => ({
		getModerationCounts: build.query<ModerationCounts, void>({ query: () => ({ url: `/api/admin/ops/moderation/counts` }), providesTags: ['Moderation'] }),
		getCases: build.query<Page<CaseRow>, { kind?: string; tab?: string; targetType?: string; priority?: string; q?: string; page?: number; size?: number }>({
			query: (args) => ({ url: `/api/admin/ops/moderation/cases`, params: clean(args) }),
			providesTags: ['Moderation'],
		}),
		getCase: build.query<CaseView, number>({ query: (id) => ({ url: `/api/admin/ops/moderation/cases/${id}` }), providesTags: ['Moderation'] }),
		decideCase: build.mutation<CaseView, { id: number; decision: Decision; comment?: string; blockDays?: number | null; banAuthor?: boolean }>({
			query: ({ id, ...body }) => ({ url: `/api/admin/ops/moderation/cases/${id}/decision`, method: 'POST', body }),
			invalidatesTags: ['Moderation', 'OpsVacancies', 'OpsProfiles', 'OpsGigs', 'OpsServices'],
		}),
		escalateCase: build.mutation<CaseView, { id: number; comment?: string }>({
			query: ({ id, comment }) => ({ url: `/api/admin/ops/moderation/cases/${id}/escalate`, method: 'POST', body: { comment } }),
			invalidatesTags: ['Moderation'],
		}),
		unblockCase: build.mutation<CaseView, number>({
			query: (id) => ({ url: `/api/admin/ops/moderation/cases/${id}/unblock`, method: 'POST' }),
			invalidatesTags: ['Moderation', 'OpsVacancies', 'OpsProfiles', 'OpsGigs', 'OpsServices'],
		}),
		getReviewQueue: build.query<ReviewItem[], void>({ query: () => ({ url: `/api/admin/ops/moderation/review` }), providesTags: ['Moderation'] }),
		reviewDecision: build.mutation<void, { type: TargetType; id: number; decision: Decision; comment?: string }>({
			query: (body) => ({ url: `/api/admin/ops/moderation/review`, method: 'POST', body }),
			invalidatesTags: ['Moderation', 'OpsVacancies', 'OpsProfiles', 'OpsGigs', 'OpsServices'],
		}),
		runScan: build.mutation<number, void>({
			query: () => ({ url: `/api/admin/ops/moderation/scan`, method: 'POST' }),
			invalidatesTags: ['Moderation'],
		}),
	}),
})

export const {
	useGetModerationCountsQuery,
	useGetCasesQuery,
	useGetCaseQuery,
	useDecideCaseMutation,
	useEscalateCaseMutation,
	useUnblockCaseMutation,
	useGetReviewQueueQuery,
	useReviewDecisionMutation,
	useRunScanMutation,
} = moderationApi

// ---------- Финансовый контроль и настройки (этап 6) ----------
export type FinanceSummary = { bonus: Record<string, any>; pro: Record<string, any> }
export type SettingItem = {
	key: string
	group: string
	title: string
	hint?: string | null
	type: 'INT' | 'BOOL' | 'TEXT'
	min?: number | null
	max?: number | null
	value: string
	defaultValue: string
	changed: boolean
	updatedAt?: string | null
}

const stage6Api = api.enhanceEndpoints({ addTagTypes: ['Settings', 'Ops'] }).injectEndpoints({
	endpoints: (build) => ({
		getFinanceSummary: build.query<FinanceSummary, { from?: string; to?: string }>({
			query: (args) => ({ url: `/api/admin/ops/finance/summary`, params: clean(args) }),
		}),
		getFinanceJournal: build.query<Page<AuditRow>, { from?: string; to?: string; q?: string; page?: number; size?: number }>({
			query: (args) => ({ url: `/api/admin/ops/finance/journal`, params: clean(args) }),
			providesTags: ['Ops'],
		}),
		getSettings: build.query<SettingItem[], void>({ query: () => ({ url: `/api/admin/ops/settings` }), providesTags: ['Settings'] }),
		updateSettings: build.mutation<SettingItem[], Record<string, string>>({
			query: (body) => ({ url: `/api/admin/ops/settings`, method: 'PUT', body }),
			invalidatesTags: ['Settings', 'Ops'],
		}),
	}),
})

export const { useGetFinanceSummaryQuery, useGetFinanceJournalQuery, useGetSettingsQuery, useUpdateSettingsMutation } = stage6Api
