// Финансовый контроль (ТЗ, п. 13): показатели и журнал финансовых операций — только просмотр.
// Доступ: администратор и сотрудники с правом «Финансовый контроль — только просмотр».
// Действия с деньгами (выводы, возвраты, PRO вручную, баланс баллов) — только администратор, в разделе «WORK KG PRO и бонусы».
import React, { useState } from 'react'
import { Box, CircularProgress, Pagination, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material'
import { useGetFinanceJournalQuery, useGetFinanceSummaryQuery, useGetMeQuery } from '#entities/ops/api/api'
import { dt } from './shared'
import { ACTION_TITLE } from './AuditPage'

const som = (n?: number | null) => (n == null ? '—' : `${Math.round(Number(n)).toLocaleString('ru-RU')} сом`)
const num = (n?: number | null) => (n == null ? '—' : Number(n).toLocaleString('ru-RU'))
const startOfDay = (s: string) => (s ? `${s}T00:00:00` : undefined)
const endOfDay = (s: string) => (s ? `${s}T23:59:59` : undefined)

const Kpi: React.FC<{ title: string; value: string; hint?: string; warn?: boolean }> = ({ title, value, hint, warn }) => (
	<Paper sx={{ p: 2, minWidth: 190, flex: '1 1 190px' }}>
		<Typography variant='caption' color='text.secondary'>{title}</Typography>
		<Typography variant='h6' sx={{ fontWeight: 800, color: warn ? 'warning.main' : undefined }}>{value}</Typography>
		{hint && <Typography variant='caption' color='text.secondary'>{hint}</Typography>}
	</Paper>
)

export const FinanceControlPage: React.FC = () => {
	const { data: me } = useGetMeQuery()
	const [from, setFrom] = useState('')
	const [to, setTo] = useState('')
	const [q, setQ] = useState('')
	const [page, setPage] = useState(0)
	const { data, isFetching } = useGetFinanceSummaryQuery({ from: startOfDay(from), to: endOfDay(to) })
	const { data: journal } = useGetFinanceJournalQuery({ from: startOfDay(from), to: endOfDay(to), q, page, size: 30 })
	const b = data?.bonus || {}
	const p = data?.pro || {}

	return (
		<Box sx={{ p: { xs: 1, md: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
			<Typography variant='h5' sx={{ fontWeight: 800 }}>Финансовый контроль</Typography>
			<Typography variant='body2' color='text.secondary'>
				Только просмотр. {me?.permissions.includes('finance')
					? 'Выводы, возвраты, PRO вручную и баллы — в разделе «WORK KG PRO и бонусы».'
					: 'Действия с деньгами выполняет администратор.'} Каждое финансовое действие записывается в журнал ниже.
			</Typography>
			<Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
				<TextField size='small' type='date' label='С' InputLabelProps={{ shrink: true }} value={from} onChange={(e) => (setFrom(e.target.value), setPage(0))} />
				<TextField size='small' type='date' label='По' InputLabelProps={{ shrink: true }} value={to} onChange={(e) => (setTo(e.target.value), setPage(0))} />
				<Typography variant='caption' color='text.secondary'>По умолчанию — последние 30 дней</Typography>
				{isFetching && <CircularProgress size={20} />}
			</Box>

			<Typography variant='subtitle1' sx={{ fontWeight: 700 }}>Выручка и PRO</Typography>
			<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
				<Kpi title='Выручка PRO' value={som(b.revenueSom)} hint={`оплат: ${num(b.paidCount)}`} />
				<Kpi title='Новые покупки / продления' value={`${num(p.newPurchases)} / ${num(p.renewals)}`} hint={`конверсия ${p.conversionPct ?? '—'}%`} />
				<Kpi title='Активных подписок' value={num(p.activeSubscriptions)} />
				<Kpi title='Продажи по рефералке' value={som(b.referralSalesSom)} hint={`оплат: ${num(b.referralSalesCount)}`} />
				<Kpi title='Возвраты' value={som(b.refundsSom)} hint={`возвратов: ${num(b.refundsCount)}`} warn={!!b.refundsCount} />
			</Box>

			<Typography variant='subtitle1' sx={{ fontWeight: 700 }}>Бонусы и выводы</Typography>
			<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
				<Kpi title='Начислено за покупки PRO' value={`${num(b.proBonusPoints)} б.`} hint='подарочные, только внутри' />
				<Kpi title='Начислено по рефералке' value={`${num(b.referralPoints)} б.`} hint='можно вывести' />
				<Kpi title='Выплачено' value={som(b.withdrawSucceededSom)} hint={`выводов: ${num(b.withdrawSucceededCount)}`} />
				<Kpi title='Ждут проверки' value={som(b.withdrawReviewSom)} hint={`выводов: ${num(b.withdrawReviewCount)}`} warn={!!b.withdrawReviewCount} />
				<Kpi title='Расходы на бонусы' value={b.totalBonusCostPct != null ? `${b.totalBonusCostPct}% выручки` : '—'} />
			</Box>

			<Typography variant='subtitle1' sx={{ fontWeight: 700 }}>Обязательства сейчас</Typography>
			<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
				<Kpi title='Можно вывести (у всех)' value={som(b.cashLiabilitySom)} hint={`у ${num(b.usersWithCash)} пользователей`} />
				<Kpi title='На удержании' value={som(b.heldReferralSom)} hint='свежие реферальные' />
				<Kpi title='Подарочные (номинал)' value={som(b.giftNominalSom)} hint='не выводятся' />
			</Box>

			<Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 1 }}>
				<Typography variant='subtitle1' sx={{ fontWeight: 700, flex: 1 }}>Журнал финансовых операций</Typography>
				<TextField size='small' label='Поиск' value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} />
			</Box>
			<Paper>
				<TableContainer>
					<Table size='small'>
						<TableHead>
							<TableRow>
								<TableCell>Когда</TableCell>
								<TableCell>Кто</TableCell>
								<TableCell>Действие</TableCell>
								<TableCell>Подробности</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{journal?.content.map((r) => (
								<TableRow key={r.id}>
									<TableCell sx={{ whiteSpace: 'nowrap' }}>{dt(r.createdAt)}</TableCell>
									<TableCell>{r.adminEmail || 'система'}</TableCell>
									<TableCell>{ACTION_TITLE[r.action] || r.action}</TableCell>
									<TableCell>
										{r.summary}
										{r.changes && <Typography variant='caption' component='pre' sx={{ whiteSpace: 'pre-wrap', m: 0, color: 'text.secondary' }}>{r.changes}</Typography>}
									</TableCell>
								</TableRow>
							))}
							{journal && !journal.content.length && (
								<TableRow><TableCell colSpan={4} align='center' sx={{ py: 3, color: 'text.secondary' }}>Записей за период нет</TableCell></TableRow>
							)}
						</TableBody>
					</Table>
				</TableContainer>
			</Paper>
			{!!journal?.totalPages && journal.totalPages > 1 && <Pagination count={journal.totalPages} page={page + 1} onChange={(_, v) => setPage(v - 1)} />}
		</Box>
	)
}
