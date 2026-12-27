// Одна форма для сферы, категории, профессии и категории разовых работ
import React, { useEffect, useState } from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Switch, TextField } from '@mui/material'
import { Names } from '#entities/categories/api/tree'

export type NameForm = {
	title: string
	/** Подсказка под названием: где это увидит человек */
	hint: string
	value: Names
	/** Переводы нужны только сферам, категориям и профессиям */
	translations: boolean
	spheres?: { id: number; name: string }[]
	save: (v: Names) => Promise<boolean>
}

export const NameDialog: React.FC<{ form: NameForm | null; onClose: () => void }> = ({ form, onClose }) => {
	const [v, setV] = useState<Names>({})
	const [tried, setTried] = useState(false)
	const [saving, setSaving] = useState(false)
	useEffect(() => {
		if (form) {
			setV(form.value)
			setTried(false)
		}
	}, [form])
	if (!form) return null

	const noName = !v.nameRu?.trim()
	const noSphere = !!form.spheres && !v.sphereId
	const submit = async (e: React.FormEvent) => {
		e.preventDefault()
		setTried(true)
		if (noName || noSphere || saving) return
		setSaving(true)
		const ok = await form.save(v)
		setSaving(false)
		if (ok) onClose()
	}

	return (
		<Dialog open onClose={onClose} fullWidth maxWidth='xs'>
			<form onSubmit={submit}>
				<DialogTitle sx={{ fontWeight: 700 }}>{form.title}</DialogTitle>
				<DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
					<TextField autoFocus sx={{ mt: 1 }} label='Название' value={v.nameRu || ''} error={tried && noName}
						helperText={tried && noName ? 'Напишите название' : form.hint} inputProps={{ maxLength: 100 }}
						onChange={(e) => setV({ ...v, nameRu: e.target.value })} />
					{form.spheres && (
						<TextField select label='Сфера' value={v.sphereId ?? ''} error={tried && noSphere}
							helperText={tried && noSphere ? 'Выберите сферу' : undefined}
							onChange={(e) => setV({ ...v, sphereId: Number(e.target.value) })}>
							{form.spheres.map((s) => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
						</TextField>
					)}
					{form.translations && (
						<>
							<TextField label='На кыргызском (необязательно)' value={v.nameKy || ''} inputProps={{ maxLength: 100 }}
								helperText='Если пусто — покажем русское название' onChange={(e) => setV({ ...v, nameKy: e.target.value })} />
							<TextField label='На английском (необязательно)' value={v.nameEn || ''} inputProps={{ maxLength: 100 }}
								onChange={(e) => setV({ ...v, nameEn: e.target.value })} />
						</>
					)}
					<FormControlLabel label='Показывать в приложении'
						control={<Switch checked={v.isActive !== false} onChange={(e) => setV({ ...v, isActive: e.target.checked })} />} />
				</DialogContent>
				<DialogActions sx={{ p: 2 }}>
					<Button color='inherit' onClick={onClose}>Отмена</Button>
					<Button type='submit' variant='contained' disabled={saving}>Сохранить</Button>
				</DialogActions>
			</form>
		</Dialog>
	)
}
