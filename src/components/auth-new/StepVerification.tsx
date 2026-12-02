import React from 'react';
import StudentIdUpload from '@/components/verification/StudentIdUpload';

interface StepVerificationProps {
    onNext: () => void;
    onSkip: () => void;
    /** True when the student is signing up to join StudentXmas. */
    forCampaign?: boolean;
    userData: {
        dob?: string;
    };
}

export const StepVerification: React.FC<StepVerificationProps> = ({ onNext, onSkip, forCampaign, userData }) => (
    <div className="mx-auto w-full max-w-md">
        <div className="mb-8 text-center">
            <h2 className="mb-2 text-3xl font-bold tracking-tight text-slate-900">
                Add your student ID
            </h2>
            <p className="text-slate-500">
                {forCampaign
                    ? "Only verified students can be picked in StudentXmas. Add it now and you're in every pick from the moment it's approved."
                    : 'Verified students get the student-only deals. It takes about a minute.'}
            </p>
        </div>

        <StudentIdUpload onSubmitted={onNext} dateOfBirth={userData.dob} />

        <button
            type="button"
            onClick={onSkip}
            className="mt-6 block w-full text-center text-sm text-slate-500 hover:text-slate-900"
        >
            Skip for now
        </button>
    </div>
);
