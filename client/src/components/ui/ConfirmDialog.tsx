import { useEffect, useState } from 'react';
import { Modal } from './Modal';
import Button from './Button';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger' | 'success';
  /** Show an optional text field (e.g. reason for declining). */
  reasonLabel?: string;
  loading?: boolean;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}

export function ConfirmDialog({
  isOpen, title, message, confirmLabel, cancelLabel = 'Kthehu', variant = 'primary',
  reasonLabel, loading, onConfirm, onClose,
}: ConfirmDialogProps) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (isOpen) setReason('');
  }, [isOpen]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <div className="space-y-4">
        <div className="text-sm text-secondary-600 leading-relaxed">{message}</div>
        {reasonLabel && (
          <div>
            <label className="label">{reasonLabel}</label>
            <textarea
              className="input-field min-h-[80px] resize-none"
              value={reason}
              maxLength={300}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        )}
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={loading}>{cancelLabel}</Button>
          <Button variant={variant} className="flex-1" loading={loading} onClick={() => onConfirm(reason.trim())}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
