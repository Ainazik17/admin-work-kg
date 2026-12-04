// Работодатели (ТЗ, п. 4): поиск, создание оператором, правка, проверка, блокировка, архив, история.
import React, { useEffect, useState } from 'react'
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
	CompanyRequest,
	CompanyStatus,
	ConsentMethod,
	Owner,
	useCompanyStatusMutation,
	useCreateOpsCompanyMutation,
	useGetDictionaryQuery,
	useGetMeQuery,
	useGetOpsCompaniesQuery,
	useGetOpsCompanyQuery,
	useUpdateOpsCompanyMutation,
} from '#entities/ops/api/api'
import { toastUtils } from '#shared/lib/toster'
import { getErrorMessage } from '#shared/lib/error.helper'
import { ConsentField, dt, History, OwnerPicker, personLabel } from './shared'

const STATUS: Record<CompanyStatus, { label: string; color: 'default' | 'warning' | 'success' | 'error' }> = {
	ACTIVE: { label: 'Активен', color: 'success' },
	PENDING_REVIEW: { label: 'На проверке', color: 'warning' },
	BLOCKED: { label: 'Заблокирован', color: 'error' },
	ARCHIVED: { label: 'Архив', color: 'default' },
}

export const EmployersPage: React.FC = () => {
	const [f, setF] = useState({ q: '', status: '', verified: '', cityId: '' as number | '' })
	const [page, setPage] = useState(0)
	const [openId, setOpenId] = useState<number | 'new' | null>(null)
	const { data: dict } = useGetDictionaryQuery()
	const { data, isFetching } = useGetOpsCompaniesQuery({ ...f, page, size: 20 })
	const set = (k: keyof typeof f, v: any) => {
		setPage(0)
		setF((p) => ({ ...p, [k]: v }))
	}

	return (
		<Box sx={{ p: { xs: 1, md: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
				<Typography variant='h5' sx={{ fontWeight: 800, flex: 1 }}>Работодатели</Typography>
				<Button variant='contained' onClick={() => setOpenId('new')}>+ Добавить работодателя</Button>
			</Box>
			<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
				<TextField size='small' label='Поиск: компания, представитель, телефон, ID' sx={{ minWidth: 280 }} value={f.q} onChange={(e) => set('q', e.target.value)} />
				<TextField select size='small' label='Статус' sx={{ minWidth: 160 }} value={f.status} onChange={(e) => set('status', e.target.value)}>
					<MenuItem value=''>Все</MenuItem>
					{Object.entries(STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
				</TextField>
				<TextField select size='small' label='Проверка' sx={{ minWidth: 150 }} value={f.verified} onChange={(e) => set('verified', e.target.value)}>
					<MenuItem value=''>Все</MenuItem>
					<MenuItem value='true'>Проверены</MenuItem>
					<MenuItem value='false'>Не проверены</MenuItem>
				</TextField>
				<TextField select size='small' label='Город' sx={{ minWidth: 160 }} value={f.cityId} onChange={(e) => set('cityId', e.target.value)}>
					<MenuItem value=''>Все</MenuItem>
					{dict?.cities.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
				</TextField>
				{isFetching && <CircularProgress size={20} />}
			</Box>
			<Paper>
				<TableContainer>
					<Table size='small'>
						<TableHead>
							<TableRow>
								<TableCell>№</TableCell>
								<TableCell>Компания</TableCell>
								<TableCell>Представитель</TableCell>
								<TableCell>Город</TableCell>
								<TableCell align='right'>Вакансий</TableCell>
								<TableCell>Статус</TableCell>
								<TableCell>Кто создал</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{data?.content.map((c) => (
								<TableRow key={c.id} hover sx={{ cursor: 'pointer' }} onClick={() => setOpenId(c.id)}>
									<TableCell>{c.id}</TableCell>
									<TableCell>
										{c.name} {c.verified && <Chip size='small' color='success' variant='outlined' label='проверен' sx={{ ml: 0.5 }} />}
										<Typography variant='caption' display='block' color='text.secondary'>{c.sphere}</Typography>
									</TableCell>
									<TableCell>
										{c.contactName || c.owner.name}
										<Typography variant='caption' display='block' color='text.secondary'>{c.contactPhone || c.owner.phone}</Typography>
									</TableCell>
									<TableCell>{c.city}</TableCell>
									<TableCell align='right'>{c.activeVacancies}</TableCell>
									<TableCell><Chip size='small' label={STATUS[c.status].label} color={STATUS[c.status].color} /></TableCell>
									<TableCell>{c.createdByName || 'сам пользователь'}</TableCell>
								</TableRow>
							))}
							{data && !data.content.length && (
								<TableRow><TableCell colSpan={7} align='center' sx={{ py: 4, color: 'text.secondary' }}>Ничего не найдено</TableCell></TableRow>
							)}
						</TableBody>
					</Table>
				</TableContainer>
			</Paper>
			{!!data?.totalPages && data.totalPages > 1 && <Pagination count={data.totalPages} page={page + 1} onChange={(_, p) => setPage(p - 1)} />}
			<CompanyDrawer id={openId} onClose={() => setOpenId(null)} onCreated={(id) => setOpenId(id)} />
		</Box>
	)
}

const EMPTY: CompanyRequest = { name: '', contactName: '', contactPhone: '', address: '', sphere: '', about: '' }

const CompanyDrawer: React.FC<{ id: number | 'new' | null; onClose: () => void; onCreated: (id: number) => void }> = ({ id, onClose, onCreated }) => {
	const isNew = id === 'new'
	const { data: view } = useGetOpsCompanyQuery(id as number, { skip: id == null || isNew })
	const { data: dict } = useGetDictionaryQuery()
	const { data: me } = useGetMeQuery()
	const senior = !!me?.permissions.includes('audit.all')
	const [create, { isLoading: creating }] = useCreateOpsCompanyMutation()
	const [update, { isLoading: saving }] = useUpdateOpsCompanyMutation()
	const [setStatus] = useCompanyStatusMutation()
	const [form, setForm] = useState<CompanyRequest>(EMPTY)
	const [owner, setOwner] = useState<Owner>({})
	const [consent, setConsent] = useState<{ m?: ConsentMethod; c: boolean }>({ c: false })

	useEffect(() => {
		if (isNew) {
			setForm(EMPTY)
			setOwner({})
			setConsent({ c: false })
		} else if (view) {
			setForm({
				name: view.row.name, contactName: view.row.contactName || '', contactPhone: view.row.contactPhone || '', cityId: view.cityId,
				address: view.address || '', sphere: view.row.sphere || '', about: view.about || '', type: view.type || undefined,
			})
		}
	}, [id, view?.row.id, view?.history.length])

	const set = (k: keyof CompanyRequest, v: any) => setForm((p) => ({ ...p, [k]: v }))

	const save = async () => {
		try {
			if (isNew) {
				// представитель = владелец, если человек новый
				const o = owner.userId ? owner : { fullName: owner.fullName || form.contactName, phone: owner.phone || form.contactPhone }
				const res = await create({ ...form, owner: o, consentMethod: consent.m, consentConfirmed: consent.c }).unwrap()
				toastUtils.success(res.row.status === 'PENDING_REVIEW' ? 'Создан, ждёт проверки старшим оператором' : 'Работодатель создан')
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
			await setStatus({ id: id as number, action, comment: comment || undefined }).unwrap()
			toastUtils.success('Готово')
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	const st = view?.row.status

	return (
		<Drawer anchor='right' open={id != null} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', md: 600 } } }}>
			<Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
					<Typography variant='h6' sx={{ fontWeight: 800, flex: 1 }}>{isNew ? 'Новый работодатель' : `Работодатель №${id}`}</Typography>
					{st && <Chip label={STATUS[st].label} color={STATUS[st].color} />}
					{view?.row.verified && <Chip variant='outlined' color='success' label='Проверен' />}
					<Button onClick={onClose}>Закрыть</Button>
				</Box>

				{isNew ? (
					<>
						<OwnerPicker value={owner} onChange={setOwner} />
						<ConsentField method={consent.m} confirmed={consent.c} onChange={(m, c) => setConsent({ m, c })} />
					</>
				) : view && (
					<Typography variant='body2' color='text.secondary'>
						Аккаунт: {personLabel(view.row.owner)} · создал {view.row.createdByName || 'сам пользователь'} · {dt(view.row.createdAt)}
						{view.statusComment ? ` · ${view.statusComment}` : ''}
					</Typography>
				)}

				<TextField size='small' label='Название компании' value={form.name} onChange={(e) => set('name', e.target.value)} />
				<Box sx={{ display: 'flex', gap: 1.5 }}>
					<TextField size='small' fullWidth label='ФИО представителя' value={form.contactName} onChange={(e) => set('contactName', e.target.value)} />
					<TextField size='small' fullWidth label='Телефон' value={form.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} />
				</Box>
				<Box sx={{ display: 'flex', gap: 1.5 }}>
					<TextField select size='small' fullWidth label='Город' value={form.cityId ?? ''} onChange={(e) => set('cityId', Number(e.target.value))}>
						{dict?.cities.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
					</TextField>
					<TextField size='small' fullWidth label='Сфера деятельности' value={form.sphere || ''} onChange={(e) => set('sphere', e.target.value)} />
				</Box>
				<TextField size='small' label='Адрес' value={form.address || ''} onChange={(e) => set('address', e.target.value)} />
				<TextField size='small' multiline minRows={3} label='Описание компании' value={form.about || ''} onChange={(e) => set('about', e.target.value)} />

				<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
					<Button variant='contained' disabled={creating || saving} onClick={save}>{isNew ? 'Создать' : 'Сохранить'}</Button>
					{!isNew && st && senior && (
						<>
							{st === 'PENDING_REVIEW' && (
								<>
									<Button variant='outlined' color='success' onClick={() => act('APPROVE')}>Одобрить</Button>
									<Button variant='outlined' color='error' onClick={() => act('REJECT', 'Причина отказа')}>Отклонить</Button>
								</>
							)}
							{st === 'ACTIVE' && !view?.row.verified && <Button variant='outlined' onClick={() => act('VERIFY')}>Отметить проверенным</Button>}
							{st === 'ACTIVE' && <Button color='error' onClick={() => act('BLOCK', 'Причина блокировки')}>Заблокировать</Button>}
							{(st === 'BLOCKED' || st === 'ARCHIVED') && <Button onClick={() => act('UNBLOCK')}>Восстановить</Button>}
							{st !== 'ARCHIVED' && <Button color='inherit' onClick={() => act('ARCHIVE')}>В архив</Button>}
						</>
					)}
				</Box>
				{!senior && !isNew && (
					<Typography variant='caption' color='text.secondary'>Проверку, блокировку и архивацию выполняет старший оператор.</Typography>
				)}
				{view && <History items={view.history} />}
			</Box>
		</Drawer>
	)
}
