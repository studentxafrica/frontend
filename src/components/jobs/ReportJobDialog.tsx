import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { REPORT_REASONS, ReportReason, reportJob } from '@/api/jobs';

interface Props {
	jobId: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

/** Tell the StudentX team what's wrong with a listing. Anyone can report; nothing identifies who did. */
const ReportJobDialog = ({ jobId, open, onOpenChange }: Props) => {
	const [reason, setReason] = useState<ReportReason | ''>('');
	const [details, setDetails] = useState('');
	const [sending, setSending] = useState(false);
	const needsDetails = reason === 'other' || reason === 'wrong_details';

	const send = async () => {
		if (!reason) return;
		setSending(true);
		try {
			await reportJob(jobId, reason, details);
			toast({ title: 'Thanks for telling us', description: 'The StudentX team will look at this listing.' });
			onOpenChange(false);
			setReason('');
			setDetails('');
		} catch (error) {
			const status = (error as { response?: { status?: number } })?.response?.status;
			toast({
				title: "Your report wasn't sent",
				description: status === 429 ? "You've sent several reports in a short time. Please try again later." : 'Check your connection and try again.',
				variant: 'destructive',
			});
		} finally {
			setSending(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Report this listing</DialogTitle>
					<DialogDescription>What's wrong with it? The StudentX team checks every report.</DialogDescription>
				</DialogHeader>
				<fieldset className="space-y-3">
					<legend className="sr-only">What's wrong</legend>
					{REPORT_REASONS.map((r) => (
						<label key={r.value} className="flex cursor-pointer items-start gap-3 text-sm leading-snug text-text-primary">
							<input
								type="radio"
								name="report-reason"
								value={r.value}
								checked={reason === r.value}
								onChange={() => setReason(r.value)}
								className="mt-0.5 h-4 w-4 shrink-0 accent-brand-primary"
							/>
							{r.label}
						</label>
					))}
				</fieldset>
				<div className="space-y-1.5">
					<Label htmlFor="report-details">{needsDetails ? 'Tell us more' : 'Anything else to add? (optional)'}</Label>
					<Textarea id="report-details" rows={3} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} />
				</div>
				<DialogFooter className="gap-2">
					<Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
					<Button
						onClick={send}
						disabled={!reason || (needsDetails && !details.trim()) || sending}
						className="bg-brand-primary text-text-inverted hover:bg-brand-primary/90"
					>
						{sending ? 'Sending…' : 'Send report'}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};

export default ReportJobDialog;
