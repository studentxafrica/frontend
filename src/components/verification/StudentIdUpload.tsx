import React, { useState } from 'react';
import { Camera, FileText, Loader2, X } from 'lucide-react';
import axiosInstance from '@/api/axios';
import { toast } from '@/hooks/use-toast';
import { shrinkImage } from '@/lib/shrinkImage';

type DocumentType = 'student_id' | 'enrollment_proof' | 'transcript';

const DOCUMENT_TYPES: Array<{ value: DocumentType; label: string; name: string }> = [
	{ value: 'student_id', label: 'Student ID card', name: 'Student ID' },
	{ value: 'enrollment_proof', label: 'Admission or enrollment letter', name: 'Enrollment Proof' },
	{ value: 'transcript', label: 'Transcript or fee statement', name: 'Transcript' },
];

const MAX_FILE_BYTES = 15 * 1024 * 1024; // before shrinking
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'];

interface StudentIdUploadProps {
	onSubmitted: () => void;
	/** Sent along when the student gave it earlier, for example at sign-up. */
	dateOfBirth?: string;
}

/**
 * One-screen student status upload: a photo of the student ID (or another
 * proof of enrollment) and a submit button. Used at sign-up and on the
 * profile's verification tab.
 */
const StudentIdUpload: React.FC<StudentIdUploadProps> = ({ onSubmitted, dateOfBirth }) => {
	const [files, setFiles] = useState<Array<{ id: string; file: File }>>([]);
	const [documentType, setDocumentType] = useState<DocumentType>('student_id');
	const [showOtherTypes, setShowOtherTypes] = useState(false);
	const [preparing, setPreparing] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [error, setError] = useState('');

	const addFiles = async (list: FileList | null) => {
		if (!list || list.length === 0) return;
		setError('');
		setPreparing(true);
		try {
			const added: Array<{ id: string; file: File }> = [];
			for (const [index, file] of Array.from(list).entries()) {
				if (file.size > MAX_FILE_BYTES) {
					setError(`${file.name} is larger than 15MB. Try a smaller photo.`);
					return;
				}
				if (file.type && !ACCEPTED_TYPES.includes(file.type)) {
					setError(`${file.name} isn't a photo or PDF.`);
					return;
				}
				added.push({ id: `${Date.now()}-${index}`, file: await shrinkImage(file) });
			}
			setFiles(prev => [...prev, ...added]);
		} finally {
			setPreparing(false);
		}
	};

	const submit = async () => {
		if (files.length === 0) return;
		const typeInfo = DOCUMENT_TYPES.find(t => t.value === documentType)!;
		const formData = new FormData();
		formData.append('personalInfo', JSON.stringify({
			dateOfBirth: dateOfBirth ? new Date(dateOfBirth).toISOString().split('T')[0] : undefined,
		}));
		formData.append('documentsMeta', JSON.stringify(files.map(({ file }) => ({
			type: documentType,
			size: file.size,
			name: typeInfo.name,
		}))));
		files.forEach(({ file }) => formData.append('documents', file, file.name));

		setSubmitting(true);
		setError('');
		try {
			await axiosInstance.post('/user/verification/student/submit', formData, {
				headers: { 'Content-Type': 'multipart/form-data' },
			});
			toast({
				title: 'Sent for review',
				description: "We'll email you as soon as your student status is confirmed.",
				variant: 'success',
			});
			onSubmitted();
		} catch (err) {
			const status = err.response?.status;
			setError(
				status === 413
					? 'That file is too large to send. Try a smaller photo or a screenshot of it.'
					: err.response?.data?.message || err.response?.data?.error
						|| "We couldn't send your document. Check your connection and try again.",
			);
		} finally {
			setSubmitting(false);
		}
	};

	const selectedType = DOCUMENT_TYPES.find(t => t.value === documentType)!;

	return (
		<div className="space-y-4">
			<label
				htmlFor="student-id-upload"
				className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 p-6 text-center transition-colors hover:bg-slate-50 focus-within:border-slate-900 focus-within:ring-2 focus-within:ring-slate-900 focus-within:ring-offset-2"
			>
				{preparing
					? <Loader2 className="mb-2 h-8 w-8 animate-spin text-slate-400" aria-hidden />
					: <Camera className="mb-2 h-8 w-8 text-slate-400" aria-hidden />}
				<span className="font-semibold text-slate-900">
					{files.length === 0 ? `Add a photo of your ${selectedType.label.toLowerCase()}` : 'Add another photo'}
				</span>
				<span className="mt-1 text-sm text-slate-500">
					Take a photo or choose one from your phone. Front and back are both fine.
				</span>
				<input
					id="student-id-upload"
					type="file"
					accept="image/*,application/pdf"
					multiple
					className="sr-only"
					disabled={preparing || submitting}
					onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
				/>
			</label>

			{files.length > 0 && (
				<ul className="space-y-2">
					{files.map(({ id, file }) => (
						<li key={id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-100 p-3">
							<span className="flex min-w-0 items-center gap-2">
								<FileText className="h-4 w-4 shrink-0 text-slate-500" aria-hidden />
								<span className="truncate text-sm">{file.name}</span>
							</span>
							<button
								type="button"
								onClick={() => setFiles(prev => prev.filter(f => f.id !== id))}
								aria-label={`Remove ${file.name}`}
								className="text-slate-400 hover:text-red-500"
							>
								<X className="h-4 w-4" />
							</button>
						</li>
					))}
				</ul>
			)}

			{showOtherTypes ? (
				<fieldset className="space-y-2">
					<legend className="mb-1 text-sm font-medium text-slate-700">What are you uploading?</legend>
					{DOCUMENT_TYPES.map(type => (
						<label key={type.value} className="flex items-center gap-2 text-sm text-slate-700">
							<input
								type="radio"
								name="document-type"
								value={type.value}
								checked={documentType === type.value}
								onChange={() => setDocumentType(type.value)}
							/>
							{type.label}
						</label>
					))}
				</fieldset>
			) : (
				<button
					type="button"
					onClick={() => setShowOtherTypes(true)}
					className="text-sm text-slate-500 underline hover:text-slate-900"
				>
					No student ID card yet? Use an admission letter or transcript
				</button>
			)}

			{error && <p role="alert" className="text-sm text-red-700">{error}</p>}

			<button
				type="button"
				onClick={submit}
				disabled={files.length === 0 || preparing || submitting}
				className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-3 font-medium text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
			>
				{submitting ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Sending" /> : 'Send for review'}
			</button>

			<p className="text-center text-xs text-slate-500">
				Only the StudentX team sees your documents. Most are checked within a few hours.
			</p>
		</div>
	);
};

export default StudentIdUpload;
