import { Link } from 'react-router-dom';
import { Briefcase, Clock, GraduationCap, MapPin } from 'lucide-react';
import { Job, deadlineLabel, jobTypeLabel, payLabel, whereLabel, whoCanApply } from '@/api/jobs';

/** A job in the list: enough to decide whether to open it. */
const JobCard = ({ job }: { job: Job }) => {
	const deadline = deadlineLabel(job.deadline);
	const pay = payLabel(job.paid);
	const who = whoCanApply(job);
	const where = whereLabel(job);

	return (
		<Link
			to={`/jobs/${job.id}`}
			className="group flex h-full flex-col rounded-xl border border-border bg-background p-5 shadow-sm transition hover:border-brand-primary/40 hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-primary"
		>
			<div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium">
				<span className="rounded-full bg-brand-primary/10 px-2.5 py-1 text-brand-primary">{jobTypeLabel(job.type)}</span>
				{pay && <span className="rounded-full bg-background-subtle px-2.5 py-1 text-text-secondary">{pay}</span>}
			</div>
			<h2 className="text-lg font-semibold leading-snug text-text-primary group-hover:text-brand-primary">{job.title}</h2>
			<p className="mt-1 text-sm font-medium text-text-secondary">{job.employer}</p>
			<ul className="mt-4 space-y-1.5 text-sm text-text-secondary">
				{where && <li className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0" aria-hidden />{where}</li>}
				{who && <li className="flex items-center gap-2"><GraduationCap className="h-4 w-4 shrink-0" aria-hidden /><span className="line-clamp-1">{who}</span></li>}
			</ul>
			<p className={`mt-auto flex items-center gap-2 pt-4 text-sm font-medium ${deadline?.soon ? 'text-text-danger' : 'text-text-secondary'}`}>
				{deadline ? <><Clock className="h-4 w-4" aria-hidden />{deadline.text}</> : <><Briefcase className="h-4 w-4" aria-hidden />No closing date given</>}
			</p>
		</Link>
	);
};

export const JobCardSkeleton = () => (
	<div className="h-full animate-pulse rounded-xl border border-border bg-background p-5" aria-hidden>
		<div className="mb-4 h-5 w-24 rounded-full bg-background-subtle" />
		<div className="h-5 w-3/4 rounded bg-background-subtle" />
		<div className="mt-2 h-4 w-1/3 rounded bg-background-subtle" />
		<div className="mt-5 h-4 w-1/2 rounded bg-background-subtle" />
		<div className="mt-2 h-4 w-2/3 rounded bg-background-subtle" />
		<div className="mt-6 h-4 w-1/3 rounded bg-background-subtle" />
	</div>
);

export default JobCard;
