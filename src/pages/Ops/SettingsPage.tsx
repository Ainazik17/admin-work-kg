// Настройки платформы (ТЗ, п. 14) — меняет только администратор. Значения действуют сразу, без выкладки,
// каждое изменение записывается в журнал действий. Пустое поле — вернуть значение по умолчанию.
import React, { useEffect, useMemo, useState } from 'react'
import { Box, Button, Chip, FormControlLabel, Paper, Switch, TextField, Typography } from '@mui/material'
import { SettingItem, useGetSettingsQuery, useUpdateSettingsMutation } from '#entities/ops/api/api'
import { toastUtils } from '#shared/lib/toster'
import { getErrorMessage } from '#shared/lib/error.helper'
import { dt } from './shared'

export const SettingsPage: React.FC = () => {
	const { data = [], isLoading } = useGetSettingsQuery()
	const [save, { isLoading: saving }] = useUpdateSettingsMutation()
	const [draft, setDraft] = useState<Record<string, string>>({})

	useEffect(() => {
		const d: Record<string, string> = {}
		data.forEach((s) => (d[s.key] = s.value))
		setDraft(d)
	}, [data])

	const groups = useMemo(() => {
		const m = new Map<string, SettingItem[]>()
		data.forEach((s) => m.set(s.group, [...(m.get(s.group) || []), s]))
		return [...m.entries()]
	}, [data])

	const changed = data.filter((s) => (draft[s.key] ?? '') !== s.value)

	const submit = async () => {
		const body: Record<string, string> = {}
		changed.forEach((s) => (body[s.key] = draft[s.key] ?? ''))
		try {
			await save(body).unwrap()
			toastUtils.success('Настройки сохранены')
		} catch (e) {
			toastUtils.error(getErrorMessage(e))
		}
	}

	return (
		<Box sx={{ p: { xs: 1, md: 3 }, display: 'flex', flexDirection: 'column', gap: 2, maxWidth: 900 }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
				<Typography variant='h5' sx={{ fontWeight: 800, flex: 1 }}>Настройки</Typography>
				<Button variant='contained' disabled={!changed.length || saving} onClick={submit}>
					Сохранить{changed.length ? ` (${changed.length})` : ''}
				</Button>
			</Box>
			<Typography variant='body2' color='text.secondary'>
				Действуют сразу, без выкладки новой версии. Каждое изменение видно в журнале действий и в финансовом контроле.
				Очистите поле, чтобы вернуть значение по умолчанию.
			</Typography>
			{isLoading && <Typography>Загрузка…</Typography>}
			{groups.map(([group, items]) => (
				<Paper key={group} sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
					<Typography variant='subtitle1' sx={{ fontWeight: 700 }}>{group}</Typography>
					{items.map((s) => (
						<Box key={s.key} sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', flexWrap: 'wrap' }}>
							<Box sx={{ flex: '1 1 300px' }}>
								<Typography variant='body2' sx={{ fontWeight: 600 }}>
									{s.title} {s.changed && <Chip size='small' label='изменено' sx={{ ml: 1 }} />}
								</Typography>
								{s.hint && <Typography variant='caption' color='text.secondary' display='block'>{s.hint}</Typography>}
								<Typography variant='caption' color='text.secondary'>
									По умолчанию: {s.type === 'BOOL' ? (s.defaultValue === 'true' ? 'включено' : 'выключено') : s.defaultValue || '—'}
									{s.updatedAt ? ` · изменено ${dt(s.updatedAt)}` : ''}
								</Typography>
							</Box>
							{s.type === 'BOOL' ? (
								<FormControlLabel label={draft[s.key] === 'true' ? 'Включено' : 'Выключено'}
									control={<Switch checked={draft[s.key] === 'true'} onChange={(e) => setDraft((d) => ({ ...d, [s.key]: String(e.target.checked) }))} />} />
							) : (
								<TextField size='small' sx={{ width: 220 }} type={s.type === 'INT' ? 'number' : 'text'}
									inputProps={s.type === 'INT' ? { min: s.min ?? undefined, max: s.max ?? undefined } : undefined}
									helperText={s.type === 'INT' && s.min != null ? `от ${s.min} до ${s.max}` : undefined}
									value={draft[s.key] ?? ''} onChange={(e) => setDraft((d) => ({ ...d, [s.key]: e.target.value }))} />
							)}
						</Box>
					))}
				</Paper>
			))}
		</Box>
	)
}
