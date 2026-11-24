import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getVerifiedCompanies } from '../../services/recruiterService';

export default function CompanyList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
  const [industryFilter, setIndustryFilter] = useState(searchParams.get('industry') || '');
  const [page, setPage] = useState(parseInt(searchParams.get('page'), 10) || 1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCompanies, setTotalCompanies] = useState(0);

  const fetchCompanies = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: 9,
        search: searchTerm.trim() || undefined,
        industry: industryFilter || undefined
      };
      const res = await getVerifiedCompanies(params);
      if (res && res.success) {
        setCompanies(res.companies || []);
        setTotalPages(res.totalPages || 1);
        setTotalCompanies(res.total || 0);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to fetch partner companies.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, industryFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    const newParams = {};
    if (searchTerm.trim()) newParams.q = searchTerm.trim();
    if (industryFilter) newParams.industry = industryFilter;
    setSearchParams(newParams);
    fetchCompanies();
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setIndustryFilter('');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 sm:space-y-8">
      {/* Page Header */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 rounded-3xl p-6 sm:p-10 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 max-w-2xl space-y-2">
          <span className="px-3 py-1 bg-white/20 text-white text-xs font-bold rounded-full uppercase tracking-wider backdrop-blur-xs">
            Campus Recruitment Partners
          </span>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight">
            Corporate Partners & Companies
          </h1>
          <p className="text-sm sm:text-base text-blue-100">
            Explore verified recruiting companies, learn about their industry domains, and discover active campus placement opportunities.
          </p>
        </div>
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              🔍
            </span>
            <input
              type="text"
              placeholder="Search by company name, industry, or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={industryFilter}
              onChange={(e) => {
                setIndustryFilter(e.target.value);
                setPage(1);
              }}
              className="py-2.5 px-3.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 font-medium"
            >
              <option value="">All Industries</option>
              <option value="Software">Software & IT</option>
              <option value="Technology">Technology</option>
              <option value="Finance">Finance & Fintech</option>
              <option value="Consulting">Consulting</option>
              <option value="E-Commerce">E-Commerce</option>
              <option value="Hardware">Hardware / VLSI</option>
            </select>

            <button
              type="submit"
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-bold transition shadow-xs shrink-0"
            >
              Search
            </button>

            {(searchTerm || industryFilter) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition shrink-0"
              >
                Clear
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Results Header */}
      <div className="flex justify-between items-center px-1">
        <p className="text-xs sm:text-sm text-slate-600 font-medium">
          Showing <span className="font-bold text-slate-900">{companies.length}</span> of{' '}
          <span className="font-bold text-slate-900">{totalCompanies}</span> verified companies
        </p>
      </div>

      {/* Content State: Loading, Error, Empty, or Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="bg-white p-6 rounded-2xl border border-slate-200 animate-pulse space-y-4">
              <div className="h-4 bg-slate-200 rounded-md w-1/3" />
              <div className="h-6 bg-slate-200 rounded-md w-3/4" />
              <div className="h-12 bg-slate-100 rounded-md w-full" />
              <div className="h-8 bg-slate-200 rounded-md w-full" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="p-8 bg-white border border-rose-200 rounded-2xl text-center space-y-3">
          <p className="text-rose-600 font-semibold text-sm">{error}</p>
          <button
            onClick={fetchCompanies}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition"
          >
            Retry
          </button>
        </div>
      ) : companies.length === 0 ? (
        <div className="p-12 bg-white border border-slate-200 rounded-2xl text-center space-y-3">
          <div className="w-12 h-12 mx-auto bg-slate-100 rounded-full flex items-center justify-center text-xl">
            🏢
          </div>
          <h3 className="text-base font-bold text-slate-900">No companies found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            No verified companies matched your search criteria. Try modifying your filters or search keywords.
          </p>
          {(searchTerm || industryFilter) && (
            <button
              onClick={handleResetFilters}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {companies.map((c) => (
            <div
              key={c._id}
              className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition flex flex-col justify-between p-5 space-y-4 group"
            >
              <div className="space-y-3">
                {/* Industry and Verification */}
                <div className="flex justify-between items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-100 truncate">
                    {c.industry || 'Industry'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 shrink-0">
                    <span>✓</span> Verified
                  </span>
                </div>

                {/* Company Name */}
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-blue-600 transition break-words">
                    <Link to={`/companies/${c._id}`}>{c.companyName}</Link>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    📍 {c.location} {c.companySize ? `• 👥 ${c.companySize} employees` : ''}
                  </p>
                </div>

                {/* Description Snippet */}
                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                  {c.description}
                </p>
              </div>

              {/* Bottom Actions & Openings Badge */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                  <span>💼</span> {c.activeJobCount || 0} {c.activeJobCount === 1 ? 'Job' : 'Jobs'}
                </span>

                <Link
                  to={`/companies/${c._id}`}
                  className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white rounded-lg text-xs font-bold transition shadow-2xs"
                >
                  View Profile →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 pt-4">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition"
          >
            ← Previous
          </button>
          <span className="text-xs font-medium text-slate-600 px-2">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
