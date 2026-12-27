// Услуги (ТЗ, п. 7): карточки специалистов и компаний — создание, правка, публикация через проверку старшего,
// модерация, блокировка, архив, фото работ, заявки, отзывы и рейтинг. Это те же карточки «Мои услуги» из приложения.
import React, { useEffect, useState } from 'react'
import {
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
	Rating,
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
	PriceUnit,
	ServiceRequest,
	ServiceStatus,
	useAddServicePhotoMutation,
	useCreateOpsServiceMutation,
	useDeleteServicePhotoMutation,
	useGetDictionaryQuery,
	useGetListingCategoriesQuery,
	useGetMeQuery,
	useGetOpsServiceQuery,
	useGetOpsServicesQuery,
	useGetServiceRequestsQuery,
	pickable,
	useDeleteOpsServiceMutation,
	useServiceStatusMutation,
	useUpdateOpsServiceMutation,
} from '#entities/ops/api/api'
import { toastUtils } from '#shared/lib/toster'
import { confirmDelete } from '#shared/ui/confirm-dialog/ConfirmDialog'
import { getErrorMessage } from '#shared/lib/error.helper'
import { CompanyPicker, ConsentField, ContactsTable, dt, History, OwnerPicker, PhotoStrip, personLabel } from './shared'

export const SERVICE_STATUS: Record<ServiceStatus, { label: string; color: 'default' | 'warning' | 'success' | 'info' | 'error' }> = {
	DRAFT: { label: 'Черновик', color: 'default' },
	PENDING_REVIEW: { label: 'На проверке', color: 'warning' },
	PUBLISHED: { label: 'Опубликована', color: 'success' },
	PAUSED: { label: 'Скрыта', color: 'info' },
	ARCHIVED: { label: 'Архив', color: 'default' },
	REJECTED: { label: 'На исправление', color: 'error' },
	BLOCKED: { label: 'Заблокирована', color: 'error' },
}

const PRICE_UNIT: Record<PriceUnit, string> = { VISIT: 'за выезд / заказ', HOUR: 'за час', SHIFT: 'за смену' }
const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

export const ServicesOpsPage: React.FC = () => {
	const [f, setF] = useState({ q: '', status: '', category: '', cityId: '' as number | '', byOperators: false })
	const [page, setPage] = useState(0)
	const [openId, setOpenId] = useState<number | 'new' | null>(null)
	const { data: dict } = useGetDictionaryQuery()
	const { data: cats } = useGetListingCategoriesQuery()
	const { data, isFetching } = useGetOpsServicesQuery({ ...f, page, size: 20 })
	const { data: me } = useGetMeQuery()
	const senior = !!me?.permissions.includes('audit.all')
	const [setStatus, { isLoading: switching }] = useServiceStatusMutation()
	/** Быстро включить или выключить объявление, не открывая карточку */
	const toggle = async (id: number, on: boolean) => {
		try {
			const r = await setStatus({ id, action: on ? 'PUBLISH' : 'PAUSE' }).unwrap()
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
				<Typography variant='h5' sx={{ fontWeight: 800, flex: 1 }}>Услуги</Typography>
				<Button variant='contained' onClick={() => setOpenId('new')}>+ Добавить услугу</Button>
			</Box>
			<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
				<TextField size='small' label='Поиск: услуга, имя, навык, телефон, ID' sx={{ width: { xs: '100%', sm: 300 } }} value={f.q} onChange={(e) => set('q', e.target.value)} />
				<TextField select size='small' label='Статус' sx={{ minWidth: 170 }} value={f.status} onChange={(e) => set('status', e.target.value)}>
					<MenuItem value=''>Все</MenuItem>
					{Object.entries(SERVICE_STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
				</TextField>
				<TextField select size='small' label='Категория' sx={{ minWidth: 200 }} value={f.category} onChange={(e) => set('category', e.target.value)}>
					<MenuItem value=''>Все</MenuItem>
					{cats?.service.map((c) => <MenuItem key={c.code} value={c.code}>{c.title}</MenuItem>)}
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
								<TableCell>Услуга</TableCell>
								<TableCell>Категория</TableCell>
								<TableCell>Город</TableCell>
								<TableCell>Стоимость</TableCell>
								<TableCell>Рейтинг</TableCell>
								<TableCell>Статус</TableCell>
								<TableCell>В приложении</TableCell>
								<TableCell align='right'>Заявки</TableCell>
								<TableCell>Кто создал</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{data?.content.map((s) => (
								<TableRow key={s.id} hover sx={{ cursor: 'pointer' }} onClick={() => setOpenId(s.id)}>
									<TableCell>{s.id}</TableCell>
									<TableCell sx={{ maxWidth: 280 }}>
										{s.title}
										<Typography variant='caption' display='block' color='text.secondary'>{s.displayName || s.owner.name}</Typography>
									</TableCell>
									<TableCell>{s.categoryTitle || '—'}</TableCell>
									<TableCell>{s.city}</TableCell>
									<TableCell>{s.price}</TableCell>
									<TableCell>{s.rating != null ? `★ ${s.rating} (${s.reviews})` : s.reviews ? `${s.reviews} работ` : '—'}</TableCell>
									<TableCell><Chip size='small' label={SERVICE_STATUS[s.status].label} color={SERVICE_STATUS[s.status].color} /></TableCell>
									<TableCell onClick={(e) => e.stopPropagation()}>
										<Switch size='small' checked={s.status === 'PUBLISHED'} disabled={switching || s.status === 'BLOCKED' || (s.status === 'PENDING_REVIEW' && !senior)}
											inputProps={{ 'aria-label': `Показывать «${s.title}» в приложении` }} onChange={(e) => toggle(s.id, e.target.checked)} />
									</TableCell>
									<TableCell align='right'>{s.requests}</TableCell>
									<TableCell>{s.createdByName || 'сам пользователь'}</TableCell>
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
			<ServiceDrawer id={openId} onClose={() => setOpenId(null)} onCreated={(id) => setOpenId(id)} />
		</Box>
	)
}

const EMPTY: ServiceRequest = { title: '', description: '', displayName: '', district: '', phone: '', priceUnit: 'VISIT', experience: '', days: [...DAYS], scheduleNote: '', skills: [] }

const ServiceDrawer: React.FC<{ id: number | 'new' | null; onClose: () => void; onCreated: (id: number) => void }> = ({ id, onClose, onCreated }) => {
	const isNew = id === 'new'
	const [tab, setTab] = useState(0)
	const { data: view } = useGetOpsServiceQuery(id as number, { skip: id == null || isNew })
	const { data: requests = [] } = useGetServiceRequestsQuery(id as number, { skip: id == null || isNew || tab !== 1 })
	const { data: dict } = useGetDictionaryQuery()
	const { data: cats } = useGetListingCategoriesQuery()
	const { data: me } = useGetMeQuery()
	const senior = !!me?.permissions.includes('audit.all')
	const [create, { isLoading: creating }] = useCreateOpsServiceMutation()
	const [update, { isLoading: saving }] = useUpdateOpsServiceMutation()
	const [setStatus] = useServiceStatusMutation()
	const [addPhoto] = useAddServicePhotoMutation()
	const [deletePhoto] = useDeleteServicePhotoMutation()
	const [form, setForm] = useState<ServiceRequest>(EMPTY)
	const [skillsText, setSkillsText] = useState('')
	const [negotiable, setNegotiable] = useState(false)
	const [ownerMode, setOwnerMode] = useState<'company' | 'person'>('person')
	const [company, setCompany] = useState<CompanyRow | null>(null)
	const [owner, setOwner] = useState<Owner>({})
	const [consent, setConsent] = useState<{ m?: ConsentMethod; c: boolean }>({ c: false })

	useEffect(() => {
		setTab(0)
		if (isNew) {
			setForm(EMPTY)
			setSkillsText('')
			setNegotiable(false)
			setCompany(null)
			setOwner({})
			setConsent({ c: false })
		} else if (view) {
			setForm({
				title: view.row.title, category: view.row.category || undefined, description: view.description || '',
				displayName: view.row.displayName || '', cityId: view.cityId, district: view.district || '', phone: view.phone || '',
				price: view.price ?? null, priceUnit: view.priceUnit || 'VISIT', experience: view.experience || '', days: view.days,
				scheduleNote: view.scheduleNote || '',
			})
			setSkillsText(view.skills.join(', '))
			setNegotiable(view.price == null)
		}
	}, [id, view?.row.id, view?.history.length])

	const set = (k: keyof ServiceRequest, v: any) => setForm((p) => ({ ...p, [k]: v }))

	const save = async () => {
		const body: ServiceRequest = {
			...form,
			price: negotiable ? null : form.price,
			skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
		}
		if (!negotiable && !body.price) return toastUtils.error('Укажите стоимость или отметьте «Договорная»')
		try {
			if (isNew) {
				body.consentMethod = consent.m
				body.consentConfirmed = consent.c
				if (ownerMode === 'company') {
					if (!company) return toastUtils.error('Выберите компанию')
					body.companyId = company.id
					if (!body.displayName) body.displayName = company.name
				} else {
					body.owner = owner
				}
				const res = await create(body).unwrap()
				toastUtils.success('Карточка создана как черновик. Добавьте фото работ и опубликуйте')
				onCreated(res.row.id)
			} else {
				await update({ id: id as number, body }).unwrap()
				toastUtils.success('Сохранено')
			}
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	const [remove, { isLoading: removing }] = useDeleteOpsServiceMutation()
	const del = async () => {
		if (!(await confirmDelete({ title: 'Удалить «' + view?.row.title + '»?', text: 'Фото и отклики тоже удалятся. Вернуть нельзя — если сомневаетесь, лучше скройте.' }))) return
		try {
			await remove(id as number).unwrap()
			toastUtils.success('Услуга удалена')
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
			toastUtils.success(r.row.status === 'PENDING_REVIEW' ? 'Отправлено на проверку старшему оператору' : 'Статус: ' + SERVICE_STATUS[r.row.status].label)
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	const st = view?.row.status

	return (
		<Drawer anchor='right' open={id != null} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', md: 680 } } }}>
			<Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
					<Typography variant='h6' sx={{ fontWeight: 800, flex: 1 }}>{isNew ? 'Новая услуга' : `Услуга №${id}`}</Typography>
					{st && <Chip label={SERVICE_STATUS[st].label} color={SERVICE_STATUS[st].color} />}
					<Button onClick={onClose}>Закрыть</Button>
				</Box>
				{!isNew && (
					<Tabs value={tab} onChange={(_, v) => setTab(v)}>
						<Tab label='Карточка' />
						<Tab label={`Заявки (${view?.row.requests ?? 0})`} />
						<Tab label={`Отзывы (${view?.reviewList.length ?? 0})`} />
					</Tabs>
				)}

				{tab === 1 && !isNew ? (
					<>
						<Typography variant='caption' color='text.secondary'>
							Кто нажал «Позвонить», WhatsApp или Telegram в карточке специалиста, либо написал ему через бота.
						</Typography>
						<ContactsTable items={requests} empty='Заявок пока нет' />
					</>
				) : tab === 2 && view ? (
					<>
						<Typography variant='body2'>
							Рейтинг: {view.row.rating != null ? <b>★ {view.row.rating}</b> : 'ещё нет оценок'} · подтверждённых работ: {view.row.reviews}
						</Typography>
						<Typography variant='caption' color='text.secondary'>
							Оценки заказчиков по работам, которые обе стороны подтвердили в WORK KG.
						</Typography>
						{view.reviewList.map((r) => (
							<Paper key={r.dealId} variant='outlined' sx={{ p: 1.5 }}>
								<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
									<Rating size='small' readOnly value={r.stars ?? 0} />
									<Typography variant='body2' sx={{ flex: 1 }}>{r.author || 'Заказчик'} · {r.work}</Typography>
									<Typography variant='caption' color='text.secondary'>{dt(r.at)}</Typography>
								</Box>
								{(r.punctual || r.quality || r.communication) && (
									<Typography variant='caption' color='text.secondary'>
										Пунктуальность {r.punctual ?? '—'} · Качество {r.quality ?? '—'} · Общение {r.communication ?? '—'}
									</Typography>
								)}
								{r.text && <Typography variant='body2' sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>{r.text}</Typography>}
							</Paper>
						))}
						{!view.reviewList.length && <Typography color='text.secondary'>Отзывов пока нет</Typography>}
					</>
				) : (
					<>
						{isNew ? (
							<>
								<Paper variant='outlined' sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
									<Typography variant='subtitle2'>Чья услуга</Typography>
									<ToggleButtonGroup size='small' exclusive value={ownerMode} onChange={(_, v) => v && setOwnerMode(v)}>
										<ToggleButton value='person'>Специалист</ToggleButton>
										<ToggleButton value='company'>Компания из списка</ToggleButton>
									</ToggleButtonGroup>
									{ownerMode === 'company' ? <CompanyPicker value={company} onChange={setCompany} /> : <OwnerPicker value={owner} onChange={setOwner} />}
									<Typography variant='caption' color='text.secondary'>У человека может быть одна карточка услуг — если она уже есть, откройте её.</Typography>
								</Paper>
								<ConsentField method={consent.m} confirmed={consent.c} onChange={(m, c) => setConsent({ m, c })} />
							</>
						) : view && (
							<Typography variant='body2' color='text.secondary'>
								Аккаунт: {personLabel(view.row.owner)} · создал {view.row.createdByName || 'сам пользователь'}
								{view.statusComment ? ` · ${view.statusComment}` : ''}
							</Typography>
						)}

						<TextField size='small' label='Название услуги' placeholder='Электрик: проводка, розетки, щитки' value={form.title} onChange={(e) => set('title', e.target.value)} />
						<Box sx={{ display: 'flex', gap: 1.5 }}>
							<TextField select size='small' fullWidth label='Категория' value={form.category || ''} onChange={(e) => set('category', e.target.value)}>
								{pickable(cats?.service, form.category).map((c) => <MenuItem key={c.code} value={c.code}>{c.title}</MenuItem>)}
							</TextField>
							<TextField size='small' fullWidth label='Имя специалиста или компании' placeholder='как в профиле' value={form.displayName || ''} onChange={(e) => set('displayName', e.target.value)} />
						</Box>
						<TextField size='small' multiline minRows={3} label='Описание' value={form.description || ''} onChange={(e) => set('description', e.target.value)} />
						<TextField size='small' label='Навыки (через запятую)' placeholder='по умолчанию — название услуги' value={skillsText} onChange={(e) => setSkillsText(e.target.value)} />
						<Box sx={{ display: 'flex', gap: 1.5 }}>
							<TextField select size='small' fullWidth label='Город' value={form.cityId ?? ''} onChange={(e) => set('cityId', Number(e.target.value))}>
								{dict?.cities.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
							</TextField>
							<TextField size='small' fullWidth label='Район обслуживания' value={form.district || ''} onChange={(e) => set('district', e.target.value)} />
						</Box>
						<TextField size='small' label='Контактный номер' placeholder='как у специалиста' value={form.phone || ''} onChange={(e) => set('phone', e.target.value)} />
						<Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
							<TextField size='small' type='number' label='Стоимость, сом' disabled={negotiable} value={negotiable ? '' : form.price ?? ''}
								onChange={(e) => set('price', e.target.value === '' ? null : Number(e.target.value))} />
							<TextField select size='small' label='За' sx={{ minWidth: 170 }} disabled={negotiable} value={form.priceUnit || 'VISIT'} onChange={(e) => set('priceUnit', e.target.value)}>
								{Object.entries(PRICE_UNIT).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
							</TextField>
							<FormControlLabel control={<Checkbox checked={negotiable} onChange={(e) => setNegotiable(e.target.checked)} />} label='Договорная' />
						</Box>
						<TextField size='small' label='Опыт работы' placeholder='8 лет, 200+ объектов' value={form.experience || ''} onChange={(e) => set('experience', e.target.value)} />
						<Box>
							<Typography variant='subtitle2'>График доступности</Typography>
							<ToggleButtonGroup size='small' value={form.days} onChange={(_, v) => set('days', DAYS.filter((x) => v.includes(x)))}>
								{DAYS.map((x) => <ToggleButton key={x} value={x}>{x}</ToggleButton>)}
							</ToggleButtonGroup>
							<TextField size='small' fullWidth sx={{ mt: 1 }} label='Время' placeholder='с 9:00 до 19:00' value={form.scheduleNote || ''} onChange={(e) => set('scheduleNote', e.target.value)} />
						</Box>

						{view && (
							<PhotoStrip
								title='Фотографии работ'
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
						{isNew && <Typography variant='caption' color='text.secondary'>Фото работ можно добавить после создания.</Typography>}

						<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
							<Button variant='contained' disabled={creating || saving || st === 'BLOCKED'} onClick={save}>{isNew ? 'Создать черновик' : 'Сохранить'}</Button>
							{!isNew && st && st !== 'BLOCKED' && (
								<>
									{(st === 'DRAFT' || st === 'REJECTED' || st === 'PAUSED' || st === 'ARCHIVED') && (
										<Button variant='outlined' color='success' onClick={() => act('PUBLISH')}>{senior ? 'Опубликовать' : 'Отправить на публикацию'}</Button>
									)}
									{st === 'PENDING_REVIEW' && senior && (
										<>
											<Button variant='outlined' color='success' onClick={() => act('APPROVE')}>Одобрить</Button>
											<Button variant='outlined' color='error' onClick={() => act('REJECT', 'Что исправить?')}>На исправление</Button>
										</>
									)}
									{st === 'PUBLISHED' && <Button variant='outlined' onClick={() => act('PAUSE')}>Скрыть</Button>}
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
