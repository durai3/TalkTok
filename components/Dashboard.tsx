import React from 'react';
import { UserProfile, SessionData } from '../types';
import { Plus, BarChart2, History, ArrowRight, FileText, LogOut } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

interface Props {
  profile: UserProfile;
  sessions: SessionData[];
  onNewSession: () => void;
  onUpdateResume: () => void;
  onLogout: () => void;
}

const Dashboard: React.FC<Props> = ({ profile, sessions, onNewSession, onUpdateResume, onLogout }) => {
  
  // Prepare chart data
  const chartData = sessions.map((s, i) => {
    const avgScore = s.interactions.length > 0 
      ? s.interactions.reduce((acc, curr) => acc + curr.feedback.score, 0) / s.interactions.length 
      : 0;
    return {
      name: `Session ${i + 1}`,
      score: Math.round(avgScore),
      date: new Date(s.timestamp).toLocaleDateString()
    };
  });

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">Hi, {profile.name} 👋</h1>
          <p className="text-zinc-500 dark:text-zinc-400 mt-1">Ready to ace your next interview?</p>
        </div>
        <div className="flex flex-wrap gap-3">
           <button 
            onClick={onUpdateResume}
            className="flex items-center gap-2 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 px-5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700/50 transition font-medium text-sm shadow-sm"
          >
            <FileText className="w-4 h-4" />
            Resume
          </button>
          <button 
            onClick={onLogout}
            className="flex items-center gap-2 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 px-5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 dark:hover:bg-red-900/20 dark:hover:text-red-400 dark:hover:border-red-900/30 transition font-medium text-sm shadow-sm"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
          <button 
            onClick={onNewSession}
            className="flex items-center gap-2 bg-teal-600 text-white px-6 py-2.5 rounded-xl hover:bg-teal-700 hover:shadow-lg transition font-medium shadow-md shadow-teal-500/20"
          >
            <Plus className="w-5 h-5" />
            New Session
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Stats Card */}
        <div className="md:col-span-2 bg-white dark:bg-zinc-900 p-6 rounded-2xl shadow-sm border border-zinc-200 dark:border-zinc-800 transition-colors">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-zinc-800 dark:text-white flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-teal-500" />
              Performance Trend
            </h2>
          </div>
          <div className="h-64">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#3f3f46" opacity={0.1} />
                  <XAxis dataKey="name" hide />
                  <YAxis domain={[0, 100]} stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(255, 255, 255, 0.9)' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="score" 
                    stroke="#0d9488" // teal-600
                    strokeWidth={3} 
                    dot={{ fill: '#0d9488', strokeWidth: 2, r: 4 }} 
                    activeDot={{ r: 6 }} 
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-zinc-400 dark:text-zinc-500">
                <BarChart2 className="w-10 h-10 mb-2 opacity-30" />
                <p>No data yet. Start your first session!</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Stats / Summary */}
        <div className="bg-teal-50 dark:bg-zinc-800/50 p-6 rounded-2xl border border-teal-100 dark:border-zinc-700/50 flex flex-col justify-center space-y-6 transition-colors">
          <div>
            <span className="text-xs text-teal-600 dark:text-teal-400 font-bold uppercase tracking-wider">Total Sessions</span>
            <p className="text-4xl font-bold text-teal-900 dark:text-teal-100 mt-1">{sessions.length}</p>
          </div>
          <div>
            <span className="text-xs text-teal-600 dark:text-teal-400 font-bold uppercase tracking-wider">Skills Tracked</span>
            <div className="flex flex-wrap gap-1 mt-2">
              {profile.resumeSkills.slice(0, 5).map((skill, i) => (
                <span key={i} className="text-xs px-2 py-1 bg-white dark:bg-zinc-800 text-teal-700 dark:text-teal-300 rounded border border-teal-100 dark:border-zinc-700">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent History */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-zinc-200 dark:border-zinc-800 overflow-hidden transition-colors">
        <div className="p-6 border-b border-zinc-100 dark:border-zinc-800/50">
          <h2 className="text-lg font-semibold text-zinc-800 dark:text-white flex items-center gap-2">
            <History className="w-5 h-5 text-zinc-400" />
            Recent Sessions
          </h2>
        </div>
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800/50">
          {sessions.length === 0 ? (
            <div className="p-10 text-center text-zinc-400 dark:text-zinc-500">
              No history found.
            </div>
          ) : (
            sessions.slice().reverse().map((session) => (
              <div key={session.id} className="p-6 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition group cursor-pointer">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-zinc-800 dark:text-zinc-200 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">{session.role}</h3>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 font-medium">{session.company}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-zinc-400 dark:text-zinc-500 font-mono">
                      {new Date(session.timestamp).toLocaleDateString()}
                    </span>
                    <div className="mt-1 flex items-center justify-end gap-1 text-sm font-semibold text-teal-600 dark:text-teal-500">
                       {session.interactions.length} Qs <ArrowRight className="w-3 h-3" />
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
