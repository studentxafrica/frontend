import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Banknote, Clock, ExternalLink, Flag, GraduationCap, Loader2, MapPin, Share2, ShieldCheck } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ServerError from '@/components/ServerError';
import JobCard from '@/components/jobs/JobCard';
import ReportJobDialog from '@/components/jobs/ReportJobDialog';
import { toast } from '@/hooks/use-toast';
import { useDocumentTitle } from '@/hooks/use-document-title';
import {
	Job, JobUnavailable, countApplyClick, countView, deadlineLabel, getJob, hostOf, jobTypeLabel, listJobs,
	payLabel, shareLink, whereLabel, whoCanApply, whyUnavailable,
} from '@/api/jobs';

const longDate = (deadline: string) => new Date(`${deadline}T12:00:00+03:00`).toLocaleDateString('en-GB', {
	weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Nairobi',
});

/** Open jobs to suggest when the one asked for has closed or doesn't exist. */
const OpenJobs = ({ heading }: { heading: string }) => {
	const [jobs, setJobs] = useState<Job[] | null>(null);
	useEffect(() => {
		listJobs({ types: [], location: '', remote: false, sort: 'newest', page: 1 }, 3)
			.then((page) => setJobs(page.jobs)).catch(() => setJobs([]));
	}, []);
	if (!jobs?.length) return null;
	return (
		<section className="mt-12 text-left">
			<h2 className="mb-4 text-lg font-semibold text-text-primary">{heading}</h2>
			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{jobs.map((job) => <JobCard key={job.id} job={job} />)}</div>
		</section>
	);
};

const Unavailable = ({ reason }: { reason: Exclude<JobUnavailable, 'failed'> }) => (
	<div className="py-12 text-center sm:py-16">
		<h1 className="text-2xl font-bold text-text-primary sm:text-3xl">{reason === 'closed' ? 'This job has closed' : "We couldn't find this job"}</h1>
		<p className="mx-auto mt-3 max-w-md text-text-secondary">
			{reason === 'closed'
				? "It's no longer taking applications, or its closing date has passed."
				: 'The link may be wrong, or the listing was taken down.'}
		</p>
		<Link to="/jobs" className="mt-6 inline-flex h-11 items-center rounded-lg bg-brand-primary px-6 font-medium text-text-inverted hover:bg-brand-primary/90">
			See open jobs
		</Link>
		<OpenJobs heading="Open now" />
	</div>
);

/** One job, with a link to apply on the employer's own site. */
const JobDetails = () => {
	const { id = '' } = useParams();
	const [job, setJob] = useState<Job | null>(null);
	const [problem, setProblem] = useState<JobUnavailable | null>(null);
	const [reporting, setReporting] = useState(false);
	useDocumentTitle(job ? `${job.title} at ${job.employer} | StudentX` : problem === 'closed' ? 'This job has closed | StudentX' : null);

	const load = () => {
		setJob(null);
		setProblem(null);
		getJob(id)
			.then((found) => { setJob(found); countView(found.id); })
			.catch((error) => setProblem(whyUnavailable(error)));
	};
	useEffect(load, [id]);

	const share = async () => {
		if (!job) return;
		const url = shareLink(job.id);
		try {
			if (navigator.share) await navigator.share({ title: `${job.title} at ${job.employer}`, url });
			else { await navigator.clipboard.writeText(url); toast({ title: 'Link copied' }); }
		} catch { /* the share sheet was closed */ }
	};

	const deadline = job && deadlineLabel(job.deadline);
	const pay = job && payLabel(job.paid);
	const who = job && whoCanApply(job);
	const where = job && whereLabel(job);
	const host = job && hostOf(job.applyUrl);

	const applyButton = job && (
		<a
			href={job.applyUrl}
			target="_blank"
			rel="noopener noreferrer"
			onClick={() => countApplyClick(job.id)}
			className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-primary px-6 text-base font-semibold text-text-inverted shadow-sm hover:bg-brand-primary/90"
		>
			Apply on company site <ExternalLink className="h-4 w-4" aria-hidden />
			<span className="sr-only">(opens in a new tab)</span>
		</a>
	);

	return (
		<div className="flex min-h-screen flex-col bg-background-lighter">
			<Header />
			<div className="flex-grow pt-20">
				{/* Bottom space clears the sign-up banner that overlaps the footer, and on phones the Apply bar. */}
				<main className={`mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10 lg:px-8 ${job ? 'pb-36 lg:pb-28' : 'pb-24 md:pb-28'}`}>
					<Link to="/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-brand-primary">
						<ArrowLeft className="h-4 w-4" aria-hidden />All jobs
					</Link>

					{!job && !problem && <div className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-brand-primary" aria-label="Loading" /></div>}
					{problem === 'failed' && <div className="py-12"><ServerError title="This job couldn't be loaded" description="Check your connection and try again." onRetry={load} /></div>}
					{(problem === 'closed' || problem === 'not_found') && <Unavailable reason={problem} />}

					{job && (
						<div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
							<article className="lg:col-span-7 xl:col-span-8">
								<div className="flex items-start justify-between gap-4">
									<div>
										<span className="inline-block rounded-full bg-brand-primary/10 px-3 py-1 text-sm font-medium text-brand-primary">{jobTypeLabel(job.type)}</span>
										<h1 className="mt-3 text-2xl font-bold leading-tight text-text-primary sm:text-4xl">{job.title}</h1>
										<p className="mt-2 text-lg font-medium text-text-secondary">{job.employer}</p>
									</div>
									<button onClick={share} aria-label="Share this job" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-text-tertiary hover:bg-brand-primary/10 hover:text-brand-primary">
										<Share2 className="h-5 w-5" />
									</button>
								</div>

								<dl className="mt-6 grid gap-4 rounded-xl border border-border bg-background p-5 sm:grid-cols-2">
									{where && (
										<div className="flex gap-3"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-text-secondary" aria-hidden />
											<div><dt className="text-xs font-medium uppercase tracking-wide text-text-secondary">Where</dt><dd className="text-text-primary">{where}</dd></div></div>
									)}
									<div className="flex gap-3"><Clock className="mt-0.5 h-5 w-5 shrink-0 text-text-secondary" aria-hidden />
										<div><dt className="text-xs font-medium uppercase tracking-wide text-text-secondary">Closing date</dt>
											<dd className={deadline?.soon ? 'font-medium text-text-danger' : 'text-text-primary'}>
												{job.deadline ? <>{longDate(job.deadline)}{deadline?.soon && <span className="block text-sm">{deadline.text}</span>}</> : 'Not given. Apply soon, as it may close without notice.'}
											</dd></div></div>
									<div className="flex gap-3"><Banknote className="mt-0.5 h-5 w-5 shrink-0 text-text-secondary" aria-hidden />
										<div><dt className="text-xs font-medium uppercase tracking-wide text-text-secondary">Pay</dt><dd className="text-text-primary">{pay ?? "The advert doesn't say"}</dd></div></div>
									<div className="flex gap-3"><GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-text-secondary" aria-hidden />
										<div><dt className="text-xs font-medium uppercase tracking-wide text-text-secondary">Who can apply</dt><dd className="text-text-primary">{who ?? 'Any course or year'}</dd></div></div>
								</dl>

								{job.summary && (
									<section className="mt-8">
										<h2 className="mb-3 text-lg font-semibold text-text-primary">About the role</h2>
										<p className="whitespace-pre-line text-base leading-relaxed text-text-secondary">{job.summary}</p>
									</section>
								)}

								<button type="button" onClick={() => setReporting(true)} className="mt-10 inline-flex items-center gap-1.5 text-sm text-text-secondary underline-offset-2 hover:text-text-danger hover:underline">
									<Flag className="h-4 w-4" aria-hidden />Report this listing
								</button>
							</article>

							<aside className="hidden space-y-4 lg:sticky lg:top-24 lg:col-span-5 lg:block xl:col-span-4">
								<div className="space-y-4 rounded-xl border border-border bg-background p-6 shadow-sm">
									{applyButton}
									{host && <p className="text-center text-sm text-text-secondary">You'll apply on {host}</p>}
								</div>
								<p className="flex gap-2 rounded-xl bg-background-muted p-4 text-sm text-text-secondary">
									<ShieldCheck className="h-5 w-5 shrink-0 text-success" aria-hidden />
									Genuine employers don't charge you to apply. If you're asked to pay, don't, and report this listing.
								</p>
							</aside>
						</div>
					)}
				</main>
			</div>

			{job && (
				<div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
					{applyButton}
					{host && <p className="mt-1.5 text-center text-xs text-text-secondary">You'll apply on {host}. Never pay to apply.</p>}
				</div>
			)}

			{job && <ReportJobDialog jobId={job.id} open={reporting} onOpenChange={setReporting} />}
			<Footer />
		</div>
	);
};

export default JobDetails;
