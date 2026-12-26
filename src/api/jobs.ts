import axiosInstance from '@/api/axios';

export type JobType = 'internship' | 'attachment' | 'graduate_programme' | 'entry_level';
export type JobSort = 'best' | 'newest' | 'deadline';

export const JOB_TYPES: { value: JobType; label: string; plural: string }[] = [
	{ value: 'internship', label: 'Internship', plural: 'Internships' },
	{ value: 'attachment', label: 'Attachment', plural: 'Attachments' },
	{ value: 'graduate_programme', label: 'Graduate programme', plural: 'Graduate programmes' },
	{ value: 'entry_level', label: 'Entry-level job', plural: 'Entry-level jobs' },
];

export const jobTypeLabel = (type: JobType | null) => JOB_TYPES.find((t) => t.value === type)?.label ?? 'Job';

/** Whether the Jobs tab is shown. Off on the live site until launch. */
export const jobsEnabled = import.meta.env.VITE_SHOW_JOBS === 'true';

export interface Job {
	id: string;
	employer: string;
	title: string;
	type: JobType | null;
	location: string | null;
	remote: boolean;
	paid: boolean | null;
	/** Last day to apply, YYYY-MM-DD, or null if the advert gives none. */
	deadline: string | null;
	summary: string | null;
	courses: string[];
	years: number[];
	applyUrl: string;
	publishedAt: string | null;
}

export interface JobFilters {
	types: JobType[];
	location: string;
	remote: boolean;
	/** null leaves the order to the API: best matches first when it can, otherwise newest. */
	sort: JobSort | null;
	page: number;
}

/**
 * Whether the jobs can be shown best matches first for this student, or why not.
 * null while matching is switched off for everyone.
 */
export interface JobMatching {
	status: 'on' | 'signed_out' | 'turned_off' | 'incomplete_profile';
	/** What the profile needs before matching can be used. */
	missing: ('course' | 'graduation')[];
}

export interface JobsPage {
	jobs: Job[];
	pagination: { page: number; perPage: number; total: number; pages: number };
	/** The order the jobs are in. */
	sort: JobSort;
	matching: JobMatching | null;
}

export const PER_PAGE = 12;

export const listJobs = async (filters: JobFilters, perPage = PER_PAGE): Promise<JobsPage> => {
	const params = new URLSearchParams();
	filters.types.forEach((t) => params.append('type', t));
	if (filters.location) params.set('location', filters.location);
	if (filters.remote) params.set('remote', 'true');
	if (filters.sort) params.set('sort', filters.sort);
	params.set('page', String(filters.page));
	params.set('per_page', String(perPage));
	const { data } = await axiosInstance.get('/jobs', { params, skipAuthRedirect: true });
	return data.data;
};

/** Why a job couldn't be shown. */
export type JobUnavailable = 'closed' | 'not_found' | 'failed';

export const getJob = async (id: string): Promise<Job> => {
	const { data } = await axiosInstance.get(`/jobs/${encodeURIComponent(id)}`, { skipAuthRedirect: true });
	return data.data;
};

export const whyUnavailable = (error: unknown): JobUnavailable => {
	const status = (error as { response?: { status?: number } })?.response?.status;
	return status === 410 ? 'closed' : status === 404 ? 'not_found' : 'failed';
};

/**
 * Counts a view or an Apply click. Never waits and never fails loudly:
 * the student reaches the job, and the employer's page, whatever happens here.
 */
const count = (id: string, what: 'views' | 'apply-clicks') => {
	const url = `${import.meta.env.VITE_SERVER_HEAD}/jobs/${encodeURIComponent(id)}/${what}`;
	try {
		if (navigator.sendBeacon?.(url)) return;
		fetch(url, { method: 'POST', keepalive: true, credentials: 'include' }).catch(() => undefined);
	} catch {
		/* counting is best effort */
	}
};

/** A view, counted once per job per visit so refreshing doesn't inflate it. */
export const countView = (id: string) => {
	const key = `job-viewed:${id}`;
	try {
		if (sessionStorage.getItem(key)) return;
		sessionStorage.setItem(key, '1');
	} catch {
		/* private browsing without storage: count anyway */
	}
	count(id, 'views');
};

export const countApplyClick = (id: string) => count(id, 'apply-clicks');

export type ReportReason = 'closed' | 'fee' | 'fake' | 'wrong_details' | 'broken_link' | 'other';

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
	{ value: 'closed', label: "It's no longer open" },
	{ value: 'fee', label: 'It asks for money, such as an application or training fee' },
	{ value: 'fake', label: "It doesn't look genuine" },
	{ value: 'broken_link', label: "The apply link doesn't work" },
	{ value: 'wrong_details', label: 'Some details are wrong' },
	{ value: 'other', label: 'Something else' },
];

export const reportJob = async (id: string, reason: ReportReason, details: string) => {
	await axiosInstance.post(`/jobs/${encodeURIComponent(id)}/reports`, { reason, details: details.trim() || null },
		{ skipAuthRedirect: true });
};

/** "Apply by 30 Dec", "Closes today", "Closes tomorrow", or null without a deadline. */
export const deadlineLabel = (deadline: string | null): { text: string; soon: boolean } | null => {
	if (!deadline) return null;
	const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' }).format(new Date());
	const days = Math.round((Date.parse(deadline) - Date.parse(today)) / 86_400_000);
	if (days <= 0) return { text: 'Closes today', soon: true };
	if (days === 1) return { text: 'Closes tomorrow', soon: true };
	const date = new Date(`${deadline}T12:00:00+03:00`).toLocaleDateString('en-GB', {
		day: 'numeric', month: 'short', timeZone: 'Africa/Nairobi',
		...(deadline.slice(0, 4) !== today.slice(0, 4) ? { year: 'numeric' } : {}),
	});
	return { text: days <= 7 ? `Closes in ${days} days` : `Apply by ${date}`, soon: days <= 7 };
};

export const whereLabel = (job: Pick<Job, 'location' | 'remote'>) =>
	job.remote ? (job.location ? `${job.location} or remote` : 'Remote') : job.location ?? '';

export const payLabel = (paid: boolean | null) => (paid === null ? null : paid ? 'Paid' : 'Unpaid');

/** "Computer Science, IT · Years 3–4", or null when anyone can apply. */
export const whoCanApply = (job: Pick<Job, 'courses' | 'years'>) => {
	const parts: string[] = [];
	if (job.courses.length) parts.push(job.courses.join(', '));
	if (job.years.length) {
		const ys = [...job.years].sort((a, b) => a - b);
		const consecutive = ys.every((y, i) => i === 0 || y === ys[i - 1] + 1);
		parts.push(ys.length === 1 ? `Year ${ys[0]}` : consecutive ? `Years ${ys[0]}–${ys[ys.length - 1]}` : `Years ${ys.join(', ')}`);
	}
	return parts.length ? parts.join(' · ') : null;
};

export const hostOf = (url: string) => {
	try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return null; }
};

/**
 * The link to share for a job: its page here. Apps that show a link's preview
 * (WhatsApp, X, Facebook, LinkedIn) get the job's own title, employer and
 * closing date from public/job.php.
 */
export const shareLink = (id: string) =>
	`${window.location.origin}/jobs/${encodeURIComponent(id)}`;
