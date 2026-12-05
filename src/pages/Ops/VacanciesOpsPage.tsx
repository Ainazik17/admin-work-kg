// Вакансии (ТЗ, п. 5): создание от имени работодателя, черновик → публикация, пауза, архив, продление, отклики.
import React, { useEffect, useState } from 'react'
import {
	Box,
	Button,
	Chip,
	CircularProgress,
	Drawer,
	FormControlLabel,
	MenuItem,
	Pagination,
	Paper,
	Switch,
	Tab,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Tabs,
	TextField,
	ToggleButton,
	ToggleButtonGroup,
	Typography,
} from '@mui/material'
import {
	CompanyRow,
	ConsentMethod,
	Owner,
	VacancyRequest,
	VacancyStatus,
	useCreateOpsVacancyMutation,
	useExtendVacancyMutation,
	useGetDictionaryQuery,
	useGetMeQuery,
	useGetOpsVacanciesQuery,
	useGetOpsVacancyQuery,
	useGetVacancyResponsesQuery,
	useUpdateOpsVacancyMutation,
	useVacancyStatusMutation,
} from '#entities/ops/api/api'
import { toastUtils } from '#shared/lib/toster'
import { getErrorMessage } from '#shared/lib/error.helper'
import { CompanyPicker, ConsentField, dt, History, OwnerPicker, personLabel } from './shared'

const STATUS: Record<VacancyStatus, { label: string; color: 'default' | 'warning' | 'success' | 'info' | 'error' }> = {
	DRAFT: { label: 'Черновик', color: 'default' },
	PENDING_REVIEW: { label: 'На проверке', color: 'warning' },
	PUBLISHED: { label: 'Опубликована', color: 'success' },
	PAUSED: { label: 'Приостановлена', color: 'info' },
	EXPIRED: { label: 'Срок истёк', color: 'warning' },
	ARCHIVED: { label: 'Архив', color: 'default' },
	REJECTED: { label: 'На исправление', color: 'error' },
}

const d = (s?: string | null) => (s ? new Date(s).toLocaleDateString('ru-RU') : '—')

export const VacanciesOpsPage: React.FC = () => {
	const [f, setF] = useState({ q: '', status: '', cityId: '' as number | '', byOperators: false })
	const [page, setPage] = useState(0)
	const [openId, setOpenId] = useState<number | 'new' | null>(() =>
		new URLSearchParams(window.location.search).get('new') ? 'new' : null,
	)
	const { data: dict } = useGetDictionaryQuery()
	const { data, isFetching } = useGetOpsVacanciesQuery({ ...f, page, size: 20 })
	const set = (k: keyof typeof f, v: any) => {
		setPage(0)
		setF((p) => ({ ...p, [k]: v }))
	}

	return (
		<Box sx={{ p: { xs: 1, md: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
				<Typography variant='h5' sx={{ fontWeight: 800, flex: 1 }}>Вакансии</Typography>
				<Button variant='contained' onClick={() => setOpenId('new')}>+ Создать вакансию</Button>
			</Box>
			<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
				<TextField size='small' label='Поиск: название, компания, телефон, ID' sx={{ minWidth: 280 }} value={f.q} onChange={(e) => set('q', e.target.value)} />
				<TextField select size='small' label='Статус' sx={{ minWidth: 170 }} value={f.status} onChange={(e) => set('status', e.target.value)}>
					<MenuItem value=''>Все</MenuItem>
					{Object.entries(STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
				</TextField>
				<TextField select size='small' label='Город' sx={{ minWidth: 160 }} value={f.cityId} onChange={(e) => set('cityId', e.target.value)}>
					<MenuItem value=''>Все</MenuItem>
					{dict?.cities.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
				</TextField>
				<FormControlLabel control={<Switch checked={f.byOperators} onChange={(e) => set('byOperators', e.target.checked)} />} label='Созданы операторами' />
				{isFetching && <CircularProgress size={20} />}
			</Box>
			<Paper>
				<TableContainer>
					<Table size='small'>
						<TableHead>
							<TableRow>
								<TableCell>№</TableCell>
								<TableCell>Вакансия</TableCell>
								<TableCell>Город</TableCell>
								<TableCell>Зарплата</TableCell>
								<TableCell>Статус</TableCell>
								<TableCell align='right'>Отклики</TableCell>
								<TableCell>До</TableCell>
								<TableCell>Кто создал</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{data?.content.map((v) => (
								<TableRow key={v.id} hover sx={{ cursor: 'pointer' }} onClick={() => setOpenId(v.id)}>
									<TableCell>{v.id}</TableCell>
									<TableCell>
										{v.title}
										<Typography variant='caption' display='block' color='text.secondary'>{v.companyName || v.owner.name}</Typography>
									</TableCell>
									<TableCell>{v.city}</TableCell>
									<TableCell>{v.salary}</TableCell>
									<TableCell><Chip size='small' label={STATUS[v.status].label} color={STATUS[v.status].color} /></TableCell>
									<TableCell align='right'>{v.responses}</TableCell>
									<TableCell>{d(v.expiresAt)}</TableCell>
									<TableCell>{v.createdByName || 'сам пользователь'}</TableCell>
								</TableRow>
							))}
							{data && !data.content.length && (
								<TableRow><TableCell colSpan={8} align='center' sx={{ py: 4, color: 'text.secondary' }}>Ничего не найдено</TableCell></TableRow>
							)}
						</TableBody>
					</Table>
				</TableContainer>
			</Paper>
			{!!data?.totalPages && data.totalPages > 1 && <Pagination count={data.totalPages} page={page + 1} onChange={(_, p) => setPage(p - 1)} />}
			<VacancyDrawer id={openId} onClose={() => setOpenId(null)} onCreated={(id) => setOpenId(id)} />
		</Box>
	)
}

const EMPTY: VacancyRequest = { title: '', district: '', address: '', schedule: '', requirements: '', duties: '', phone: '', additionalInfo: '' }

const VacancyDrawer: React.FC<{ id: number | 'new' | null; onClose: () => void; onCreated: (id: number) => void }> = ({ id, onClose, onCreated }) => {
	const isNew = id === 'new'
	const [tab, setTab] = useState(0)
	const { data: view } = useGetOpsVacancyQuery(id as number, { skip: id == null || isNew })
	const { data: responses = [] } = useGetVacancyResponsesQuery(id as number, { skip: id == null || isNew || tab !== 1 })
	const { data: dict } = useGetDictionaryQuery()
	const { data: me } = useGetMeQuery()
	const senior = !!me?.permissions.includes('audit.all')
	const [create, { isLoading: creating }] = useCreateOpsVacancyMutation()
	const [update, { isLoading: saving }] = useUpdateOpsVacancyMutation()
	const [setStatus] = useVacancyStatusMutation()
	const [extend] = useExtendVacancyMutation()
	const [form, setForm] = useState<VacancyRequest>(EMPTY)
	const [ownerMode, setOwnerMode] = useState<'company' | 'person'>('company')
	const [company, setCompany] = useState<CompanyRow | null>(null)
	const [owner, setOwner] = useState<Owner>({})
	const [consent, setConsent] = useState<{ m?: ConsentMethod; c: boolean }>({ c: false })

	useEffect(() => {
		setTab(0)
		if (isNew) {
			setForm(EMPTY)
			setCompany(null)
			setOwner({})
			setConsent({ c: false })
		} else if (view) {
			setForm({
				title: view.row.title, companyName: view.row.companyName || '', cityId: view.cityId, district: view.district || '',
				address: view.address || '', categoryId: view.categoryId, subcategoryId: view.subcategoryId, headcount: view.headcount ?? null,
				salaryFrom: view.salaryFrom ?? null, salaryTo: view.salaryTo ?? null, schedule: view.schedule || '',
				requirements: view.requirements || '', experience: view.experience ?? null, duties: view.duties || '',
				phone: view.phone || '', additionalInfo: view.additionalInfo || '',
			})
		}
	}, [id, view?.row.id, view?.history.length])

	const set = (k: keyof VacancyRequest, v: any) => setForm((p) => ({ ...p, [k]: v }))
	const num = (v: string) => (v === '' ? null : Number(v))

	const save = async () => {
		try {
			if (isNew) {
				const body: VacancyRequest = { ...form, consentMethod: consent.m, consentConfirmed: consent.c }
				if (ownerMode === 'company') {
					if (!company) return toastUtils.error('Выберите работодателя')
					body.companyId = company.id
				} else {
					body.owner = owner
				}
				const res = await create(body).unwrap()
				toastUtils.success('Вакансия создана как черновик')
				onCreated(res.row.id)
			} else {
				await update({ id: id as number, body: form }).unwrap()
				toastUtils.success('Сохранено')
			}
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	const act = async (action: string, ask?: string) => {
		const comment = ask ? window.prompt(ask) : undefined
		if (ask && !comment?.trim()) return
		try {
			const r = await setStatus({ id: id as number, action, comment: comment || undefined }).unwrap()
			toastUtils.success(r.row.status === 'PENDING_REVIEW' ? 'Отправлено на проверку старшему оператору' : 'Статус: ' + STATUS[r.row.status].label)
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	const doExtend = async () => {
		const days = Number(window.prompt('На сколько дней продлить? (1–90)', '30'))
		if (!days) return
		try {
			const r = await extend({ id: id as number, days }).unwrap()
			toastUtils.success(`Продлена до ${d(r.row.expiresAt)}`)
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	const st = view?.row.status
	const subs = dict?.subcategories.filter((s) => !form.categoryId || s.parentId === form.categoryId) || []

	return (
		<Drawer anchor='right' open={id != null} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', md: 680 } } }}>
			<Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
					<Typography variant='h6' sx={{ fontWeight: 800, flex: 1 }}>{isNew ? 'Новая вакансия' : `Вакансия №${id}`}</Typography>
					{st && <Chip label={STATUS[st].label} color={STATUS[st].color} />}
					<Button onClick={onClose}>Закрыть</Button>
				</Box>
				{!isNew && (
					<Tabs value={tab} onChange={(_, v) => setTab(v)}>
						<Tab label='Вакансия' />
						<Tab label={`Отклики (${view?.row.responses ?? 0})`} />
					</Tabs>
				)}

				{tab === 1 && !isNew ? (
					<Paper variant='outlined'>
						<Table size='small'>
							<TableHead>
								<TableRow>
									<TableCell>Кандидат</TableCell>
									<TableCell>Телефон</TableCell>
									<TableCell>Статус</TableCell>
									<TableCell>Когда</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{responses.map((r) => (
									<TableRow key={r.id}>
										<TableCell>
											{r.resumeName || r.applicantName} {r.applicantUsername ? `@${r.applicantUsername}` : ''}
											{r.message && <Typography variant='caption' display='block' color='text.secondary'>{r.message}</Typography>}
										</TableCell>
										<TableCell>{r.phone}</TableCell>
										<TableCell>{r.status}</TableCell>
										<TableCell>{dt(r.createdAt)}</TableCell>
									</TableRow>
								))}
								{!responses.length && <TableRow><TableCell colSpan={4} align='center' sx={{ py: 3, color: 'text.secondary' }}>Откликов пока нет</TableCell></TableRow>}
							</TableBody>
						</Table>
					</Paper>
				) : (
					<>
						{isNew ? (
							<>
								<Paper variant='outlined' sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
									<Typography variant='subtitle2'>От чьего имени</Typography>
									<ToggleButtonGroup size='small' exclusive value={ownerMode} onChange={(_, v) => v && setOwnerMode(v)}>
										<ToggleButton value='company'>Работодатель из списка</ToggleButton>
										<ToggleButton value='person'>Частное лицо</ToggleButton>
									</ToggleButtonGroup>
									{ownerMode === 'company' ? (
										<CompanyPicker value={company} onChange={setCompany} />
									) : (
										<>
											<OwnerPicker value={owner} onChange={setOwner} />
											<TextField size='small' label='Название компании (если есть)' value={form.companyName || ''} onChange={(e) => set('companyName', e.target.value)} />
										</>
									)}
								</Paper>
								<ConsentField method={consent.m} confirmed={consent.c} onChange={(m, c) => setConsent({ m, c })} />
							</>
						) : view && (
							<Typography variant='body2' color='text.secondary'>
								{view.row.companyName ? `${view.row.companyName} · ` : ''}аккаунт: {personLabel(view.row.owner)} · создал {view.row.createdByName || 'сам пользователь'}
								{view.row.expiresAt ? ` · опубликована до ${d(view.row.expiresAt)}` : ''}
								{view.moderationComment ? ` · ${view.moderationComment}` : ''}
							</Typography>
						)}

						<TextField size='small' label='Название вакансии' value={form.title} onChange={(e) => set('title', e.target.value)} />
						<Box sx={{ display: 'flex', gap: 1.5 }}>
							<TextField select size='small' fullWidth label='Город' value={form.cityId ?? ''} onChange={(e) => set('cityId', Number(e.target.value))}>
								{dict?.cities.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
							</TextField>
							<TextField size='small' fullWidth label='Район' value={form.district || ''} onChange={(e) => set('district', e.target.value)} />
						</Box>
						<TextField size='small' label='Адрес' value={form.address || ''} onChange={(e) => set('address', e.target.value)} />
						<Box sx={{ display: 'flex', gap: 1.5 }}>
							<TextField select size='small' fullWidth label='Сфера' value={form.categoryId ?? ''}
								onChange={(e) => setForm((p) => ({ ...p, categoryId: Number(e.target.value), subcategoryId: undefined }))}>
								{dict?.categories.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
							</TextField>
							<TextField select size='small' fullWidth label='Профессия' value={form.subcategoryId ?? ''} onChange={(e) => set('subcategoryId', Number(e.target.value))}>
								{subs.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
							</TextField>
						</Box>
						<Box sx={{ display: 'flex', gap: 1.5 }}>
							<TextField size='small' type='number' label='Сотрудников' value={form.headcount ?? ''} onChange={(e) => set('headcount', num(e.target.value))} />
							<TextField size='small' type='number' label='Зарплата от' value={form.salaryFrom ?? ''} onChange={(e) => set('salaryFrom', num(e.target.value))} />
							<TextField size='small' type='number' label='до, сом' value={form.salaryTo ?? ''} onChange={(e) => set('salaryTo', num(e.target.value))} />
						</Box>
						<Box sx={{ display: 'flex', gap: 1.5 }}>
							<TextField size='small' fullWidth label='График работы' value={form.schedule || ''} onChange={(e) => set('schedule', e.target.value)} />
							<TextField size='small' type='number' label='Опыт, лет' sx={{ width: 130 }} value={form.experience ?? ''} onChange={(e) => set('experience', num(e.target.value))} />
						</Box>
						<TextField size='small' multiline minRows={2} label='Обязанности' value={form.duties || ''} onChange={(e) => set('duties', e.target.value)} />
						<TextField size='small' multiline minRows={2} label='Требования' value={form.requirements || ''} onChange={(e) => set('requirements', e.target.value)} />
						<TextField size='small' label='Контактный номер' placeholder='как у работодателя' value={form.phone || ''} onChange={(e) => set('phone', e.target.value)} />
						<TextField size='small' multiline minRows={2} label='Дополнительная информация' value={form.additionalInfo || ''} onChange={(e) => set('additionalInfo', e.target.value)} />

						<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
							<Button variant='contained' disabled={creating || saving} onClick={save}>{isNew ? 'Создать черновик' : 'Сохранить'}</Button>
							{!isNew && st && (
								<>
									{(st === 'DRAFT' || st === 'REJECTED' || st === 'PAUSED') && (
										<Button variant='outlined' color='success' onClick={() => act('PUBLISH')}>{senior ? 'Опубликовать' : 'Отправить на публикацию'}</Button>
									)}
									{st === 'PENDING_REVIEW' && senior && (
										<>
											<Button variant='outlined' color='success' onClick={() => act('APPROVE')}>Одобрить</Button>
											<Button variant='outlined' color='error' onClick={() => act('REJECT', 'Что исправить?')}>На исправление</Button>
										</>
									)}
									{(st === 'PUBLISHED' || st === 'EXPIRED') && <Button variant='outlined' onClick={doExtend}>Продлить</Button>}
									{st === 'PUBLISHED' && <Button variant='outlined' onClick={() => act('PAUSE')}>Приостановить</Button>}
									{st !== 'ARCHIVED' && <Button color='inherit' onClick={() => act('ARCHIVE')}>В архив</Button>}
									{st === 'ARCHIVED' && senior && <Button onClick={() => act('DRAFT')}>Вернуть из архива</Button>}
								</>
							)}
						</Box>
						{view && <History items={view.history} />}
					</>
				)}
			</Box>
		</Drawer>
	)
}
