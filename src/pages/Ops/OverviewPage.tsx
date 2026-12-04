// Dashboard (ТЗ, п. 2): показатели платформы и активность по дням / неделям / месяцам.
import React, { useState } from 'react'
import { Box, CircularProgress, Paper, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useGetOpsDashboardQuery } from '#entities/ops/api/api'

const fmt = (n?: number | null) => (n ?? 0).toLocaleString('ru-RU')

const SERIES: { key: string; title: string; color: string }[] = [
	{ key: 'registrations', title: 'Регистрации', color: '#2563EB' },
	{ key: 'resumes', title: 'Анкеты', color: '#059669' },
	{ key: 'vacancies', title: 'Вакансии', color: '#E11D48' },
	{ key: 'gigs', title: 'Разовые задания', color: '#D97706' },
	{ key: 'offers', title: 'Услуги', color: '#7C3AED' },
	{ key: 'tickets', title: 'Обращения', color: '#64748B' },
]

const Tile: React.FC<{ label: string; value: React.ReactNode; hint?: string }> = ({ label, value, hint }) => (
	<Paper sx={{ p: 2, flex: '1 1 180px', minWidth: 160 }}>
		<Typography variant='body2' color='text.secondary'>
			{label}
		</Typography>
		<Typography variant='h5' sx={{ fontWeight: 800, mt: 0.5 }}>
			{value}
		</Typography>
		{hint && (
			<Typography variant='caption' color='text.secondary'>
				{hint}
			</Typography>
		)}
	</Paper>
)

export const OverviewPage: React.FC = () => {
	const [bucket, setBucket] = useState<'DAY' | 'WEEK' | 'MONTH'>('DAY')
	const { data: d, isFetching } = useGetOpsDashboardQuery({ bucket }, { pollingInterval: 60000 })
	const period = bucket === 'DAY' ? 'за 30 дней' : bucket === 'WEEK' ? 'за 12 недель' : 'за 12 месяцев'
	const chart = d?.series.map((p) => ({ period: p.period, ...p.values })) ?? []

	return (
		<Box sx={{ p: { xs: 1, md: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
				<Typography variant='h5' sx={{ fontWeight: 800, flex: 1 }}>
					Dashboard
				</Typography>
				{isFetching && <CircularProgress size={20} />}
				<ToggleButtonGroup size='small' exclusive value={bucket} onChange={(_, v) => v && setBucket(v)}>
					<ToggleButton value='DAY'>Дни</ToggleButton>
					<ToggleButton value='WEEK'>Недели</ToggleButton>
					<ToggleButton value='MONTH'>Месяцы</ToggleButton>
				</ToggleButtonGroup>
			</Box>

			{d && (
				<>
					<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
						<Tile label='Пользователи' value={fmt(d.users)} hint={`+${fmt(d.registrationsToday)} сегодня · +${fmt(d.registrationsInPeriod)} ${period}`} />
						<Tile label='Соискатели' value={fmt(d.jobSeekers)} hint={`+${fmt(d.resumesInPeriod)} анкет ${period}`} />
						<Tile label='Работодатели' value={fmt(d.employers)} />
						<Tile label='Активные вакансии' value={fmt(d.activeVacancies)} hint={`+${fmt(d.vacanciesInPeriod)} ${period}`} />
						<Tile label='Разовые задания' value={fmt(d.activeGigs)} hint={`+${fmt(d.gigsInPeriod)} ${period}`} />
						<Tile label='Услуги' value={fmt(d.activeOffers)} hint={`+${fmt(d.offersInPeriod)} ${period}`} />
						<Tile label='Платные подписки PRO' value={fmt(d.activePro)} />
						<Tile label='Обращения в поддержку' value={fmt(d.openTickets)} hint={`открыто · новых ${fmt(d.newTickets)} · ${fmt(d.ticketsInPeriod)} ${period}`} />
					</Box>

					<Paper sx={{ p: 2 }}>
						<Typography sx={{ fontWeight: 700, mb: 1 }}>Активность {period}</Typography>
						<Box sx={{ width: '100%', height: 340 }}>
							<ResponsiveContainer>
								<LineChart data={chart} margin={{ top: 8, right: 16, bottom: 0, left: -10 }}>
									<CartesianGrid strokeDasharray='3 3' stroke='#E4E4E7' />
									<XAxis dataKey='period' fontSize={12} />
									<YAxis allowDecimals={false} fontSize={12} />
									<Tooltip />
									<Legend />
									{SERIES.map((s) => (
										<Line key={s.key} type='monotone' dataKey={s.key} name={s.title} stroke={s.color} strokeWidth={2} dot={false} />
									))}
								</LineChart>
							</ResponsiveContainer>
						</Box>
					</Paper>
				</>
			)}
		</Box>
	)
}
