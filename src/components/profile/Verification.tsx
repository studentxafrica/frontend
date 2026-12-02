import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import {
  CheckCircle,
  AlertCircle,
  XCircle,
  School,
  Shield,
  Clock,
  Award,
  GraduationCap,
  RefreshCw,
  Info
} from "lucide-react";
import { Link } from 'react-router-dom';
import StudentIdUpload from '../verification/StudentIdUpload';

interface VerificationTasksProps {
  onChangeTab?: (tab: string) => void;
  user: {
    isVerified: boolean;
    verificationLevel: number;
    email: string;
    phone: string;
    university: string;
    firstName: string;
    lastName: string;
    dateOfBirth?: string;
    verificationStatus: 'pending' | 'in_progress' | 'requested' | 'completed' | 'failed' | 'rejected';
  };
}

export const VerificationTasks: React.FC<VerificationTasksProps> = ({ user, onChangeTab }) => {
  const [verificationStatus, setVerificationStatus] = useState<'pending' | 'in_progress' | 'requested' | 'completed' | 'failed' | 'rejected'>(
    user.verificationStatus
  );
  const scrollToParams = new URLSearchParams(window.location.search).get('scrollTo');

  useEffect(() => {
    if (scrollToParams) {
      const element = document.getElementById(scrollToParams);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [scrollToParams]);

  const verificationSteps = [
    {
      id: 'student_verification',
      title: 'Student Status Verification',
      description:
        verificationStatus === 'pending'
          ? 'Add a photo of your student ID to get verified.'
          : verificationStatus === 'in_progress' ? 'We\'re checking your document'
          : verificationStatus === 'requested' ? 'We need another document from you'
            : verificationStatus === 'failed' ? 'We couldn\'t confirm your student status'
            : verificationStatus === 'completed' ? 'Your student status has been verified'
              : 'Your verification request was rejected.',
      icon: GraduationCap,
      status: verificationStatus == 'completed' ? 'verified' : verificationStatus,
      required: true
    },
    {
      id: 'profile_completion',
      title: 'Complete Profile',
      description: 'Add your course, year and student number to your profile',
      icon: School,
      status: user.verificationLevel >= 87 ? 'completed' : 'pending',
      required: false
    },
  ];

  const getStampConfig = (status: string) => {
    switch (status) {
      case 'completed':
        return {
          label: 'COMPLETE',
          color: 'text-emerald-600',
          borderColor: 'border-emerald-600',
          bgColor: 'bg-emerald-50',
          rotation: '-rotate-12',
          icon: <CheckCircle className="h-5 w-5" />,
        };
      case 'verified':
        return {
          label: 'VERIFIED',
          color: 'text-emerald-600',
          borderColor: 'border-emerald-600',
          bgColor: 'bg-emerald-50',
          rotation: '-rotate-12',
          icon: <CheckCircle className="h-5 w-5" />,
        };
      case 'in_progress':
        return {
          label: 'IN REVIEW',
          color: 'text-amber-600',
          borderColor: 'border-amber-600',
          bgColor: 'bg-amber-50',
          rotation: '-rotate-6',
          icon: <RefreshCw className="h-4 w-4 animate-spin" />,
        };
      case 'pending':
        return {
          label: 'PENDING',
          color: 'text-amber-500',
          borderColor: 'border-amber-500',
          bgColor: 'bg-amber-50',
          rotation: '-rotate-12',
          icon: <Clock className="h-4 w-4" />,
        };
      case 'failed':
        return {
          label: 'FAILED',
          color: 'text-red-600',
          borderColor: 'border-red-600',
          bgColor: 'bg-red-50',
          rotation: 'rotate-6',
          icon: <XCircle className="h-4 w-4" />,
        };
      case 'rejected':
        return {
          label: 'REJECTED',
          color: 'text-red-600',
          borderColor: 'border-red-600',
          bgColor: 'bg-red-50',
          rotation: '-rotate-12',
          icon: <XCircle className="h-4 w-4" />,
        };
      case 'requested':
        return {
          label: 'ACTION REQ.',
          color: 'text-blue-600',
          borderColor: 'border-blue-600',
          bgColor: 'bg-blue-50',
          rotation: '-rotate-6',
          icon: <Info className="h-4 w-4" />,
        };
      default:
        return {
          label: 'UNKNOWN',
          color: 'text-gray-500',
          borderColor: 'border-gray-500',
          bgColor: 'bg-gray-50',
          rotation: '-rotate-12',
          icon: <AlertCircle className="h-4 w-4" />,
        };
    }
  };

  const StatusStamp = ({ status }: { status: string }) => {
    const config = getStampConfig(status);
    return (
      <div className={`absolute top-1/2 right-4 -translate-y-1/2 ${config.rotation} pointer-events-none z-10`}>
        <div
          className={`
            w-20 h-20 rounded-full
            flex flex-col items-center justify-center
            ${config.bgColor} ${config.color} ${config.borderColor}
            border-[3px] border-double
            opacity-80
          `}
          style={{
            boxShadow: `inset 0 0 0 3px currentColor`,
            maskImage: 'url("data:image/svg+xml,%3Csvg viewBox=%270 0 200 200%27 xmlns=%27http://www.w3.org/2000/svg%27%3E%3Cfilter id=%27noise%27%3E%3CfeTurbulence type=%27fractalNoise%27 baseFrequency=%270.65%27 numOctaves=%274%27 stitchTiles=%27stitch%27/%3E%3C/filter%3E%3Crect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23noise)%27/%3E%3C/svg%3E")',
            maskSize: '150px',
            maskComposite: 'intersect',
            WebkitMaskComposite: 'source-in',
          }}
        >
          <div className="mb-0.5">{config.icon}</div>
          <span className="text-[9px] font-extrabold tracking-wider uppercase leading-tight text-center px-1">
            {config.label}
          </span>
        </div>
      </div>
    );
  };

  const completedSteps = verificationSteps.filter(step => step.status === 'completed' || step.status === 'verified').length;

  return (
    <div className="space-y-6">
      {/* Verification Steps */}
      <div className="grid grid-cols-1 gap-4">
        {verificationSteps.map((step) => {
          const StepIcon = step.icon;
          const needsUpload = step.id === 'student_verification'
            && ['pending', 'requested', 'failed', 'rejected'].includes(step.status);
          return (
            <Card key={step.id} className="border-neutral-lighter relative overflow-hidden">
              {/* Stamp overlay */}
              {!needsUpload && <StatusStamp status={step.status} />}

              <CardContent className="p-5 sm:p-6">
                {/* Row 1: Icon | Title+Description */}
                <div className="flex items-center gap-3 sm:gap-4">
                  {/* Step Icon */}
                  <div className="shrink-0">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-brand-primary/10 flex items-center justify-center">
                      <StepIcon className="h-5 w-5 sm:h-6 sm:w-6 text-brand-primary" />
                    </div>
                  </div>

                  {/* Title + Description (stacked on lg, title-only on small) */}
                  <div className="flex-1 min-w-0 mr-20 sm:mr-24">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-text-primary text-sm sm:text-base truncate">{step.title}</h3>
                      {step.required && (
                        <span className="hidden sm:inline text-[10px] font-medium text-neutral-medium border border-neutral-200 rounded px-1.5 py-0.5 shrink-0">Required</span>
                      )}
                    </div>
                    {/* Description visible on md+ in same row */}
                    <p className="hidden md:block text-neutral-medium text-sm mt-0.5 truncate">{step.description}</p>
                  </div>
                </div>

                {/* Row 2 (small screens only): Description */}
                <p className="md:hidden text-neutral-medium text-sm mt-2 ml-13 sm:ml-16">{step.description}</p>

                {/* Row 3: Status action messages */}
                <div className={needsUpload ? 'mt-4' : 'mt-4 ml-13 sm:ml-16'}>
                    {step.id === 'profile_completion' && step.status === 'pending' && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                          <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
                          <div>
                            <h4 className="font-medium text-blue-900 mb-1">Complete Your Profile</h4>
                            <p className="text-sm text-blue-700 mb-3">
                              Add your course, year and student number so your profile is complete.
                            </p>
                            <Button
                              onClick={() => onChangeTab?.('account')}
                              className="bg-blue-600 hover:bg-blue-700 text-white"
                            >
                              Complete Profile
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}

                    {step.id === 'student_verification' && step.status === 'pending' && (
                      <StudentIdUpload
                        dateOfBirth={user.dateOfBirth}
                        onSubmitted={() => setVerificationStatus('in_progress')}
                      />
                    )}

                    {step.id === 'student_verification' && step.status === 'in_progress' && (
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                        <div className="flex items-center gap-3">
                          <RefreshCw className="h-5 w-5 text-yellow-600 animate-spin" />
                          <div>
                            <h4 className="font-medium text-yellow-900">We're checking your document</h4>
                            <p className="text-sm text-yellow-700">
                              Most are checked within a few hours. We'll email you when it's done.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {(step.status === 'completed' || step.status === 'verified') && (
                      <div className="flex items-center gap-2 text-sm text-success">
                        <CheckCircle className="h-4 w-4" />
                        {step.id === 'student_verification' ? (
                          <span>Student status verified</span>
                        ) : (
                          <span>Profile completed</span>
                        )}
                      </div>
                    )}

                    {step.id === 'student_verification' && step.status === 'requested' && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                          <Info className="h-5 w-5 text-blue-600 mt-0.5" />
                          <div>
                            <h4 className="font-medium text-blue-900 mb-1">More Information Requested</h4>
                            <p className="text-sm text-blue-700">
                              Check your email for what we need, then add it below.
                            </p>
                          </div>
                        </div>
                        <div className="mt-4">
                          <StudentIdUpload
                            dateOfBirth={user.dateOfBirth}
                            onSubmitted={() => setVerificationStatus('in_progress')}
                          />
                        </div>
                      </div>
                    )}

                    {(step.status === 'failed' || step.status === 'rejected') && (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                          <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
                          <div>
                            <h4 className="font-medium text-red-900 mb-1 text-lg">
                              {step.status === 'rejected' ? 'Verification Rejected' : 'Verification Failed'}
                            </h4>
                            <p className="text-xs text-red-700 mb-3">
                              {step.status === 'rejected'
                                ? 'Check your email for the reason, then send a clearer photo or a different document below.'
                                : 'Send a clearer photo or a different document below.'}
                            </p>
                            <a href="mailto:support@studentx.co.ke?subject=Verification%20help" className="text-xs text-red-700 underline">
                              Contact support
                            </a>
                          </div>
                        </div>
                      </div>
                    )}
                    {(step.status === 'failed' || step.status === 'rejected') && (
                      <div className="mt-4">
                        <StudentIdUpload
                          dateOfBirth={user.dateOfBirth}
                          onSubmitted={() => setVerificationStatus('in_progress')}
                        />
                      </div>
                    )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Progress Overview */}
      <Card className="border-neutral-lighter">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Shield className="h-5 w-5 text-brand-primary" />
                Student Identity Verification
              </CardTitle>
              <CardDescription className='text-xs text-neutral-medium'>
                Verify your student status to access exclusive deals
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex justify-center items-center gap-2">
                <span className="text-sm font-medium">Verification Progress</span>
                <span className="text-sm text-neutral-medium">
                  {completedSteps}/{verificationSteps.length} completed
                </span>
              </div>
            </div>
            {completedSteps === verificationSteps.length ? (
              <div className="text-success text-sm font-medium">
                <div className='flex items-center gap-2'>
                  <CheckCircle className="inline h-4 w-4" />
                  <h1 className='text-lg'>You're all set</h1>
                </div>
                <p className="text-neutral-400">You've completed all verification steps. You can now browse all exclusive deals on StudentX</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-neutral-lighter">
                <div className="text-center">
                  <div className="text-2xl font-bold text-brand-primary">{user.verificationLevel}%</div>
                  <div className="text-sm text-neutral-medium">Verified</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-brand-accent">{completedSteps}</div>
                  <div className="text-sm text-neutral-medium">Steps Done</div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Benefits Card */}
      <Card className="border-brand-primary/20 bg-linear-to-r from-brand-primary/5 to-brand-accent/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Award className="h-5 w-5 text-brand-primary" />
            Student Verification Benefits
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium text-text-primary text-base">Unlock Exclusive Access</h4>
              <ul className="text-sm text-neutral-medium space-y-1">
                <li>• Access to verified student deals</li>
                <li>• Higher discount percentages</li>
                <li>• Priority access to limited offers</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium text-text-primary text-base">Trusted & Secure</h4>
              <ul className="text-sm text-neutral-medium space-y-1">
                <li>• Verified by our trusted team</li>
                <li>• Your data stays secure</li>
                <li>• Most checks done within a few hours</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};