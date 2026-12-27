// Категории: «Вакансии и резюме» (сферы → категории → профессии), «Разовые работы», «Услуги мастеров».
// Изменения сразу видны в приложении. Занятое объявлениями не удаляется — его можно скрыть.
import React, { useState } from 'react'
import { Accordion, AccordionDetails, AccordionSummary, Alert, Box, Button, Chip, CircularProgress, IconButton, Paper, Switch, Tab, Tabs, Tooltip, Typography } from '@mui/material'
import { Add, DeleteOutline, EditOutlined, ExpandMore } from '@mui/icons-material'
import {
	CategoryNode,
	Level,
	ListingCategory,
	ListingKind,
	Names,
	ProfessionNode,
	SphereNode,
	useDeleteListingCategoryMutation,
	useDeleteNodeMutation,
	useGetCategoryTreeQuery,
	useGetListingCategoriesAdminQuery,
	useSaveListingCategoryMutation,
	useSaveNodeMutation,
} from '#entities/categories/api/tree'
import { toastUtils } from '#shared/lib/toster'
import { getErrorMessage } from '#shared/lib/error.helper'
import { confirmDelete } from '#shared/ui/confirm-dialog/ConfirmDialog'
import { NameDialog, NameForm } from './NameDialog'

type Tabs3 = 'jobs' | ListingKind

/** Выполнить и показать понятный результат */
const run = async (action: () => Promise<unknown>, done: string) => {
	try {
		await action()
		toastUtils.success(done)
		return true
	} catch (e) {
		toastUtils.error(getErrorMessage(e))
		return false
	}
}

const RowActions: React.FC<{ name: string; active: boolean; used?: number; onToggle: (v: boolean) => void; onEdit: () => void; onDelete: () => void }> = ({ name, active, used, onToggle, onEdit, onDelete }) => (
	<Box sx={{ display: 'flex', alignItems: 'center', flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
		{used != null && (
			<Tooltip title='Сколько объявлений с этой категорией'>
				<Chip size='small' variant='outlined' label={used} sx={{ mr: 0.5 }} />
			</Tooltip>
		)}
		<Tooltip title={active ? 'Видно в приложении — нажмите, чтобы скрыть' : 'Скрыто — нажмите, чтобы показать'}>
			<Switch size='small' checked={active} onChange={(e) => onToggle(e.target.checked)} inputProps={{ 'aria-label': `Показывать «${name}»` }} />
		</Tooltip>
		<Tooltip title='Изменить'>
			<IconButton size='small' aria-label={`Изменить «${name}»`} onClick={onEdit}><EditOutlined fontSize='small' /></IconButton>
		</Tooltip>
		<Tooltip title='Удалить'>
			<IconButton size='small' color='error' aria-label={`Удалить «${name}»`} onClick={onDelete}><DeleteOutline fontSize='small' /></IconButton>
		</Tooltip>
	</Box>
)

const Name: React.FC<{ children: React.ReactNode; active: boolean; bold?: boolean }> = ({ children, active, bold }) => (
	<Typography sx={{ flex: 1, minWidth: 0, fontWeight: bold ? 700 : 400, color: active ? 'text.primary' : 'text.disabled', overflowWrap: 'anywhere' }}>
		{children}{!active && ' · скрыто'}
	</Typography>
)

export const Categories: React.FC = () => {
	const [tab, setTab] = useState<Tabs3>('jobs')
	const [form, setForm] = useState<NameForm | null>(null)
	return (
		<Box sx={{ p: { xs: 1, md: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Box>
				<Typography variant='h5' sx={{ fontWeight: 800 }}>Категории</Typography>
				<Typography color='text.secondary'>Изменения появляются в приложении сразу.</Typography>
			</Box>
			<Tabs value={tab} onChange={(_, v) => setTab(v)} variant='scrollable'>
				<Tab value='jobs' label='Вакансии и резюме' />
				<Tab value='GIG' label='Разовые работы' />
				<Tab value='SERVICE' label='Услуги мастеров' />
			</Tabs>
			{tab === 'jobs' ? <JobTree openForm={setForm} /> : <ListingList key={tab} kind={tab} openForm={setForm} />}
			<NameDialog form={form} onClose={() => setForm(null)} />
		</Box>
	)
}

const LEVEL: Record<Level, { create: string; edit: string; hint: string; removed: string }> = {
	sphere: { create: 'Новая сфера', edit: 'Изменить сферу', hint: 'Например: Медицина', removed: 'Сфера удалена' },
	category: { create: 'Новая категория', edit: 'Изменить категорию', hint: 'Например: Клиники', removed: 'Категория удалена' },
	profession: { create: 'Новая профессия', edit: 'Изменить профессию', hint: 'Например: Медсестра', removed: 'Профессия удалена' },
}

const JobTree: React.FC<{ openForm: (f: NameForm) => void }> = ({ openForm }) => {
	const { data: tree = [], isLoading, isError, refetch } = useGetCategoryTreeQuery()
	const [save] = useSaveNodeMutation()
	const [remove] = useDeleteNodeMutation()
	const spheres = tree.filter((s) => s.id != null).map((s) => ({ id: s.id as number, name: s.nameRu }))

	const edit = (level: Level, node?: SphereNode | CategoryNode | ProfessionNode, parent?: { sphereId?: number; categoryId?: number }) =>
		openForm({
			title: node ? LEVEL[level].edit : LEVEL[level].create,
			hint: LEVEL[level].hint,
			translations: true,
			spheres: level === 'category' ? spheres : undefined,
			value: {
				nameRu: node?.nameRu || '', nameKy: node?.nameKy || '', nameEn: node?.nameEn || '', isActive: node?.isActive ?? true,
				sphereId: level === 'category' ? ((node as CategoryNode)?.sphereId ?? parent?.sphereId) : undefined,
			},
			save: (v: Names) => run(() => save({ level, id: node?.id ?? undefined, body: { ...v, categoryId: parent?.categoryId } }).unwrap(), 'Сохранено'),
		})
	const toggle = (level: Level, id: number, isActive: boolean) =>
		run(() => save({ level, id, body: { isActive } }).unwrap(), isActive ? 'Теперь видно в приложении' : 'Скрыто из приложения')
	const del = async (level: Level, id: number, name: string, text?: string) => {
		if (await confirmDelete({ title: `Удалить «${name}»?`, text: `${text || ''}Отменить удаление нельзя.` })) {
			await run(() => remove({ level, id }).unwrap(), LEVEL[level].removed)
		}
	}

	if (isLoading) return <CircularProgress />
	if (isError) return <Alert severity='error' action={<Button onClick={() => refetch()}>Повторить</Button>}>Не удалось загрузить категории</Alert>

	return (
		<>
			<Button variant='contained' startIcon={<Add />} sx={{ alignSelf: 'flex-start' }} onClick={() => edit('sphere')}>Добавить сферу</Button>
			<Box>
				{tree.map((s) => (
					<Accordion key={s.id ?? 'none'} disableGutters>
						<AccordionSummary component='div' expandIcon={<ExpandMore />} sx={{ '& .MuiAccordionSummary-content': { alignItems: 'center', gap: 1, minWidth: 0 } }}>
							<Name bold active={s.isActive || s.id == null}>{s.nameRu}</Name>
							{s.id != null && (
								<RowActions name={s.nameRu} active={s.isActive} onToggle={(v) => toggle('sphere', s.id!, v)} onEdit={() => edit('sphere', s)}
									onDelete={() => del('sphere', s.id!, s.nameRu)} />
							)}
						</AccordionSummary>
						<AccordionDetails sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
							{s.id == null && <Alert severity='warning'>Этих категорий не видно в приложении. Нажмите «Изменить» и выберите сферу.</Alert>}
							{s.id != null && !s.categories.length && <Alert severity='info'>Добавьте категорию — без неё сфера не появится в приложении.</Alert>}
							{s.categories.map((c) => (
								<Paper key={c.id} variant='outlined' sx={{ p: 1.5 }}>
									<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
										<Name bold active={c.isActive}>{c.nameRu}</Name>
										<RowActions name={c.nameRu} active={c.isActive} used={c.used} onToggle={(v) => toggle('category', c.id, v)} onEdit={() => edit('category', c)}
											onDelete={() => del('category', c.id, c.nameRu, 'Профессии внутри тоже удалятся. ')} />
									</Box>
									{c.professions.map((p) => (
										<Box key={p.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: { xs: 1, md: 3 } }}>
											<Name active={p.isActive}>{p.nameRu}</Name>
											<RowActions name={p.nameRu} active={p.isActive} used={p.used} onToggle={(v) => toggle('profession', p.id, v)}
												onEdit={() => edit('profession', p)} onDelete={() => del('profession', p.id, p.nameRu)} />
										</Box>
									))}
									<Button size='small' startIcon={<Add />} onClick={() => edit('profession', undefined, { categoryId: c.id })}>Добавить профессию</Button>
								</Paper>
							))}
							{s.id != null && (
								<Button variant='outlined' startIcon={<Add />} sx={{ alignSelf: 'flex-start' }} onClick={() => edit('category', undefined, { sphereId: s.id! })}>
									Добавить категорию
								</Button>
							)}
						</AccordionDetails>
					</Accordion>
				))}
			</Box>
		</>
	)
}

const ListingList: React.FC<{ kind: ListingKind; openForm: (f: NameForm) => void }> = ({ kind, openForm }) => {
	const { data = [], isLoading, isError, refetch } = useGetListingCategoriesAdminQuery()
	const [save] = useSaveListingCategoryMutation()
	const [remove] = useDeleteListingCategoryMutation()
	const items = data.filter((c) => c.kind === kind)

	const edit = (c?: ListingCategory) =>
		openForm({
			title: c ? 'Изменить категорию' : 'Новая категория',
			hint: kind === 'GIG' ? 'Например: Уборка снега' : 'Например: Ремонт холодильников',
			translations: false,
			value: { nameRu: c?.title || '', isActive: c?.active ?? true },
			save: (v) => run(() => save({ id: c?.id, body: { kind, title: v.nameRu, active: v.isActive } }).unwrap(), 'Сохранено'),
		})

	if (isLoading) return <CircularProgress />
	if (isError) return <Alert severity='error' action={<Button onClick={() => refetch()}>Повторить</Button>}>Не удалось загрузить категории</Alert>

	return (
		<>
			<Button variant='contained' startIcon={<Add />} sx={{ alignSelf: 'flex-start' }} onClick={() => edit()}>Добавить категорию</Button>
			<Paper variant='outlined'>
				{items.map((c) => (
					<Box key={c.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, py: 0.75, borderBottom: 1, borderColor: 'divider', '&:last-child': { borderBottom: 0 } }}>
						<Name active={c.active}>{c.title}</Name>
						<RowActions name={c.title} active={c.active} used={c.used}
							onToggle={(active) => run(() => save({ id: c.id, body: { active } }).unwrap(), active ? 'Теперь видно в приложении' : 'Скрыто из приложения')}
							onEdit={() => edit(c)}
							onDelete={async () => {
								if (await confirmDelete({ title: `Удалить «${c.title}»?`, text: 'Отменить удаление нельзя.' })) {
									await run(() => remove(c.id).unwrap(), 'Категория удалена')
								}
							}} />
					</Box>
				))}
				{!items.length && <Typography sx={{ p: 3 }} color='text.secondary'>Категорий пока нет</Typography>}
			</Paper>
		</>
	)
}
