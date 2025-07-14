import React, { useState, useEffect } from 'react';
import { useSnackbar } from 'notistack';
import axios from 'axios';

import { FaTrash } from "react-icons/fa";
import { MdEditSquare, MdSearch } from "react-icons/md";
import { IoCaretForwardOutline, IoCaretBack } from "react-icons/io5";

import L1Layout from '../../Navbar/L1/L1Layout';

const L1MCVendors = () => {
    const { enqueueSnackbar } = useSnackbar();
    const apiBaseUrl = process.env.REACT_APP_BASE_URL;
    const Token = localStorage.getItem('token');

    const [newVendor, setNewVendor] = useState('');
    const [vendorCode, setVendorCode] = useState('');
    const [panGstNumber, setPanGstNumber] = useState('');
    const [vendorAddress, setVendorAddress] = useState('');
    const [vendorState, setVendorState] = useState('');
    const [vendorStateCode, setVendorStateCode] = useState('');
    const [editingVendorId, setEditingVendorId] = useState(null);
    const [documentType, setDocumentType] = useState('');
    const [Vendors, setVendors] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 20;

    const Submit = async (e) => {
        e.preventDefault();
        if (!newVendor) {
            enqueueSnackbar('At least Vendor Name is Required!', { variant: 'error' });
        } else {
            try {
                const vendorData = {
                    newVendor,
                    vendorCode,
                    documentType, 
                    panGstNumber,
                    vendorAddress,
                    vendorState,
                    vendorStateCode
                };
                if (!editingVendorId) {
                    const response = await axios.post(`${apiBaseUrl}/api/vendor`, vendorData, {
                        headers: {
                          Authorization: `Bearer ${Token}`
                        }
                      });
                    if (response.status >= 200 && response.status < 300) {
                        enqueueSnackbar('Vendor Added Successfully!', { variant: 'success' });
                        resetForm();
                        setVendors([...Vendors, response.data]);
                        setCurrentPage(Math.ceil((Vendors.length + 1) / itemsPerPage));
                    } else {
                        enqueueSnackbar('Failed to add Vendor', { variant: 'error' });
                    }
                } else {
                    const response = await axios.put(`${apiBaseUrl}/api/vendor/${editingVendorId}`, vendorData, {
                        headers: {
                          Authorization: `Bearer ${Token}`
                        }
                      });
                    if (response.status >= 200 && response.status < 300) {
                        enqueueSnackbar('Vendor Updated Successfully!', { variant: 'success' });
                        resetForm();
                        setVendors(Vendors.map(vendor => vendor.id === editingVendorId ? response.data : vendor));
                    } else {
                        enqueueSnackbar('Failed to update Vendor', { variant: 'error' });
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
        setNewVendor('');
        setVendorCode('');
        setPanGstNumber('');
        setVendorAddress('');
        setVendorState('');
        setVendorStateCode('');
        setDocumentType('');
        setEditingVendorId(null);
    };

    const Cancel = (e) => {
        e.preventDefault();
        resetForm();
    };

    const editVendor = (vendor) => {
        setEditingVendorId(vendor.id);
        setNewVendor(vendor.newVendor || '');       
        setVendorCode(vendor.vendorCode || '');
        setPanGstNumber(vendor.panGstNumber || ''); 
        setVendorAddress(vendor.vendorAddress || '');
        setDocumentType(vendor.documentType || '');
        setVendorState(vendor.vendorState || '');    
        setVendorStateCode(vendor.vendorStateCode || '');
    };

    useEffect(() => {
        const fetchVendors = async () => {
            try {
                const response = await axios.get(`${apiBaseUrl}/api/vendor`, {
                    headers: {
                      Authorization: `Bearer ${Token}`
                    }
                  });
                if (response.status === 200) {
                    setVendors(response.data);
                } else {
                    enqueueSnackbar('Failed to fetch Vendors', { variant: 'error' });
                }
            } catch (error) {
                console.error('Error fetching Vendors:', error);
                enqueueSnackbar('Connection Error!', { variant: 'error' });
            }
        };
        fetchVendors();
    }, [enqueueSnackbar, apiBaseUrl, Token]);

    const deleteVendor = async (id) => {
        if (!window.confirm('Are you sure you want to delete this vendor?')) return;
        try {
            const response = await axios.delete(`${apiBaseUrl}/api/vendor/${id}`, {
                headers: {
                  Authorization: `Bearer ${Token}`
                }
              });
            if (response.status >= 200 && response.status < 300) {
                enqueueSnackbar('Vendor Deleted Successfully!', { variant: 'success' });
                setVendors(Vendors.filter(vendor => vendor.id !== id));
                window.location.reload();
            } else {
                enqueueSnackbar('Failed to delete Vendor', { variant: 'error' });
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

    const filteredVendors = Vendors.filter(vendor =>
        vendor.newVendor.toLowerCase().includes(searchTerm.toLowerCase()) ||
        vendor.panGstNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        vendor.vendorAddress.toLowerCase().includes(searchTerm.toLowerCase()) ||
        vendor.vendorState.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Sort vendors by vendorCode (alphabetic and numeric)
    const sortedVendors = [...filteredVendors].sort((a, b) => {
        const codeA = a.vendorCode || '';
        const codeB = b.vendorCode || '';
        // Split into alpha and numeric parts
        const matchA = codeA.match(/^([a-zA-Z]*)(\d*)$/);
        const matchB = codeB.match(/^([a-zA-Z]*)(\d*)$/);

        const alphaA = matchA ? matchA[1] : codeA;
        const alphaB = matchB ? matchB[1] : codeB;
        const numA = matchA && matchA[2] ? parseInt(matchA[2], 10) : 0;
        const numB = matchB && matchB[2] ? parseInt(matchB[2], 10) : 0;

        if (alphaA < alphaB) return -1;
        if (alphaA > alphaB) return 1;
        // If alpha part is same, compare numbers
        return numA - numB;
    });

    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = sortedVendors.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredVendors.length / itemsPerPage);

    const goToNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
    const goToPrevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));

    return (
        <L1Layout activePage="L1_MC_Vendors">
            <div className='p-6 ml-[20%] w-[77%] relative top-8 bg-gradient-to-r from-yellow-600 to-yellow-800 text-white rounded-lg shadow-md mb-6'>
              <h1 className='text-3xl font-bold'>Vendor Details</h1>
              <p className='mt-2 opacity-90'>View, add & edit vendor details for tracking</p>
            </div>

            <div className='ml-[20%] flex w-[77%] relative top-8'>
                <div className='mr-4 p-4 h-fit w-2/5 bg-white rounded-lg border border-gray-200 overflow-hidden shadow-lg'>
                    <h1 className='text-2xl mb-1 font-semibold'>{editingVendorId ? 'Edit Vendor Details' : 'Add New Vendor'}</h1>
                    <hr /><hr /><br />
                    <div className='mx-4 space-y-4'>
                        <div>
                            <label className='block' htmlFor="Name">Vendor Name:</label>
                            <input onKeyDown={handleKeyPress} className='border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none' type="text" placeholder='Enter Name' value={newVendor} onChange={(e) => setNewVendor(e.target.value)}/>
                        </div>
                        <div>
                            <label className='block' htmlFor="vendorCode">Vendor Code:</label>
                            <input className='border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none' type="text" placeholder='Enter Vendor Code' value={vendorCode} onChange={(e) => setVendorCode(e.target.value)}/>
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
                            <label className='block' htmlFor="address">Vendor Address:</label>
                            <textarea className='border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none' placeholder='Enter Vendor Address' value={vendorAddress} onChange={(e) => setVendorAddress(e.target.value)} rows="3"/>
                        </div>
                        <div>
                            <label className='block' htmlFor="state">Vendor State:</label>
                            <input className='border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none' type="text" placeholder='Enter State' value={vendorState} onChange={(e) => setVendorState(e.target.value)}/>
                        </div>
                        <div>
                            <label className='block' htmlFor="stateCode">State Code:</label>
                            <input className='border w-full border-gray-400 rounded-md p-2 overflow-hidden shadow-md outline-none' type="text" placeholder='Enter State Code' value={vendorStateCode} onChange={(e) => setVendorStateCode(e.target.value)}/>
                        </div>
                    </div>
                    <br />
                    <div className='flex justify-center'>
                        <button onClick={Submit} className='mr-2 py-1 px-5 bg-blue-600 hover:bg-blue-900 overflow-hidden shadow-md text-white rounded-sm'>{editingVendorId ? 'Update' : 'Submit'}</button>
                        <button onClick={Cancel} className='ml-2 py-1 px-5 bg-pink-600 hover:bg-pink-800 text-white overflow-hidden shadow-md rounded-sm'>Cancel</button>
                    </div>
                </div>

                <div className='ml-4 w-3/5 h-fit p-4 bg-white border border-gray-200 overflow-hidden shadow-lg rounded-lg'>
                    <div className='flex justify-between items-center mb-2'>
                        <h1 className='text-2xl font-semibold mt-[2.5%]'>Added Vendors</h1>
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
                                    <th className="border px-6 py-2 text-center tracking-wider whitespace-nowrap text-sm font-medium uppercase">Vendor Code</th>
                                    <th className="border px-6 py-2 text-center tracking-wider whitespace-nowrap text-sm font-medium uppercase">Vendor</th>
                                    <th className="border px-6 py-2 text-center tracking-wider whitespace-nowrap text-sm font-medium uppercase">Registration</th>
                                    <th className="border px-6 py-2 text-center tracking-wider whitespace-nowrap text-sm font-medium uppercase">Number</th>
                                    <th className="border px-6 py-2 text-center tracking-wider whitespace-nowrap text-sm font-medium uppercase">State</th>
                                    <th className="border px-1 py-2 text-center tracking-wider whitespace-nowrap text-sm font-medium uppercase">Edit</th>
                                    <th className="border px-1 py-2 text-center tracking-wider whitespace-nowrap text-sm font-medium uppercase">Delete</th>
                                </tr>
                            </thead>
                            <tbody className='bg-white divide-y divide-gray-200'>
                                {currentItems.length > 0 ? (
                                    currentItems.map((Vendor, index) => (
                                        <tr className='border odd:bg-gray-200 hover:bg-blue-300' key={index}>
                                            <td className="px-6 whitespace-nowrap border border-gray-300 py-1">{Vendor.vendorCode}</td>
                                            <td className="px-6 whitespace-nowrap border border-gray-300 py-1">{Vendor.newVendor}</td>
                                            <td className="px-6 whitespace-nowrap border border-gray-300 py-1">{Vendor.documentType}</td>
                                            <td className="px-6 whitespace-nowrap border border-gray-300 py-1">{Vendor.panGstNumber}</td>
                                            <td className="px-6 whitespace-nowrap border border-gray-300 py-1">{Vendor.vendorState} ({Vendor.vendorStateCode})</td>
                                            <td onClick={() => editVendor(Vendor)} className="py-1 px-6 hover:bg-blue-600 border border-gray-300 hover:text-white cursor-pointer"><h1 className="flex justify-center items-center"><MdEditSquare size={18}/></h1></td>
                                            <td onClick={() => deleteVendor(Vendor.id)} className="py-1 px-6 hover:bg-pink-600 border border-gray-300 hover:text-white cursor-pointer"><h1 className="flex justify-center items-center"><FaTrash size={16}/></h1></td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="8" className="px-6 text-center py-4">No vendors found</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    
                    {filteredVendors.length > itemsPerPage && (
                        <div className="flex justify-between items-center mt-4">
                            <div>
                                Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredVendors.length)} of {filteredVendors.length} entries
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

export default L1MCVendors; 