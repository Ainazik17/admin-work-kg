// Общие части форм оператора: выбор человека (существующий или новый по телефону), согласие, история изменений.
import React, { useEffect, useRef, useState } from 'react'
import { Box, Button, Checkbox, FormControlLabel, IconButton, MenuItem, Paper, Table, TableBody, TableCell, TableHead, TableRow, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import { CHANNEL_TITLE, CompanyRow, CONSENT_TITLE, ConsentMethod, HistoryItem, ListingContact, ListingPhoto, Owner, Person, useGetOpsCompaniesQuery, useLazySearchPeopleQuery } from '#entities/ops/api/api'
import { ACTION_TITLE } from './AuditPage'

export const dt = (s?: string | null) => (s ? new Date(s).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) : '—')

export const personLabel = (p?: Person | null) =>
	p ? `${p.name || 'Без имени'}${p.username ? ' @' + p.username : ''}${p.phone ? ' · ' + p.phone : ''}${p.registered ? '' : ' · ещё не в боте'}` : '—'

/** Чей профиль: найти зарегистрированного или ввести ФИО и телефон нового человека */
export const OwnerPicker: React.FC<{ value: Owner; onChange: (o: Owner) => void }> = ({ value, onChange }) => {
	const [mode, setMode] = useState<'find' | 'new'>(value.userId ? 'find' : 'new')
	const [q, setQ] = useState('')
	const [search, { data: found = [], isFetching }] = useLazySearchPeopleQuery()
	const [picked, setPicked] = useState<Person | null>(null)

	useEffect(() => {
		if (mode !== 'find' || q.trim().length < 2) return
		const t = setTimeout(() => search(q.trim()), 350)
		return () => clearTimeout(t)
	}, [q, mode])

	return (
		<Paper variant='outlined' sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
			<Typography variant='subtitle2'>Чья анкета</Typography>
			<ToggleButtonGroup size='small' exclusive value={mode} onChange={(_, v) => v && (setMode(v), onChange({}), setPicked(null))}>
				<ToggleButton value='new'>Новый человек</ToggleButton>
				<ToggleButton value='find'>Найти в системе</ToggleButton>
			</ToggleButtonGroup>
			{mode === 'new' ? (
				<>
					<TextField size='small' label='ФИО' value={value.fullName || ''} onChange={(e) => onChange({ ...value, fullName: e.target.value })} />
					<TextField size='small' label='Телефон' placeholder='0700 123 456' value={value.phone || ''}
						onChange={(e) => onChange({ ...value, phone: e.target.value })}
						helperText='Если человек с этим номером уже есть — анкета будет у него. Если нет — создадим запись, которая привяжется к его аккаунту, когда он зайдёт в бот с этим номером.' />
				</>
			) : picked ? (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
					<Typography variant='body2' sx={{ flex: 1 }}>{personLabel(picked)}</Typography>
					<Typography variant='caption' sx={{ cursor: 'pointer', textDecoration: 'underline' }} onClick={() => (setPicked(null), onChange({}))}>
						изменить
					</Typography>
				</Box>
			) : (
				<>
					<TextField size='small' label='Имя, телефон, @ник или Telegram ID' value={q} onChange={(e) => setQ(e.target.value)} />
					{isFetching && <Typography variant='caption'>Ищем…</Typography>}
					{found.map((p) => (
						<Box key={p.userId} sx={{ p: 1, borderRadius: 1, cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}
							onClick={() => (setPicked(p), onChange({ userId: p.userId }))}>
							<Typography variant='body2'>{personLabel(p)}</Typography>
						</Box>
					))}
				</>
			)}
		</Paper>
	)
}

/** Согласие человека — обязательно, когда оператор создаёт запись от его имени (ТЗ, п. 13) */
export const ConsentField: React.FC<{
	method?: ConsentMethod
	confirmed?: boolean
	onChange: (m: ConsentMethod | undefined, c: boolean) => void
}> = ({ method, confirmed, onChange }) => (
	<Paper variant='outlined' sx={{ p: 1.5, display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', bgcolor: confirmed ? undefined : 'rgba(255,193,7,0.08)' }}>
		<FormControlLabel
			control={<Checkbox checked={!!confirmed} onChange={(e) => onChange(method, e.target.checked)} />}
			label='Человек согласен, чтобы мы разместили его данные'
		/>
		<TextField select size='small' label='Как получено согласие' sx={{ minWidth: 200 }} value={method || ''}
			onChange={(e) => onChange(e.target.value as ConsentMethod, !!confirmed)}>
			{Object.entries(CONSENT_TITLE).map(([k, v]) => (
				<MenuItem key={k} value={k}>{v}</MenuItem>
			))}
		</TextField>
	</Paper>
)

export const History: React.FC<{ items: HistoryItem[] }> = ({ items }) =>
	items.length ? (
		<Box>
			<Typography variant='subtitle2' sx={{ mb: 0.5 }}>История изменений</Typography>
			{items.map((h, i) => (
				<Box key={i} sx={{ mb: 0.8 }}>
					<Typography variant='caption' color='text.secondary'>
						{dt(h.at)} · {h.who || 'система'} · {ACTION_TITLE[h.action] || h.action}
						{h.summary ? `: ${h.summary}` : ''}
					</Typography>
					{h.changes && (
						<Typography variant='caption' component='pre' sx={{ whiteSpace: 'pre-wrap', m: 0, pl: 1, color: 'text.secondary' }}>
							{h.changes}
						</Typography>
					)}
				</Box>
			))}
		</Box>
	) : null

/** Выбор работодателя из раздела «Работодатели» */
export const CompanyPicker: React.FC<{ value: CompanyRow | null; onChange: (c: CompanyRow | null) => void }> = ({ value, onChange }) => {
	const [q, setQ] = useState('')
	const { data } = useGetOpsCompaniesQuery({ q, status: 'ACTIVE', page: 0, size: 8 }, { skip: !!value || q.trim().length < 2 })
	return value ? (
		<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
			<Typography variant='body2' sx={{ flex: 1 }}>{value.name} · {value.contactName} · {value.contactPhone}</Typography>
			<Typography variant='caption' sx={{ cursor: 'pointer', textDecoration: 'underline' }} onClick={() => onChange(null)}>изменить</Typography>
		</Box>
	) : (
		<Box>
			<TextField size='small' fullWidth label='Найти работодателя: название, телефон' value={q} onChange={(e) => setQ(e.target.value)} />
			{data?.content.map((c) => (
				<Box key={c.id} sx={{ p: 1, borderRadius: 1, cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }} onClick={() => onChange(c)}>
					<Typography variant='body2'>{c.name} · {c.city || ''} · {c.contactPhone || ''}</Typography>
				</Box>
			))}
		</Box>
	)
}


/** Фото объявления: лента с удалением и кнопка загрузки (до 10 шт.) */
export const PhotoStrip: React.FC<{
	photos: ListingPhoto[]
	onAdd: (file: File) => Promise<void>
	onRemove: (photoId: number) => Promise<void>
	title?: string
}> = ({ photos, onAdd, onRemove, title = 'Фотографии' }) => {
	const input = useRef<HTMLInputElement>(null)
	const [busy, setBusy] = useState(false)
	return (
		<Box>
			<Typography variant='subtitle2' sx={{ mb: 0.5 }}>{title} ({photos.length}/10)</Typography>
			<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
				{photos.map((p) => (
					<Box key={p.id} sx={{ position: 'relative' }}>
						<a href={p.url} target='_blank' rel='noreferrer'>
							<Box component='img' src={p.url} sx={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 1, display: 'block' }} />
						</a>
						<IconButton size='small' sx={{ position: 'absolute', top: 2, right: 2, bgcolor: 'rgba(0,0,0,.55)', color: '#fff', width: 22, height: 22, fontSize: 14 }}
							onClick={async () => {
								if (!window.confirm('Удалить фото?')) return
								await onRemove(p.id)
							}}>
							×
						</IconButton>
					</Box>
				))}
				{photos.length < 10 && (
					<Button variant='outlined' disabled={busy} sx={{ width: 96, height: 96 }} onClick={() => input.current?.click()}>
						{busy ? '…' : '+ Фото'}
					</Button>
				)}
				<input ref={input} hidden type='file' accept='image/*' multiple onChange={async (e) => {
					const files = Array.from(e.target.files || []).slice(0, 10 - photos.length)
					e.target.value = ''
					setBusy(true)
					try {
						for (const f of files) await onAdd(f)
					} finally {
						setBusy(false)
					}
				}} />
			</Box>
		</Box>
	)
}

/** Отклики на задание / заявки на услугу: кто и как связался с автором */
export const ContactsTable: React.FC<{ items: ListingContact[]; empty: string }> = ({ items, empty }) => (
	<Paper variant='outlined'>
		<Table size='small'>
			<TableHead>
				<TableRow>
					<TableCell>Кто</TableCell>
					<TableCell>Телефон</TableCell>
					<TableCell>Как связался</TableCell>
					<TableCell>Раз</TableCell>
					<TableCell>Последний раз</TableCell>
				</TableRow>
			</TableHead>
			<TableBody>
				{items.map((c) => (
					<TableRow key={c.userId}>
						<TableCell>{c.name || 'Без имени'} {c.username ? `@${c.username}` : ''}</TableCell>
						<TableCell>{c.phone || '—'}</TableCell>
						<TableCell>{CHANNEL_TITLE[c.channel] || c.channel}</TableCell>
						<TableCell>{c.times}</TableCell>
						<TableCell>{dt(c.lastAt)}</TableCell>
					</TableRow>
				))}
				{!items.length && <TableRow><TableCell colSpan={5} align='center' sx={{ py: 3, color: 'text.secondary' }}>{empty}</TableCell></TableRow>}
			</TableBody>
		</Table>
	</Paper>
)
