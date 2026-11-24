import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getStudentProfile, updateStudentProfile } from '../../services/studentService';

export default function StudentProfile() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    phoneNumber: '',
    collegeName: '',
    degree: '',
    branch: '',
    graduationYear: '',
    cgpa: '',
    tenthPercentage: '',
    twelfthPercentage: '',
    activeBacklogs: 0,
    totalBacklogs: 0,
    skills: [],
    projects: [],
    internships: [],
    certifications: [],
    githubUrl: '',
    linkedinUrl: '',
    portfolioUrl: ''
  });

  const [completion, setCompletion] = useState({
    percentage: 0,
    isComplete: false,
    missingFields: []
  });

  const [verificationStatus, setVerificationStatus] = useState('unverified');

  // Input helpers for skills
  const [skillInput, setSkillInput] = useState('');

  // Fetch Profile on mount
  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      try {
        const data = await getStudentProfile();
        if (isMounted) {
          if (data && data.profile) {
            const p = data.profile;
            setFormData({
              phoneNumber: p.phoneNumber || '',
              collegeName: p.collegeName || '',
              degree: p.degree || '',
              branch: p.branch || '',
              graduationYear: p.graduationYear !== undefined ? p.graduationYear : '',
              cgpa: p.cgpa !== undefined ? p.cgpa : '',
              tenthPercentage: p.tenthPercentage !== undefined ? p.tenthPercentage : '',
              twelfthPercentage: p.twelfthPercentage !== undefined ? p.twelfthPercentage : '',
              activeBacklogs: p.activeBacklogs || 0,
              totalBacklogs: p.totalBacklogs || 0,
              skills: p.skills || [],
              projects: p.projects || [],
              internships: p.internships || [],
              certifications: p.certifications || [],
              githubUrl: p.githubUrl || '',
              linkedinUrl: p.linkedinUrl || '',
              portfolioUrl: p.portfolioUrl || ''
            });
            setVerificationStatus(p.academicVerificationStatus || 'unverified');
          }
          if (data && data.completion) {
            setCompletion(data.completion);
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(err.response?.data?.message || err.message || 'Failed to load profile');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  // Field change handler
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  // Skill management
  const handleAddSkill = (e) => {
    e.preventDefault();
    const trimmed = skillInput.trim();
    if (trimmed && !formData.skills.includes(trimmed)) {
      setFormData((prev) => ({
        ...prev,
        skills: [...prev.skills, trimmed]
      }));
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove)
    }));
  };

  // Project management
  const handleAddProject = () => {
    setFormData((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          title: '',
          description: '',
          techStack: [],
          projectUrl: '',
          githubUrl: ''
        }
      ]
    }));
  };

  const handleProjectChange = (index, field, value) => {
    setFormData((prev) => {
      const updated = [...prev.projects];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, projects: updated };
    });
  };

  const handleRemoveProject = (index) => {
    setFormData((prev) => ({
      ...prev,
      projects: prev.projects.filter((_, i) => i !== index)
    }));
  };

  // Internship management
  const handleAddInternship = () => {
    setFormData((prev) => ({
      ...prev,
      internships: [
        ...prev.internships,
        {
          company: '',
          role: '',
          startDate: '',
          endDate: '',
          isCurrent: false,
          description: ''
        }
      ]
    }));
  };

  const handleInternshipChange = (index, field, value) => {
    setFormData((prev) => {
      const updated = [...prev.internships];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, internships: updated };
    });
  };

  const handleRemoveInternship = (index) => {
    setFormData((prev) => ({
      ...prev,
      internships: prev.internships.filter((_, i) => i !== index)
    }));
  };

  // Certification management
  const handleAddCertification = () => {
    setFormData((prev) => ({
      ...prev,
      certifications: [
        ...prev.certifications,
        {
          name: '',
          issuingOrganization: '',
          issueDate: '',
          credentialUrl: ''
        }
      ]
    }));
  };

  const handleCertificationChange = (index, field, value) => {
    setFormData((prev) => {
      const updated = [...prev.certifications];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, certifications: updated };
    });
  };

  const handleRemoveCertification = (index) => {
    setFormData((prev) => ({
      ...prev,
      certifications: prev.certifications.filter((_, i) => i !== index)
    }));
  };

  // Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    setError(null);

    // Client-side range validation
    if (formData.cgpa !== '' && (Number(formData.cgpa) < 0 || Number(formData.cgpa) > 10)) {
      setError('CGPA must be between 0.0 and 10.0');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (
      formData.tenthPercentage !== '' &&
      (Number(formData.tenthPercentage) < 0 || Number(formData.tenthPercentage) > 100)
    ) {
      setError('10th percentage must be between 0% and 100%');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (
      formData.twelfthPercentage !== '' &&
      (Number(formData.twelfthPercentage) < 0 || Number(formData.twelfthPercentage) > 100)
    ) {
      setError('12th percentage must be between 0% and 100%');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSaving(true);

    try {
      const res = await updateStudentProfile(formData);
      if (res && res.success) {
        setMessage('Placement profile saved successfully!');
        if (res.completion) {
          setCompletion(res.completion);
        }
        if (res.profile?.academicVerificationStatus) {
          setVerificationStatus(res.profile.academicVerificationStatus);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to save profile');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-500">Loading student placement profile...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-blue-600 mb-1">
            <Link to="/student/dashboard" className="hover:underline">
              Dashboard
            </Link>
            <span>/</span>
            <span className="text-slate-500">Placement Profile</span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 break-words">
            Student Placement Profile
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Keep your academics, technical skills, and projects up-to-date for recruitment drives.
          </p>
        </div>

        {/* Academic Verification Status Badge */}
        <div className="flex items-center gap-2">
          {verificationStatus === 'verified' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              <span>✓</span> Academics Verified
            </span>
          ) : verificationStatus === 'rejected' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
              <span>✕</span> Verification Rejected
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
              <span>⏳</span> Academics Unverified
            </span>
          )}
        </div>
      </div>

      {/* Profile Completion Progress Card */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900">Profile Completion Score</h2>
            <p className="text-xs text-slate-500">
              Profiles with higher completeness unlock eligible job applications and better recommendations.
            </p>
          </div>
          <span className="text-2xl font-black text-blue-600">{completion.percentage}%</span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              completion.percentage >= 80
                ? 'bg-emerald-500'
                : completion.percentage >= 50
                ? 'bg-blue-600'
                : 'bg-amber-500'
            }`}
            style={{ width: `${completion.percentage}%` }}
          />
        </div>

        {/* Missing Fields Checklist */}
        {completion.missingFields && completion.missingFields.length > 0 && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs">
            <span className="font-bold text-slate-700">Recommended to complete: </span>
            <span className="text-slate-600">
              {completion.missingFields.slice(0, 4).join(', ')}
              {completion.missingFields.length > 4 ? ` (+${completion.missingFields.length - 4} more)` : ''}
            </span>
          </div>
        )}
      </div>

      {/* Notification Banners */}
      {message && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm font-semibold flex items-center justify-between">
          <span>✓ {message}</span>
          <button onClick={() => setMessage(null)} className="text-xs text-emerald-600 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-sm font-semibold flex items-center justify-between">
          <span>⚠️ {error}</span>
          <button onClick={() => setError(null)} className="text-xs text-rose-600 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Profile Form */}
      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Section A: Personal & College Information */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span>👤</span> Section A: Personal & College Information
            </h2>
            <p className="text-xs text-slate-500 mt-1">Basic contact and college credentials.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Full Name
              </label>
              <input
                type="text"
                disabled
                value={user?.name || ''}
                className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-lg text-sm text-slate-600 cursor-not-allowed"
              />
              <span className="text-[11px] text-slate-400">Managed via user account</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-lg text-sm text-slate-600 cursor-not-allowed"
              />
              <span className="text-[11px] text-slate-400">Login credential</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Phone Number
              </label>
              <input
                type="text"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleChange}
                placeholder="e.g. +91 9876543210"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Degree Program
              </label>
              <select
                name="degree"
                value={formData.degree}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Select Degree</option>
                <option value="B.Tech">B.Tech (Bachelor of Technology)</option>
                <option value="B.E">B.E (Bachelor of Engineering)</option>
                <option value="M.Tech">M.Tech (Master of Technology)</option>
                <option value="MCA">MCA (Master of Computer Applications)</option>
                <option value="BCA">BCA (Bachelor of Computer Applications)</option>
                <option value="B.Sc">B.Sc (Bachelor of Science)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                College / Institution Name
              </label>
              <input
                type="text"
                name="collegeName"
                value={formData.collegeName}
                onChange={handleChange}
                placeholder="e.g. University College of Engineering"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        </div>

        {/* Section B: Academic Information */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-5 sm:space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span>📊</span> Section B: Academic Details
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Critical academic fields verified by the automated Eligibility Engine.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Branch / Discipline
              </label>
              <input
                type="text"
                name="branch"
                value={formData.branch}
                onChange={handleChange}
                placeholder="e.g. CSE, IT, ECE"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Graduation Year
              </label>
              <input
                type="number"
                name="graduationYear"
                value={formData.graduationYear}
                onChange={handleChange}
                placeholder="e.g. 2026"
                min="2000"
                max="2040"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Current CGPA (out of 10.0)
              </label>
              <input
                type="number"
                step="0.01"
                name="cgpa"
                value={formData.cgpa}
                onChange={handleChange}
                placeholder="e.g. 8.45"
                min="0"
                max="10"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                10th Percentage (%)
              </label>
              <input
                type="number"
                step="0.1"
                name="tenthPercentage"
                value={formData.tenthPercentage}
                onChange={handleChange}
                placeholder="e.g. 92.4"
                min="0"
                max="100"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                12th Percentage (%)
              </label>
              <input
                type="number"
                step="0.1"
                name="twelfthPercentage"
                value={formData.twelfthPercentage}
                onChange={handleChange}
                placeholder="e.g. 88.6"
                min="0"
                max="100"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Active Backlogs
              </label>
              <input
                type="number"
                name="activeBacklogs"
                value={formData.activeBacklogs}
                onChange={handleChange}
                placeholder="0"
                min="0"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        </div>

        {/* Section C: Technical Skills */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-5 sm:space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span>⚡</span> Section C: Technical Skills
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Used by the Skill Matching Engine to calculate compatibility with job requirements.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                placeholder="Type a skill (e.g. React, Python, PostgreSQL, Docker) and click Add"
                className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill(e);
                  }
                }}
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition shadow-sm cursor-pointer"
              >
                + Add Skill
              </button>
            </div>

            {/* Render Skill Badges */}
            <div className="flex flex-wrap gap-2 pt-2">
              {formData.skills && formData.skills.length > 0 ? (
                formData.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 border border-blue-200 text-blue-700 rounded-full text-xs font-semibold"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="text-blue-400 hover:text-rose-600 font-bold ml-1 cursor-pointer"
                      title="Remove skill"
                    >
                      ✕
                    </button>
                  </span>
                ))
              ) : (
                <p className="text-xs text-slate-400 italic">
                  No technical skills added yet. Add at least 1 skill to improve your profile score.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Section D: Projects */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-5 sm:space-y-6">
          <div className="flex justify-between items-center border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>📁</span> Section D: Projects
              </h2>
              <p className="text-xs text-slate-500 mt-1">Academic, capstone, or personal software projects.</p>
            </div>
            <button
              type="button"
              onClick={handleAddProject}
              className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg border border-blue-200 transition cursor-pointer"
            >
              + Add Project
            </button>
          </div>

          {formData.projects && formData.projects.length > 0 ? (
            <div className="space-y-4">
              {formData.projects.map((proj, idx) => (
                <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 relative">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-700 uppercase">Project #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveProject(idx)}
                      className="text-xs text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Project Title *
                      </label>
                      <input
                        type="text"
                        value={proj.title || ''}
                        onChange={(e) => handleProjectChange(idx, 'title', e.target.value)}
                        placeholder="e.g. Distributed Key-Value Store"
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        GitHub Repository URL
                      </label>
                      <input
                        type="url"
                        value={proj.githubUrl || ''}
                        onChange={(e) => handleProjectChange(idx, 'githubUrl', e.target.value)}
                        placeholder="https://github.com/..."
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Description</label>
                    <textarea
                      rows={2}
                      value={proj.description || ''}
                      onChange={(e) => handleProjectChange(idx, 'description', e.target.value)}
                      placeholder="Brief overview of problem solved and your contributions"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl space-y-2">
              <p className="text-xs text-slate-500">No projects added yet.</p>
              <button
                type="button"
                onClick={handleAddProject}
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                + Click to add your first project
              </button>
            </div>
          )}
        </div>

        {/* Section E: Internships & Work Experience */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-5 sm:space-y-6">
          <div className="flex justify-between items-center border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>💼</span> Section E: Internships & Work Experience
              </h2>
              <p className="text-xs text-slate-500 mt-1">Industry internships, research, or trainee roles.</p>
            </div>
            <button
              type="button"
              onClick={handleAddInternship}
              className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg border border-blue-200 transition cursor-pointer"
            >
              + Add Internship
            </button>
          </div>

          {formData.internships && formData.internships.length > 0 ? (
            <div className="space-y-4">
              {formData.internships.map((intern, idx) => (
                <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-700 uppercase">Internship #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveInternship(idx)}
                      className="text-xs text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Company *</label>
                      <input
                        type="text"
                        value={intern.company || ''}
                        onChange={(e) => handleInternshipChange(idx, 'company', e.target.value)}
                        placeholder="e.g. Acme Corp"
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Role *</label>
                      <input
                        type="text"
                        value={intern.role || ''}
                        onChange={(e) => handleInternshipChange(idx, 'role', e.target.value)}
                        placeholder="e.g. Software Engineer Intern"
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Responsibilities</label>
                    <textarea
                      rows={2}
                      value={intern.description || ''}
                      onChange={(e) => handleInternshipChange(idx, 'description', e.target.value)}
                      placeholder="Key achievements and technologies utilized"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl space-y-2">
              <p className="text-xs text-slate-500">No internships added yet (Optional).</p>
              <button
                type="button"
                onClick={handleAddInternship}
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                + Click to add work experience
              </button>
            </div>
          )}
        </div>

        {/* Section F: Certifications */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-5 sm:space-y-6">
          <div className="flex justify-between items-center border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>📜</span> Section F: Certifications
              </h2>
              <p className="text-xs text-slate-500 mt-1">Verified credentials from AWS, Google, Coursera, etc.</p>
            </div>
            <button
              type="button"
              onClick={handleAddCertification}
              className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg border border-blue-200 transition cursor-pointer"
            >
              + Add Certification
            </button>
          </div>

          {formData.certifications && formData.certifications.length > 0 ? (
            <div className="space-y-4">
              {formData.certifications.map((cert, idx) => (
                <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-700 uppercase">Certification #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCertification(idx)}
                      className="text-xs text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Certification Name *
                      </label>
                      <input
                        type="text"
                        value={cert.name || ''}
                        onChange={(e) => handleCertificationChange(idx, 'name', e.target.value)}
                        placeholder="e.g. AWS Certified Solutions Architect"
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Issuing Organization
                      </label>
                      <input
                        type="text"
                        value={cert.issuingOrganization || ''}
                        onChange={(e) => handleCertificationChange(idx, 'issuingOrganization', e.target.value)}
                        placeholder="e.g. Amazon Web Services"
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Credential URL</label>
                      <input
                        type="url"
                        value={cert.credentialUrl || ''}
                        onChange={(e) => handleCertificationChange(idx, 'credentialUrl', e.target.value)}
                        placeholder="https://..."
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl space-y-2">
              <p className="text-xs text-slate-500">No certifications added yet (Optional).</p>
              <button
                type="button"
                onClick={handleAddCertification}
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                + Click to add a certification
              </button>
            </div>
          )}
        </div>

        {/* Section G: Professional Links */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-5 sm:space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span>🌐</span> Section G: Professional Links
            </h2>
            <p className="text-xs text-slate-500 mt-1">Direct links for recruiters to explore your work.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                GitHub Profile
              </label>
              <input
                type="url"
                name="githubUrl"
                value={formData.githubUrl}
                onChange={handleChange}
                placeholder="https://github.com/username"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                LinkedIn Profile
              </label>
              <input
                type="url"
                name="linkedinUrl"
                value={formData.linkedinUrl}
                onChange={handleChange}
                placeholder="https://linkedin.com/in/username"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Portfolio Website
              </label>
              <input
                type="url"
                name="portfolioUrl"
                value={formData.portfolioUrl}
                onChange={handleChange}
                placeholder="https://yourportfolio.dev"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        </div>

        {/* Submit Bar */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-xs text-slate-500 text-center sm:text-left">
            Save changes to update your profile score and make your record eligible for campus placement drives.
          </p>
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto px-8 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-bold rounded-xl shadow-sm transition cursor-pointer"
          >
            {saving ? 'Saving Profile...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
