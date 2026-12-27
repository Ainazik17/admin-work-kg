import { create, show, useModal } from '@ebay/nice-modal-react'
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'

type Props = { title: string; text?: string; confirmText: string }

const ConfirmDialog = create(({ title, text, confirmText }: Props) => {
	const modal = useModal()
	const close = (ok: boolean) => {
		modal.resolve(ok)
		modal.hide()
	}
	return (
		<Dialog open={modal.visible} onClose={() => close(false)} TransitionProps={{ onExited: modal.remove }} maxWidth='xs' fullWidth>
			<DialogTitle sx={{ fontWeight: 700 }}>{title}</DialogTitle>
			{text && (
				<DialogContent>
					<DialogContentText>{text}</DialogContentText>
				</DialogContent>
			)}
			<DialogActions sx={{ p: 2 }}>
				<Button autoFocus color='inherit' onClick={() => close(false)}>Отмена</Button>
				<Button variant='contained' color='error' onClick={() => close(true)}>{confirmText}</Button>
			</DialogActions>
		</Dialog>
	)
})

/** Подтверждение опасного действия: true — человек согласился */
export const confirmDelete = (props: Omit<Props, 'confirmText'> & { confirmText?: string }): Promise<boolean> =>
	show(ConfirmDialog, { confirmText: 'Удалить', ...props }) as Promise<boolean>
