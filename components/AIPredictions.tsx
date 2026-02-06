
import React, { useState } from 'react';
import { IoTDevice, AIMaintenanceReport } from '../types';
import { analyzeMaintenance } from '../services/geminiService';
// Added Activity to the imports to fix the "Cannot find name 'Activity'" error
import { Brain, Sparkles, RefreshCw, ChevronRight, AlertTriangle, CheckCircle2, Info, Activity } from 'lucide-react';

interface AIPredictionsProps {
  devices: IoTDevice[];
}

const AIPredictions: React.FC<AIPredictionsProps> = ({ devices }) => {
  const [selectedDeviceId, setSelectedDeviceId] = useState(devices[0]?.id || '');
  const [report, setReport] = useState<AIMaintenanceReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleAnalyze = async () => {
    const device = devices.find(d => d.id === selectedDeviceId);
    if (!device || device.sensors.length === 0) return;

    setIsLoading(true);
    try {
      const aiReport = await analyzeMaintenance(device.name, device.sensors);
      setReport(aiReport);
    } catch (error) {
      console.error("AI Analysis failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const selectedDevice = devices.find(d => d.id === selectedDeviceId);

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in zoom-in-95 duration-500">
      <div className="bg-gradient-to-br from-blue-900/20 to-slate-900 rounded-3xl border border-blue-500/20 p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl"></div>
        
        <div className="flex items-start justify-between relative z-10">
          <div className="flex items-center space-x-4">
            <div className="bg-blue-600 p-3 rounded-2xl shadow-lg shadow-blue-500/30">
              <Brain className="text-white" size={32} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Gemini AI Diagnostics</h2>
              <p className="text-blue-400 text-sm font-medium">Cognitive Maintenance Predictive Core</p>
            </div>
          </div>
          <div className="hidden md:flex flex-col items-end">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">System Status</span>
            <span className="text-emerald-500 text-sm font-bold flex items-center space-x-2">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
              <span>NEURAL LINK ACTIVE</span>
            </span>
          </div>
        </div>

        <div className="mt-10 flex flex-col md:flex-row items-end gap-4 relative z-10">
          <div className="flex-1 w-full">
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Target Asset Selection</label>
            <select 
              value={selectedDeviceId}
              onChange={(e) => setSelectedDeviceId(e.target.value)}
              className="w-full bg-slate-900/80 border border-slate-700 text-white p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 appearance-none"
            >
              {devices.map(d => (
                <option key={d.id} value={d.id}>{d.id} - {d.name}</option>
              ))}
            </select>
          </div>
          <button 
            onClick={handleAnalyze}
            disabled={isLoading || !selectedDeviceId}
            className="w-full md:w-auto px-8 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all flex items-center justify-center space-x-2 shadow-lg shadow-blue-600/20"
          >
            {isLoading ? <RefreshCw className="animate-spin" size={20} /> : <Sparkles size={20} />}
            <span>GENERATE REPORT</span>
          </button>
        </div>
      </div>

      {report ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in slide-in-from-top-4 duration-500">
          <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest">Diagnostic Verdict</h3>
              <RiskBadge level={report.riskLevel} />
            </div>
            
            <div className="space-y-4">
              <div>
                <span className="text-xs text-slate-500 font-medium">Probable Failure Point</span>
                <p className="text-white text-lg font-semibold mt-1">{report.potentialFailurePoint}</p>
              </div>
              <div className="bg-slate-800/50 rounded-xl p-4 border-l-4 border-blue-600">
                <span className="text-xs text-blue-400 font-bold uppercase">Directive Action</span>
                <p className="text-slate-200 text-sm mt-2 leading-relaxed italic">
                   "{report.recommendedAction}"
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-6 space-y-6">
            <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest">Predictive Metrics</h3>
            <div className="space-y-6">
              <div className="flex justify-between items-end">
                <div>
                  <span className="text-xs text-slate-500 font-medium">Estimated MTF</span>
                  <p className="text-white text-3xl font-bold mt-1">{report.estimatedTimeToFailure}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-500 font-medium">Confidence Score</span>
                  <p className="text-emerald-500 text-xl font-mono font-bold">{(report.confidenceScore * 100).toFixed(1)}%</p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800">
                <div className="flex items-center space-x-3 text-slate-400">
                  <Info size={16} />
                  <p className="text-xs">Based on real-time telemetric drift analysis and historical variance patterns from {selectedDevice?.id}.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        !isLoading && (
          <div className="text-center py-20 bg-slate-900/30 rounded-3xl border border-dashed border-slate-800">
            <div className="bg-slate-800 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-600">
              <Activity size={32} />
            </div>
            <h3 className="text-lg font-bold text-white">Awaiting Diagnostics Trigger</h3>
            <p className="text-slate-500 text-sm mt-2">Select an asset above to initiate AI-powered health analysis.</p>
          </div>
        )
      )}
      
      {isLoading && (
        <div className="flex flex-col items-center justify-center space-y-4 py-20">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-blue-600/20 rounded-full animate-spin"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-8 h-8 bg-blue-600 rounded-full animate-pulse"></div>
            </div>
          </div>
          <p className="text-blue-400 font-mono text-sm animate-pulse tracking-widest uppercase">Initializing Neural Matrix Analysis...</p>
        </div>
      )}
    </div>
  );
};

const RiskBadge = ({ level }: { level: AIMaintenanceReport['riskLevel'] }) => {
  const styles: any = {
    Low: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    Medium: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    High: 'bg-orange-500/10 text-orange-500 border-orange-500/20',
    Critical: 'bg-red-500/10 text-red-500 border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.2)]',
  };

  const icons: any = {
    Low: <CheckCircle2 size={12} />,
    Medium: <Info size={12} />,
    High: <AlertTriangle size={12} />,
    Critical: <AlertTriangle size={12} />,
  };

  return (
    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase flex items-center space-x-1.5 border ${styles[level]}`}>
      {icons[level]}
      <span>RISK: {level}</span>
    </span>
  );
};

export default AIPredictions;
