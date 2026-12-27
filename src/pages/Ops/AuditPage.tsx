// Журнал действий (ТЗ, п. 12): кто, что, над каким объектом, что изменилось, когда. Записи не удаляются.
import React, { useState } from 'react'
import { Box, CircularProgress, MenuItem, Pagination, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material'
import { ROLE_TITLE, StaffRole, useGetAuditQuery, useGetMeQuery, useGetStaffQuery } from '#entities/ops/api/api'

export const ACTION_TITLE: Record<string, string> = {
	STAFF_CREATE: 'Создан сотрудник',
	STAFF_UPDATE: 'Изменён сотрудник',
	STAFF_BLOCK: 'Сотрудник заблокирован',
	STAFF_UNBLOCK: 'Сотрудник разблокирован',
	STAFF_PASSWORD: 'Сменён пароль сотрудника',
	SUPPORT_REPLY: 'Ответ в поддержке',
	SUPPORT_NOTE: 'Комментарий в поддержке',
	SUPPORT_STATUS: 'Статус обращения',
	SUPPORT_ASSIGN: 'Назначение обращения',
	RESUME_CREATE: 'Создана анкета',
	RESUME_UPDATE: 'Изменена анкета',
	VACANCY_CREATE: 'Создана вакансия',
	VACANCY_UPDATE: 'Изменена вакансия',
	GIG_CREATE: 'Создано задание',
	GIG_UPDATE: 'Изменено задание',
	GIG_STATUS: 'Статус задания',
	GIG_DELETE: 'Удалено задание',
	SERVICE_DELETE: 'Удалена услуга',
	CATEGORY_CREATE: 'Добавлена категория',
	CATEGORY_UPDATE: 'Изменена категория',
	CATEGORY_DELETE: 'Удалена категория',
	GIG_PHOTO: 'Фото задания',
	SERVICE_CREATE: 'Создана услуга',
	SERVICE_UPDATE: 'Изменена услуга',
	SERVICE_STATUS: 'Статус услуги',
	SERVICE_PHOTO: 'Фото услуги',
	USER_BLOCK: 'Заблокирован пользователь',
	USER_UNBLOCK: 'Разблокирован пользователь',
	USER_DELETE: 'Удалён пользователь',
	USER_BAN_TOGGLE: 'Блокировка пользователя (вручную)',
	FINANCE_PRO_GRANT: 'PRO выдан вручную',
	FINANCE_PRO_DEACTIVATE: 'PRO отключён',
	FINANCE_WITHDRAWAL_APPROVE: 'Вывод одобрен',
	FINANCE_WITHDRAWAL_REJECT: 'Вывод отклонён',
	FINANCE_WITHDRAWAL_CREATE: 'Вывод создан вручную',
	FINANCE_REFUND: 'Возврат платежа',
	FINANCE_POINTS_ADJUST: 'Баланс баллов изменён',
	FINANCE_REFERRAL_BLOCK: 'Рефералка запрещена',
	FINANCE_REFERRAL_UNBLOCK: 'Рефералка разрешена',
	EXPORT: 'Выгрузка данных',
	SETTINGS_UPDATE: 'Изменены настройки',
	MODERATION_APPROVE: 'Модерация: нарушений нет',
	MODERATION_FIX: 'Модерация: на исправление',
	MODERATION_REJECT: 'Модерация: отклонено',
	MODERATION_BLOCK: 'Модерация: блокировка',
	MODERATION_DISMISS: 'Модерация: необоснованно',
	MODERATION_ESCALATE: 'Передано старшему',
	MODERATION_UNBLOCK: 'Блокировка снята',
	REVIEW_APPROVE: 'Публикация одобрена',
	REVIEW_FIX: 'Публикация: на исправление',
	REVIEW_REJECT: 'Публикация отклонена',
	RESUME_STATUS: 'Статус анкеты',
	VACANCY_STATUS: 'Статус вакансии',
	VACANCY_EXTEND: 'Продление вакансии',
	VACANCY_EXPIRED: 'Срок вакансии истёк',
	COMPANY_CREATE: 'Создан работодатель',
	COMPANY_UPDATE: 'Изменён работодатель',
	COMPANY_STATUS: 'Статус работодателя',
	USER_PLACEHOLDER_CREATE: 'Предварительная запись человека',
	USER_LINK: 'Запись привязана к аккаунту',
}

const ENTITY: Record<string, string> = {
	STAFF: 'Сотрудник',
	SPHERE: 'Сфера',
	CATEGORY: 'Категория',
	PROFESSION: 'Профессия',
	LISTING_CATEGORY: 'Категория работ и услуг',
	SUPPORT_TICKET: 'Обращение',
	RESUME: 'Анкета',
	VACANCY: 'Вакансия',
	GIG: 'Задание',
	SERVICE: 'Услуга',
	MODERATION: 'Модерация',
	SUBSCRIPTION: 'Подписка',
	WITHDRAWAL: 'Вывод',
	PAYMENT: 'Платёж',
	SETTINGS: 'Настройки',
	USER: 'Пользователь',
	COMPANY: 'Работодатель',
}

const dt = (s?: string | null) => (s ? new Date(s).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) : '—')
const startOfDay = (s: string) => (s ? `${s}T00:00:00` : undefined)
const endOfDay = (s: string) => (s ? `${s}T23:59:59` : undefined)

export const AuditPage: React.FC = () => {
	const { data: me } = useGetMeQuery()
	const senior = !!me?.permissions.includes('audit.all')
	const { data: staff = [] } = useGetStaffQuery(undefined, { skip: !senior })
	const [f, setF] = useState({ adminId: '' as number | '', entityType: '', q: '', from: '', to: '' })
	const [page, setPage] = useState(0)
	const { data, isFetching } = useGetAuditQuery({
		adminId: f.adminId,
		entityType: f.entityType,
		q: f.q,
		from: startOfDay(f.from),
		to: endOfDay(f.to),
		page,
		size: 50,
	})
	const set = (k: keyof typeof f, v: any) => {
		setPage(0)
		setF((p) => ({ ...p, [k]: v }))
	}

	return (
		<Box sx={{ p: { xs: 1, md: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Typography variant='h5' sx={{ fontWeight: 800 }}>
				Журнал действий
			</Typography>
			{!senior && (
				<Typography variant='body2' color='text.secondary'>
					Здесь ваши действия. Весь журнал видят старшие операторы и администраторы.
				</Typography>
			)}
			<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
				<TextField size='small' label='Поиск: текст, email, ID объекта' sx={{ minWidth: 260 }} value={f.q} onChange={(e) => set('q', e.target.value)} />
				{senior && (
					<TextField select size='small' label='Сотрудник' sx={{ minWidth: 200 }} value={f.adminId} onChange={(e) => set('adminId', e.target.value)}>
						<MenuItem value=''>Все</MenuItem>
						{staff.map((s) => (
							<MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>
						))}
					</TextField>
				)}
				<TextField select size='small' label='Объект' sx={{ minWidth: 170 }} value={f.entityType} onChange={(e) => set('entityType', e.target.value)}>
					<MenuItem value=''>Все</MenuItem>
					{Object.entries(ENTITY).map(([k, v]) => (
						<MenuItem key={k} value={k}>{v}</MenuItem>
					))}
				</TextField>
				<TextField size='small' type='date' label='С' InputLabelProps={{ shrink: true }} value={f.from} onChange={(e) => set('from', e.target.value)} />
				<TextField size='small' type='date' label='По' InputLabelProps={{ shrink: true }} value={f.to} onChange={(e) => set('to', e.target.value)} />
				{isFetching && <CircularProgress size={20} />}
			</Box>
			<Paper>
				<TableContainer>
					<Table size='small'>
						<TableHead>
							<TableRow>
								<TableCell>Когда</TableCell>
								<TableCell>Сотрудник</TableCell>
								<TableCell>Действие</TableCell>
								<TableCell>Объект</TableCell>
								<TableCell>Подробности</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{data?.content.map((a) => (
								<TableRow key={a.id}>
									<TableCell sx={{ whiteSpace: 'nowrap' }}>{dt(a.createdAt)}</TableCell>
									<TableCell>
										{a.adminEmail || 'система'}
										<Typography variant='caption' display='block' color='text.secondary'>
											{a.adminRole ? ROLE_TITLE[a.adminRole as StaffRole] || a.adminRole : ''}
										</Typography>
									</TableCell>
									<TableCell>{ACTION_TITLE[a.action] || a.action}</TableCell>
									<TableCell>{a.entityType ? `${ENTITY[a.entityType] || a.entityType} №${a.entityId ?? ''}` : '—'}</TableCell>
									<TableCell sx={{ maxWidth: 420 }}>
										<Typography variant='body2'>{a.summary}</Typography>
										{a.changes && (
											<Typography variant='caption' component='pre' sx={{ whiteSpace: 'pre-wrap', m: 0, color: 'text.secondary' }}>
												{a.changes}
											</Typography>
										)}
									</TableCell>
								</TableRow>
							))}
							{data && !data.content.length && (
								<TableRow>
									<TableCell colSpan={5} align='center' sx={{ py: 4, color: 'text.secondary' }}>Записей нет</TableCell>
								</TableRow>
							)}
						</TableBody>
					</Table>
				</TableContainer>
			</Paper>
			{!!data?.totalPages && data.totalPages > 1 && <Pagination count={data.totalPages} page={page + 1} onChange={(_, p) => setPage(p - 1)} />}
		</Box>
	)
}
