import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Briefcase, MapPin, SearchX, Sparkles } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ServerError from '@/components/ServerError';
import JobCard, { JobCardSkeleton } from '@/components/jobs/JobCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { JOB_TYPES, JobFilters, JobMatching, JobSort, JobType, JobsPage, listJobs } from '@/api/jobs';
import { useDocumentTitle } from '@/hooks/use-document-title';

const readFilters = (params: URLSearchParams): JobFilters => ({
	types: params.getAll('type').filter((t): t is JobType => JOB_TYPES.some((j) => j.value === t)),
	location: params.get('location')?.trim() ?? '',
	remote: params.get('remote') === 'true',
	sort: (['best', 'newest', 'deadline'] as const).find((s) => s === params.get('sort')) ?? null,
	page: Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1),
});

/** Internships, attachments and first jobs, open to anyone. Filters live in the address so a search can be shared. */
const Jobs = () => {
	useDocumentTitle('Jobs for students and graduates | StudentX');
	const [params, setParams] = useSearchParams();
	const filters = readFilters(params);
	const filtered = filters.types.length > 0 || !!filters.location || filters.remote;

	const [result, setResult] = useState<JobsPage | null>(null);
	const [loading, setLoading] = useState(true);
	const [failed, setFailed] = useState(false);
	const [location, setLocation] = useState(filters.location);
	const latest = useRef(0);

	const key = params.toString();
	const load = () => {
		const request = ++latest.current;
		setLoading(true);
		setFailed(false);
		listJobs(readFilters(new URLSearchParams(key)))
			.then((page) => { if (request === latest.current) setResult(page); })
			.catch(() => { if (request === latest.current) setFailed(true); })
			.finally(() => { if (request === latest.current) setLoading(false); });
	};
	useEffect(load, [key]);

	/** Change some filters; any change goes back to the first page. */
	const update = (change: (next: URLSearchParams) => void, replace = false) => {
		const next = new URLSearchParams(params);
		change(next);
		next.delete('page');
		setParams(next, { replace });
	};

	const toggleType = (type: JobType) => update((next) => {
		const types = filters.types.includes(type) ? filters.types.filter((t) => t !== type) : [...filters.types, type];
		next.delete('type');
		types.forEach((t) => next.append('type', t));
	});

	// Search by place a moment after typing stops, without filling the back button with every letter.
	useEffect(() => {
		if (location.trim() === filters.location) return;
		const timer = setTimeout(() => update((next) => {
			if (location.trim()) next.set('location', location.trim()); else next.delete('location');
		}, true), 400);
		return () => clearTimeout(timer);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [location]);
	// Keep the box in step when the address changes (back button, Clear filters).
	useEffect(() => { setLocation(filters.location); }, [filters.location]);

	const goToPage = (page: number) => {
		const next = new URLSearchParams(params);
		if (page > 1) next.set('page', String(page)); else next.delete('page');
		setParams(next);
		window.scrollTo({ top: 0, behavior: 'smooth' });
	};

	const clearFilters = () => setParams(filters.sort ? { sort: filters.sort } : {});

	const pagination = result?.pagination;
	// Best matches first is the usual order for a student it can be used for; newest otherwise.
	const canMatch = result?.matching?.status === 'on';
	const usualSort: JobSort = canMatch ? 'best' : 'newest';
	const sort: JobSort = filters.sort === 'best' && !canMatch ? 'newest' : filters.sort ?? usualSort;

	return (
		<div className="flex min-h-screen flex-col bg-background-lighter">
			<Header />

			<div className="bg-linear-to-r from-neutral-darker to-neutral-dark pb-10 pt-28 text-text-inverted">
				<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
					<h1 className="text-3xl font-bold sm:text-4xl">Jobs</h1>
					<p className="mt-3 max-w-2xl text-base text-neutral-lightest sm:text-lg">
						Internships, attachments, graduate programmes and first jobs, checked by the StudentX team before they appear here. You apply on the employer's own site.
					</p>
				</div>
			</div>

			{/* Bottom space clears the sign-up banner that overlaps the footer. */}
			<main className="mx-auto w-full max-w-7xl flex-grow px-4 pb-24 pt-6 sm:px-6 sm:pt-8 md:pb-28 lg:px-8">
				<section aria-label="Filters" className="space-y-4 rounded-xl border border-border bg-background p-4 shadow-sm sm:p-5">
					<div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Type of job">
						{JOB_TYPES.map((type) => {
							const on = filters.types.includes(type.value);
							return (
								<button
									key={type.value}
									type="button"
									aria-pressed={on}
									onClick={() => toggleType(type.value)}
									className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition ${on
										? 'border-brand-primary bg-brand-primary text-text-inverted'
										: 'border-border-strong bg-background text-text-primary hover:border-brand-primary hover:text-brand-primary'}`}
								>
									{type.plural}
								</button>
							);
						})}
					</div>
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center">
						<div className="relative sm:w-72">
							<MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" aria-hidden />
							<Input
								value={location}
								onChange={(e) => setLocation(e.target.value)}
								placeholder="Town or city, e.g. Nairobi"
								aria-label="Town or city"
								className="h-11 pl-9"
							/>
						</div>
						<div className="flex items-center gap-2">
							<Switch
								id="remote-only"
								checked={filters.remote}
								onCheckedChange={(on) => update((next) => { if (on) next.set('remote', 'true'); else next.delete('remote'); })}
							/>
							<Label htmlFor="remote-only" className="text-sm font-medium text-text-primary">Remote only</Label>
						</div>
						<div className="flex items-center gap-2 sm:ml-auto">
							<Label htmlFor="sort" className="shrink-0 text-sm text-text-secondary">Show</Label>
							<Select
								value={sort}
								onValueChange={(value: JobSort) => update((next) => { if (value === usualSort) next.delete('sort'); else next.set('sort', value); })}
							>
								<SelectTrigger id="sort" className="h-11 w-full sm:w-52"><SelectValue /></SelectTrigger>
								<SelectContent>
									{canMatch && <SelectItem value="best">Best matches first</SelectItem>}
									<SelectItem value="newest">Newest first</SelectItem>
									<SelectItem value="deadline">Closing soonest first</SelectItem>
								</SelectContent>
							</Select>
						</div>
					</div>
				</section>

				{result?.matching?.status === 'incomplete_profile' && <ProfilePrompt matching={result.matching} />}

				<div className="mt-6 flex min-h-6 items-center justify-between gap-4 text-sm text-text-secondary" aria-live="polite">
					{result && !failed && (
						<p>{pagination!.total === 1 ? '1 job' : `${pagination!.total} jobs`}{filtered ? (pagination!.total === 1 ? ' matches' : ' match') : ' open now'}</p>
					)}
					{filtered && <button type="button" onClick={clearFilters} className="font-medium text-text-link hover:underline">Clear filters</button>}
				</div>

				{failed && (
					<div className="py-12">
						<ServerError title="Jobs couldn't be loaded" description="Check your connection and try again." onRetry={load} />
					</div>
				)}

				{!failed && !result && (
					<div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{Array.from({ length: 6 }, (_, i) => <JobCardSkeleton key={i} />)}
					</div>
				)}

				{!failed && result && result.jobs.length === 0 && (
					<div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-border-strong bg-background px-6 py-14 text-center">
						{filtered ? <SearchX className="h-10 w-10 text-text-secondary" aria-hidden /> : <Briefcase className="h-10 w-10 text-text-secondary" aria-hidden />}
						<h2 className="mt-4 text-lg font-semibold text-text-primary">{filtered ? 'No jobs match these filters' : 'No open jobs right now'}</h2>
						<p className="mt-2 max-w-sm text-text-secondary">
							{filtered ? 'Try another type of job or place, or clear the filters.' : 'New roles are added after the team checks them. Have a look again soon.'}
						</p>
						{filtered && <Button onClick={clearFilters} variant="outline" className="mt-6">Clear filters</Button>}
					</div>
				)}

				{!failed && result && result.jobs.length > 0 && (
					<div className={`mt-4 grid gap-4 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
						{result.jobs.map((job) => <JobCard key={job.id} job={job} />)}
					</div>
				)}

				{!failed && pagination && pagination.pages > 1 && (
					<nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-3 text-sm">
						<Button variant="outline" disabled={filters.page <= 1 || loading} onClick={() => goToPage(filters.page - 1)}>Previous</Button>
						<span className="text-text-secondary">Page {pagination.page} of {pagination.pages}</span>
						<Button variant="outline" disabled={filters.page >= pagination.pages || loading} onClick={() => goToPage(filters.page + 1)}>Next</Button>
					</nav>
				)}
			</main>

			<Footer />
		</div>
	);
};

const NEEDED = { course: 'your course', graduation: 'when you expect to graduate' };

/** Asks a student whose profile lacks what matching needs to fill it in. */
const ProfilePrompt = ({ matching }: { matching: JobMatching }) => {
	const needed = matching.missing.map((m) => NEEDED[m]).join(' and ') || 'your course and when you expect to graduate';
	return (
		<div className="mt-4 flex flex-col gap-3 rounded-xl border border-brand-primary/30 bg-brand-primary/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
			<p className="flex items-start gap-2 text-text-primary">
				<Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden />
				<span>Add {needed} to your profile, and the jobs that suit you will show first.</span>
			</p>
			<Button asChild variant="outline" size="sm" className="shrink-0">
				<Link to="/me?tab=account">Update your profile</Link>
			</Button>
		</div>
	);
};

export default Jobs;
