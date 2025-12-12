import React, { useState } from 'react';
import { UserProfile } from '../types';
import { parseResume } from '../services/geminiService';
import { saveProfile } from '../services/storageService';
import { Upload, FileText, Loader2, CheckCircle } from 'lucide-react';

interface Props {
  onComplete: (profile: UserProfile) => void;
  initialName?: string;
}

const Onboarding: React.FC<Props> = ({ onComplete, initialName = '' }) => {
  const [name, setName] = useState(initialName);
  const [isParsing, setIsParsing] = useState(false);
  const [parsedData, setParsedData] = useState<{ skills: string[], experience: string } | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setParsedData(null); // Reset if new file
      setError(null);
    }
  };

  const processResume = async () => {
    if (!file) return;
    setIsParsing(true);
    setError(null);

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64String = (reader.result as string).split(',')[1];
        const data = await parseResume(base64String, file.type);
        setParsedData(data);
        setIsParsing(false);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error(err);
      setError("Failed to parse resume. Please try a different file (PDF/Image) or try again.");
      setIsParsing(false);
    }
  };

  const handleComplete = () => {
    if (name && parsedData) {
      // NOTE: username is added in storageService automatically based on current session
      const profile: UserProfile = {
        username: '', 
        name,
        hasResume: true,
        resumeSkills: parsedData.skills,
        resumeExperience: parsedData.experience
      };
      saveProfile(profile);
      onComplete(profile);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white dark:bg-zinc-900 rounded-2xl shadow-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden p-8 mt-10 transition-colors">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">
          {initialName ? "Update Profile" : "Profile Setup"}
        </h1>
        <p className="text-zinc-500 dark:text-zinc-400 mt-2">
          {initialName ? "Upload a new resume to update skills." : "Let's personalize your Interview Buddy."}
        </p>
      </div>

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Display Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-white rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-none transition-all"
            placeholder="Your Name"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Upload Resume</label>
          <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-zinc-200 dark:border-zinc-700 border-dashed rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition cursor-pointer relative bg-zinc-50/50 dark:bg-zinc-900/50 group">
            <div className="space-y-2 text-center">
              {file ? (
                <FileText className="mx-auto h-12 w-12 text-teal-500" />
              ) : (
                <Upload className="mx-auto h-12 w-12 text-zinc-400 dark:text-zinc-600 group-hover:text-teal-500 transition-colors" />
              )}
              <div className="flex text-sm text-zinc-600 dark:text-zinc-400 justify-center">
                <span className="font-medium text-teal-600 dark:text-teal-400 hover:text-teal-500 truncate max-w-[200px]">
                  {file ? file.name : "Upload a file"}
                </span>
                <input
                  id="file-upload"
                  name="file-upload"
                  type="file"
                  className="sr-only"
                  accept="application/pdf,image/png,image/jpeg"
                  onChange={handleFileChange}
                />
              </div>
              {!file && <p className="text-xs text-zinc-500 dark:text-zinc-500">PDF, PNG, JPG up to 5MB</p>}
            </div>
            <label htmlFor="file-upload" className="absolute inset-0 cursor-pointer"></label>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 text-sm rounded-lg border border-red-100 dark:border-red-900/30">
            {error}
          </div>
        )}

        {parsedData ? (
          <div className="bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span className="font-semibold text-emerald-800 dark:text-emerald-300">Resume Parsed!</span>
            </div>
            <p className="text-sm text-emerald-700 dark:text-emerald-400 line-clamp-2">{parsedData.experience}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {parsedData.skills.slice(0, 5).map((skill, i) => (
                <span key={i} className="text-xs bg-white dark:bg-zinc-900 text-emerald-600 dark:text-emerald-400 px-2 py-1 rounded border border-emerald-200 dark:border-emerald-800">
                  {skill}
                </span>
              ))}
              {parsedData.skills.length > 5 && <span className="text-xs text-emerald-600 dark:text-emerald-400 px-1">+{parsedData.skills.length - 5} more</span>}
            </div>
          </div>
        ) : (
           file && (
             <button
               onClick={processResume}
               disabled={isParsing}
               className="w-full py-2.5 bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 rounded-xl hover:bg-teal-100 dark:hover:bg-teal-900/50 transition flex items-center justify-center gap-2 font-medium"
             >
               {isParsing ? <><Loader2 className="animate-spin w-4 h-4"/> Parsing...</> : "Analyze Resume"}
             </button>
           )
        )}

        <button
          onClick={handleComplete}
          disabled={!name || !parsedData}
          className={`w-full py-3.5 rounded-xl font-bold text-white transition shadow-lg ${
            (!name || !parsedData)
              ? 'bg-zinc-300 dark:bg-zinc-700 cursor-not-allowed'
              : 'bg-teal-600 hover:bg-teal-700 hover:shadow-xl shadow-teal-500/20'
          }`}
        >
          {initialName ? "Update Profile" : "Start Practicing"}
        </button>
      </div>
    </div>
  );
};

export default Onboarding;
