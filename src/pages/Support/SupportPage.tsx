// Техподдержка: обращения (фильтры, поиск, SLA), карточка с перепиской, ответ, внутренние комментарии,
// статус, назначение оператора; операторы и журнал — для администратора.
import React, { useState } from 'react'
import {
	Box,
	Button,
	Chip,
	CircularProgress,
	Drawer,
	MenuItem,
	Pagination,
	Paper,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	TextField,
	Typography,
} from '@mui/material'
import {
	SupportCategory,
	SupportStatus,
	useAssignSupportMutation,
	useGetSupportOperatorsQuery,
	useGetSupportStatsQuery,
	useGetSupportTicketQuery,
	useGetSupportTicketsQuery,
	useNoteSupportMutation,
	useReplySupportMutation,
	useStatusSupportMutation,
} from '#entities/support/api/api'
import { useGetMeQuery } from '#entities/ops/api/api'
import { toastUtils } from '#shared/lib/toster'
import { getErrorMessage } from '#shared/lib/error.helper'

const STATUS: Record<SupportStatus, { label: string; color: 'warning' | 'info' | 'secondary' | 'success' | 'error' }> = {
	NEW: { label: '🟡 Новое', color: 'warning' },
	IN_PROGRESS: { label: '🔵 В обработке', color: 'info' },
	WAITING_USER: { label: '🟠 Ждёт пользователя', color: 'secondary' },
	RESOLVED: { label: '🟢 Решено', color: 'success' },
	REJECTED: { label: '🔴 Отклонено', color: 'error' },
}

const CATEGORIES: Record<SupportCategory, string> = {
	REGISTRATION: 'Регистрация и вход',
	VACANCY: 'Размещение вакансии',
	JOB_SEARCH: 'Поиск работы',
	PAYMENT: 'Оплата тарифа',
	BONUS: 'Бонусные баллы',
	WITHDRAWAL: 'Вывод средств',
	ACCOUNT: 'Аккаунт / профиль',
	OTHER: 'Другое',
}

const ACTION: Record<string, string> = {
	REPLY: 'Ответ',
	NOTE: 'Комментарий',
	STATUS: 'Статус',
	ASSIGN: 'Назначение',
	CREATE_OPERATOR: 'Создан оператор',
	ENABLE_OPERATOR: 'Оператор включён',
	DISABLE_OPERATOR: 'Оператор отключён',
	VIEW: 'Просмотр',
}

const dt = (s?: string | null) => (s ? new Date(s).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) : '—')


export const SupportPage: React.FC = () => (
	<Box sx={{ p: { xs: 1, md: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
		<Typography variant='h5' sx={{ fontWeight: 800 }}>
			Техническая поддержка
		</Typography>
		<TicketsTab />
	</Box>
)

// ---------- Обращения ----------
const Kpi: React.FC<{ label: string; value: React.ReactNode; warn?: boolean }> = ({ label, value, warn }) => (
	<Paper sx={{ p: 1.5, minWidth: 130, flex: '1 1 130px' }}>
		<Typography variant='caption' color='text.secondary'>
			{label}
		</Typography>
		<Typography variant='h6' sx={{ fontWeight: 800, color: warn ? 'error.main' : undefined }}>
			{value}
		</Typography>
	</Paper>
)

const TicketsTab: React.FC = () => {
	const [f, setF] = useState<{ status: SupportStatus | ''; category: SupportCategory | ''; assignedId: number | ''; unassigned: boolean; q: string }>({
		status: '',
		category: '',
		assignedId: '',
		unassigned: false,
		q: '',
	})
	const [page, setPage] = useState(0)
	const [openId, setOpenId] = useState<number | null>(null)
	const { data: stats } = useGetSupportStatsQuery(undefined, { pollingInterval: 30000 })
	const { data: ops = [] } = useGetSupportOperatorsQuery()
	const { data, isFetching } = useGetSupportTicketsQuery({ ...f, page, size: 20 }, { pollingInterval: 30000 })
	const set = (k: keyof typeof f, v: any) => {
		setPage(0)
		setF((p) => ({ ...p, [k]: v }))
	}

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
			{stats && (
				<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
					<Kpi label='Новые' value={stats.newCount} />
					<Kpi label='В обработке' value={stats.inProgress} />
					<Kpi label='Ждут пользователя' value={stats.waitingUser} />
					<Kpi label='Без ответа > 30 мин' value={stats.firstResponseOverdue} warn={stats.firstResponseOverdue > 0} />
					<Kpi label='Открыты > 24 ч' value={stats.resolveOverdue} warn={stats.resolveOverdue > 0} />
					<Kpi label='Первый ответ, мин (30 дн)' value={stats.avgFirstResponseMinutes ?? '—'} />
					<Kpi label='Оценка (30 дн)' value={stats.avgRating ? `${stats.avgRating} ★` : '—'} />
				</Box>
			)}

			<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
				<TextField size='small' label='Поиск: №, имя, телефон, @ник, Telegram ID' sx={{ minWidth: 280 }} value={f.q}
					onChange={(e) => set('q', e.target.value)} />
				<TextField select size='small' label='Статус' sx={{ minWidth: 170 }} value={f.status} onChange={(e) => set('status', e.target.value)}>
					<MenuItem value=''>Все</MenuItem>
					{Object.entries(STATUS).map(([k, v]) => (
						<MenuItem key={k} value={k}>{v.label}</MenuItem>
					))}
				</TextField>
				<TextField select size='small' label='Категория' sx={{ minWidth: 190 }} value={f.category} onChange={(e) => set('category', e.target.value)}>
					<MenuItem value=''>Все</MenuItem>
					{Object.entries(CATEGORIES).map(([k, v]) => (
						<MenuItem key={k} value={k}>{v}</MenuItem>
					))}
				</TextField>
				<TextField select size='small' label='Оператор' sx={{ minWidth: 180 }}
					value={f.unassigned ? 'none' : f.assignedId}
					onChange={(e) => {
						const v = e.target.value as any
						setPage(0)
						setF((p) => ({ ...p, unassigned: v === 'none', assignedId: v === 'none' || v === '' ? '' : Number(v) }))
					}}>
					<MenuItem value=''>Все</MenuItem>
					<MenuItem value='none'>Не назначен</MenuItem>
					{ops.map((o) => (
						<MenuItem key={o.id} value={o.id}>{o.name}</MenuItem>
					))}
				</TextField>
				{isFetching && <CircularProgress size={20} />}
			</Box>

			<Paper>
				<TableContainer>
					<Table size='small'>
						<TableHead>
							<TableRow>
								<TableCell>№</TableCell>
								<TableCell>Обновлено</TableCell>
								<TableCell>Пользователь</TableCell>
								<TableCell>Категория</TableCell>
								<TableCell>Статус</TableCell>
								<TableCell>Оператор</TableCell>
								<TableCell>Суть</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{data?.content.map((r) => (
								<TableRow key={r.id} hover sx={{ cursor: 'pointer', bgcolor: r.unread ? 'action.hover' : undefined }} onClick={() => setOpenId(r.id)}>
									<TableCell sx={{ fontWeight: r.unread ? 800 : 400 }}>
										{r.id}
										{r.firstResponseOverdue && <Chip size='small' color='error' label='SLA' sx={{ ml: 0.5 }} />}
									</TableCell>
									<TableCell>{dt(r.updatedAt)}</TableCell>
									<TableCell>
										{r.userName || '—'} {r.userUsername ? `@${r.userUsername}` : ''}
										<Typography variant='caption' display='block' color='text.secondary'>
											{r.userPhone || ''} · {r.telegramId}
										</Typography>
									</TableCell>
									<TableCell>{r.categoryTitle}</TableCell>
									<TableCell>
										<Chip size='small' label={STATUS[r.status].label} color={STATUS[r.status].color} />
										{r.rating ? <Typography variant='caption' display='block'>{'★'.repeat(r.rating)}</Typography> : null}
									</TableCell>
									<TableCell>{r.assignedName || '—'}</TableCell>
									<TableCell sx={{ maxWidth: 320 }}>
										<Typography variant='body2' noWrap>{r.preview}</Typography>
									</TableCell>
								</TableRow>
							))}
							{data && !data.content.length && (
								<TableRow>
									<TableCell colSpan={7} align='center' sx={{ py: 4, color: 'text.secondary' }}>Обращений нет</TableCell>
								</TableRow>
							)}
						</TableBody>
					</Table>
				</TableContainer>
			</Paper>
			{!!data?.totalPages && data.totalPages > 1 && (
				<Pagination count={data.totalPages} page={page + 1} onChange={(_, p) => setPage(p - 1)} />
			)}
			<TicketDrawer id={openId} onClose={() => setOpenId(null)} />
		</Box>
	)
}

// ---------- Карточка обращения ----------
const TicketDrawer: React.FC<{ id: number | null; onClose: () => void }> = ({ id, onClose }) => {
	const { data, isFetching } = useGetSupportTicketQuery(id as number, { skip: id == null, pollingInterval: 20000 })
	const { data: ops = [] } = useGetSupportOperatorsQuery()
	const { data: me } = useGetMeQuery()
	const canAssign = !!me?.permissions.includes('support.assign')
	const [reply, { isLoading: replying }] = useReplySupportMutation()
	const [note, { isLoading: noting }] = useNoteSupportMutation()
	const [setStatus] = useStatusSupportMutation()
	const [assign] = useAssignSupportMutation()
	const [text, setText] = useState('')
	const [nextStatus, setNextStatus] = useState<SupportStatus>('WAITING_USER')
	const [internal, setInternal] = useState('')

	const run = async (fn: () => Promise<unknown>, ok: string) => {
		try {
			await fn()
			toastUtils.success(ok)
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	const t = data?.ticket
	return (
		<Drawer anchor='right' open={id != null} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', md: 720 } } }}>
			{!data || !t ? (
				<Box sx={{ p: 4, textAlign: 'center' }}>{isFetching ? <CircularProgress /> : null}</Box>
			) : (
				<Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
					<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: 2 }}>
						<Box>
							<Typography variant='h6' sx={{ fontWeight: 800 }}>
								Обращение №{t.id} · {t.categoryTitle}
							</Typography>
							<Typography variant='body2' color='text.secondary'>
								{t.userName || 'Без имени'} {t.userUsername ? `@${t.userUsername}` : ''} · {t.userPhone || 'телефон не указан'} · TG {t.telegramId}
							</Typography>
							<Typography variant='caption' color='text.secondary'>
								Создано {dt(t.createdAt)} · первый ответ {dt(t.firstResponseAt)}
								{data.reopenCount ? ` · открывали повторно: ${data.reopenCount}` : ''}
								{t.rating ? ` · оценка ${'★'.repeat(t.rating)}${data.ratingComment ? ` «${data.ratingComment}»` : ''}` : ''}
							</Typography>
						</Box>
						<Button onClick={onClose}>Закрыть</Button>
					</Box>

					<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
						<TextField select size='small' label='Статус' sx={{ minWidth: 200 }} value={t.status}
							onChange={(e) => {
								const s = e.target.value as SupportStatus
								const comment = s === 'REJECTED' ? window.prompt('Причина отклонения (увидит пользователь):') : undefined
								if (s === 'REJECTED' && !comment?.trim()) return
								run(() => setStatus({ id: t.id, status: s, comment: comment || undefined }).unwrap(), 'Статус изменён')
							}}>
							{Object.entries(STATUS).map(([k, v]) => (
								<MenuItem key={k} value={k}>{v.label}</MenuItem>
							))}
						</TextField>
						{!canAssign && t.assignedId !== me?.id && (
							<Button size='small' variant='outlined' onClick={() => me && run(() => assign({ id: t.id, adminId: me.id }).unwrap(), 'Обращение ваше')}>
								Взять себе
							</Button>
						)}
						<TextField select size='small' label='Ответственный' sx={{ minWidth: 200 }} value={t.assignedId ?? ''} disabled={!canAssign}
							onChange={(e) => {
								const v = e.target.value as any
								run(() => assign({ id: t.id, adminId: v === '' ? null : Number(v) }).unwrap(), 'Назначено')
							}}>
							<MenuItem value=''>Не назначен</MenuItem>
							{ops.map((o) => (
								<MenuItem key={o.id} value={o.id}>{o.name}</MenuItem>
							))}
						</TextField>
					</Box>

					<Paper variant='outlined' sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.2, maxHeight: '45vh', overflow: 'auto' }}>
						{data.messages.map((m) => (
							<Box key={m.id} sx={{
								alignSelf: m.author === 'USER' ? 'flex-start' : m.author === 'SYSTEM' ? 'center' : 'flex-end',
								maxWidth: '85%',
								p: m.author === 'SYSTEM' ? 0 : 1.2,
								borderRadius: 2,
								bgcolor: m.internal ? 'warning.light' : m.author === 'USER' ? 'grey.100' : m.author === 'OPERATOR' ? 'action.selected' : undefined,
								border: m.author === 'OPERATOR' && !m.internal ? '1px solid' : undefined,
								borderColor: 'primary.light',
							}}>
								<Typography variant='caption' color='text.secondary'>
									{m.internal ? '🔒 Внутренний комментарий · ' : ''}
									{m.authorName} · {dt(m.createdAt)}
								</Typography>
								{m.text && <Typography variant='body2' sx={{ whiteSpace: 'pre-wrap' }}>{m.text}</Typography>}
								{m.attachments.map((a) =>
									a.url ? (
										a.kind === 'IMAGE' ? (
											<a key={a.id} href={a.url} target='_blank' rel='noreferrer'>
												<img src={a.url} style={{ maxWidth: 260, borderRadius: 8, marginTop: 6, display: 'block' }} />
											</a>
										) : (
											<video key={a.id} src={a.url} controls style={{ maxWidth: 320, marginTop: 6, display: 'block' }} />
										)
									) : null,
								)}
							</Box>
						))}
					</Paper>

					<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
						<TextField multiline minRows={3} label='Ответ пользователю' value={text} onChange={(e) => setText(e.target.value)} />
						<Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
							<TextField select size='small' label='После ответа' sx={{ minWidth: 220 }} value={nextStatus}
								onChange={(e) => setNextStatus(e.target.value as SupportStatus)}>
								<MenuItem value='WAITING_USER'>🟠 Ждать ответа пользователя</MenuItem>
								<MenuItem value='IN_PROGRESS'>🔵 Оставить в обработке</MenuItem>
								<MenuItem value='RESOLVED'>🟢 Решено</MenuItem>
							</TextField>
							<Button variant='contained' disabled={replying || !text.trim()}
								onClick={() => run(async () => {
									await reply({ id: t.id, text: text.trim(), status: nextStatus }).unwrap()
									setText('')
								}, 'Ответ отправлен')}>
								Отправить ответ
							</Button>
						</Box>
					</Box>

					<Box sx={{ display: 'flex', gap: 1, alignItems: 'start' }}>
						<TextField size='small' fullWidth multiline label='🔒 Внутренний комментарий (пользователь не видит)' value={internal}
							onChange={(e) => setInternal(e.target.value)} />
						<Button disabled={noting || !internal.trim()}
							onClick={() => run(async () => {
								await note({ id: t.id, text: internal.trim() }).unwrap()
								setInternal('')
							}, 'Комментарий сохранён')}>
							Сохранить
						</Button>
					</Box>

					{!!data.audit.length && (
						<Box>
							<Typography variant='subtitle2' sx={{ mb: 0.5 }}>История действий</Typography>
							{data.audit.map((a) => (
								<Typography key={a.id} variant='caption' display='block' color='text.secondary'>
									{dt(a.createdAt)} · {a.adminEmail} · {ACTION[a.action] || a.action}{a.details ? `: ${a.details}` : ''}
								</Typography>
							))}
						</Box>
					)}
				</Box>
			)}
		</Drawer>
	)
}
