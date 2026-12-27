// Соискатели (ТЗ, п. 3): поиск, создание анкеты оператором, правка, черновик → публикация → пауза → архив, история.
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
	ConsentMethod,
	Owner,
	ResumeRequest,
	ResumeStatus,
	useCreateOpsResumeMutation,
	useGetDictionaryQuery,
	useGetMeQuery,
	useGetOpsResumeQuery,
	useGetOpsResumesQuery,
	useResumePhotoMutation,
	useResumeStatusMutation,
	useUpdateOpsResumeMutation,
} from '#entities/ops/api/api'
import { toastUtils } from '#shared/lib/toster'
import { getErrorMessage } from '#shared/lib/error.helper'
import { ConsentField, dt, History, OwnerPicker, personLabel } from './shared'

export const RESUME_STATUS: Record<ResumeStatus, { label: string; color: 'default' | 'warning' | 'success' | 'info' | 'error' }> = {
	DRAFT: { label: 'Черновик', color: 'default' },
	PENDING_REVIEW: { label: 'На проверке', color: 'warning' },
	PUBLISHED: { label: 'Опубликована', color: 'success' },
	PAUSED: { label: 'Приостановлена', color: 'info' },
	ARCHIVED: { label: 'Архив', color: 'default' },
	REJECTED: { label: 'На исправление', color: 'error' },
}

export const SeekersPage: React.FC = () => {
	const [f, setF] = useState({ q: '', status: '', cityId: '' as number | '', byOperators: false })
	const [page, setPage] = useState(0)
	const [openId, setOpenId] = useState<number | 'new' | null>(null)
	const { data: dict } = useGetDictionaryQuery()
	const { data, isFetching } = useGetOpsResumesQuery({ ...f, page, size: 20 })
	const set = (k: keyof typeof f, v: any) => {
		setPage(0)
		setF((p) => ({ ...p, [k]: v }))
	}

	return (
		<Box sx={{ p: { xs: 1, md: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
				<Typography variant='h5' sx={{ fontWeight: 800, flex: 1 }}>Соискатели</Typography>
				<Button variant='contained' onClick={() => setOpenId('new')}>+ Создать анкету</Button>
			</Box>
			<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
				<TextField size='small' label='Поиск: ФИО, телефон, ID, @ник' sx={{ minWidth: 260 }} value={f.q} onChange={(e) => set('q', e.target.value)} />
				<TextField select size='small' label='Статус' sx={{ minWidth: 170 }} value={f.status} onChange={(e) => set('status', e.target.value)}>
					<MenuItem value=''>Все</MenuItem>
					{Object.entries(RESUME_STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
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
								<TableCell>ФИО</TableCell>
								<TableCell>Профессия</TableCell>
								<TableCell>Город</TableCell>
								<TableCell>Статус</TableCell>
								<TableCell>Кто создал</TableCell>
								<TableCell>Дата</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{data?.content.map((r) => (
								<TableRow key={r.id} hover sx={{ cursor: 'pointer' }} onClick={() => setOpenId(r.id)}>
									<TableCell>{r.id}</TableCell>
									<TableCell>
										{r.name}
										<Typography variant='caption' display='block' color='text.secondary'>
											{r.phone} {r.owner.registered ? '' : '· ещё не в боте'}
										</Typography>
									</TableCell>
									<TableCell>{r.subcategory || r.category}</TableCell>
									<TableCell>{r.city}</TableCell>
									<TableCell><Chip size='small' label={RESUME_STATUS[r.status].label} color={RESUME_STATUS[r.status].color} /></TableCell>
									<TableCell>{r.createdByName || 'сам пользователь'}</TableCell>
									<TableCell>{dt(r.createdAt)}</TableCell>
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
			<ResumeDrawer id={openId} onClose={() => setOpenId(null)} onCreated={(id) => setOpenId(id)} />
		</Box>
	)
}

const EMPTY: ResumeRequest = { name: '', phone: '', education: '', desiredSalary: '', workSchedule: '', description: '' }

const ResumeDrawer: React.FC<{ id: number | 'new' | null; onClose: () => void; onCreated: (id: number) => void }> = ({ id, onClose, onCreated }) => {
	const isNew = id === 'new'
	const { data: view } = useGetOpsResumeQuery(id as number, { skip: id == null || isNew })
	const { data: dict } = useGetDictionaryQuery()
	const { data: me } = useGetMeQuery()
	const senior = !!me?.permissions.includes('audit.all')
	const [create, { isLoading: creating }] = useCreateOpsResumeMutation()
	const [update, { isLoading: saving }] = useUpdateOpsResumeMutation()
	const [setStatus] = useResumeStatusMutation()
	const [uploadPhoto] = useResumePhotoMutation()
	const [form, setForm] = useState<ResumeRequest>(EMPTY)
	const [owner, setOwner] = useState<Owner>({})
	const [consent, setConsent] = useState<{ m?: ConsentMethod; c: boolean }>({ c: false })

	useEffect(() => {
		if (isNew) {
			setForm(EMPTY)
			setOwner({})
			setConsent({ c: false })
		} else if (view) {
			setForm({
				name: view.row.name, phone: view.row.phone || '', cityId: view.cityId, categoryId: view.categoryId, subcategoryId: view.subcategoryId,
				experience: view.row.experience ?? null, education: view.education || '', age: view.row.age ?? null, gender: view.gender,
				desiredSalary: view.desiredSalary || '', workSchedule: view.workSchedule || '', description: view.description || '',
			})
		}
	}, [id, view?.row.id, view?.row.updatedAt])

	const set = (k: keyof ResumeRequest, v: any) => setForm((p) => ({ ...p, [k]: v }))
	const num = (v: string) => (v === '' ? null : Number(v))

	const save = async () => {
		try {
			if (isNew) {
				const res = await create({ ...form, owner, consentMethod: consent.m, consentConfirmed: consent.c }).unwrap()
				toastUtils.success('Анкета создана как черновик')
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
			toastUtils.success(r.row.status === 'PENDING_REVIEW' ? 'Отправлено на проверку старшему оператору' : 'Статус: ' + RESUME_STATUS[r.row.status].label)
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	const st = view?.row.status
	const subs = dict?.subcategories.filter((s) => !form.categoryId || s.parentId === form.categoryId) || []

	return (
		<Drawer anchor='right' open={id != null} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', md: 640 } } }}>
			<Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
					<Typography variant='h6' sx={{ fontWeight: 800, flex: 1 }}>{isNew ? 'Новая анкета' : `Анкета №${id}`}</Typography>
					{st && <Chip label={RESUME_STATUS[st].label} color={RESUME_STATUS[st].color} />}
					<Button onClick={onClose}>Закрыть</Button>
				</Box>

				{isNew ? (
					<>
						<OwnerPicker value={owner} onChange={setOwner} />
						<ConsentField method={consent.m} confirmed={consent.c} onChange={(m, c) => setConsent({ m, c })} />
					</>
				) : view && (
					<Typography variant='body2' color='text.secondary'>
						Владелец: {personLabel(view.row.owner)} · создал {view.row.createdByName || 'сам пользователь'}
						{view.consentMethod ? ` · согласие: ${view.consentMethod}` : ''}
						{view.moderationComment ? ` · комментарий: ${view.moderationComment}` : ''}
					</Typography>
				)}

				{!isNew && view && (
					<Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
						{view.photoUrl ? <img src={view.photoUrl} style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 12 }} /> : null}
						<Button component='label' size='small' variant='outlined'>
							{view.photoUrl ? 'Сменить фото' : 'Добавить фото'}
							<input hidden type='file' accept='image/*' onChange={async (e) => {
								const file = e.target.files?.[0]
								e.target.value = ''
								if (!file) return
								try {
									await uploadPhoto({ id: id as number, file }).unwrap()
									toastUtils.success('Фото загружено')
								} catch (err) {
									toastUtils.error(getErrorMessage(err))
								}
							}} />
						</Button>
					</Box>
				)}

				<TextField size='small' label='ФИО' value={form.name} onChange={(e) => set('name', e.target.value)} />
				<TextField size='small' label='Телефон для работодателей' placeholder='как у владельца' value={form.phone || ''} onChange={(e) => set('phone', e.target.value)} />
				<Box sx={{ display: 'flex', gap: 1.5 }}>
					<TextField select size='small' fullWidth label='Город' value={form.cityId ?? ''} onChange={(e) => set('cityId', Number(e.target.value))}>
						{dict?.cities.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
					</TextField>
					<TextField size='small' type='number' label='Возраст' sx={{ width: 120 }} value={form.age ?? ''} onChange={(e) => set('age', num(e.target.value))} />
				</Box>
				<Box sx={{ display: 'flex', gap: 1.5 }}>
					<TextField select size='small' fullWidth label='Категория' value={form.categoryId ?? ''}
						onChange={(e) => setForm((p) => ({ ...p, categoryId: Number(e.target.value), subcategoryId: undefined }))}>
						{dict?.categories.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
					</TextField>
					<TextField select size='small' fullWidth label='Профессия' value={form.subcategoryId ?? ''} onChange={(e) => set('subcategoryId', Number(e.target.value))}>
						{subs.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
					</TextField>
				</Box>
				<Box sx={{ display: 'flex', gap: 1.5 }}>
					<TextField size='small' type='number' label='Опыт, лет' sx={{ width: 140 }} value={form.experience ?? ''} onChange={(e) => set('experience', num(e.target.value))} />
					<TextField size='small' fullWidth label='Образование' value={form.education || ''} onChange={(e) => set('education', e.target.value)} />
				</Box>
				<Box sx={{ display: 'flex', gap: 1.5 }}>
					<TextField size='small' fullWidth label='Желаемая зарплата' value={form.desiredSalary || ''} onChange={(e) => set('desiredSalary', e.target.value)} />
					<TextField size='small' fullWidth label='График работы' value={form.workSchedule || ''} onChange={(e) => set('workSchedule', e.target.value)} />
				</Box>
				<TextField size='small' multiline minRows={3} label='Дополнительная информация' value={form.description || ''} onChange={(e) => set('description', e.target.value)} />

				<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
					<Button variant='contained' disabled={creating || saving} onClick={save}>{isNew ? 'Создать черновик' : 'Сохранить'}</Button>
					{!isNew && st && (
						<>
							{(st === 'DRAFT' || st === 'REJECTED' || st === 'PAUSED') && (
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
							{st === 'PUBLISHED' && <Button variant='outlined' onClick={() => act('PAUSE')}>Приостановить</Button>}
							{st !== 'ARCHIVED' && <Button color='inherit' onClick={() => act('ARCHIVE')}>В архив</Button>}
							{st === 'ARCHIVED' && senior && <Button onClick={() => act('DRAFT')}>Вернуть из архива</Button>}
						</>
					)}
				</Box>
				{view && <History items={view.history} />}
			</Box>
		</Drawer>
	)
}
