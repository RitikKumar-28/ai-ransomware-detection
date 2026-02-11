import React, { useState, useEffect } from 'react';
import { Shield, AlertTriangle, Activity, Database, Terminal, Settings, Search, Cpu } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';

const App = () => {
    const [activeView, setActiveView] = useState('overview');
    const [isScanning, setIsScanning] = useState(false);
    const [logs, setLogs] = useState([]);
    const [threatCount, setThreatCount] = useState(0);
    const [isConnected, setIsConnected] = useState(false);
    const [currentStats, setCurrentStats] = useState({
        cpu: 0,
        entropy: 0,
        threatLevel: 'Low'
    });
    const [chartData, setChartData] = useState([]);

    useEffect(() => {
        let socket;
        let reconnectTimeout;

        const connect = () => {
            console.log("Attempting to connect to AI Engine...");
            socket = new WebSocket('ws://localhost:8000/ws');

            socket.onopen = () => {
                setIsConnected(true);
                console.log('✅ CONNECTED TO AI ENGINE V3');
            };

            socket.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    console.log("📩 New Event:", data);

                    setLogs(prev => [data, ...prev].slice(0, 50));

                    if (data.is_malicious) {
                        setThreatCount(prev => prev + 1);
                    }

                    setCurrentStats({
                        cpu: data.is_malicious ? 95 : Math.floor(Math.random() * 15) + 5,
                        entropy: data.entropy,
                        threatLevel: data.is_malicious ? 'CRITICAL' : 'Low'
                    });

                    setChartData(prev => [...prev.slice(-19), {
                        time: new Date().toLocaleTimeString(),
                        entropy: data.entropy,
                        prob: data.probability * 100
                    }]);
                } catch (e) {
                    console.error("Failed to parse message:", e);
                }
            };

            socket.onclose = () => {
                setIsConnected(false);
                console.log('❌ Disconnected. Retrying in 3s...');
                reconnectTimeout = setTimeout(connect, 3000);
            };

            socket.onerror = (err) => {
                console.error("WebSocket Error:", err);
                socket.close();
            };
        };

        connect();

        return () => {
            if (socket) socket.close();
            clearTimeout(reconnectTimeout);
        };
    }, []);

    const handleKill = async (pid) => {
        if (!pid) return;
        try {
            const res = await fetch(`http://localhost:8000/kill/${pid}`, { method: 'POST' });
            const result = await res.json();
            alert(result.message || "Process neutralized successfully.");
        } catch (err) {
            alert("Action failed: " + err.message);
        }
    };

    const handleScan = async () => {
        setIsScanning(true);
        try {
            const res = await fetch(`http://localhost:8000/scan`, { method: 'POST' });
            const result = await res.json();
            if (res.ok) {
                alert(result.message);
            } else {
                alert("Scan Error: " + result.detail);
            }
        } catch (err) {
            alert("Failed to connect to backend: " + err.message);
        } finally {
            setIsScanning(false);
        }
    };

    return (
        <div className="dashboard">
            <aside className="sidebar">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                    <Shield size={32} className="accent-text" />
                    <h2 style={{ fontSize: '1.2rem' }}>AI RANSOM<br /><span className="accent-text">GUARD V3.0</span></h2>
                </div>

                <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <SidebarItem
                        icon={<Activity size={20} />}
                        label="Security Hub"
                        active={activeView === 'overview'}
                        onClick={() => setActiveView('overview')}
                    />
                    <SidebarItem
                        icon={<Search size={20} />}
                        label="Threat Scanner"
                        active={activeView === 'scanner'}
                        onClick={() => setActiveView('scanner')}
                    />
                    <SidebarItem
                        icon={<Database size={20} />}
                        label="Event Logs"
                        active={activeView === 'logs'}
                        onClick={() => setActiveView('logs')}
                    />
                    <SidebarItem
                        icon={<Settings size={20} />}
                        label="System Config"
                        active={activeView === 'settings'}
                        onClick={() => setActiveView('settings')}
                    />
                </nav>

                <div style={{ marginTop: 'auto' }}>
                    <div className={`status-badge ${isConnected ? 'status-safe' : 'status-danger'}`} style={{ textAlign: 'center', fontSize: '0.7rem' }}>
                        {isConnected ? 'PROTECTION ACTIVE' : 'RECONNECTING...'}
                    </div>
                </div>
            </aside>

            <main className="main-content">
                <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h1 style={{ fontSize: '2rem' }}>
                            {activeView === 'overview' && 'Threat Dashboard'}
                            {activeView === 'scanner' && 'Manual Threat Scanner'}
                            {activeView === 'logs' && 'Historical Event Logs'}
                            {activeView === 'settings' && 'System Configuration'}
                        </h1>
                        <p style={{ color: 'var(--text-secondary)' }}>
                            {activeView === 'overview' && 'AI-driven behavioral analysis active'}
                            {activeView === 'scanner' && 'Manually verify suspicious files'}
                            {activeView === 'logs' && 'Full history of system activity'}
                            {activeView === 'settings' && 'Adjust AI detection parameters'}
                        </p>
                    </div>
                    <div style={{ background: 'rgba(255,255,255,0.05)', padding: '10px 20px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>Endpoint: </span>
                        <span style={{ fontFamily: 'monospace', color: 'var(--accent-color)' }}>threat_sandbox</span>
                    </div>
                </header>

                {activeView === 'overview' && (
                    <>
                        <div className="stats-grid">
                            <StatCard
                                title="Shield Status"
                                value={isConnected ? "Active" : "Offline"}
                                icon={<Shield size={24} className={isConnected ? "accent-text" : "danger-text"} />}
                                status={isConnected ? "safe" : "danger"}
                            />
                            <StatCard
                                title="System Entropy"
                                value={currentStats.entropy.toFixed(2)}
                                icon={<Activity size={24} className="accent-text" />}
                            />
                            <StatCard
                                title="Threats Neutralized"
                                value={threatCount}
                                icon={<AlertTriangle size={24} className="danger-text" />}
                                status={threatCount > 0 ? "danger" : "safe"}
                            />
                        </div>

                        <div className="card" style={{ height: '300px', display: 'flex', flexDirection: 'column' }}>
                            <h3>AI Threat Probability vs. File Entropy</h3>
                            <div style={{ flex: 1, marginTop: '20px' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                                        <XAxis dataKey="time" hide />
                                        <YAxis stroke="#666" domain={[0, 100]} />
                                        <Tooltip
                                            contentStyle={{ backgroundColor: '#111', border: '1px solid #333', borderRadius: '8px' }}
                                        />
                                        <Line type="stepAfter" dataKey="entropy" name="Entropy" stroke="#00f2ff" strokeWidth={3} dot={false} isAnimationActive={false} />
                                        <Line type="monotone" dataKey="prob" name="AI Probability %" stroke="#ff2d55" strokeWidth={2} dot={true} isAnimationActive={false} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="threat-log">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                <h3>Behavioral Event Feed</h3>
                                <span style={{ fontSize: '0.8rem', color: '#666' }}>Showing last 50 events</span>
                            </div>

                            <div className="logs-container">
                                <AnimatePresence initial={false}>
                                    {logs.length > 0 ? logs.map((log, i) => (
                                        <LogItem key={log.timestamp + i} log={log} handleKill={handleKill} />
                                    )) : (
                                        <div style={{ padding: '60px', textAlign: 'center', opacity: 0.5 }}>
                                            <Database size={48} style={{ marginBottom: '15px' }} />
                                            <p>Monitoring thread_sandbox for threats...</p>
                                        </div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>
                    </>
                )}

                {activeView === 'scanner' && (
                    <div className="card" style={{ textAlign: 'center', padding: '100px 20px' }}>
                        <Search size={64} className={isScanning ? "accent-text animate-pulse" : "accent-text"} style={{ marginBottom: '20px' }} />
                        <h2>System-Wide Manual Scan</h2>
                        <p style={{ color: 'var(--text-secondary)', maxWidth: '500px', margin: '20px auto' }}>
                            Manual scanning allows you to deep-scan specific directories for hidden high-entropy file structures often used by sleeper ransomware.
                        </p>
                        <button
                            onClick={handleScan}
                            disabled={isScanning}
                            className="kill-btn"
                            style={{
                                background: isScanning ? '#333' : 'var(--accent-color)',
                                color: isScanning ? '#666' : 'black',
                                padding: '12px 30px',
                                cursor: isScanning ? 'not-allowed' : 'pointer'
                            }}
                        >
                            {isScanning ? 'SCANNING...' : 'START FULL SCAN'}
                        </button>
                    </div>
                )}

                {activeView === 'logs' && (
                    <div className="threat-log" style={{ flex: 1 }}>
                        <div className="logs-container">
                            {logs.length > 0 ? logs.map((log, i) => (
                                <LogItem key={log.timestamp + i} log={log} handleKill={handleKill} />
                            )) : (
                                <p style={{ textAlign: 'center', marginTop: '100px' }}>No events recorded yet.</p>
                            )}
                        </div>
                    </div>
                )}

                {activeView === 'settings' && (
                    <div className="stats-grid" style={{ gridTemplateColumns: '1fr' }}>
                        <div className="card">
                            <h3>Detection Sensitivity</h3>
                            <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>Adjust the AI threshold for malicious classification (Default: 0.85)</p>
                            <input type="range" style={{ width: '100%', accentColor: 'var(--accent-color)' }} />
                        </div>
                        <div className="card">
                            <h3>Protected Directories</h3>
                            <ul style={{ listStyle: 'none', marginTop: '15px' }}>
                                <li style={{ padding: '10px', borderBottom: '1px solid var(--glass-border)' }}>📁 C:\Users\ritik\...\threat_sandbox</li>
                            </ul>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

const SidebarItem = ({ icon, label, active = false, onClick }) => (
    <div
        onClick={onClick}
        style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '12px 16px',
            borderRadius: '12px',
            backgroundColor: active ? 'rgba(0, 242, 255, 0.1)' : 'transparent',
            color: active ? 'var(--accent-color)' : 'var(--text-secondary)',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
        }}
    >
        {icon}
        <span style={{ fontWeight: active ? 600 : 400 }}>{label}</span>
    </div>
);

const LogItem = ({ log, handleKill }) => (
    <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="log-item"
        style={{
            borderLeft: log.is_malicious ? '4px solid #ff2d55' : '4px solid #00f2ff',
            background: log.is_malicious ? 'rgba(255, 45, 85, 0.05)' : 'transparent',
            marginBottom: '10px'
        }}
    >
        <div style={{ display: 'flex', flex: 1, justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                <div className={log.is_malicious ? "danger-text" : "accent-text"}>
                    {log.is_malicious ? <AlertTriangle size={20} /> : <Activity size={20} />}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontWeight: 600 }}>{log.file.split(/[\\/]/).pop()}</span>
                    <span style={{ fontSize: '0.7rem', color: '#888' }}>
                        Process: {log.suspect_name} | PID: {log.suspect_pid || 'N/A'}
                    </span>
                </div>
            </div>
            <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.65rem', color: '#666' }}>ENTROPY</div>
                    <div style={{ fontWeight: 700, color: log.entropy > 7 ? '#ff2d55' : '#fff' }}>{log.entropy}</div>
                </div>
                {log.is_malicious && (
                    <button
                        onClick={() => handleKill(log.suspect_pid)}
                        className="kill-btn"
                        style={{ background: '#ff2d55', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', boxShadow: '0 4px 15px rgba(255, 45, 85, 0.3)' }}
                    >
                        KILL PROCESS
                    </button>
                )}
            </div>
        </div>
    </motion.div>
);

const StatCard = ({ title, value, icon, status }) => (
    <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px' }}>{title}</span>
            {icon}
        </div>
        <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>{value}</div>
        {status && (
            <div style={{ marginTop: '10px' }}>
                <span className={`status-badge ${status === 'safe' ? 'status-safe' : 'status-danger'}`}>
                    {status === 'safe' ? 'SECURE' : 'THREAT'}
                </span>
            </div>
        )}
    </div>
);

export default App;
