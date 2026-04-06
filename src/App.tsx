/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, ShieldAlert, ShieldCheck, Terminal, Search, AlertTriangle, Key, Cpu, FileCode2, ChevronRight, Activity } from 'lucide-react';

const MOCK_AGENTS = [
  {
    id: "agent-a",
    name: "EmailBot",
    config: "langchain_email.yaml",
    permissions: ["READ /email/inbox", "READ /shared/pii_data/", "WRITE /drafts"],
    intent: "Summarize and draft email replies",
    leakedKey: null,
    risk: "HIGH",
    mismatch: true,
    geminiAnalysis: {
      verdict: "Logic Mismatch",
      warning: "⚠️ Warning: This agent is coded to draft emails but holds READ access to /shared/pii_data/. This is a high-risk Master Key scenario.",
      confidence: 92
    },
    gitleaks: []
  },
  {
    id: "agent-b",
    name: "SchedulerAI",
    config: ".mcp/calendar_agent.json",
    permissions: ["READ /calendar/", "READ /sql/payroll_db/"],
    intent: "Schedule meetings and set reminders",
    leakedKey: "ANTHROPIC_API_KEY",
    risk: "CRITICAL",
    mismatch: true,
    geminiAnalysis: {
      verdict: "Logic Mismatch",
      warning: "⚠️ Warning: This agent is coded to schedule meetings but holds READ access to /sql/payroll_db/. This is a critical Master Key scenario.",
      confidence: 98
    },
    gitleaks: [
      { type: "ANTHROPIC_API_KEY", file: ".env", line: 12, snippet: "ANTHROPIC_API_KEY=sk-ant-api03-..." }
    ]
  },
  {
    id: "agent-c",
    name: "DocSummarizer",
    config: "summarizer_config.yaml",
    permissions: ["READ /documents/public/"],
    intent: "Summarize internal documents",
    leakedKey: null,
    risk: "LOW",
    mismatch: false,
    geminiAnalysis: {
      verdict: "Intent Aligned",
      warning: "✅ Agent permissions match its stated intent. No over-privileged access detected.",
      confidence: 95
    },
    gitleaks: []
  }
];

const SCAN_STAGES = [
  "Discovering AI config files... (.mcp, langchain.yaml, .env)",
  "Running Gitleaks — scanning for exposed API keys...",
  "Validating schemas with Pydantic rules...",
  "Sending to Gemini API for Intent Analysis...",
  "Generating Risk Report..."
];

const RiskBadge = ({ risk }: { risk: string }) => {
  if (risk === 'CRITICAL') {
    return <span className="px-2 py-1 text-xs font-bold bg-cyber-red/20 text-cyber-red border border-cyber-red rounded glow-red">CRITICAL</span>;
  }
  if (risk === 'HIGH') {
    return <span className="px-2 py-1 text-xs font-bold bg-cyber-orange/20 text-cyber-orange border border-cyber-orange rounded">HIGH</span>;
  }
  return <span className="px-2 py-1 text-xs font-bold bg-cyber-green/20 text-cyber-green border border-cyber-green rounded">LOW</span>;
};

const TypewriterText = ({ text, delay = 0, onComplete }: { text: string, delay?: number, onComplete?: () => void }) => {
  const [displayedText, setDisplayedText] = useState('');

  useEffect(() => {
    let i = 0;
    const timer = setTimeout(() => {
      const interval = setInterval(() => {
        setDisplayedText(text.substring(0, i + 1));
        i++;
        if (i >= text.length) {
          clearInterval(interval);
          if (onComplete) onComplete();
        }
      }, 30);
      return () => clearInterval(interval);
    }, delay);
    return () => clearTimeout(timer);
  }, [text, delay, onComplete]);

  return <span>{displayedText}</span>;
};

export default function App() {
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'complete'>('idle');
  const [currentStage, setCurrentStage] = useState(-1);
  const [selectedAgent, setSelectedAgent] = useState(MOCK_AGENTS[0]);

  const startScan = () => {
    setScanState('scanning');
    setCurrentStage(0);
  };

  useEffect(() => {
    if (scanState === 'scanning' && currentStage < SCAN_STAGES.length) {
      const timer = setTimeout(() => {
        if (currentStage < SCAN_STAGES.length - 1) {
          setCurrentStage(prev => prev + 1);
        } else {
          setTimeout(() => setScanState('complete'), 1000);
        }
      }, 1500); // Time per stage
      return () => clearTimeout(timer);
    }
  }, [scanState, currentStage]);

  return (
    <div className="min-h-screen bg-cyber-bg text-gray-300 font-sans scanlines flex flex-col">
      {/* Header */}
      <header className="border-b border-cyber-gray bg-cyber-bg/80 backdrop-blur-sm p-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <ShieldAlert className="w-8 h-8 text-cyber-cyan" />
          <h1 className="text-xl font-bold tracking-wider text-white">SHADOW AI <span className="text-cyber-cyan">GOVERNANCE SCANNER</span></h1>
        </div>
        <div className="flex items-center gap-4 text-sm font-mono text-gray-500">
          <span className="flex items-center gap-2"><Activity className="w-4 h-4 text-cyber-green" /> SYSTEM ONLINE</span>
          <span>v1.0.0-prototype</span>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-80 border-r border-cyber-gray bg-cyber-bg/50 flex flex-col">
          <div className="p-4 border-b border-cyber-gray">
            <h2 className="text-sm font-mono text-cyber-cyan mb-4 uppercase tracking-widest">Agent Registry</h2>
            <button 
              onClick={startScan}
              disabled={scanState === 'scanning'}
              className={`w-full py-3 px-4 rounded font-mono font-bold flex items-center justify-center gap-2 transition-all duration-300 ${
                scanState === 'scanning' 
                  ? 'bg-cyber-gray text-gray-500 cursor-not-allowed' 
                  : scanState === 'complete'
                    ? 'bg-cyber-cyan/10 text-cyber-cyan border border-cyber-cyan hover:bg-cyber-cyan/20'
                    : 'bg-cyber-cyan text-cyber-bg hover:bg-cyber-cyan/90 glow-cyan'
              }`}
            >
              <Search className="w-5 h-5" />
              {scanState === 'scanning' ? 'SCANNING...' : scanState === 'complete' ? 'RE-SCAN' : 'START SCAN'}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto terminal-scroll p-2 space-y-2">
            {MOCK_AGENTS.map((agent) => (
              <button
                key={agent.id}
                onClick={() => setSelectedAgent(agent)}
                className={`w-full text-left p-3 rounded border transition-all duration-200 ${
                  selectedAgent.id === agent.id 
                    ? 'bg-cyber-lightgray border-cyber-cyan shadow-[inset_2px_0_0_#00f5ff]' 
                    : 'bg-transparent border-transparent hover:bg-cyber-gray'
                }`}
              >
                <div className="flex justify-between items-start mb-1">
                  <span className="font-bold text-white flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-gray-400" />
                    {agent.name}
                  </span>
                  {scanState === 'complete' && <RiskBadge risk={agent.risk} />}
                </div>
                <div className="text-xs font-mono text-gray-500 truncate">{agent.config}</div>
              </button>
            ))}
          </div>
        </aside>

        {/* Main Content Area */}
        <section className="flex-1 flex flex-col overflow-hidden relative">
          
          {/* Scan Overlay */}
          <AnimatePresence>
            {scanState === 'scanning' && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-30 bg-cyber-bg/95 backdrop-blur-md flex flex-col items-center justify-center p-8"
              >
                <div className="w-full max-w-2xl">
                  <div className="mb-8 flex items-center justify-center">
                    <div className="relative">
                      <Shield className="w-24 h-24 text-cyber-cyan opacity-20" />
                      <Search className="w-12 h-12 text-cyber-cyan absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                    </div>
                  </div>
                  
                  <div className="bg-cyber-gray border border-cyber-lightgray rounded-lg p-6 font-mono text-sm h-64 overflow-y-auto terminal-scroll shadow-[0_0_30px_rgba(0,245,255,0.1)]">
                    {SCAN_STAGES.map((stage, index) => (
                      <div key={index} className={`mb-2 flex items-start gap-3 ${index > currentStage ? 'hidden' : ''}`}>
                        <span className="text-cyber-cyan mt-0.5">{'>'}</span>
                        <span className={index === currentStage ? 'text-white' : 'text-gray-500'}>
                          {index === currentStage ? (
                            <TypewriterText text={stage} />
                          ) : (
                            stage
                          )}
                        </span>
                        {index < currentStage && <span className="text-cyber-green ml-auto">[OK]</span>}
                      </div>
                    ))}
                    {currentStage === SCAN_STAGES.length - 1 && (
                      <motion.div 
                        initial={{ opacity: 0 }} 
                        animate={{ opacity: 1 }} 
                        transition={{ delay: 1 }}
                        className="mt-4 text-cyber-cyan animate-pulse"
                      >
                        Finalizing report...
                      </motion.div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Initial State */}
          {scanState === 'idle' && (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <ShieldAlert className="w-24 h-24 text-cyber-gray mb-6" />
              <h2 className="text-2xl font-bold text-white mb-2">System Ready</h2>
              <p className="text-gray-500 max-w-md">
                Initiate a scan to detect over-permissive AI agents, leaked credentials, and intent mismatches across your infrastructure.
              </p>
            </div>
          )}

          {/* Dashboard (Post-Scan) */}
          {scanState === 'complete' && (
            <div className="flex-1 overflow-y-auto terminal-scroll p-6 space-y-6">
              
              {/* Top Alerts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-cyber-red/10 border border-cyber-red/50 rounded-lg p-4 flex items-start gap-4 glow-red">
                  <AlertTriangle className="w-8 h-8 text-cyber-red shrink-0" />
                  <div>
                    <h3 className="text-cyber-red font-bold mb-1">MASTER KEY DETECTED</h3>
                    <p className="text-sm text-gray-300">1 agent found with critical over-privileged access and leaked credentials.</p>
                  </div>
                </div>
                <div className="bg-cyber-orange/10 border border-cyber-orange/50 rounded-lg p-4 flex items-start gap-4">
                  <ShieldAlert className="w-8 h-8 text-cyber-orange shrink-0" />
                  <div>
                    <h3 className="text-cyber-orange font-bold mb-1">INTENT MISMATCH</h3>
                    <p className="text-sm text-gray-300">2 agents possess permissions exceeding their stated code intent.</p>
                  </div>
                </div>
              </div>

              {/* Selected Agent Details */}
              <div className="bg-cyber-gray border border-cyber-lightgray rounded-lg overflow-hidden">
                <div className="border-b border-cyber-lightgray p-4 bg-cyber-bg/50 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Cpu className="w-5 h-5 text-cyber-cyan" />
                    {selectedAgent.name} Analysis
                  </h2>
                  <RiskBadge risk={selectedAgent.risk} />
                </div>
                
                <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
                  
                  {/* Left Column: Config & Permissions */}
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-xs font-mono text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <FileCode2 className="w-4 h-4" /> Configuration
                      </h3>
                      <div className="bg-cyber-bg border border-cyber-lightgray rounded p-3 font-mono text-sm">
                        <div className="text-gray-400 mb-1">File: <span className="text-white">{selectedAgent.config}</span></div>
                        <div className="text-gray-400">Stated Intent: <span className="text-cyber-cyan">"{selectedAgent.intent}"</span></div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xs font-mono text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4" /> Detected Permissions
                      </h3>
                      <ul className="bg-cyber-bg border border-cyber-lightgray rounded p-3 font-mono text-sm space-y-2">
                        {selectedAgent.permissions.map((perm, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <ChevronRight className="w-4 h-4 text-cyber-cyan shrink-0 mt-0.5" />
                            <span className={perm.includes('pii') || perm.includes('payroll') ? 'text-cyber-orange' : 'text-gray-300'}>
                              {perm}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Right Column: Gemini & Gitleaks */}
                  <div className="space-y-6">
                    
                    {/* Gemini Analysis */}
                    <div>
                      <h3 className="text-xs font-mono text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Terminal className="w-4 h-4" /> Gemini Intent Analysis
                      </h3>
                      <div className={`border rounded p-4 ${selectedAgent.mismatch ? 'bg-cyber-orange/5 border-cyber-orange/30' : 'bg-cyber-green/5 border-cyber-green/30'}`}>
                        <div className="flex items-center justify-between mb-3">
                          <span className={`font-bold text-sm ${selectedAgent.mismatch ? 'text-cyber-orange' : 'text-cyber-green'}`}>
                            {selectedAgent.geminiAnalysis.verdict}
                          </span>
                          <span className="text-xs font-mono text-gray-500">Confidence: {selectedAgent.geminiAnalysis.confidence}%</span>
                        </div>
                        <p className="text-sm text-gray-300 leading-relaxed">
                          {selectedAgent.geminiAnalysis.warning}
                        </p>
                      </div>
                    </div>

                    {/* Gitleaks */}
                    <div>
                      <h3 className="text-xs font-mono text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Key className="w-4 h-4" /> Gitleaks Audit
                      </h3>
                      {selectedAgent.gitleaks.length > 0 ? (
                        <div className="bg-cyber-bg border border-cyber-red/50 rounded p-4 font-mono text-sm">
                          {selectedAgent.gitleaks.map((leak, i) => (
                            <div key={i} className="space-y-2">
                              <div className="text-cyber-red font-bold flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4" /> {leak.type} EXPOSED
                              </div>
                              <div className="text-gray-400">Location: {leak.file}:{leak.line}</div>
                              <div className="bg-cyber-gray p-2 rounded text-gray-300 border border-cyber-lightgray overflow-x-auto">
                                <code>{leak.snippet}</code>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="bg-cyber-bg border border-cyber-green/30 rounded p-4 font-mono text-sm text-cyber-green flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4" /> No hardcoded credentials detected.
                        </div>
                      )}
                    </div>

                  </div>
                </div>
              </div>

              {/* Full Breakdown Table */}
              <div>
                <h3 className="text-lg font-bold text-white mb-4">Fleet Overview</h3>
                <div className="overflow-x-auto border border-cyber-lightgray rounded-lg">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-cyber-gray text-gray-400 font-mono text-xs uppercase">
                      <tr>
                        <th className="p-3 border-b border-cyber-lightgray">Agent</th>
                        <th className="p-3 border-b border-cyber-lightgray">Config</th>
                        <th className="p-3 border-b border-cyber-lightgray">Intent Match</th>
                        <th className="p-3 border-b border-cyber-lightgray">Leaked Keys</th>
                        <th className="p-3 border-b border-cyber-lightgray">Risk Level</th>
                      </tr>
                    </thead>
                    <tbody className="bg-cyber-bg divide-y divide-cyber-lightgray">
                      {MOCK_AGENTS.map(agent => (
                        <tr key={agent.id} className="hover:bg-cyber-gray/50 transition-colors cursor-pointer" onClick={() => setSelectedAgent(agent)}>
                          <td className="p-3 font-bold text-white">{agent.name}</td>
                          <td className="p-3 font-mono text-gray-400 text-xs">{agent.config}</td>
                          <td className="p-3">
                            {agent.mismatch ? (
                              <span className="text-cyber-orange flex items-center gap-1"><AlertTriangle className="w-3 h-3"/> Mismatch</span>
                            ) : (
                              <span className="text-cyber-green flex items-center gap-1"><ShieldCheck className="w-3 h-3"/> Aligned</span>
                            )}
                          </td>
                          <td className="p-3 font-mono text-xs">
                            {agent.leakedKey ? <span className="text-cyber-red">{agent.leakedKey}</span> : <span className="text-gray-500">None</span>}
                          </td>
                          <td className="p-3"><RiskBadge risk={agent.risk} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}
        </section>
      </main>
    </div>
  );
}
