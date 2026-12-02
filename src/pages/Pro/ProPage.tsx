// WORK KG PRO: статистика продаж и воронки, подписки, платежи, бонусы, ручная выдача/отключение с журналом.
import React, { useState } from 'react'
import {
	Box,
	Button,
	Chip,
	CircularProgress,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	MenuItem,
	Pagination,
	Paper,
	Tab,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Tabs,
	TextField,
	Typography,
} from '@mui/material'
import { Add, Block, FileDownloadOutlined } from '@mui/icons-material'
import {
	PaymentStatus,
	PlanType,
	ProStats,
	SubscriptionsArgs,
	PaymentsArgs,
	useDeactivateProMutation,
	useExportProCsvMutation,
	useGetProActionsQuery,
	useGetProBonusesQuery,
	useGetProPaymentsQuery,
	useGetProStatsQuery,
	useGetProSubscriptionsQuery,
	useGrantProMutation,
	BonusFinance,
	WithdrawalStatus,
	useGetBonusFinanceQuery,
	useGetBonusWithdrawalsQuery,
	useApproveWithdrawalMutation,
	useRejectWithdrawalMutation,
	useRefundProPaymentMutation,
	useSetReferralBlockedMutation,
} from '#entities/pro/api/api'
import { toastUtils } from '#shared/lib/toster'
import { getErrorMessage } from '#shared/lib/error.helper'

const PAGE_SIZE = 20

const PLANS: { value: PlanType; label: string }[] = [
	{ value: 'ONE_MONTH', label: '1 месяц' },
	{ value: 'THREE_MONTHS', label: '3 месяца' },
	{ value: 'SIX_MONTHS', label: '6 месяцев' },
	{ value: 'ONE_WEEK', label: '1 неделя (старый)' },
	{ value: 'THREE_DAYS', label: '3 дня (старый)' },
]

const PAY_STATUS: Record<PaymentStatus, { label: string; color: 'success' | 'warning' | 'default' | 'error' }> = {
	SUCCESS: { label: 'Оплачен', color: 'success' },
	PENDING: { label: 'Ожидает', color: 'warning' },
	FAILED: { label: 'Ошибка', color: 'error' },
	CANCELED: { label: 'Отменён', color: 'default' },
	EXPIRED: { label: 'Не оплачен', color: 'default' },
	REFUNDED: { label: 'Возврат', color: 'error' },
}

const SOURCE: Record<string, string> = { PAYMENT: 'Оплата', POINTS: 'Баллы', ADMIN: 'Админ' }

const fmt = (n?: number | null) => (n ?? 0).toLocaleString('ru-RU')
const dt = (s?: string | null) => (s ? new Date(s).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) : '—')
const d = (s?: string | null) => (s ? new Date(s).toLocaleDateString('ru-RU') : '—')
const startOfDay = (s: string) => (s ? `${s}T00:00:00` : undefined)
const endOfDay = (s: string) => (s ? `${s}T23:59:59` : undefined)

const saveBlob = (blob: Blob, name: string) => {
	const url = URL.createObjectURL(blob)
	const a = document.createElement('a')
	a.href = url
	a.download = name
	a.click()
	URL.revokeObjectURL(url)
}

export const ProPage: React.FC = () => {
	const [tab, setTab] = useState(0)
	const [grantOpen, setGrantOpen] = useState(false)

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
			<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
				<Box>
					<Typography variant='h5' sx={{ fontWeight: 800, color: '#1e293b' }}>
						WORK KG PRO
					</Typography>
					<Typography variant='body2' color='text.secondary'>
						1 месяц — 599 сом (+500 баллов) · 3 месяца — 990 сом (+1 500) · 6 месяцев — 1 790 сом (+3 000) · пригласившему 10% с каждой оплаты
					</Typography>
				</Box>
				<Button variant='contained' startIcon={<Add />} sx={{ bgcolor: '#0f172a', borderRadius: 2 }} onClick={() => setGrantOpen(true)}>
					Выдать PRO
				</Button>
			</Box>

			<Tabs value={tab} onChange={(_, v) => setTab(v)} variant='scrollable'>
				<Tab label='Статистика' />
				<Tab label='Подписки' />
				<Tab label='Платежи' />
				<Tab label='Бонусы' />
				<Tab label='Журнал действий' />
				<Tab label='Финансы бонусов' />
				<Tab label='Выводы' />
			</Tabs>

			{tab === 0 && <StatsTab />}
			{tab === 1 && <SubscriptionsTab />}
			{tab === 2 && <PaymentsTab />}
			{tab === 3 && <BonusesTab />}
			{tab === 4 && <ActionsTab />}
			{tab === 5 && <FinanceTab />}
			{tab === 6 && <WithdrawalsTab />}

			<GrantDialog open={grantOpen} onClose={() => setGrantOpen(false)} />
		</Box>
	)
}

// ---------- Статистика ----------
const Kpi: React.FC<{ label: string; value: React.ReactNode; hint?: string }> = ({ label, value, hint }) => (
	<Paper sx={{ p: 2, minWidth: 170, flex: '1 1 170px' }}>
		<Typography variant='body2' color='text.secondary'>
			{label}
		</Typography>
		<Typography variant='h5' sx={{ fontWeight: 800, mt: 0.5 }}>
			{value}
		</Typography>
		{hint && (
			<Typography variant='caption' color='text.secondary'>
				{hint}
			</Typography>
		)}
	</Paper>
)

const StatsTab: React.FC = () => {
	const [from, setFrom] = useState('')
	const [to, setTo] = useState('')
	const { data, isFetching } = useGetProStatsQuery({ from: startOfDay(from), to: endOfDay(to) })

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
				<TextField size='small' type='date' label='С' InputLabelProps={{ shrink: true }} value={from} onChange={(e) => setFrom(e.target.value)} />
				<TextField size='small' type='date' label='По' InputLabelProps={{ shrink: true }} value={to} onChange={(e) => setTo(e.target.value)} />
				{isFetching && <CircularProgress size={20} />}
			</Box>
			{data && <StatsView s={data} />}
		</Box>
	)
}

const StatsView: React.FC<{ s: ProStats }> = ({ s }) => (
	<>
		<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
			<Kpi label='Выручка' value={`${fmt(s.revenue)} сом`} hint={`${fmt(s.successfulPayments)} успешных оплат`} />
			<Kpi label='Активных PRO' value={fmt(s.activeSubscriptions)} hint={`${fmt(s.usersWithExpiredOnly)} с истёкшей подпиской`} />
			<Kpi label='Новые / продления' value={`${fmt(s.newPurchases)} / ${fmt(s.renewals)}`} />
			<Kpi label='Конверсия' value={`${s.conversionPct}%`} hint={`${fmt(s.buyers)} купили из ${fmt(s.pageViewUsers)} открывших`} />
			<Kpi label='Бонусы за покупку' value={fmt(s.bonusPointsTotal)} hint='баллов начислено' />
			<Kpi label='Рефералам (10%)' value={fmt(s.referralPointsTotal)} hint='баллов начислено' />
		</Box>

		<Paper sx={{ p: 2 }}>
			<Typography sx={{ fontWeight: 700, mb: 1 }}>Воронка</Typography>
			<Table size='small'>
				<TableBody>
					{[
						['Открытий страницы PRO', `${fmt(s.pageViews)} (${fmt(s.pageViewUsers)} польз.)`],
						['Выбрали тариф', `${fmt(s.planSelections)} (${fmt(s.planSelectionUsers)} польз.)`],
						['Начали оплату', fmt(s.checkoutsStarted)],
						['Успешных оплат', fmt(s.successfulPayments)],
						['Ожидают оплаты', fmt(s.pendingPayments)],
						['Не оплачены (истекли)', fmt(s.expiredPayments)],
						['Неуспешные', fmt(s.failedPayments)],
						['Отменённые', fmt(s.canceledPayments)],
					].map(([k, v]) => (
						<TableRow key={k}>
							<TableCell>{k}</TableCell>
							<TableCell align='right' sx={{ fontWeight: 600 }}>
								{v}
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</Paper>

		<Paper sx={{ p: 2 }}>
			<Typography sx={{ fontWeight: 700, mb: 1 }}>По тарифам</Typography>
			<TableContainer>
				<Table size='small'>
					<TableHead>
						<TableRow>
							<TableCell>Тариф</TableCell>
							<TableCell align='right'>Выбрали</TableCell>
							<TableCell align='right'>Начали оплату</TableCell>
							<TableCell align='right'>Продажи</TableCell>
							<TableCell align='right'>Продления</TableCell>
							<TableCell align='right'>Выручка, сом</TableCell>
							<TableCell align='right'>Бонусы</TableCell>
							<TableCell align='right'>Рефералам</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{s.byPlan.map((p) => (
							<TableRow key={p.planType}>
								<TableCell>{p.title}</TableCell>
								<TableCell align='right'>{fmt(p.selections)}</TableCell>
								<TableCell align='right'>{fmt(p.checkouts)}</TableCell>
								<TableCell align='right'>{fmt(p.sales)}</TableCell>
								<TableCell align='right'>{fmt(p.renewals)}</TableCell>
								<TableCell align='right'>{fmt(p.revenue)}</TableCell>
								<TableCell align='right'>{fmt(p.bonusPoints)}</TableCell>
								<TableCell align='right'>{fmt(p.referralPoints)}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</TableContainer>
		</Paper>
	</>
)

// ---------- Подписки ----------
const SubscriptionsTab: React.FC = () => {
	const [f, setF] = useState<SubscriptionsArgs>({ status: 'ACTIVE', planType: '', source: '', endsWithinDays: '', q: '' })
	const [page, setPage] = useState(0)
	const { data, isFetching } = useGetProSubscriptionsQuery({ ...f, page, size: PAGE_SIZE })
	const [deactivate] = useDeactivateProMutation()
	const [exportCsv, { isLoading: exporting }] = useExportProCsvMutation()
	const set = (k: keyof SubscriptionsArgs, v: any) => {
		setPage(0)
		setF((p) => ({ ...p, [k]: v }))
	}

	const onDeactivate = async (id: number) => {
		const reason = window.prompt('Причина отключения подписки (попадёт в журнал):')
		if (reason === null) return
		try {
			await deactivate({ id, reason }).unwrap()
			toastUtils.success('Подписка отключена')
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
				<TextField select size='small' label='Статус' value={f.status} onChange={(e) => set('status', e.target.value)} sx={{ minWidth: 150 }}>
					<MenuItem value='ACTIVE'>Активные</MenuItem>
					<MenuItem value='EXPIRED'>Истёкшие</MenuItem>
					<MenuItem value='ALL'>Все</MenuItem>
				</TextField>
				<PlanSelect value={f.planType || ''} onChange={(v) => set('planType', v)} />
				<TextField select size='small' label='Источник' value={f.source} onChange={(e) => set('source', e.target.value)} sx={{ minWidth: 140 }}>
					<MenuItem value=''>Все</MenuItem>
					<MenuItem value='PAYMENT'>Оплата</MenuItem>
					<MenuItem value='POINTS'>Баллы</MenuItem>
					<MenuItem value='ADMIN'>Админ</MenuItem>
				</TextField>
				<TextField select size='small' label='Заканчивается' value={f.endsWithinDays} onChange={(e) => set('endsWithinDays', e.target.value)} sx={{ minWidth: 170 }}>
					<MenuItem value=''>Любой срок</MenuItem>
					<MenuItem value={3}>в ближайшие 3 дня</MenuItem>
					<MenuItem value={7}>в ближайшие 7 дней</MenuItem>
					<MenuItem value={30}>в ближайшие 30 дней</MenuItem>
				</TextField>
				<TextField size='small' label='Telegram ID или @username' value={f.q} onChange={(e) => set('q', e.target.value)} />
				<Button
					startIcon={<FileDownloadOutlined />}
					disabled={exporting}
					onClick={async () => {
						try {
							saveBlob(await exportCsv({ kind: 'subscriptions', params: { status: f.status, planType: f.planType } }).unwrap(), 'pro-subscriptions.csv')
						} catch (e) {
							toastUtils.error(getErrorMessage(e))
						}
					}}
				>
					CSV
				</Button>
				{isFetching && <CircularProgress size={20} />}
			</Box>
			<Paper>
				<TableContainer>
					<Table size='small'>
						<TableHead>
							<TableRow>
								<TableCell>Пользователь</TableCell>
								<TableCell>Тариф</TableCell>
								<TableCell>Источник</TableCell>
								<TableCell>Активация</TableCell>
								<TableCell>Окончание</TableCell>
								<TableCell align='right'>Осталось</TableCell>
								<TableCell>Статус</TableCell>
								<TableCell />
							</TableRow>
						</TableHead>
						<TableBody>
							{data?.content.map((r) => (
								<TableRow key={r.id}>
									<TableCell>
										<b>{r.fullName || '—'}</b>
										<br />
										<Typography variant='caption' color='text.secondary'>
											{r.telegramId}
											{r.username ? ` · @${r.username}` : ''}
										</Typography>
									</TableCell>
									<TableCell>{r.planTitle}</TableCell>
									<TableCell>
										{SOURCE[r.source || ''] || '—'}
										{r.grantedBy ? ` (${r.grantedBy})` : ''}
									</TableCell>
									<TableCell>{d(r.startDate)}</TableCell>
									<TableCell>{d(r.endDate)}</TableCell>
									<TableCell align='right'>{r.active ? `${r.daysLeft} дн.` : '—'}</TableCell>
									<TableCell>
										{r.active ? <Chip label='PRO' color='success' size='small' /> : <Chip label='Истекла' size='small' />}
									</TableCell>
									<TableCell align='right'>
										{r.active && (
											<Button size='small' color='error' startIcon={<Block />} onClick={() => onDeactivate(r.id)}>
												Отключить
											</Button>
										)}
									</TableCell>
								</TableRow>
							))}
							{data && !data.content.length && <EmptyRow cols={8} />}
						</TableBody>
					</Table>
				</TableContainer>
			</Paper>
			<Pager total={data?.totalPages} page={page} onChange={setPage} />
		</Box>
	)
}

// ---------- Платежи ----------
const PaymentsTab: React.FC = () => {
	const [f, setF] = useState<{ status: PaymentStatus | ''; planType: PlanType | ''; from: string; to: string; q: string }>({
		status: '',
		planType: '',
		from: '',
		to: '',
		q: '',
	})
	const [page, setPage] = useState(0)
	const args: PaymentsArgs = { status: f.status, planType: f.planType, from: startOfDay(f.from), to: endOfDay(f.to), q: f.q }
	const { data, isFetching } = useGetProPaymentsQuery({ ...args, page, size: PAGE_SIZE })
	const [exportCsv, { isLoading: exporting }] = useExportProCsvMutation()
	const [refund, { isLoading: refunding }] = useRefundProPaymentMutation()
	const set = (k: keyof typeof f, v: any) => {
		setPage(0)
		setF((p) => ({ ...p, [k]: v }))
	}

	const doRefund = async (paymentId: string, amount: number) => {
		const reason = window.prompt(
			`Возврат ${fmt(amount)} сом по платежу ${paymentId}.\n` +
				'Сначала верните деньги в кабинете Finik. Здесь спишутся бонус покупателя и 10% пригласившего, срок PRO уменьшится.\n\n' +
				'Причина возврата:',
		)
		if (!reason?.trim()) return
		try {
			const r = await refund({ paymentId, reason: reason.trim() }).unwrap()
			toastUtils.success(
				`Возврат проведён: списано ${fmt(r.bonusClawedBack)} бонусных и ${fmt(r.referralClawedBack)} реферальных баллов` +
					(r.shortfall ? `, не удалось списать ${fmt(r.shortfall)} (уже потрачены)` : ''),
			)
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
				<TextField select size='small' label='Статус' value={f.status} onChange={(e) => set('status', e.target.value)} sx={{ minWidth: 150 }}>
					<MenuItem value=''>Все</MenuItem>
					{Object.entries(PAY_STATUS).map(([k, v]) => (
						<MenuItem key={k} value={k}>
							{v.label}
						</MenuItem>
					))}
				</TextField>
				<PlanSelect value={f.planType} onChange={(v) => set('planType', v)} />
				<TextField size='small' type='date' label='С' InputLabelProps={{ shrink: true }} value={f.from} onChange={(e) => set('from', e.target.value)} />
				<TextField size='small' type='date' label='По' InputLabelProps={{ shrink: true }} value={f.to} onChange={(e) => set('to', e.target.value)} />
				<TextField size='small' label='Telegram ID или @username' value={f.q} onChange={(e) => set('q', e.target.value)} />
				<Button
					startIcon={<FileDownloadOutlined />}
					disabled={exporting}
					onClick={async () => {
						try {
							saveBlob(await exportCsv({ kind: 'payments', params: { status: args.status, planType: args.planType, from: args.from, to: args.to } }).unwrap(), 'pro-payments.csv')
						} catch (e) {
							toastUtils.error(getErrorMessage(e))
						}
					}}
				>
					CSV
				</Button>
				{isFetching && <CircularProgress size={20} />}
			</Box>
			<Paper>
				<TableContainer>
					<Table size='small'>
						<TableHead>
							<TableRow>
								<TableCell>Дата</TableCell>
								<TableCell>Пользователь</TableCell>
								<TableCell>Тариф</TableCell>
								<TableCell align='right'>Сумма</TableCell>
								<TableCell>Статус</TableCell>
								<TableCell align='right'>Бонус</TableCell>
								<TableCell align='right'>Рефералу</TableCell>
								<TableCell>PRO до</TableCell>
								<TableCell>ID платежа / транзакции</TableCell>
								<TableCell />
							</TableRow>
						</TableHead>
						<TableBody>
							{data?.content.map((r) => (
								<TableRow key={r.id}>
									<TableCell>
										{dt(r.createdAt)}
										{r.completedAt && (
											<>
												<br />
												<Typography variant='caption' color='text.secondary'>
													оплачен {dt(r.completedAt)}
												</Typography>
											</>
										)}
									</TableCell>
									<TableCell>
										{r.telegramId}
										{r.username ? <Typography variant='caption' display='block' color='text.secondary'>@{r.username}</Typography> : null}
									</TableCell>
									<TableCell>
										{r.planTitle}
										{r.renewal && <Chip label='продление' size='small' sx={{ ml: 1 }} />}
									</TableCell>
									<TableCell align='right'>
										{fmt(r.amount)} {r.currency === 'KGS' ? 'сом' : r.currency}
									</TableCell>
									<TableCell>
										<Chip label={PAY_STATUS[r.status]?.label || r.status} color={PAY_STATUS[r.status]?.color || 'default'} size='small' />
										{r.failureReason && (
											<Typography variant='caption' display='block' color='text.secondary'>
												{r.failureReason}
											</Typography>
										)}
									</TableCell>
									<TableCell align='right'>{r.bonusPoints ? `+${fmt(r.bonusPoints)}` : '—'}</TableCell>
									<TableCell align='right'>
										{r.referralPoints ? `+${fmt(r.referralPoints)}` : '—'}
										{r.referrerTelegramId && r.referralPoints ? (
											<Typography variant='caption' display='block' color='text.secondary'>
												{r.referrerTelegramId}
											</Typography>
										) : null}
									</TableCell>
									<TableCell>{d(r.subscriptionEndDate)}</TableCell>
									<TableCell>
										<Typography variant='caption' sx={{ fontFamily: 'monospace' }}>
											{r.paymentId}
											<br />
											{r.transactionId || ''}
										</Typography>
									</TableCell>
									<TableCell>
										{r.status === 'SUCCESS' && (
											<Button size='small' color='error' disabled={refunding} onClick={() => doRefund(r.paymentId, r.amount)}>
												Возврат
											</Button>
										)}
									</TableCell>
								</TableRow>
							))}
							{data && !data.content.length && <EmptyRow cols={10} />}
						</TableBody>
					</Table>
				</TableContainer>
			</Paper>
			<Pager total={data?.totalPages} page={page} onChange={setPage} />
		</Box>
	)
}

// ---------- Бонусы ----------
const BonusesTab: React.FC = () => {
	const [tid, setTid] = useState('')
	const [page, setPage] = useState(0)
	const telegramId = /^\d+$/.test(tid.trim()) ? Number(tid.trim()) : ''
	const { data, isFetching, isError } = useGetProBonusesQuery({ telegramId, page, size: PAGE_SIZE })

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
				<TextField size='small' label='Telegram ID пользователя' value={tid} onChange={(e) => (setPage(0), setTid(e.target.value))} />
				{isFetching && <CircularProgress size={20} />}
				{isError && <Typography color='error'>Пользователь не найден</Typography>}
			</Box>
			<Paper>
				<TableContainer>
					<Table size='small'>
						<TableHead>
							<TableRow>
								<TableCell>Дата</TableCell>
								<TableCell>Пользователь</TableCell>
								<TableCell>Тип</TableCell>
								<TableCell align='right'>Баллы</TableCell>
								<TableCell>Тариф</TableCell>
								<TableCell>Платёж</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{data?.content.map((r) => (
								<TableRow key={r.id}>
									<TableCell>{dt(r.createdAt)}</TableCell>
									<TableCell>
										{r.telegramId}
										{r.username ? ` · @${r.username}` : ''}
									</TableCell>
									<TableCell>{r.type === 'PRO_BONUS' ? 'Покупка WORK KG PRO' : 'Реферальные 10%'}</TableCell>
									<TableCell align='right'>+{fmt(r.points)}</TableCell>
									<TableCell>{PLANS.find((p) => p.value === r.planType)?.label || '—'}</TableCell>
									<TableCell>
										<Typography variant='caption' sx={{ fontFamily: 'monospace' }}>
											{r.paymentId || '—'}
										</Typography>
									</TableCell>
								</TableRow>
							))}
							{data && !data.content.length && <EmptyRow cols={6} />}
						</TableBody>
					</Table>
				</TableContainer>
			</Paper>
			<Pager total={data?.totalPages} page={page} onChange={setPage} />
		</Box>
	)
}

// ---------- Журнал ----------
const ActionsTab: React.FC = () => {
	const [page, setPage] = useState(0)
	const { data } = useGetProActionsQuery({ page, size: PAGE_SIZE })
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Paper>
				<TableContainer>
					<Table size='small'>
						<TableHead>
							<TableRow>
								<TableCell>Дата</TableCell>
								<TableCell>Админ</TableCell>
								<TableCell>Действие</TableCell>
								<TableCell>Пользователь</TableCell>
								<TableCell>Тариф / дней</TableCell>
								<TableCell>Окончание было → стало</TableCell>
								<TableCell>Причина</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{data?.content.map((r) => (
								<TableRow key={r.id}>
									<TableCell>{dt(r.createdAt)}</TableCell>
									<TableCell>{r.adminEmail || '—'}</TableCell>
									<TableCell>
										{r.action === 'GRANT' ? <Chip label='Выдача' color='success' size='small' /> : <Chip label='Отключение' color='error' size='small' />}
									</TableCell>
									<TableCell>{r.telegramId ?? r.userId}</TableCell>
									<TableCell>
										{PLANS.find((p) => p.value === r.planType)?.label || '—'}
										{r.days ? ` / ${r.days}` : ''}
									</TableCell>
									<TableCell>
										{d(r.endDateBefore)} → {r.action === 'DEACTIVATE' ? 'отключена' : d(r.endDateAfter)}
									</TableCell>
									<TableCell>{r.reason || '—'}</TableCell>
								</TableRow>
							))}
							{data && !data.content.length && <EmptyRow cols={7} />}
						</TableBody>
					</Table>
				</TableContainer>
			</Paper>
			<Pager total={data?.totalPages} page={page} onChange={setPage} />
		</Box>
	)
}

// ---------- Выдать PRO ----------
const GrantDialog: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
	const [form, setForm] = useState({ user: '', planType: 'ONE_MONTH' as PlanType, days: '', reason: '' })
	const [grant, { isLoading }] = useGrantProMutation()

	const save = async () => {
		const u = form.user.trim()
		if (!u) return toastUtils.error('Укажите Telegram ID или @username')
		if (!form.reason.trim()) return toastUtils.error('Укажите причину — она попадёт в журнал')
		try {
			const res = await grant({
				telegramId: /^\d+$/.test(u) ? Number(u) : undefined,
				username: /^\d+$/.test(u) ? undefined : u.replace(/^@/, ''),
				planType: form.planType,
				days: form.days ? Number(form.days) : undefined,
				reason: form.reason.trim(),
			}).unwrap()
			toastUtils.success(`PRO выдан до ${d(res.endDate)}`)
			setForm({ user: '', planType: 'ONE_MONTH', days: '', reason: '' })
			onClose()
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	return (
		<Dialog open={open} onClose={onClose} fullWidth maxWidth='xs'>
			<DialogTitle>Выдать или продлить PRO</DialogTitle>
			<DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
				<TextField label='Telegram ID или @username' value={form.user} onChange={(e) => setForm({ ...form, user: e.target.value })} />
				<PlanSelect value={form.planType} onChange={(v) => setForm({ ...form, planType: (v || 'ONE_MONTH') as PlanType })} withAll={false} />
				<TextField
					label='Своё число дней (необязательно)'
					type='number'
					value={form.days}
					onChange={(e) => setForm({ ...form, days: e.target.value })}
					helperText='Если пусто — срок тарифа. При действующем PRO дни добавятся к остатку.'
				/>
				<TextField label='Причина' value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} multiline minRows={2} />
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose}>Отмена</Button>
				<Button variant='contained' onClick={save} disabled={isLoading} sx={{ bgcolor: '#0f172a' }}>
					Выдать
				</Button>
			</DialogActions>
		</Dialog>
	)
}

// ---------- helpers ----------
const PlanSelect: React.FC<{ value: string; onChange: (v: PlanType | '') => void; withAll?: boolean }> = ({ value, onChange, withAll = true }) => (
	<TextField select size='small' label='Тариф' value={value} onChange={(e) => onChange(e.target.value as PlanType | '')} sx={{ minWidth: 170 }}>
		{withAll && <MenuItem value=''>Все тарифы</MenuItem>}
		{PLANS.map((p) => (
			<MenuItem key={p.value} value={p.value}>
				{p.label}
			</MenuItem>
		))}
	</TextField>
)

const EmptyRow: React.FC<{ cols: number }> = ({ cols }) => (
	<TableRow>
		<TableCell colSpan={cols} align='center' sx={{ color: 'text.secondary', py: 4 }}>
			Ничего не найдено
		</TableCell>
	</TableRow>
)

const Pager: React.FC<{ total?: number; page: number; onChange: (p: number) => void }> = ({ total, page, onChange }) =>
	total && total > 1 ? (
		<Pagination count={total} page={page + 1} onChange={(_, p) => onChange(p - 1)} sx={{ alignSelf: 'center' }} />
	) : null

// ---------- Финансы бонусной системы ----------
const LEDGER_TITLE: Record<string, string> = {
	PRO_BONUS: 'Бонус за покупку PRO',
	REFERRAL_PRO: 'Реферальные 10%',
	REFERRAL: 'Регистрация по приглашению (+50)',
	REGISTRATION: 'Регистрация',
	TASK: 'Задания',
	DEAL: 'Подтверждённая работа',
	ADMIN_GRANT: 'Корректировка админом',
	BOOST: 'Поднятие объявлений',
	SUBSCRIPTION: 'Подписка за баллы',
	SEARCH_ACCESS: 'Доступ к поиску',
	WITHDRAWAL: 'Вывод на карту',
	REFUND: 'Возврат баллов за вывод',
	CLAWBACK: 'Списание при возврате платежа',
	RATE_CHANGE: 'Пересчёт по новому курсу',
}

const FinanceTab: React.FC = () => {
	const [from, setFrom] = useState('')
	const [to, setTo] = useState('')
	const { data, isFetching } = useGetBonusFinanceQuery({ from: startOfDay(from), to: endOfDay(to) })

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
				<TextField size='small' type='date' label='С' InputLabelProps={{ shrink: true }} value={from} onChange={(e) => setFrom(e.target.value)} />
				<TextField size='small' type='date' label='По' InputLabelProps={{ shrink: true }} value={to} onChange={(e) => setTo(e.target.value)} />
				{isFetching && <CircularProgress size={20} />}
			</Box>
			{data && <FinanceView f={data} />}
		</Box>
	)
}

const FinanceView: React.FC<{ f: BonusFinance }> = ({ f }) => (
	<>
		<Typography sx={{ fontWeight: 700 }}>Обязательства сейчас</Typography>
		<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
			<Kpi
				label='Денежные (можно вывести)'
				value={`${fmt(f.cashLiabilitySom)} сом`}
				hint={`${fmt(f.cashBalancePoints)} баллов у ${fmt(f.usersWithCash)} пользователей`}
			/>
			<Kpi label='Из них на удержании' value={`${fmt(f.heldReferralSom)} сом`} hint={`${fmt(f.heldReferralPoints)} свежих реферальных баллов`} />
			<Kpi label='Подарочные (не выводятся)' value={`${fmt(f.giftNominalSom)} сом`} hint={`${fmt(f.giftBalancePoints)} баллов, только внутри WORK KG`} />
			<Kpi label='Выводы на проверке' value={`${fmt(f.withdrawReviewSom)} сом`} hint={`${fmt(f.withdrawReviewCount)} заявок`} />
		</Box>

		<Typography sx={{ fontWeight: 700, mt: 1 }}>Расходы WORK KG за период</Typography>
		<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
			<Kpi label='Выручка PRO' value={`${fmt(f.revenueSom)} сом`} hint={`${fmt(f.paidCount)} оплат`} />
			<Kpi label='Реферальные 10% (деньги)' value={`${fmt(f.referralCostSom)} сом`} hint={`${f.referralCostPct}% выручки`} />
			<Kpi label='Бонусы за PRO (номинал)' value={`${fmt(f.proBonusNominalSom)} сом`} hint={`${f.proBonusCostPct}% выручки, не выводятся`} />
			<Kpi label='Всего на бонусы' value={`${f.totalBonusCostPct}%`} hint='рефералка + бонусы от выручки' />
			<Kpi label='Подарочных потрачено' value={`${fmt(f.giftRedeemedSom)} сом`} hint={`${fmt(f.spentGiftPoints)} баллов на услуги`} />
		</Box>

		<Typography sx={{ fontWeight: 700, mt: 1 }}>Продажи, возвраты, выводы за период</Typography>
		<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
			<Kpi label='Реферальные продажи' value={fmt(f.referralSalesCount)} hint={`${fmt(f.referralSalesSom)} сом`} />
			<Kpi label='Продления' value={fmt(f.renewalsCount)} hint={`${fmt(f.renewalsSom)} сом`} />
			<Kpi
				label='Возвраты'
				value={fmt(f.refundsCount)}
				hint={`${fmt(f.refundsSom)} сом · списано ${fmt(f.clawbackPoints)} баллов${f.clawbackShortfallPoints ? `, не списано ${fmt(f.clawbackShortfallPoints)}` : ''}`}
			/>
			<Kpi label='Выведено на карты' value={`${fmt(f.withdrawSucceededSom)} сом`} hint={`${fmt(f.withdrawSucceededCount)} выводов`} />
			<Kpi label='В обработке' value={`${fmt(f.withdrawInProgressSom)} сом`} hint={`${fmt(f.withdrawInProgressCount)} выводов`} />
			<Kpi label='Отклонено / ошибки' value={`${fmt(f.withdrawRejectedCount)} / ${fmt(f.withdrawFailedCount)}`} />
		</Box>

		<Paper sx={{ p: 2 }}>
			<Typography sx={{ fontWeight: 700, mb: 1 }}>Все начисления и списания баллов за период</Typography>
			<TableContainer>
				<Table size='small'>
					<TableHead>
						<TableRow>
							<TableCell>Операция</TableCell>
							<TableCell>Кошелёк</TableCell>
							<TableCell align='right'>Операций</TableCell>
							<TableCell align='right'>Баллов</TableCell>
							<TableCell align='right'>Сом</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{f.ledger.map((r) => (
							<TableRow key={r.type + r.wallet}>
								<TableCell>{LEDGER_TITLE[r.type] || r.type}</TableCell>
								<TableCell>
									<Chip size='small' label={r.wallet === 'GIFT' ? 'Подарочные' : 'Выводимые'} color={r.wallet === 'GIFT' ? 'default' : 'primary'} />
								</TableCell>
								<TableCell align='right'>{fmt(r.count)}</TableCell>
								<TableCell align='right' sx={{ color: r.points < 0 ? 'error.main' : 'success.main', fontWeight: 600 }}>
									{r.points > 0 ? '+' : ''}
									{fmt(r.points)}
								</TableCell>
								<TableCell align='right'>{fmt(r.som)}</TableCell>
							</TableRow>
						))}
						{!f.ledger.length && <EmptyRow cols={5} />}
					</TableBody>
				</Table>
			</TableContainer>
		</Paper>
	</>
)

// ---------- Выводы: ручная проверка ----------
const WD_STATUS: Record<WithdrawalStatus, { label: string; color: 'success' | 'warning' | 'default' | 'error' | 'info' }> = {
	REVIEW: { label: 'На проверке', color: 'warning' },
	PENDING: { label: 'Отправлен', color: 'info' },
	PROCESSING: { label: 'В банке', color: 'info' },
	SUCCEEDED: { label: 'Выплачен', color: 'success' },
	FAILED: { label: 'Ошибка банка', color: 'error' },
	REJECTED: { label: 'Отклонён', color: 'default' },
	CANCELED: { label: 'Отменён', color: 'default' },
}

const WithdrawalsTab: React.FC = () => {
	const [status, setStatus] = useState<WithdrawalStatus | 'ALL'>('REVIEW')
	const [page, setPage] = useState(0)
	const { data, isFetching } = useGetBonusWithdrawalsQuery({ status, page, size: PAGE_SIZE })
	const [approve, { isLoading: approving }] = useApproveWithdrawalMutation()
	const [reject, { isLoading: rejecting }] = useRejectWithdrawalMutation()
	const [block] = useSetReferralBlockedMutation()
	const busy = approving || rejecting

	const doApprove = async (id: number, som: number) => {
		if (!window.confirm(`Отправить ${fmt(som)} сом в банк?`)) return
		try {
			const r = await approve(id).unwrap()
			if (r.status === 'FAILED') toastUtils.error('Банк отклонил вывод, баллы возвращены пользователю')
			else toastUtils.success('Вывод отправлен в банк')
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	const doReject = async (id: number) => {
		const reason = window.prompt('Причина отказа (пользователь увидит её в сообщении):')
		if (reason === null) return
		try {
			await reject({ id, reason: reason.trim() }).unwrap()
			toastUtils.success('Вывод отклонён, баллы возвращены')
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	const toggleBlock = async (telegramId: number, blocked: boolean) => {
		const reason = blocked ? window.prompt('Причина запрета реферальных начислений:') : ''
		if (blocked && !reason?.trim()) return
		try {
			await block({ telegramId, blocked, reason: reason?.trim() }).unwrap()
			toastUtils.success(blocked ? 'Реферальные начисления запрещены' : 'Реферальные начисления разрешены')
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
				<TextField
					select
					size='small'
					label='Статус'
					value={status}
					sx={{ minWidth: 200 }}
					onChange={(e) => {
						setPage(0)
						setStatus(e.target.value as WithdrawalStatus | 'ALL')
					}}
				>
					<MenuItem value='ALL'>Все</MenuItem>
					{Object.entries(WD_STATUS).map(([k, v]) => (
						<MenuItem key={k} value={k}>
							{v.label}
						</MenuItem>
					))}
				</TextField>
				{isFetching && <CircularProgress size={20} />}
				<Typography variant='body2' color='text.secondary'>
					На проверку попадают: от 500 сом, аккаунт моложе 7 дней, больше 2 выводов в сутки, номер получателя у другого
					аккаунта, всплеск оплат приглашёнными, запрет рефералки
				</Typography>
			</Box>
			<Paper>
				<TableContainer>
					<Table size='small'>
						<TableHead>
							<TableRow>
								<TableCell>Дата</TableCell>
								<TableCell>Пользователь</TableCell>
								<TableCell align='right'>Сумма</TableCell>
								<TableCell>Куда</TableCell>
								<TableCell>Статус</TableCell>
								<TableCell>Почему на проверке</TableCell>
								<TableCell align='right'>Баланс: выводимые / подарочные</TableCell>
								<TableCell />
							</TableRow>
						</TableHead>
						<TableBody>
							{data?.content.map((r) => (
								<TableRow key={r.id}>
									<TableCell>{dt(r.createdAt)}</TableCell>
									<TableCell>
										{r.firstName || '—'} {r.username ? `@${r.username}` : ''}
										<Typography variant='caption' display='block' color='text.secondary'>
											{r.telegramId}
											{r.referralBlocked ? ' · рефералка запрещена' : ''}
										</Typography>
									</TableCell>
									<TableCell align='right' sx={{ fontWeight: 700 }}>
										{fmt(r.amountSom)} сом
										<Typography variant='caption' display='block' color='text.secondary'>
											{r.points ? `${fmt(r.points)} баллов` : ''}
										</Typography>
									</TableCell>
									<TableCell>
										{r.serviceName}
										<Typography variant='caption' display='block' color='text.secondary'>
											{r.recipientPhone} {r.recipientName ? `· ${r.recipientName}` : ''}
										</Typography>
									</TableCell>
									<TableCell>
										<Chip size='small' label={WD_STATUS[r.status]?.label || r.status} color={WD_STATUS[r.status]?.color || 'default'} />
										{r.reviewedBy && (
											<Typography variant='caption' display='block' color='text.secondary'>
												{r.reviewedBy} · {dt(r.reviewedAt)}
											</Typography>
										)}
									</TableCell>
									<TableCell sx={{ maxWidth: 280 }}>
										<Typography variant='caption'>{r.reviewReasons || '—'}</Typography>
										{r.errorMessage && (
											<Typography variant='caption' display='block' color='error.main'>
												{r.errorMessage}
											</Typography>
										)}
									</TableCell>
									<TableCell align='right'>
										{fmt(r.cashBalance)} / {fmt(r.giftBalance)}
									</TableCell>
									<TableCell sx={{ whiteSpace: 'nowrap' }}>
										{r.status === 'REVIEW' && (
											<>
												<Button size='small' color='success' disabled={busy} onClick={() => doApprove(r.id, r.amountSom)}>
													Одобрить
												</Button>
												<Button size='small' color='error' disabled={busy} onClick={() => doReject(r.id)}>
													Отклонить
												</Button>
											</>
										)}
										<Button size='small' onClick={() => toggleBlock(r.telegramId, !r.referralBlocked)}>
											{r.referralBlocked ? 'Разрешить рефералку' : 'Запретить рефералку'}
										</Button>
									</TableCell>
								</TableRow>
							))}
							{data && !data.content.length && <EmptyRow cols={8} />}
						</TableBody>
					</Table>
				</TableContainer>
			</Paper>
			<Pager total={data?.totalPages} page={page} onChange={setPage} />
		</Box>
	)
}
