import React, { useState, useEffect } from 'react';
import { useSnackbar } from 'notistack';
import axios from 'axios';

import { FaTrash } from "react-icons/fa";
import { MdEditSquare, MdSearch } from "react-icons/md";
import { IoCaretForwardOutline, IoCaretBack } from "react-icons/io5";

import L1Layout from '../../Navbar/L1/L1Layout';

const L1MCClientelle = () => {
    const { enqueueSnackbar } = useSnackbar();
    const apiBaseUrl = process.env.REACT_APP_BASE_URL;
    const Token = localStorage.getItem('token');

    const [newSource, setNewSource] = useState('');
    const [clientCode, setClientCode] = useState('');
    const [panGstNumber, setPanGstNumber] = useState('');
    const [vendorAddress, setVendorAddress] = useState('');
    const [vendorState, setVendorState] = useState('');
    const [vendorStateCode, setVendorStateCode] = useState('');
    const [editingSourceId, setEditingSourceId] = useState(null);
    const [documentType, setDocumentType] = useState('');
    const [Sources, setSources] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 20;

    const Submit = async (e) => {
        e.preventDefault();
        if (!newSource) {
            enqueueSnackbar('Atleast Organisation Name is Required!', { variant: 'error' });
        } else {
            try {
                const vendorData = {
                    newSource,
                    clientCode,
                    documentType, 
                    panGstNumber,
                    vendorAddress,
                    vendorState,
                    vendorStateCode
                };
                if (!editingSourceId) {
                    const response = await axios.post(`${apiBaseUrl}/api/source`, vendorData, {
                        headers: {
                          Authorization: `Bearer ${Token}`
                        }
                      });
                    if (response.status >= 200 && response.status < 300) {
                        enqueueSnackbar('Organisation Added Successfully!', { variant: 'success' });
                        resetForm();
                        setSources([...Sources, response.data]);
                        setCurrentPage(Math.ceil((Sources.length + 1) / itemsPerPage));
                    } else {
                        enqueueSnackbar('Failed to add Organisation', { variant: 'error' });
                    }
                } else {
                    const response = await axios.put(`${apiBaseUrl}/api/source/${editingSourceId}`, vendorData, {
                        headers: {
                          Authorization: `Bearer ${Token}`
                        }
                      });
                    if (response.status >= 200 && response.status < 300) {
                        enqueueSnackbar('Organisation Updated Successfully!', { variant: 'success' });
                        resetForm();
                        setSources(Sources.map(source => source.id === editingSourceId ? response.data : source));
                    } else {
                        enqueueSnackbar('Failed to update Organisation', { variant: 'error' });
                    }
                }
            } catch (error) {
                console.error('Error:', error);
                enqueueSnackbar('Connection Error!', { variant: 'error' });
                resetForm();
            }
        }
    };

    const resetForm = () => {
        setNewSource('');
        setClientCode('');
        setPanGstNumber('');
        setVendorAddress('');
        setVendorState('');
        setVendorStateCode('');
        setDocumentType('');
        setEditingSourceId(null);
    };

    const Cancel = (e) => {
        e.preventDefault();
        resetForm();
    };

    const editSource = (source) => {
        setEditingSourceId(source.id);
        setNewSource(source.newSource || '');       
        setClientCode(source.clientCode || '');
        setPanGstNumber(source.panGstNumber || ''); 
        setVendorAddress(source.vendorAddress || '');
        setDocumentType(source.documentType || '');
        setVendorState(source.vendorState || '');    
        setVendorStateCode(source.vendorStateCode || '');
    };

    useEffect(() => {
        const fetchSources = async () => {
            try {
                const response = await axios.get(`${apiBaseUrl}/api/source`, {
                    headers: {
                      Authorization: `Bearer ${Token}`
                    }
                  });
                if (response.status === 200) {
                    setSources(response.data);
                } else {
                    enqueueSnackbar('Failed to fetch Organisations', { variant: 'error' });
                }
            } catch (error) {
                console.error('Error fetching Organisations:', error);
                enqueueSnackbar('Connection Error!', { variant: 'error' });
            }
        };
        fetchSources();
    }, [enqueueSnackbar, apiBaseUrl, Token]);

    const deleteSource = async (id) => {
        if (!window.confirm('Are you sure you want to delete this organisation?')) return;
        try {
            const response = await axios.delete(`${apiBaseUrl}/api/source/${id}`, {
                headers: {
                  Authorization: `Bearer ${Token}`
                }
              });
            if (response.status >= 200 && response.status < 300) {
                enqueueSnackbar('Organisation Deleted Successfully!', { variant: 'success' });
                setSources(Sources.filter(source => source.id !== id));
                window.location.reload();
            } else {
                enqueueSnackbar('Failed to delete Organisation', { variant: 'error' });
            }
        } catch (error) {
            console.error('Error:', error);
            enqueueSnackbar('Connection Error!', { variant: 'error' });
        }
    };

    const handleKeyPress = (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            Submit(event);
        }
    };

    const filteredSources = Sources.filter(source =>
        source.newSource.toLowerCase().includes(searchTerm.toLowerCase()) ||
        source.panGstNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        source.vendorAddress.toLowerCase().includes(searchTerm.toLowerCase()) ||
        source.vendorState.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Natural sort function for alphanumeric client codes
    function naturalSort(a, b) {
        const aCode = (a.clientCode || '').toString();
        const bCode = (b.clientCode || '').toString();
        const ax = [];
        const bx = [];

        aCode.replace(/(\d+)|(\D+)/g, function(_, $1, $2) {
            ax.push([$1 || Infinity, $2 || ""]);
        });
        bCode.replace(/(\d+)|(\D+)/g, function(_, $1, $2) {
            bx.push([$1 || Infinity, $2 || ""]);
        });

        while (ax.length && bx.length) {
            const an = ax.shift();
            const bn = bx.shift();
            const nn = (an[0] - bn[0]) || an[1].localeCompare(bn[1]);
            if (nn) return nn;
        }
        return ax.length - bx.length;
    }

    // Sort filteredSources by clientCode (natural order)
    const sortedSources = [...filteredSources].sort(naturalSort);

    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = sortedSources.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(sortedSources.length / itemsPerPage);

    const goToNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
    const goToPrevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));

    return (
        <L1Layout activePage="L1_MC_Clientelle">
            <div className='p-6 ml-[20%] w-[77%] relative top-8 bg-gradient-to-r from-green-600 to-green-800 text-white rounded-lg shadow-md mb-6'>
              <h1 className='text-3xl font-bold'>Clientelle Details</h1>
              <p className='mt-2 opacity-90'>View, add & edit clientelle details for tracking</p>
            </div>

            <div className='ml-[20%] flex w-[77%] relative top-8'>
                <div className='mr-4 p-4 h-fit w-2/5 bg-white rounded-lg border border-gray-200 overflow-hidden shadow-lg'>
                    <h1 className='text-2xl mb-1 font-semibold'>{editingSourceId ? 'Edit Client Details' : 'Add New Clients'}</h1>
                    <hr /><hr /><br />
                    <div className='mx-4 space-y-4'>
                        <div>
                            <label className='block' htmlFor="Name">Client Name:</label>
                            <input onKeyDown={handleKeyPress} className='border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none' type="text" placeholder='Enter Name' value={newSource} onChange={(e) => setNewSource(e.target.value)}/>
                        </div>
                        <div>
                            <label className='block' htmlFor="clientCode">Client Code:</label>
                            <input className='border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none' type="text" placeholder='Enter Client Code' value={clientCode} onChange={(e) => setClientCode(e.target.value)}/>
                        </div>
                        <div>
                            <label className='block' htmlFor="documentType">Document Type:</label>
                            <select className='border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none mb-2'value={documentType}onChange={(e) => setDocumentType(e.target.value)}>
                                <option value="" disabled>Select Company Registration Type</option>
                                <option value="PAN">PAN</option>
                                <option value="GST">GST</option>
                            </select>
                        </div>
                        <div>
                            <label className='block' htmlFor="documentNumber">{documentType} No:</label>
                            <input className='border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none' type="text" placeholder={`Enter ${documentType}`} value={panGstNumber} onChange={(e) => setPanGstNumber(e.target.value)}/>
                        </div>
                        <div>
                            <label className='block' htmlFor="address">Client Address:</label>
                            <textarea className='border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none' placeholder='Enter Vendor Address' value={vendorAddress} onChange={(e) => setVendorAddress(e.target.value)} rows="3"/>
                        </div>
                        <div>
                            <label className='block' htmlFor="state">Client State:</label>
                            <input className='border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none' type="text" placeholder='Enter State' value={vendorState} onChange={(e) => setVendorState(e.target.value)}/>
                        </div>
                        <div>
                            <label className='block' htmlFor="stateCode">State Code:</label>
                            <input className='border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none' type="text" placeholder='Enter State Code' value={vendorStateCode} onChange={(e) => setVendorStateCode(e.target.value)}/>
                        </div>
                    </div>
                    <br />
                    <div className='flex justify-center'>
                        <button onClick={Submit} className='mr-2 py-1 px-5 bg-blue-600 hover:bg-blue-900 overflow-hidden shadow-md text-white rounded-sm'>{editingSourceId ? 'Update' : 'Submit'}</button>
                        <button onClick={Cancel} className='ml-2 py-1 px-5 bg-pink-600 hover:bg-pink-800 text-white overflow-hidden shadow-md rounded-sm'>Cancel</button>
                    </div>
                </div>

                <div className='ml-4 w-3/5 h-fit p-4 bg-white border border-gray-200 overflow-hidden shadow-lg rounded-lg'>
                    <div className='flex justify-between items-center mb-2'>
                        <h1 className='text-2xl font-semibold mt-[2.5%]'>Added Clients</h1>
                        <div className='flex'>
                            <MdSearch size={40} />
                            <input type='text' placeholder='Search' className='border w-full border-gray-300 rounded-md mb-2 p-2 overflow-hidden shadow-md outline-none' value={searchTerm} onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }} />
                        </div>
                    </div>

                    <hr /><hr /><br />

                    <div className='overflow-x-auto'>
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className='bg-black text-white'>
                                <tr>
                                    <th className="border px-6 py-2 text-center tracking-wider whitespace-nowrap text-sm font-medium uppercase">Client Code</th>
                                    <th className="border px-6 py-2 text-center tracking-wider whitespace-nowrap text-sm font-medium uppercase">Organisation</th>
                                    <th className="border px-6 py-2 text-center tracking-wider whitespace-nowrap text-sm font-medium uppercase">Registration</th>
                                    <th className="border px-6 py-2 text-center tracking-wider whitespace-nowrap text-sm font-medium uppercase">Number</th>
                                    <th className="border px-6 py-2 text-center tracking-wider whitespace-nowrap text-sm font-medium uppercase">State</th>
                                    <th className="border px-1 py-2 text-center tracking-wider whitespace-nowrap text-sm font-medium uppercase">Edit</th>
                                    <th className="border px-1 py-2 text-center tracking-wider whitespace-nowrap text-sm font-medium uppercase">Delete</th>
                                </tr>
                            </thead>
                            <tbody className='bg-white divide-y divide-gray-200'>
                                {currentItems.length > 0 ? (
                                    currentItems.map((Source, index) => (
                                        <tr className='border odd:bg-gray-200 hover:bg-blue-300' key={index}>
                                            <td className="px-6 whitespace-nowrap border border-gray-300 py-1">{Source.clientCode}</td>
                                            <td className="px-6 whitespace-nowrap border border-gray-300 py-1">{Source.newSource}</td>
                                            <td className="px-6 whitespace-nowrap border border-gray-300 py-1">{Source.documentType}</td>
                                            <td className="px-6 whitespace-nowrap border border-gray-300 py-1">{Source.panGstNumber}</td>
                                            <td className="px-6 whitespace-nowrap border border-gray-300 py-1">{Source.vendorState} ({Source.vendorStateCode})</td>
                                            <td onClick={() => editSource(Source)} className="py-1 px-6 hover:bg-blue-600 border border-gray-300 hover:text-white cursor-pointer"><h1 className="flex justify-center items-center"><MdEditSquare size={18}/></h1></td>
                                            <td onClick={() => deleteSource(Source.id)} className="py-1 px-6 hover:bg-pink-600 border border-gray-300 hover:text-white cursor-pointer"><h1 className="flex justify-center items-center"><FaTrash size={16}/></h1></td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="8" className="px-6 text-center py-4">No organisations found</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    
                    {filteredSources.length > itemsPerPage && (
                        <div className="flex justify-between items-center mt-4">
                            <div>
                                Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredSources.length)} of {filteredSources.length} entries
                            </div>
                            <div className="flex items-center space-x-2">
                                <button onClick={goToPrevPage} disabled={currentPage === 1} className={`px-2 py-1 shadow-md rounded-md ${currentPage === 1 ? 'bg-gray-200 cursor-not-allowed' : 'bg-blue-500 hover:bg-blue-600 text-white'}`}><IoCaretBack size={20}/></button>
                                <div className="px-3 py-1 bg-gray-100 shadow-md rounded-md">
                                    {currentPage} / {totalPages}
                                </div>
                                <button onClick={goToNextPage} disabled={currentPage === totalPages} className={`px-2 py-1 shadow-md rounded-md ${currentPage === totalPages ? 'bg-gray-200 cursor-not-allowed' : 'bg-blue-500 hover:bg-blue-600 text-white'}`}><IoCaretForwardOutline size={20}/></button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            <br /><br /><br />
        </L1Layout>
    );
};

export default L1MCClientelle;