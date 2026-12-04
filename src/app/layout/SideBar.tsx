import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
	Box,
	Drawer,
	List,
	ListItemButton,
	ListItemIcon,
	ListItemText,
	Typography,
	Divider,
	Button,
	styled,
	useMediaQuery,
	useTheme,
} from '@mui/material'
import {
	DashboardOutlined,
	DescriptionOutlined,
	WorkOutline,
	BoltOutlined,
	HandymanOutlined,
	GavelOutlined,
	AccountBalanceOutlined,
	GroupOutlined,
	CardMembershipOutlined,
	ChatBubbleOutline,
	AccountBalanceWalletOutlined,
	ShareOutlined,
	PaymentOutlined,
	SettingsOutlined,
	LogoutOutlined,
	Category,
	MovieOutlined,
	WorkspacePremiumOutlined,
	SupportAgentOutlined,
	BadgeOutlined,
	BusinessOutlined,
	InsightsOutlined,
	HistoryOutlined,
	CampaignOutlined,
} from '@mui/icons-material'
import { keyPaths } from '#shared/consts/routing.ts'
import { useGetMeQuery } from '#entities/ops/api/api'

const DRAWER_WIDTH = 280

// Меню по ТЗ (п. 14). perm — ключ права из /api/admin/ops/me; разделы без прав не показываются
const getMenuItems = () => [
	{ text: 'Dashboard', path: keyPaths.dashboard(), icon: <DashboardOutlined />, perm: 'dashboard' },
	{ text: 'Соискатели', path: keyPaths.seekers(), icon: <DescriptionOutlined />, perm: 'dashboard' },
	{ text: 'Работодатели', path: keyPaths.employers(), icon: <BusinessOutlined />, perm: 'dashboard' },
	{ text: 'Вакансии', path: keyPaths.opsVacancies(), icon: <WorkOutline />, perm: 'dashboard' },
	{ text: 'Разовые задания', path: keyPaths.opsGigs(), icon: <BoltOutlined />, perm: 'dashboard' },
	{ text: 'Услуги', path: keyPaths.opsServices(), icon: <HandymanOutlined />, perm: 'dashboard' },
	{ text: 'Вакансии (старый список)', path: keyPaths.vacancies(), icon: <WorkOutline />, perm: 'legacy' },
	{ text: 'Анкеты (старый список)', path: keyPaths.questionnaires(), icon: <DescriptionOutlined />, perm: 'legacy' },
	{ text: 'Пользователи', path: keyPaths.users(), icon: <GroupOutlined />, perm: 'legacy' },
	{ text: 'Техподдержка', path: keyPaths.support(), icon: <SupportAgentOutlined />, perm: 'support' },
	{ text: 'Модерация', path: keyPaths.moderation(), icon: <GavelOutlined />, perm: 'dashboard' },
	{ text: 'Операторы', path: keyPaths.staff(), icon: <BadgeOutlined />, perm: 'dashboard' },
	{ text: 'Статистика', path: keyPaths.analytics(), icon: <InsightsOutlined />, perm: 'legacy' },
	{ text: 'Журнал действий', path: keyPaths.audit(), icon: <HistoryOutlined />, perm: 'audit.own' },
	{ text: 'Финансовый контроль', path: keyPaths.financeControl(), icon: <AccountBalanceOutlined />, perm: 'finance.view' },
	{ text: 'WORK KG PRO и бонусы', path: keyPaths.pro(), icon: <WorkspacePremiumOutlined />, perm: 'finance' },
	{ text: 'Выплаты', path: keyPaths.payouts(), icon: <PaymentOutlined />, perm: 'finance' },
	{ text: 'Баллы', path: keyPaths.points(), icon: <AccountBalanceWalletOutlined />, perm: 'finance' },
	{ text: 'Подписки', path: keyPaths.subscriptions(), icon: <CardMembershipOutlined />, perm: 'finance' },
	{ text: 'Обратная связь', path: keyPaths.feedback(), icon: <ChatBubbleOutline />, perm: 'legacy' },
	{ text: 'Рассылка', path: keyPaths.broadcast(), icon: <CampaignOutlined />, perm: 'settings' },
	{ text: 'Сериал', path: keyPaths.series(), icon: <MovieOutlined />, perm: 'settings' },
	{ text: 'Категории', path: keyPaths.categories(), icon: <Category />, perm: 'settings' },
	{ text: 'Соц. сети', path: keyPaths.socialNetworks(), icon: <ShareOutlined />, perm: 'settings' },
	{ text: 'Настройки', path: keyPaths.settings(), icon: <SettingsOutlined />, perm: 'settings' },
]

const Logo = styled(Box)(() => ({
	padding: '32px 24px',
	display: 'flex',
	alignItems: 'center',
	gap: '12px',
	cursor: 'pointer',
}))

const NavItem = styled(ListItemButton)<{ to: string }>(() => ({
	borderRadius: '12px',
	marginBottom: '4px',
	color: '#64748b',
	'&.active': {
		backgroundColor: '#eff6ff',
		color: '#2563eb',
		'& .MuiListItemIcon-root': {
			color: '#2563eb',
		},
	},
}))

interface SideBarProps {
	mobileOpen: boolean
	onDrawerToggle: () => void
}

export const SideBar: React.FC<SideBarProps> = ({
	mobileOpen,
	onDrawerToggle,
}) => {
	const navigate = useNavigate()
	const theme = useTheme()
	const isMobile = useMediaQuery(theme.breakpoints.down('md'))
	// Разделы по правам текущего сотрудника (пока права не загружены — только Dashboard)
	const { data: me } = useGetMeQuery()
	const menuItems = getMenuItems().filter((i) => (me ? me.permissions.includes(i.perm) : i.perm === 'dashboard'))

	// Закрываем drawer при навигации только на мобайле
	const handleNavClick = () => {
		if (isMobile) onDrawerToggle()
	}

	const drawerContent = (
		<Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
			<Logo
				onClick={() => {
					navigate(keyPaths.dashboard())
					handleNavClick()
				}}
			>
				<Box
					sx={{
						bgcolor: '#2563eb',
						p: 1,
						borderRadius: 2,
						display: 'flex',
					}}
				>
					<Typography
						sx={{
							color: '#fff',
							fontWeight: 900,
							fontSize: 20,
							lineHeight: 1,
						}}
					>
						W
					</Typography>
				</Box>
				<Typography
					variant='h5'
					sx={{ fontWeight: 800, color: '#1e293b' }}
				>
					WORK<span style={{ color: '#f97316' }}>KG</span>
				</Typography>
			</Logo>

			<List sx={{ px: 2, flexGrow: 1 }}>
				{menuItems.map((item) => (
					<NavItem
						key={item.path}
						LinkComponent={NavLink}
						to={item.path}
						onClick={handleNavClick}
					>
						<ListItemIcon sx={{ minWidth: 40 }}>
							{item.icon}
						</ListItemIcon>
						<ListItemText primary={item.text} />
					</NavItem>
				))}
			</List>

			<Box sx={{ p: 2, pb: 4 }}>
				<Divider sx={{ mb: 2 }} />
				<Box
					component={NavLink}
					to={keyPaths.profileSettings()}
					onClick={handleNavClick}
					sx={{
						display: 'flex',
						alignItems: 'center',
						px: 2,
						py: 1.5,
						borderRadius: 3,
						color: '#64748b',
						textDecoration: 'none',
						mb: 1,
						'&:hover': { bgcolor: '#f8fafc' },
						'&.active': { color: '#2563eb' },
					}}
				>
					<ListItemIcon sx={{ minWidth: 40 }}>
						<SettingsOutlined />
					</ListItemIcon>
					<ListItemText
						primary='Настройки'
						primaryTypographyProps={{
							fontSize: '0.9rem',
							fontWeight: 600,
						}}
					/>
				</Box>
				<Button
					fullWidth
					onClick={() => {
						navigate(keyPaths.login())
						handleNavClick()
					}}
					startIcon={<LogoutOutlined />}
					sx={{
						justifyContent: 'flex-start',
						color: '#ef4444',
						textTransform: 'none',
						fontWeight: 600,
						px: 2,
						py: 1.5,
						borderRadius: 3,
						'&:hover': { bgcolor: '#fef2f2' },
					}}
				>
					Выйти
				</Button>
			</Box>
		</Box>
	)

	return (
		<Box
			component='nav'
			sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}
		>
			{/* Мобильный drawer (temporary) */}
			<Drawer
				variant='temporary'
				open={mobileOpen}
				onClose={onDrawerToggle}
				ModalProps={{ keepMounted: true }} // Лучше для мобильной производительности
				sx={{
					display: { xs: 'block', md: 'none' },
					'& .MuiDrawer-paper': {
						width: DRAWER_WIDTH,
						boxSizing: 'border-box',
					},
				}}
			>
				{drawerContent}
			</Drawer>

			{/* Десктопный drawer (permanent) */}
			<Drawer
				variant='permanent'
				sx={{
					display: { xs: 'none', md: 'block' },
					'& .MuiDrawer-paper': {
						width: DRAWER_WIDTH,
						boxSizing: 'border-box',
						borderRight: '1px solid #e2e8f0',
					},
				}}
				open
			>
				{drawerContent}
			</Drawer>
		</Box>
	)
}
