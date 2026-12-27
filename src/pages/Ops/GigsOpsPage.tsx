// Разовые задания (ТЗ, п. 6): создание от имени заказчика, публикация (оператор — через проверку старшего),
// статусы «Новое → Активное → Есть отклики → Исполнитель выбран → В процессе → Выполнено», фото, отклики.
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
	GigRequest,
	GigStatus,
	Owner,
	PayUnit,
	useAddGigPhotoMutation,
	useCreateOpsGigMutation,
	useDeleteGigPhotoMutation,
	useGetDictionaryQuery,
	useGetGigResponsesQuery,
	useGetListingCategoriesQuery,
	useGetMeQuery,
	useGetOpsGigQuery,
	useGetOpsGigsQuery,
	pickable,
	useDeleteOpsGigMutation,
	useGigStatusMutation,
	useUpdateOpsGigMutation,
} from '#entities/ops/api/api'
import { toastUtils } from '#shared/lib/toster'
import { confirmDelete } from '#shared/ui/confirm-dialog/ConfirmDialog'
import { getErrorMessage } from '#shared/lib/error.helper'
import { CompanyPicker, ConsentField, ContactsTable, History, OwnerPicker, PhotoStrip, personLabel } from './shared'

export const GIG_STATUS: Record<GigStatus, { label: string; color: 'default' | 'warning' | 'success' | 'info' | 'error' | 'primary' | 'secondary' }> = {
	NEW: { label: 'Новое', color: 'default' },
	PENDING_REVIEW: { label: 'На проверке', color: 'warning' },
	ACTIVE: { label: 'Активное', color: 'success' },
	HAS_RESPONSES: { label: 'Есть отклики', color: 'success' },
	EXECUTOR_CHOSEN: { label: 'Исполнитель выбран', color: 'primary' },
	IN_PROGRESS: { label: 'В процессе', color: 'info' },
	DONE: { label: 'Выполнено', color: 'secondary' },
	CANCELLED: { label: 'Отменено', color: 'default' },
	ARCHIVED: { label: 'Архив', color: 'default' },
	REJECTED: { label: 'На исправление', color: 'error' },
	BLOCKED: { label: 'Заблокировано', color: 'error' },
}

const PAY_UNIT: Record<PayUnit, string> = { TOTAL: 'за весь заказ', HOUR: 'за час', SHIFT: 'за день' }
const fmt = (n?: number | null) => (n == null ? '—' : n.toLocaleString('ru-RU'))
const d = (s?: string | null) => (s ? new Date(s).toLocaleDateString('ru-RU') : '—')
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)

export const GigsOpsPage: React.FC = () => {
	const [f, setF] = useState({ q: '', status: '', category: '', cityId: '' as number | '', byOperators: false })
	const [page, setPage] = useState(0)
	const [openId, setOpenId] = useState<number | 'new' | null>(null)
	const { data: dict } = useGetDictionaryQuery()
	const { data: cats } = useGetListingCategoriesQuery()
	const { data, isFetching } = useGetOpsGigsQuery({ ...f, page, size: 20 })
	const { data: me } = useGetMeQuery()
	const senior = !!me?.permissions.includes('audit.all')
	const [setStatus, { isLoading: switching }] = useGigStatusMutation()
	/** Быстро включить или выключить объявление, не открывая карточку */
	const toggle = async (id: number, on: boolean) => {
		try {
			const r = await setStatus({ id, action: on ? 'PUBLISH' : 'ARCHIVE' }).unwrap()
			toastUtils.success(r.row.status === 'PENDING_REVIEW' ? 'Отправлено на проверку старшему оператору' : on ? 'Теперь видно в приложении' : 'Скрыто из приложения')
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}
	const set = (k: keyof typeof f, v: any) => {
		setPage(0)
		setF((p) => ({ ...p, [k]: v }))
	}

	return (
		<Box sx={{ p: { xs: 1, md: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
				<Typography variant='h5' sx={{ fontWeight: 800, flex: 1 }}>Разовые задания</Typography>
				<Button variant='contained' onClick={() => setOpenId('new')}>+ Создать задание</Button>
			</Box>
			<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
				<TextField size='small' label='Поиск: название, адрес, заказчик, телефон, ID' sx={{ width: { xs: '100%', sm: 300 } }} value={f.q} onChange={(e) => set('q', e.target.value)} />
				<TextField select size='small' label='Статус' sx={{ minWidth: 170 }} value={f.status} onChange={(e) => set('status', e.target.value)}>
					<MenuItem value=''>Все</MenuItem>
					{Object.entries(GIG_STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
				</TextField>
				<TextField select size='small' label='Категория' sx={{ minWidth: 200 }} value={f.category} onChange={(e) => set('category', e.target.value)}>
					<MenuItem value=''>Все</MenuItem>
					{cats?.gig.map((c) => <MenuItem key={c.code} value={c.code}>{c.title}</MenuItem>)}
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
								<TableCell>Задание</TableCell>
								<TableCell>Категория</TableCell>
								<TableCell>Город</TableCell>
								<TableCell>Дата</TableCell>
								<TableCell>Оплата</TableCell>
								<TableCell>Статус</TableCell>
								<TableCell>В приложении</TableCell>
								<TableCell align='right'>Отклики</TableCell>
								<TableCell>Кто создал</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{data?.content.map((g) => (
								<TableRow key={g.id} hover sx={{ cursor: 'pointer' }} onClick={() => setOpenId(g.id)}>
									<TableCell>{g.id}</TableCell>
									<TableCell sx={{ maxWidth: 280 }}>
										{g.title}
										<Typography variant='caption' display='block' color='text.secondary'>{g.owner.name}</Typography>
									</TableCell>
									<TableCell>{g.categoryTitle || '—'}</TableCell>
									<TableCell>{g.city}</TableCell>
									<TableCell>{d(g.workDate)}</TableCell>
									<TableCell>{fmt(g.pay)} сом <Typography variant='caption' color='text.secondary'>{PAY_UNIT[g.payUnit]}</Typography></TableCell>
									<TableCell><Chip size='small' label={GIG_STATUS[g.status].label} color={GIG_STATUS[g.status].color} /></TableCell>
									<TableCell onClick={(e) => e.stopPropagation()}>
										<Switch size='small' checked={g.status === 'ACTIVE' || g.status === 'HAS_RESPONSES'} disabled={switching || g.status === 'BLOCKED' || (g.status === 'PENDING_REVIEW' && !senior)}
											inputProps={{ 'aria-label': `Показывать «${g.title}» в приложении` }} onChange={(e) => toggle(g.id, e.target.checked)} />
									</TableCell>
									<TableCell align='right'>{g.responses}</TableCell>
									<TableCell>{g.createdByName || 'сам пользователь'}</TableCell>
								</TableRow>
							))}
							{data && !data.content.length && (
								<TableRow><TableCell colSpan={10} align='center' sx={{ py: 4, color: 'text.secondary' }}>Ничего не найдено</TableCell></TableRow>
							)}
						</TableBody>
					</Table>
				</TableContainer>
			</Paper>
			{!!data?.totalPages && data.totalPages > 1 && <Pagination count={data.totalPages} page={page + 1} onChange={(_, p) => setPage(p - 1)} />}
			<GigDrawer id={openId} onClose={() => setOpenId(null)} onCreated={(id) => setOpenId(id)} />
		</Box>
	)
}

const EMPTY: GigRequest = { title: '', description: '', district: '', address: '', timeText: '', phone: '', requirements: '', payUnit: 'TOTAL', peopleCount: 1, urgent: false }

const GigDrawer: React.FC<{ id: number | 'new' | null; onClose: () => void; onCreated: (id: number) => void }> = ({ id, onClose, onCreated }) => {
	const isNew = id === 'new'
	const [tab, setTab] = useState(0)
	const { data: view } = useGetOpsGigQuery(id as number, { skip: id == null || isNew })
	const { data: responses = [] } = useGetGigResponsesQuery(id as number, { skip: id == null || isNew || tab !== 1 })
	const { data: dict } = useGetDictionaryQuery()
	const { data: cats } = useGetListingCategoriesQuery()
	const { data: me } = useGetMeQuery()
	const senior = !!me?.permissions.includes('audit.all')
	const [create, { isLoading: creating }] = useCreateOpsGigMutation()
	const [update, { isLoading: saving }] = useUpdateOpsGigMutation()
	const [setStatus] = useGigStatusMutation()
	const [addPhoto] = useAddGigPhotoMutation()
	const [deletePhoto] = useDeleteGigPhotoMutation()
	const [form, setForm] = useState<GigRequest>(EMPTY)
	const [ownerMode, setOwnerMode] = useState<'company' | 'person'>('person')
	const [company, setCompany] = useState<CompanyRow | null>(null)
	const [owner, setOwner] = useState<Owner>({})
	const [consent, setConsent] = useState<{ m?: ConsentMethod; c: boolean }>({ c: false })

	useEffect(() => {
		setTab(0)
		if (isNew) {
			setForm({ ...EMPTY, workDate: today() })
			setCompany(null)
			setOwner({})
			setConsent({ c: false })
		} else if (view) {
			setForm({
				title: view.row.title, category: view.row.category || undefined, description: view.description || '',
				cityId: view.cityId, district: view.district || '', address: view.address || '', workDate: view.row.workDate,
				timeText: view.timeText || '', peopleCount: Number(String(view.peopleCount || '1').replace(/\D/g, '')) || 1,
				pay: view.row.pay, payUnit: view.row.payUnit, urgent: view.urgent, phone: view.phone || '', requirements: view.requirements || '',
			})
		}
	}, [id, view?.row.id, view?.history.length])

	const set = (k: keyof GigRequest, v: any) => setForm((p) => ({ ...p, [k]: v }))
	const num = (v: string) => (v === '' ? null : Number(v))

	const save = async () => {
		try {
			if (isNew) {
				const body: GigRequest = { ...form, consentMethod: consent.m, consentConfirmed: consent.c }
				if (ownerMode === 'company') {
					if (!company) return toastUtils.error('Выберите заказчика')
					body.companyId = company.id
				} else {
					body.owner = owner
				}
				const res = await create(body).unwrap()
				toastUtils.success('Задание создано со статусом «Новое». Добавьте фото и опубликуйте')
				onCreated(res.row.id)
			} else {
				await update({ id: id as number, body: form }).unwrap()
				toastUtils.success('Сохранено')
			}
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	const [remove, { isLoading: removing }] = useDeleteOpsGigMutation()
	const del = async () => {
		if (!(await confirmDelete({ title: 'Удалить «' + view?.row.title + '»?', text: 'Фото и отклики тоже удалятся. Вернуть нельзя — если сомневаетесь, лучше уберите в архив.' }))) return
		try {
			await remove(id as number).unwrap()
			toastUtils.success('Задание удалено')
			onClose()
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	const act = async (action: string, ask?: string) => {
		const comment = ask ? window.prompt(ask) : undefined
		if (ask && !comment?.trim()) return
		try {
			const r = await setStatus({ id: id as number, action, comment: comment || undefined }).unwrap()
			toastUtils.success(r.row.status === 'PENDING_REVIEW' ? 'Отправлено на проверку старшему оператору' : 'Статус: ' + GIG_STATUS[r.row.status].label)
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	const st = view?.row.status
	const live = st === 'ACTIVE' || st === 'HAS_RESPONSES'

	return (
		<Drawer anchor='right' open={id != null} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', md: 680 } } }}>
			<Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
					<Typography variant='h6' sx={{ fontWeight: 800, flex: 1 }}>{isNew ? 'Новое задание' : `Задание №${id}`}</Typography>
					{st && <Chip label={GIG_STATUS[st].label} color={GIG_STATUS[st].color} />}
					<Button onClick={onClose}>Закрыть</Button>
				</Box>
				{!isNew && (
					<Tabs value={tab} onChange={(_, v) => setTab(v)}>
						<Tab label='Задание' />
						<Tab label={`Отклики (${view?.row.responses ?? 0})`} />
					</Tabs>
				)}

				{tab === 1 && !isNew ? (
					<>
						<Typography variant='caption' color='text.secondary'>
							Кто нажал «Позвонить», WhatsApp или Telegram в карточке задания, либо написал заказчику через бота.
						</Typography>
						<ContactsTable items={responses} empty='Откликов пока нет' />
					</>
				) : (
					<>
						{isNew ? (
							<>
								<Paper variant='outlined' sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
									<Typography variant='subtitle2'>Заказчик</Typography>
									<ToggleButtonGroup size='small' exclusive value={ownerMode} onChange={(_, v) => v && setOwnerMode(v)}>
										<ToggleButton value='person'>Частное лицо</ToggleButton>
										<ToggleButton value='company'>Работодатель из списка</ToggleButton>
									</ToggleButtonGroup>
									{ownerMode === 'company' ? <CompanyPicker value={company} onChange={setCompany} /> : <OwnerPicker value={owner} onChange={setOwner} />}
								</Paper>
								<ConsentField method={consent.m} confirmed={consent.c} onChange={(m, c) => setConsent({ m, c })} />
							</>
						) : view && (
							<Typography variant='body2' color='text.secondary'>
								Заказчик: {personLabel(view.row.owner)} · создал {view.row.createdByName || 'сам пользователь'}
								{view.statusComment ? ` · ${view.statusComment}` : ''}
							</Typography>
						)}

						<TextField size='small' label='Название' placeholder='Нужны 2 грузчика на переезд' value={form.title} onChange={(e) => set('title', e.target.value)} />
						<TextField select size='small' label='Категория' value={form.category || ''} onChange={(e) => set('category', e.target.value)}>
							{pickable(cats?.gig, form.category).map((c) => <MenuItem key={c.code} value={c.code}>{c.title}</MenuItem>)}
						</TextField>
						<TextField size='small' multiline minRows={2} label='Описание' value={form.description || ''} onChange={(e) => set('description', e.target.value)} />
						<Box sx={{ display: 'flex', gap: 1.5 }}>
							<TextField select size='small' fullWidth label='Город' value={form.cityId ?? ''} onChange={(e) => set('cityId', Number(e.target.value))}>
								{dict?.cities.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
							</TextField>
							<TextField size='small' fullWidth label='Район' value={form.district || ''} onChange={(e) => set('district', e.target.value)} />
						</Box>
						<TextField size='small' label='Адрес' value={form.address || ''} onChange={(e) => set('address', e.target.value)} />
						<Box sx={{ display: 'flex', gap: 1.5 }}>
							<TextField size='small' type='date' label='Дата выполнения' InputLabelProps={{ shrink: true }} value={form.workDate || ''} onChange={(e) => set('workDate', e.target.value)} />
							<TextField size='small' fullWidth label='Время' placeholder='15:00, примерно 3 часа' value={form.timeText || ''} onChange={(e) => set('timeText', e.target.value)} />
							<TextField size='small' type='number' label='Исполнителей' sx={{ width: 140 }} value={form.peopleCount ?? ''} onChange={(e) => set('peopleCount', num(e.target.value))} />
						</Box>
						<Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
							<TextField size='small' type='number' label='Оплата, сом' value={form.pay ?? ''} onChange={(e) => set('pay', num(e.target.value))} />
							<TextField select size='small' label='Оплата' sx={{ minWidth: 170 }} value={form.payUnit || 'TOTAL'} onChange={(e) => set('payUnit', e.target.value)}>
								{Object.entries(PAY_UNIT).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
							</TextField>
							<FormControlLabel control={<Switch checked={!!form.urgent} onChange={(e) => set('urgent', e.target.checked)} />} label='Срочно' />
						</Box>
						<TextField size='small' label='Контактный телефон' placeholder='как у заказчика' value={form.phone || ''} onChange={(e) => set('phone', e.target.value)} />
						<TextField size='small' multiline minRows={2} label='Требования к исполнителю' value={form.requirements || ''} onChange={(e) => set('requirements', e.target.value)} />

						{view && (
							<PhotoStrip
								photos={view.photos}
								onAdd={async (file) => {
									try {
										await addPhoto({ id: view.row.id, file }).unwrap()
									} catch (e) {
										toastUtils.error(getErrorMessage(e))
									}
								}}
								onRemove={async (photoId) => {
									await deletePhoto({ id: view.row.id, photoId }).unwrap()
								}}
							/>
						)}
						{isNew && <Typography variant='caption' color='text.secondary'>Фото можно добавить после создания.</Typography>}

						<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
							<Button variant='contained' disabled={creating || saving || st === 'BLOCKED'} onClick={save}>{isNew ? 'Создать' : 'Сохранить'}</Button>
							{!isNew && st && st !== 'BLOCKED' && (
								<>
									{(st === 'NEW' || st === 'REJECTED' || st === 'ARCHIVED' || st === 'CANCELLED' || st === 'EXECUTOR_CHOSEN') && (
										<Button variant='outlined' color='success' onClick={() => act('PUBLISH')}>
											{senior ? 'Опубликовать' : 'Отправить на публикацию'}
										</Button>
									)}
									{st === 'PENDING_REVIEW' && senior && (
										<>
											<Button variant='outlined' color='success' onClick={() => act('APPROVE')}>Одобрить</Button>
											<Button variant='outlined' color='error' onClick={() => act('REJECT', 'Что исправить?')}>На исправление</Button>
										</>
									)}
									{live && <Button variant='outlined' onClick={() => act('EXECUTOR_CHOSEN')}>Исполнитель выбран</Button>}
									{(live || st === 'EXECUTOR_CHOSEN') && <Button variant='outlined' onClick={() => act('IN_PROGRESS')}>В процессе</Button>}
									{(live || st === 'EXECUTOR_CHOSEN' || st === 'IN_PROGRESS') && (
										<>
											<Button variant='outlined' color='secondary' onClick={() => act('DONE')}>Выполнено</Button>
											<Button color='inherit' onClick={() => act('CANCEL')}>Отменить</Button>
										</>
									)}
									{st !== 'ARCHIVED' && <Button color='inherit' onClick={() => act('ARCHIVE')}>В архив</Button>}
									{senior && <Button color='error' onClick={() => act('BLOCK', 'Причина блокировки?')}>Заблокировать</Button>}
								</>
							)}
							{st === 'BLOCKED' && senior && <Button variant='outlined' onClick={() => act('UNBLOCK')}>Разблокировать</Button>}
							{!isNew && senior && <Button color='error' disabled={removing} onClick={del}>Удалить навсегда</Button>}
						</Box>
						{view && <History items={view.history} />}
					</>
				)}
			</Box>
		</Drawer>
	)
}
