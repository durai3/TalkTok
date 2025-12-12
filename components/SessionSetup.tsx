import React, { useState } from 'react';
import { Briefcase, Building, FileText, ArrowLeft } from 'lucide-react';

interface Props {
  onStart: (role: string, company: string, jd: string) => void;
  onCancel: () => void;
}

const SessionSetup: React.FC<Props> = ({ onStart, onCancel }) => {
  const [role, setRole] = useState('');
  const [company, setCompany] = useState('');
  const [jd, setJd] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (role && company) {
      onStart(role, company, jd);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 mt-10">
      <button 
        onClick={onCancel}
        className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 transition mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </button>

      <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl border border-zinc-200 dark:border-zinc-800 p-8 transition-colors">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white mb-6">Setup Interview Context</h1>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Target Role</label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-3.5 w-5 h-5 text-zinc-400" />
                <input
                  required
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Frontend Engineer"
                  className="w-full pl-10 pr-4 py-3 border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-white rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-none transition-all"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Company Name</label>
              <div className="relative">
                <Building className="absolute left-3 top-3.5 w-5 h-5 text-zinc-400" />
                <input
                  required
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Google"
                  className="w-full pl-10 pr-4 py-3 border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-white rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-none transition-all"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Job Description <span className="text-zinc-400 font-normal">(Optional)</span>
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3.5 w-5 h-5 text-zinc-400" />
              <textarea
                value={jd}
                onChange={(e) => setJd(e.target.value)}
                placeholder="Paste the job description here to get more tailored questions..."
                className="w-full pl-10 pr-4 py-3 border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-white rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-none h-32 resize-none transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!role || !company}
            className={`w-full py-3.5 rounded-xl font-bold text-white transition shadow-md mt-4 ${
              (!role || !company)
                ? 'bg-zinc-300 dark:bg-zinc-700 cursor-not-allowed'
                : 'bg-teal-600 hover:bg-teal-700 hover:shadow-lg shadow-teal-500/30'
            }`}
          >
            Start Interview
          </button>
        </form>
      </div>
    </div>
  );
};

export default SessionSetup;
