// Операторы (ТЗ, п. 9–10): сотрудники, роли, блокировка, пароли; статистика и рейтинг работы.
import React, { useState } from 'react'
import {
	Box,
	Button,
	Checkbox,
	Chip,
	Dialog,
	Drawer,
	FormControlLabel,
	DialogActions,
	DialogContent,
	DialogTitle,
	MenuItem,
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
	ROLE_TITLE,
	Staff,
	StaffRole,
	StaffStats,
	useBlockStaffMutation,
	useGetGrantablePermissionsQuery,
	useGetStaffActivityQuery,
	useCreateStaffMutation,
	useGetMeQuery,
	useGetStaffQuery,
	useGetStaffStatsQuery,
	useResetStaffPasswordMutation,
	useUnblockStaffMutation,
	useUpdateStaffMutation,
} from '#entities/ops/api/api'
import { toastUtils } from '#shared/lib/toster'
import { getErrorMessage } from '#shared/lib/error.helper'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ACTION_TITLE } from './AuditPage'

const dt = (s?: string | null) => (s ? new Date(s).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) : '—')
const startOfDay = (s: string) => (s ? `${s}T00:00:00` : undefined)
const endOfDay = (s: string) => (s ? `${s}T23:59:59` : undefined)

const RIGHTS: Record<StaffRole, string> = {
	OPERATOR: 'Анкеты, вакансии, задания, услуги, техподдержка. Без финансов и сотрудников.',
	SENIOR_OPERATOR: 'Всё, что оператор, плюс контроль сотрудников, модерация, назначение обращений, весь журнал.',
	ADMIN: 'Полный доступ: финансы, баллы, выводы, выгрузки, сотрудники, настройки.',
}

export const StaffPage: React.FC = () => {
	const { data: me } = useGetMeQuery()
	const [tab, setTab] = useState(0)
	const canView = !!me?.permissions.includes('staff.view')
	return (
		<Box sx={{ p: { xs: 1, md: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Typography variant='h5' sx={{ fontWeight: 800 }}>
				Операторы
			</Typography>
			<Tabs value={tab} onChange={(_, v) => setTab(v)}>
				<Tab label='Статистика работы' />
				{canView && <Tab label='Сотрудники' />}
			</Tabs>
			{tab === 0 && <StatsTab />}
			{tab === 1 && canView && <StaffTab canManage={!!me?.permissions.includes('staff.manage')} myId={me?.id} />}
		</Box>
	)
}

// ---------- Статистика (ТЗ, п. 10) ----------
const qualityColor = (q?: number | null) => (q == null ? 'default' : q >= 85 ? 'success' : q >= 65 ? 'warning' : 'error') as 'default' | 'success' | 'warning' | 'error'

const StatsTab: React.FC = () => {
	const [from, setFrom] = useState('')
	const [to, setTo] = useState('')
	const [openId, setOpenId] = useState<number | null>(null)
	const { data = [] } = useGetStaffStatsQuery({ from: startOfDay(from), to: endOfDay(to) })
	const opened = data.find((s) => s.adminId === openId)
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
				<TextField size='small' type='date' label='С' InputLabelProps={{ shrink: true }} value={from} onChange={(e) => setFrom(e.target.value)} />
				<TextField size='small' type='date' label='По' InputLabelProps={{ shrink: true }} value={to} onChange={(e) => setTo(e.target.value)} />
				<Typography variant='caption' color='text.secondary' sx={{ maxWidth: 640 }}>
					По умолчанию — последние 30 дней. Рейтинг качества 0–100: точность (созданное без возврата на исправление,
					отклонения и блокировки) — 40%, оценки пользователей в поддержке — 30%, ответ вовремя — 20%, без жалоб на созданное — 10%.
					Нажмите на строку — активность по дням и ошибки.
				</Typography>
			</Box>
			<Paper>
				<TableContainer>
					<Table size='small'>
						<TableHead>
							<TableRow>
								<TableCell>Сотрудник</TableCell>
								<TableCell align='center'>Качество</TableCell>
								<TableCell align='right'>Анкеты</TableCell>
								<TableCell align='right'>Вакансии / опубл.</TableCell>
								<TableCell align='right'>Задания</TableCell>
								<TableCell align='right'>Услуги</TableCell>
								<TableCell align='right'>Обращений решено</TableCell>
								<TableCell align='right'>Первый ответ, мин</TableCell>
								<TableCell align='right'>Оценка</TableCell>
								<TableCell align='right'>Модерация</TableCell>
								<TableCell align='right'>Жалобы</TableCell>
								<TableCell align='right'>Ошибки</TableCell>
								<TableCell align='right'>Действий / дней</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{data.map((s) => (
								<TableRow key={s.adminId} hover sx={{ cursor: 'pointer', opacity: s.active ? 1 : 0.55 }} onClick={() => setOpenId(s.adminId)}>
									<TableCell>
										{s.name}
										<Typography variant='caption' display='block' color='text.secondary'>{ROLE_TITLE[s.role]}</Typography>
									</TableCell>
									<TableCell align='center'>
										<Chip size='small' color={qualityColor(s.quality)} label={s.quality ?? '—'} title={s.qualityParts} />
									</TableCell>
									<TableCell align='right'>{s.resumesCreated}</TableCell>
									<TableCell align='right'>{s.vacanciesCreated} / {s.vacanciesPublished}</TableCell>
									<TableCell align='right'>{s.gigsCreated}</TableCell>
									<TableCell align='right'>{s.offersCreated}</TableCell>
									<TableCell align='right'>{s.ticketsResolved}<Typography variant='caption' color='text.secondary'> · ответов {s.ticketsReplied}</Typography></TableCell>
									<TableCell align='right' sx={{ color: s.avgFirstResponseMinutes && s.avgFirstResponseMinutes > 30 ? 'error.main' : undefined }}>
										{s.avgFirstResponseMinutes ?? '—'}
										{s.slaShare != null && <Typography variant='caption' display='block' color='text.secondary'>вовремя {Math.round(s.slaShare * 100)}%</Typography>}
									</TableCell>
									<TableCell align='right'>{s.avgRating ? `${s.avgRating} ★ (${s.ratedTickets})` : '—'}</TableCell>
									<TableCell align='right'>{s.moderationDecisions}</TableCell>
									<TableCell align='right' sx={{ color: s.complaints ? 'warning.main' : undefined }}>{s.complaints}</TableCell>
									<TableCell align='right' sx={{ color: s.errors ? 'error.main' : undefined }}>{s.errors}</TableCell>
									<TableCell align='right' sx={{ fontWeight: 700 }}>{s.totalActions} / {s.activeDays}</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</TableContainer>
			</Paper>
			<ActivityDrawer stats={opened} from={startOfDay(from)} to={endOfDay(to)} onClose={() => setOpenId(null)} />
		</Box>
	)
}

const ActivityDrawer: React.FC<{ stats?: StaffStats; from?: string; to?: string; onClose: () => void }> = ({ stats, from, to, onClose }) => {
	const { data } = useGetStaffActivityQuery({ id: stats?.adminId as number, from, to }, { skip: !stats })
	return (
		<Drawer anchor='right' open={!!stats} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', md: 640 } } }}>
			{stats && (
				<Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
						<Typography variant='h6' sx={{ fontWeight: 800, flex: 1 }}>{stats.name}</Typography>
						<Chip color={qualityColor(stats.quality)} label={`Качество: ${stats.quality ?? '—'}`} />
						<Button onClick={onClose}>Закрыть</Button>
					</Box>
					<Typography variant='body2' color='text.secondary'>{stats.qualityParts}</Typography>
					<Box>
						<Typography variant='subtitle2'>Активность по дням</Typography>
						<Box sx={{ height: 220 }}>
							<ResponsiveContainer>
								<BarChart data={data?.daily || []}>
									<CartesianGrid strokeDasharray='3 3' vertical={false} />
									<XAxis dataKey='day' tickFormatter={(d: string) => d.slice(5)} fontSize={11} />
									<YAxis allowDecimals={false} fontSize={11} width={32} />
									<Tooltip formatter={(v: any) => [v, 'действий']} />
									<Bar dataKey='actions' fill='#1976d2' radius={[4, 4, 0, 0]} />
								</BarChart>
							</ResponsiveContainer>
						</Box>
					</Box>
					<Box>
						<Typography variant='subtitle2' sx={{ mb: 0.5 }}>Ошибки — возвращено на исправление, отклонено, заблокировано ({data?.errors.length ?? 0})</Typography>
						{data?.errors.map((e, i) => (
							<Typography key={i} variant='caption' display='block' sx={{ mb: 0.5 }}>
								{dt(e.at)} · {e.who || 'система'} · {ACTION_TITLE[e.action] || e.action} · {e.summary}
							</Typography>
						))}
						{data && !data.errors.length && <Typography variant='body2' color='text.secondary'>Ошибок нет</Typography>}
					</Box>
				</Box>
			)}
		</Drawer>
	)
}

// ---------- Сотрудники ----------
const StaffTab: React.FC<{ canManage: boolean; myId?: number }> = ({ canManage, myId }) => {
	const { data = [] } = useGetStaffQuery()
	const [update] = useUpdateStaffMutation()
	const [block] = useBlockStaffMutation()
	const [unblock] = useUnblockStaffMutation()
	const [resetPassword] = useResetStaffPasswordMutation()
	const [open, setOpen] = useState(false)
	const [permsFor, setPermsFor] = useState<Staff | null>(null)

	const run = async (fn: () => Promise<unknown>, ok: string) => {
		try {
			await fn()
			toastUtils.success(ok)
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
			{canManage && (
				<Box>
					<Button variant='contained' onClick={() => setOpen(true)}>Добавить сотрудника</Button>
				</Box>
			)}
			<Paper>
				<TableContainer>
					<Table size='small'>
						<TableHead>
							<TableRow>
								<TableCell>Сотрудник</TableCell>
								<TableCell>Роль</TableCell>
								<TableCell>Статус</TableCell>
								<TableCell>Последний вход</TableCell>
								<TableCell />
							</TableRow>
						</TableHead>
						<TableBody>
							{data.map((s: Staff) => (
								<TableRow key={s.id} sx={{ opacity: s.active ? 1 : 0.6 }}>
									<TableCell>
										{s.name}
										<Typography variant='caption' display='block' color='text.secondary'>{s.email}</Typography>
									</TableCell>
									<TableCell>
										{canManage && s.id !== myId ? (
											<TextField select size='small' value={s.role} sx={{ minWidth: 190 }}
												onChange={(e) => run(() => update({ id: s.id, role: e.target.value as StaffRole }).unwrap(), 'Роль изменена')}>
												{Object.entries(ROLE_TITLE).map(([k, v]) => (
													<MenuItem key={k} value={k}>{v}</MenuItem>
												))}
											</TextField>
										) : (
											ROLE_TITLE[s.role]
										)}
									</TableCell>
									<TableCell>
										{s.active ? <Chip size='small' color='success' label='Активен' /> : <Chip size='small' label='Заблокирован' />}
										{s.blockedReason && <Typography variant='caption' display='block' color='text.secondary'>{s.blockedReason}</Typography>}
									</TableCell>
									<TableCell>{dt(s.lastLogin)}</TableCell>
									<TableCell sx={{ whiteSpace: 'nowrap' }}>
										{canManage && s.id !== myId && (
											<>
												{s.active ? (
													<Button size='small' color='error' onClick={() => {
														const reason = window.prompt(`Причина блокировки ${s.email}:`)
														if (reason?.trim()) run(() => block({ id: s.id, reason: reason.trim() }).unwrap(), 'Сотрудник заблокирован')
													}}>Заблокировать</Button>
												) : (
													<Button size='small' onClick={() => run(() => unblock(s.id).unwrap(), 'Доступ восстановлен')}>Разблокировать</Button>
												)}
												<Button size='small' onClick={() => {
													const p = window.prompt(`Новый пароль для ${s.email} (от 8 символов):`)
													if (p) run(() => resetPassword({ id: s.id, password: p }).unwrap(), 'Пароль изменён')
												}}>Пароль</Button>
											</>
										)}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</TableContainer>
			</Paper>
			<Paper sx={{ p: 2 }}>
				<Typography sx={{ fontWeight: 700, mb: 1 }}>Права ролей</Typography>
				{Object.entries(RIGHTS).map(([k, v]) => (
					<Typography key={k} variant='body2' sx={{ mb: 0.5 }}>
						<b>{ROLE_TITLE[k as StaffRole]}:</b> {v}
					</Typography>
				))}
			</Paper>
			<CreateDialog open={open} onClose={() => setOpen(false)} />
			<PermissionsDialog staff={permsFor} onClose={() => setPermsFor(null)} />
		</Box>
	)
}

/** «Управление правами» (ТЗ, п. 9): права сверх роли. Деньги, выгрузки и настройки — только у роли администратора. */
const PermissionsDialog: React.FC<{ staff: Staff | null; onClose: () => void }> = ({ staff, onClose }) => {
	const { data: catalog = {} } = useGetGrantablePermissionsQuery()
	const [update, { isLoading }] = useUpdateStaffMutation()
	const [picked, setPicked] = useState<string[]>([])
	React.useEffect(() => setPicked(staff?.extraPermissions || []), [staff?.id])
	const save = async () => {
		try {
			await update({ id: staff!.id, permissions: picked }).unwrap()
			toastUtils.success('Права сохранены')
			onClose()
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}
	return (
		<Dialog open={!!staff} onClose={onClose} fullWidth maxWidth='xs'>
			<DialogTitle>Права: {staff?.name}</DialogTitle>
			<DialogContent>
				<Typography variant='body2' color='text.secondary' sx={{ mb: 1 }}>
					Сверх роли «{staff ? ROLE_TITLE[staff.role] : ''}». Начислять баллы, проводить выводы и возвраты, выгружать базу и
					менять настройки может только администратор.
				</Typography>
				{Object.entries(catalog).map(([k, v]) => (
					<FormControlLabel key={k} sx={{ display: 'flex' }} label={v}
						control={<Checkbox checked={picked.includes(k)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, k] : p.filter((x) => x !== k)))} />} />
				))}
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose}>Отмена</Button>
				<Button variant='contained' disabled={isLoading} onClick={save}>Сохранить</Button>
			</DialogActions>
		</Dialog>
	)
}

const CreateDialog: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
	const [create, { isLoading }] = useCreateStaffMutation()
	const [form, setForm] = useState({ name: '', email: '', password: '', role: 'OPERATOR' as StaffRole })
	const save = async () => {
		try {
			await create(form).unwrap()
			toastUtils.success('Сотрудник создан. Передайте ему email и пароль')
			setForm({ name: '', email: '', password: '', role: 'OPERATOR' })
			onClose()
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}
	return (
		<Dialog open={open} onClose={onClose} fullWidth maxWidth='xs'>
			<DialogTitle>Новый сотрудник</DialogTitle>
			<DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
				<TextField label='Имя' value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
				<TextField label='Email (логин)' value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
				<TextField label='Пароль (от 8 символов)' type='password' value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
				<TextField select label='Роль' value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })}
					helperText={RIGHTS[form.role]}>
					{Object.entries(ROLE_TITLE).map(([k, v]) => (
						<MenuItem key={k} value={k}>{v}</MenuItem>
					))}
				</TextField>
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose}>Отмена</Button>
				<Button variant='contained' disabled={isLoading} onClick={save}>Создать</Button>
			</DialogActions>
		</Dialog>
	)
}
