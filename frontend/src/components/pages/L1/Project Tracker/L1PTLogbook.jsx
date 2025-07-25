import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import L1Layout from '../../Navbar/L1/L1Layout';
import { FaThumbtack } from 'react-icons/fa';
import { FaTrash } from 'react-icons/fa';
import { FaEdit } from 'react-icons/fa';

const L1PTLogbook = () => {
    const apiBaseUrl = process.env.REACT_APP_BASE_URL;
    const userId = localStorage.getItem('phone'); // or use another unique user identifier
    const [activeTab, setActiveTab] = useState('create');
    const [heading, setHeading] = useState('');
    const [content, setContent] = useState('');
    const [logs, setLogs] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [search, setSearch] = useState("");
    const searchTimeout = useRef();
    const [selectedLog, setSelectedLog] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [modalEditMode, setModalEditMode] = useState(false);
    const [modalEditHeading, setModalEditHeading] = useState('');
    const [modalEditContent, setModalEditContent] = useState('');

    const fetchLogs = async (searchTerm = "") => {
        setIsLoading(true);
        try {
            const params = { userId };
            if (searchTerm) params.search = searchTerm;
            const res = await axios.get(`${apiBaseUrl}/api/logbook`, { params });
            setLogs(res.data);
        } catch (err) {
            alert('Failed to fetch logs');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (activeTab === 'logs') fetchLogs(search);
        // eslint-disable-next-line
    }, [activeTab]);

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!heading || !content) return alert('Please fill all fields');
        setIsLoading(true);
        try {
            await axios.post(`${apiBaseUrl}/api/logbook`, { userId, heading, content });
            setHeading('');
            setContent('');
            setActiveTab('logs');
            fetchLogs();
        } catch (err) {
            alert('Failed to create log');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this log?')) return;
        setIsLoading(true);
        try {
            await axios.delete(`${apiBaseUrl}/api/logbook/${id}`);
            fetchLogs();
        } catch (err) {
            alert('Failed to delete log');
        } finally {
            setIsLoading(false);
        }
    };

    const handlePin = async (id, pinned) => {
        setIsLoading(true);
        try {
            await axios.patch(`${apiBaseUrl}/api/logbook/${id}/pin`, { pinned: !pinned });
            fetchLogs(search);
        } catch (err) {
            alert('Failed to update pin status');
        } finally {
            setIsLoading(false);
        }
    };
    const handleSearchChange = (e) => {
        const value = e.target.value;
        setSearch(value);
        if (searchTimeout.current) clearTimeout(searchTimeout.current);
        searchTimeout.current = setTimeout(() => {
            fetchLogs(value);
        }, 300);
    };

    return (
        <L1Layout activePage="L1_PT_Logbook">
            <div className="ml-[20%] w-[77%]">
                <div className="flex border-b relative top-8 bg-white p-4 shadow-md rounded-lg">
                    <button className={`px-6 py-2 font-semibold ${activeTab === 'create' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'}`} onClick={() => setActiveTab('create')}>New Logbook</button>
                    <button className={`px-6 py-2 font-semibold ${activeTab === 'logs' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'}`} onClick={() => setActiveTab('logs')}>My Logbooks</button>
                </div>
                <br /><br />
                {activeTab === 'create' && (
                    <form onSubmit={handleCreate} className="bg-white p-6 rounded-lg shadow-md">
                        <div className="mb-4">
                            <label className="block mb-1 font-medium">Heading</label>
                            <input type="text" className="w-full border border-gray-300 rounded p-2" value={heading} onChange={e => setHeading(e.target.value)} required />
                        </div>
                        <div className="mb-4">
                            <label className="block mb-1 font-medium">Content</label>
                            <textarea className="w-full border border-gray-300 rounded p-2 min-h-[120px]" value={content} onChange={e => setContent(e.target.value)} required />
                        </div>
                        <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-800" disabled={isLoading}>{isLoading ? 'Saving...' : 'Save Log'}</button>
                    </form>
                )}
                {activeTab === 'logs' && (
                    <div className="bg-white p-6 rounded shadow-md">
                        <div className="mb-4 flex gap-2">
                            <input type="text" className="border border-gray-300 rounded p-2 flex-1" placeholder="Search logs..." value={search} onChange={handleSearchChange} />
                            <button type="button" className="bg-gray-400 text-white px-4 py-2 rounded" onClick={() => { setSearch(""); fetchLogs(""); }}>Clear</button>
                        </div>
                        {isLoading ? <div>Loading...</div> : logs.length === 0 ? <div>No logs found.</div> : (
                            <ul>
                                {logs.map(log => (
                                    <li key={log._id} className="border-b cursor-pointer hover:bg-blue-50 p-4 rounded-md" onClick={() => { setSelectedLog(log); setShowModal(true); }} >
                                        <div className="flex justify-between items-center">
                                            <h2 className="text-lg font-semibold flex items-center gap-2">
                                                {log.heading}
                                                <button className={`ml-2 px-2 py-1 rounded text-xs ${log.pinned ? 'bg-blue-300 text-blue-900' : 'bg-gray-200 text-gray-600'}`} onClick={e => { e.stopPropagation(); handlePin(log._id, log.pinned); }} title={log.pinned ? 'Unpin' : 'Pin'} type="button" disabled={isLoading} ><FaThumbtack style={{ transform: log.pinned ? 'rotate(-20deg)' : 'none', opacity: log.pinned ? 1 : 0.5 }} /></button>
                                            </h2>
                                            <div className="flex gap-2">
                                                <button
                                                    className="flex items-center text-blue-600 hover:bg-blue-600 hover:text-white px-2 py-1 rounded transition-colors"
                                                    onClick={e => {
                                                        e.stopPropagation();
                                                        setSelectedLog(log);
                                                        setModalEditHeading(log.heading);
                                                        setModalEditContent(log.content);
                                                        setModalEditMode(true);
                                                        setShowModal(true);
                                                    }}
                                                    type="button"
                                                    disabled={isLoading}
                                                >
                                                    <FaEdit size={16} />
                                                    <span className="ml-1">Edit</span>
                                                </button>
                                                <button className="flex items-center text-pink-600 hover:bg-pink-600 hover:text-white px-2 py-1 rounded transition-colors" onClick={e => { e.stopPropagation(); handleDelete(log._id); }} type="button" disabled={isLoading} > <FaTrash size={16} /> <span className="ml-1">Delete</span> </button>
                                            </div>
                                        </div>
                                        <div className="text-gray-700 mt-2 whitespace-pre-line">
                                            {(() => {
                                                const firstLine = log.content.split('\n')[0];
                                                return firstLine.length > 100 ? firstLine.slice(0, 100) + '...' : firstLine;
                                            })()}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>
            {showModal && selectedLog && (
                <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
                    <div className="bg-white p-6 rounded shadow-lg max-w-2xl w-full relative max-h-[80vh] overflow-y-auto">
                        <button className="absolute top-2 right-2 text-gray-500 hover:text-gray-800 text-2xl" onClick={() => { setShowModal(false); setModalEditMode(false); }} > &times; </button>
                        {modalEditMode ? (
                            <form onSubmit={async (e) => {
                                e.preventDefault();
                                setIsLoading(true);
                                try {
                                    await axios.put(`${apiBaseUrl}/api/logbook/${selectedLog._id}`, { heading: modalEditHeading, content: modalEditContent });
                                    setModalEditMode(false);
                                    setShowModal(false);
                                    fetchLogs();
                                } catch (err) {
                                    alert('Failed to update log');
                                } finally {
                                    setIsLoading(false);
                                }
                            }}>
                                <input type="text" className="w-full border border-gray-300 rounded p-2 mb-2" value={modalEditHeading} onChange={e => setModalEditHeading(e.target.value)} required />
                                <textarea className="w-full border border-gray-300 rounded p-2 mb-2 min-h-[300px]" value={modalEditContent} onChange={e => setModalEditContent(e.target.value)} required />
                                <button type="submit" className="bg-blue-600 text-white px-4 py-1 rounded mr-2" disabled={isLoading}>Save</button>
                                <button type="button" className="bg-gray-400 text-white px-4 py-1 rounded" onClick={() => setModalEditMode(false)} disabled={isLoading}>Cancel</button>
                            </form>
                        ) : (
                            <>
                                <h2 className="text-xl font-bold mb-2">{selectedLog.heading}</h2><hr /><hr /><br />
                                <div className="text-gray-700 whitespace-pre-line mb-4 max-h-[50vh] overflow-y-auto">{selectedLog.content}</div>
                                <div className="text-xs text-gray-400 mt-1">{new Date(selectedLog.updatedAt).toLocaleString()}</div>
                                <div className="flex gap-2 mt-4">
                                    <button
                                        className="bg-blue-600 text-white px-4 py-1 rounded"
                                        onClick={() => {
                                            setModalEditHeading(selectedLog.heading);
                                            setModalEditContent(selectedLog.content);
                                            setModalEditMode(true);
                                        }}
                                    >Edit</button>
                                    <button
                                        className="bg-pink-600 text-white px-4 py-1 rounded"
                                        onClick={async () => {
                                            if (window.confirm('Delete this log?')) {
                                                setIsLoading(true);
                                                try {
                                                    await axios.delete(`${apiBaseUrl}/api/logbook/${selectedLog._id}`);
                                                    setShowModal(false);
                                                    fetchLogs();
                                                } catch (err) {
                                                    alert('Failed to delete log');
                                                } finally {
                                                    setIsLoading(false);
                                                }
                                            }
                                        }}
                                    >Delete</button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </L1Layout>
    );
};

export default L1PTLogbook; 