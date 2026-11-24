import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getPublicJobs } from '../../services/jobService';

export default function JobList() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter & Search states
  const [search, setSearch] = useState('');
  const [jobType, setJobType] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [location, setLocation] = useState('');

  // Pagination states
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalJobs, setTotalJobs] = useState(0);

  // Trigger search on submit or debounce
  const [submittedQuery, setSubmittedQuery] = useState({
    search: '',
    jobType: '',
    workMode: '',
    location: ''
  });

  useEffect(() => {
    let isMounted = true;

    const queryParams = {
      page,
      limit: 9,
      ...(submittedQuery.search ? { search: submittedQuery.search } : {}),
      ...(submittedQuery.jobType ? { jobType: submittedQuery.jobType } : {}),
      ...(submittedQuery.workMode ? { workMode: submittedQuery.workMode } : {}),
      ...(submittedQuery.location ? { location: submittedQuery.location } : {})
    };

    getPublicJobs(queryParams)
      .then((data) => {
        if (isMounted) {
          setJobs(data.jobs || []);
          setTotalPages(data.totalPages || 1);
          setTotalJobs(data.total || 0);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.response?.data?.message || 'Failed to load active job postings.');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [page, submittedQuery]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setPage(1);
    setSubmittedQuery({
      search,
      jobType,
      workMode,
      location
    });
  };

  const handleResetFilters = () => {
    setLoading(true);
    setSearch('');
    setJobType('');
    setWorkMode('');
    setLocation('');
    setPage(1);
    setSubmittedQuery({
      search: '',
      jobType: '',
      workMode: '',
      location: ''
    });
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not specified';
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 to-indigo-800 rounded-2xl p-5 sm:p-8 md:p-10 text-white shadow-md mb-6 sm:mb-8">
        <div className="max-w-3xl">
          <span className="inline-block px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-semibold tracking-wide uppercase mb-3">
            Campus Placement Portal
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Discover Verified Campus Career Opportunities
          </h1>
          <p className="mt-2 text-sm sm:text-base text-blue-100">
            Browse verified full-time positions and internships approved by our university placement cell.
          </p>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 mb-8">
        <form onSubmit={handleFilterSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search Input */}
            <div className="md:col-span-2">
              <label htmlFor="search" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Search Keyword or Skill
              </label>
              <div className="relative">
                <input
                  type="text"
                  id="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="e.g. Full Stack Engineer, React, AWS, Python..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                />
              </div>
            </div>

            {/* Job Type Filter */}
            <div>
              <label htmlFor="jobType" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Job Type
              </label>
              <select
                id="jobType"
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
              >
                <option value="">All Job Types</option>
                <option value="full-time">Full-time</option>
                <option value="internship">Internship</option>
                <option value="part-time">Part-time</option>
                <option value="contract">Contract</option>
              </select>
            </div>

            {/* Work Mode Filter */}
            <div>
              <label htmlFor="workMode" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Work Mode
              </label>
              <select
                id="workMode"
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
              >
                <option value="">All Modes</option>
                <option value="onsite">Onsite</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between pt-3 border-t border-slate-100 gap-3">
            <div className="w-full sm:max-w-xs">
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Filter by city / location..."
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
              >
                Reset
              </button>
              <button
                type="submit"
                className="px-5 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm transition cursor-pointer"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Results Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Active Job Postings</h2>
          <p className="text-xs text-slate-500">
            {loading ? 'Searching opportunities...' : `Showing ${jobs.length} of ${totalJobs} verified openings`}
          </p>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-sm mb-6">
          {error}
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="bg-white rounded-xl border border-slate-200 p-6 animate-pulse space-y-4">
              <div className="h-4 bg-slate-200 rounded w-1/3"></div>
              <div className="h-6 bg-slate-200 rounded w-3/4"></div>
              <div className="h-4 bg-slate-100 rounded w-1/2"></div>
              <div className="h-10 bg-slate-100 rounded"></div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && jobs.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-md mx-auto my-6">
          <div className="w-14 h-14 mx-auto mb-4 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center font-bold text-2xl">
            🔍
          </div>
          <h3 className="text-base font-semibold text-slate-800">No active job postings found</h3>
          <p className="text-xs text-slate-500 mt-1 mb-5">
            We couldn't find any approved opportunities matching your selected criteria. Try adjusting or resetting your search filters.
          </p>
          <button
            onClick={handleResetFilters}
            className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm transition cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* Job Cards Grid */}
      {!loading && !error && jobs.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {jobs.map((job) => (
            <div
              key={job._id}
              className="bg-white rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition flex flex-col justify-between overflow-hidden"
            >
              <div className="p-5">
                {/* Company and Verified Badge */}
                <div className="flex items-center justify-between mb-2">
                  {job.company?._id ? (
                    <Link
                      to={`/companies/${job.company._id}`}
                      className="text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline truncate max-w-[70%]"
                      title={`View ${job.company.companyName} profile and campus openings`}
                    >
                      {job.company.companyName || 'Verified Partner'}
                    </Link>
                  ) : (
                    <span className="text-xs font-semibold text-blue-700 truncate max-w-[70%]">
                      {job.company?.companyName || 'Verified Partner'}
                    </span>
                  )}
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                    ✓ Verified
                  </span>
                </div>

                {/* Job Title */}
                <h3 className="text-base font-bold text-slate-900 line-clamp-1 mb-1">
                  {job.title}
                </h3>

                {/* Location & Industry */}
                <div className="flex items-center text-xs text-slate-500 mb-3 space-x-2">
                  <span>📍 {job.location}</span>
                  {job.company?.industry && (
                    <>
                      <span>•</span>
                      <span className="truncate">{job.company.industry}</span>
                    </>
                  )}
                </div>

                {/* Badges */}
                <div className="flex flex-wrap gap-1.5 mb-3">
                  <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200 capitalize">
                    {job.jobType}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 capitalize">
                    {job.workMode}
                  </span>
                  {job.openings > 1 && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                      {job.openings} Openings
                    </span>
                  )}
                </div>

                {/* Compensation */}
                {(job.salary || job.stipend) && (
                  <div className="text-xs font-semibold text-emerald-700 mb-3">
                    💰 {job.salary ? job.salary : `Stipend: ${job.stipend}`}
                  </div>
                )}

                {/* Description Preview */}
                <p className="text-xs text-slate-600 line-clamp-2 mb-4">
                  {job.description}
                </p>

                {/* Required Skills Chips */}
                {job.requiredSkills && job.requiredSkills.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3">
                    {job.requiredSkills.slice(0, 3).map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                    {job.requiredSkills.length > 3 && (
                      <span className="px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded text-[10px]">
                        +{job.requiredSkills.length - 3} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Card Footer */}
              <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  Deadline: <strong className="text-slate-700">{formatDate(job.applicationDeadline)}</strong>
                </span>
                <Link
                  to={`/jobs/${job._id}`}
                  className="px-3 py-1.5 text-xs font-semibold text-blue-600 hover:text-white hover:bg-blue-600 rounded-lg border border-blue-200 hover:border-transparent transition"
                >
                  View Details →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {!loading && !error && totalPages > 1 && (
        <div className="mt-8 flex justify-center items-center space-x-3">
          <button
            onClick={() => {
              setLoading(true);
              setPage((p) => Math.max(1, p - 1));
            }}
            disabled={page === 1}
            className="px-3.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            ← Previous
          </button>
          <span className="text-xs text-slate-600 font-medium">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => {
              setLoading(true);
              setPage((p) => Math.min(totalPages, p + 1));
            }}
            disabled={page === totalPages}
            className="px-3.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
