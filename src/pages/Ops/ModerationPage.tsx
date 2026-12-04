// Модерация (ТЗ, п. 11): жалобы пользователей, подозрительные и дублирующиеся объявления, проверка публикаций.
// Оператор: «Нарушений нет», «На исправление», «Необоснованно», «Передать старшему».
// Старший и админ: ещё «Отклонить», «Заблокировать» (на срок, можно вместе с автором), снятие блокировки, одобрение публикаций.
import React, { useEffect, useState } from 'react'
import {
	Badge,
	Box,
	Button,
	Checkbox,
	Chip,
	CircularProgress,
	Drawer,
	FormControlLabel,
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
import {
	CaseRow,
	DECISION_TITLE,
	Decision,
	TARGET_TITLE,
	TargetType,
	useDecideCaseMutation,
	useEscalateCaseMutation,
	useGetCaseQuery,
	useGetCasesQuery,
	useGetMeQuery,
	useGetModerationCountsQuery,
	useGetReviewQueueQuery,
	useReviewDecisionMutation,
	useRunScanMutation,
	useUnblockCaseMutation,
} from '#entities/ops/api/api'
import { toastUtils } from '#shared/lib/toster'
import { getErrorMessage } from '#shared/lib/error.helper'
import { dt, History, personLabel } from './shared'

type TabKey = 'COMPLAINT' | 'SUSPICIOUS' | 'DUPLICATE' | 'escalated' | 'review' | 'closed'

const STATUS_TITLE: Record<string, string> = { OPEN: 'Открыт', ESCALATED: 'У старшего', RESOLVED: 'Решён', DISMISSED: 'Закрыт' }

/** Статусы объектов разных разделов — одним словом */
const TARGET_STATUS: Record<string, string> = {
	DRAFT: 'Черновик', NEW: 'Новое', PENDING_REVIEW: 'На проверке', PUBLISHED: 'Опубликовано', ACTIVE: 'Активно',
	HAS_RESPONSES: 'Есть отклики', PAUSED: 'Скрыто', EXPIRED: 'Срок истёк', ARCHIVED: 'Архив', REJECTED: 'На исправлении',
	BLOCKED: 'Заблокировано', BANNED: 'Заблокирован', EXECUTOR_CHOSEN: 'Исполнитель выбран', IN_PROGRESS: 'В процессе',
	DONE: 'Выполнено', CANCELLED: 'Отменено', DELETED: 'Удалено',
}

const BLOCK_DAYS: { v: number | ''; label: string }[] = [
	{ v: 1, label: '1 день' },
	{ v: 3, label: '3 дня' },
	{ v: 7, label: '7 дней' },
	{ v: 30, label: '30 дней' },
	{ v: '', label: 'Бессрочно' },
]

export const ModerationPage: React.FC = () => {
	const [tab, setTab] = useState<TabKey>('COMPLAINT')
	const [targetType, setTargetType] = useState('')
	const [q, setQ] = useState('')
	const [page, setPage] = useState(0)
	const [openId, setOpenId] = useState<number | null>(null)
	const { data: me } = useGetMeQuery()
	const senior = !!me?.permissions.includes('audit.all')
	const { data: counts } = useGetModerationCountsQuery(undefined, { pollingInterval: 60000 })
	const [scan, { isLoading: scanning }] = useRunScanMutation()

	const caseArgs =
		tab === 'escalated' ? { tab: 'escalated' } : tab === 'closed' ? { tab: 'closed' } : { kind: tab, tab: 'open' }
	const { data, isFetching } = useGetCasesQuery({ ...caseArgs, targetType, q, page, size: 20 }, { skip: tab === 'review' })

	const tabLabel = (label: string, n?: number) => (
		<Badge color='error' badgeContent={n || 0} max={99} sx={{ '& .MuiBadge-badge': { right: -12 } }}>{label}</Badge>
	)

	return (
		<Box sx={{ p: { xs: 1, md: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
				<Typography variant='h5' sx={{ fontWeight: 800, flex: 1 }}>Модерация</Typography>
				{senior && (
					<Button variant='outlined' disabled={scanning} onClick={async () => {
						try {
							const n = await scan().unwrap()
							toastUtils.success(n ? `Найдено новых случаев: ${n}` : 'Новых подозрительных объявлений нет')
						} catch (e) {
							toastUtils.error(getErrorMessage(e))
						}
					}}>
						Проверить объявления сейчас
					</Button>
				)}
			</Box>
			<Tabs value={tab} onChange={(_, v) => (setTab(v), setPage(0))} variant='scrollable'>
				<Tab value='COMPLAINT' label={tabLabel('Жалобы', counts?.complaints)} />
				<Tab value='SUSPICIOUS' label={tabLabel('Подозрительные', counts?.suspicious)} />
				<Tab value='DUPLICATE' label={tabLabel('Дубли', counts?.duplicates)} />
				<Tab value='escalated' label={tabLabel('У старшего', counts?.escalated)} />
				<Tab value='review' label={tabLabel('Проверка публикаций', counts?.pendingReview)} />
				<Tab value='closed' label='Решённые' />
			</Tabs>

			{tab === 'review' ? (
				<ReviewQueue senior={senior} />
			) : (
				<>
					<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
						<TextField size='small' label='№ случая / объекта или текст' sx={{ minWidth: 260 }} value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} />
						<TextField select size='small' label='Что' sx={{ minWidth: 170 }} value={targetType} onChange={(e) => (setTargetType(e.target.value), setPage(0))}>
							<MenuItem value=''>Всё</MenuItem>
							{Object.entries(TARGET_TITLE).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
						</TextField>
						{isFetching && <CircularProgress size={20} />}
					</Box>
					<Paper>
						<TableContainer>
							<Table size='small'>
								<TableHead>
									<TableRow>
										<TableCell>№</TableCell>
										<TableCell>Объект</TableCell>
										<TableCell>Причина</TableCell>
										<TableCell align='right'>Жалоб</TableCell>
										<TableCell>Статус</TableCell>
										<TableCell>Когда</TableCell>
									</TableRow>
								</TableHead>
								<TableBody>
									{data?.content.map((c) => <CaseLine key={c.id} c={c} onOpen={() => setOpenId(c.id)} />)}
									{data && !data.content.length && (
										<TableRow><TableCell colSpan={6} align='center' sx={{ py: 4, color: 'text.secondary' }}>Пусто — всё проверено</TableCell></TableRow>
									)}
								</TableBody>
							</Table>
						</TableContainer>
					</Paper>
					{!!data?.totalPages && data.totalPages > 1 && <Pagination count={data.totalPages} page={page + 1} onChange={(_, p) => setPage(p - 1)} />}
				</>
			)}
			<CaseDrawer id={openId} senior={senior} onClose={() => setOpenId(null)} onOpen={setOpenId} />
		</Box>
	)
}

const CaseLine: React.FC<{ c: CaseRow; onOpen: () => void }> = ({ c, onOpen }) => (
	<TableRow hover sx={{ cursor: 'pointer', bgcolor: c.priority === 'HIGH' && c.status !== 'RESOLVED' && c.status !== 'DISMISSED' ? 'rgba(244,67,54,0.06)' : undefined }} onClick={onOpen}>
		<TableCell>{c.id}</TableCell>
		<TableCell sx={{ maxWidth: 300 }}>
			<Chip size='small' label={`${TARGET_TITLE[c.targetType]} №${c.targetId}`} sx={{ mr: 1 }} />
			{c.targetTitle}
			<Typography variant='caption' display='block' color='text.secondary'>
				{c.ownerName || ''} · {TARGET_STATUS[c.targetStatus] || c.targetStatus}{c.targetVisible ? ' · в ленте' : ''}
			</Typography>
		</TableCell>
		<TableCell sx={{ maxWidth: 320 }}>
			{c.priority === 'HIGH' && <Chip size='small' color='error' label='важно' sx={{ mr: 1 }} />}
			{c.reasonTitle}
			{c.details && <Typography variant='caption' display='block' color='text.secondary' noWrap>{c.details}</Typography>}
		</TableCell>
		<TableCell align='right'>{c.complaintsCount || '—'}</TableCell>
		<TableCell>
			{c.decision ? `${DECISION_TITLE[c.decision]}${c.resolvedByName ? ` · ${c.resolvedByName}` : ''}` : STATUS_TITLE[c.status]}
		</TableCell>
		<TableCell>{dt(c.createdAt)}</TableCell>
	</TableRow>
)

const CaseDrawer: React.FC<{ id: number | null; senior: boolean; onClose: () => void; onOpen: (id: number) => void }> = ({ id, senior, onClose, onOpen }) => {
	const { data: v } = useGetCaseQuery(id as number, { skip: id == null })
	const [decide, { isLoading: deciding }] = useDecideCaseMutation()
	const [escalate] = useEscalateCaseMutation()
	const [unblock] = useUnblockCaseMutation()
	const [comment, setComment] = useState('')
	const [days, setDays] = useState<number | ''>(7)
	const [banAuthor, setBanAuthor] = useState(false)

	useEffect(() => {
		setComment('')
		setDays(7)
		setBanAuthor(false)
	}, [id])

	const open = v && (v.row.status === 'OPEN' || v.row.status === 'ESCALATED')
	const canDecide = open && (v!.row.status === 'OPEN' || senior)

	const run = async (decision: Decision) => {
		try {
			await decide({ id: id as number, decision, comment: comment || undefined, blockDays: decision === 'BLOCK' ? (days === '' ? null : days) : undefined, banAuthor: decision === 'BLOCK' ? banAuthor : undefined }).unwrap()
			toastUtils.success('Решение: ' + DECISION_TITLE[decision])
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	return (
		<Drawer anchor='right' open={id != null} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', md: 680 } } }}>
			<Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
					<Typography variant='h6' sx={{ fontWeight: 800, flex: 1 }}>Случай №{id}</Typography>
					{v && <Chip label={v.row.decision ? DECISION_TITLE[v.row.decision] : STATUS_TITLE[v.row.status]} color={open ? 'warning' : 'default'} />}
					<Button onClick={onClose}>Закрыть</Button>
				</Box>
				{!v ? (
					<CircularProgress />
				) : (
					<>
						<Paper variant='outlined' sx={{ p: 1.5 }}>
							<Typography variant='overline'>{TARGET_TITLE[v.target.type]} №{v.target.id} · {TARGET_STATUS[v.target.status] || v.target.status}{v.target.visible ? ' · в ленте' : ''}</Typography>
							<Typography variant='subtitle1' sx={{ fontWeight: 700 }}>{v.target.title}</Typography>
							{v.target.owner && <Typography variant='body2' color='text.secondary'>Автор: {personLabel(v.target.owner)}</Typography>}
							{v.target.phone && <Typography variant='body2' color='text.secondary'>Телефон в объявлении: {v.target.phone}</Typography>}
							{v.target.text && <Typography variant='body2' sx={{ mt: 1, whiteSpace: 'pre-wrap', maxHeight: 220, overflow: 'auto' }}>{v.target.text}</Typography>}
							<Typography variant='caption' color='text.secondary' display='block' sx={{ mt: 1 }}>
								Полностью и с историей — в разделе «{v.target.type === 'VACANCY' ? 'Вакансии' : v.target.type === 'RESUME' ? 'Соискатели' : v.target.type === 'GIG' ? 'Разовые задания' : v.target.type === 'SERVICE' ? 'Услуги' : v.target.type === 'COMPANY' ? 'Работодатели' : 'Пользователи'}», поиск по № {v.target.id}
							</Typography>
						</Paper>

						<Box>
							<Typography variant='subtitle2'>{v.row.reasonTitle}{v.row.priority === 'HIGH' ? ' · важно' : ''}</Typography>
							{v.row.kind !== 'COMPLAINT' && v.row.details && <Typography variant='body2'>{v.row.details}</Typography>}
						</Box>

						{!!v.complaints.length && (
							<Box>
								<Typography variant='subtitle2' sx={{ mb: 0.5 }}>Жалобы ({v.complaints.length})</Typography>
								{v.complaints.map((c) => (
									<Paper key={c.id} variant='outlined' sx={{ p: 1, mb: 0.75 }}>
										<Typography variant='body2'><b>{c.reasonTitle}</b>{c.text ? ` — ${c.text}` : ''}</Typography>
										<Typography variant='caption' color='text.secondary'>{personLabel(c.reporter)} · {dt(c.createdAt)}</Typography>
									</Paper>
								))}
							</Box>
						)}

						{v.escalatedAt && (
							<Typography variant='body2' sx={{ bgcolor: 'rgba(255,193,7,0.12)', p: 1, borderRadius: 1 }}>
								Передан старшему: {v.escalatedByName || '—'} · {dt(v.escalatedAt)}{v.escalateComment ? ` — ${v.escalateComment}` : ''}
							</Typography>
						)}
						{v.decisionComment && (
							<Typography variant='body2'>
								Решение: <b>{v.row.decision && DECISION_TITLE[v.row.decision]}</b> — {v.decisionComment}
								{v.blockUntil ? ` · до ${dt(v.blockUntil)}` : v.row.decision === 'BLOCK' ? ' · бессрочно' : ''}
								{v.authorBanned ? ' · автор заблокирован' : ''}
							</Typography>
						)}

						{canDecide && (
							<Paper variant='outlined' sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
								<TextField size='small' multiline minRows={2} label='Причина / комментарий (увидит автор при исправлении, отклонении, блокировке)'
									value={comment} onChange={(e) => setComment(e.target.value)} />
								<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
									<Button variant='outlined' color='success' disabled={deciding} onClick={() => run('APPROVE')}>Нарушений нет</Button>
									<Button variant='outlined' color='warning' disabled={deciding} onClick={() => run('FIX')}>На исправление</Button>
									<Button color='inherit' disabled={deciding} onClick={() => run('DISMISS')}>Необоснованно</Button>
									{v.row.status === 'OPEN' && (
										<Button color='inherit' disabled={deciding} onClick={async () => {
											try {
												await escalate({ id: id as number, comment: comment || undefined }).unwrap()
												toastUtils.success('Передано старшему оператору')
											} catch (e) {
												toastUtils.error(getErrorMessage(e))
											}
										}}>Передать старшему</Button>
									)}
								</Box>
								{senior && (
									<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', borderTop: '1px solid', borderColor: 'divider', pt: 1.25 }}>
										{v.target.type !== 'USER' && <Button variant='outlined' color='error' disabled={deciding} onClick={() => run('REJECT')}>Отклонить (в архив)</Button>}
										<TextField select size='small' label='Срок' sx={{ width: 140 }} value={days} onChange={(e) => setDays(e.target.value === '' ? '' : Number(e.target.value))}>
											{BLOCK_DAYS.map((b) => <MenuItem key={String(b.v)} value={b.v}>{b.label}</MenuItem>)}
										</TextField>
										{v.target.type !== 'USER' && (
											<FormControlLabel control={<Checkbox checked={banAuthor} onChange={(e) => setBanAuthor(e.target.checked)} />} label='и автора' />
										)}
										<Button variant='contained' color='error' disabled={deciding} onClick={() => run('BLOCK')}>Заблокировать</Button>
									</Box>
								)}
								{!senior && <Typography variant='caption' color='text.secondary'>Отклонить или заблокировать может старший оператор — передайте ему случай.</Typography>}
							</Paper>
						)}
						{open && !canDecide && <Typography variant='body2' color='text.secondary'>Случай у старшего оператора.</Typography>}
						{!open && v.row.decision === 'BLOCK' && senior && (
							<Button variant='outlined' onClick={async () => {
								try {
									await unblock(id as number).unwrap()
									toastUtils.success('Блокировка снята')
								} catch (e) {
									toastUtils.error(getErrorMessage(e))
								}
							}}>Снять блокировку досрочно</Button>
						)}

						{!!v.related.length && (
							<Box>
								<Typography variant='subtitle2' sx={{ mb: 0.5 }}>Другие случаи по этому объекту</Typography>
								{v.related.map((r) => (
									<Typography key={r.id} variant='body2' sx={{ cursor: 'pointer', textDecoration: 'underline' }} onClick={() => onOpen(r.id)}>
										№{r.id} · {r.reasonTitle} · {r.decision ? DECISION_TITLE[r.decision] : STATUS_TITLE[r.status]} · {dt(r.createdAt)}
									</Typography>
								))}
							</Box>
						)}
						<History items={v.history} />
					</>
				)}
			</Box>
		</Drawer>
	)
}

const ReviewQueue: React.FC<{ senior: boolean }> = ({ senior }) => {
	const { data = [], isFetching } = useGetReviewQueueQuery()
	const [review] = useReviewDecisionMutation()
	const act = async (type: TargetType, id: number, decision: Decision) => {
		let comment: string | undefined
		if (decision !== 'APPROVE') {
			comment = window.prompt(decision === 'FIX' ? 'Что исправить? (увидит автор)' : 'Причина отклонения? (увидит автор)') || undefined
			if (!comment?.trim()) return
		}
		try {
			await review({ type, id, decision, comment }).unwrap()
			toastUtils.success(decision === 'APPROVE' ? 'Опубликовано' : DECISION_TITLE[decision])
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}
	return (
		<>
			{!senior && <Typography variant='body2' color='text.secondary'>Публикации проверяет старший оператор. Здесь видно, что ждёт проверки.</Typography>}
			<Paper>
				<TableContainer>
					<Table size='small'>
						<TableHead>
							<TableRow>
								<TableCell>Что</TableCell>
								<TableCell>Название</TableCell>
								<TableCell>Чьё</TableCell>
								<TableCell>Кто создал</TableCell>
								<TableCell>Создано</TableCell>
								{senior && <TableCell />}
							</TableRow>
						</TableHead>
						<TableBody>
							{data.map((r) => (
								<TableRow key={`${r.type}-${r.id}`}>
									<TableCell><Chip size='small' label={`${TARGET_TITLE[r.type]} №${r.id}`} /></TableCell>
									<TableCell>
										{r.title}
										{r.comment && <Typography variant='caption' display='block' color='text.secondary'>Было: {r.comment}</Typography>}
									</TableCell>
									<TableCell>{r.ownerName || '—'}</TableCell>
									<TableCell>{r.createdByName || 'сам пользователь'}</TableCell>
									<TableCell>{dt(r.createdAt)}</TableCell>
									{senior && (
										<TableCell sx={{ whiteSpace: 'nowrap' }}>
											<Button size='small' color='success' onClick={() => act(r.type, r.id, 'APPROVE')}>Одобрить</Button>
											<Button size='small' color='warning' onClick={() => act(r.type, r.id, 'FIX')}>На исправление</Button>
											<Button size='small' color='error' onClick={() => act(r.type, r.id, 'REJECT')}>Отклонить</Button>
										</TableCell>
									)}
								</TableRow>
							))}
							{!data.length && !isFetching && (
								<TableRow><TableCell colSpan={6} align='center' sx={{ py: 4, color: 'text.secondary' }}>Нет публикаций на проверке</TableCell></TableRow>
							)}
						</TableBody>
					</Table>
				</TableContainer>
			</Paper>
		</>
	)
}
