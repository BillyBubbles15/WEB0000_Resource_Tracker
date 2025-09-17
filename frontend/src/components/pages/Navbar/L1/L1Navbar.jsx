import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import axios from 'axios';

import { IoIosArrowDown, IoIosArrowUp, IoIosMail, IoMdPrint } from "react-icons/io";
import { MdLogout, MdDashboard, MdEdit } from "react-icons/md";
import { FaQuoteLeft, FaFileInvoiceDollar, FaHammer, FaProjectDiagram, FaUsers, FaUserCircle, FaEdit, FaBook } from "react-icons/fa";
import { FaUserSecret, FaBuildingUser } from "react-icons/fa6";

import logo from '../../../assets/webinn1.png';

const L1Navbar = ({ activePage }) => {
    const navigate = useNavigate();
    const { enqueueSnackbar } = useSnackbar();
    const apiBaseUrl = process.env.REACT_APP_BASE_URL;
    const Token = localStorage.getItem('token');
    const naam = localStorage.getItem('name');
    const contact = localStorage.getItem('phone');

    useEffect(() => {
        const Auth = localStorage.getItem('auth');
        if (!Token || Auth !== "L1") {
            enqueueSnackbar('Session expired! Please login again.', { variant: 'error' });
            localStorage.removeItem('token');
            localStorage.removeItem('auth');
            localStorage.removeItem('name');
            localStorage.removeItem('phone');
            navigate('/');
        }
    }, [Token, enqueueSnackbar, navigate]);

    const [MasterControls, setMasterControls] = useState(activePage?.startsWith('L1_MC'));
    const [ProjectTracker, setProjectTracker] = useState(activePage?.startsWith('L1_PT'));
    const [BillingModule, setBillingModule] = useState(activePage?.startsWith('L1_BM'));
    const [UserControls, setUserControls] = useState(false);

    const [userDetails, setUserDetails] = useState(null);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [editedDetails, setEditedDetails] = useState({});
    const [isLoading, setIsLoading] = useState(false);
    
    useEffect(() => {
        const fetchUserDetails = async () => {
            try {
                const response = await axios.get(`${apiBaseUrl}/api/visitees`, {
                    headers: {
                        Authorization: `Bearer ${Token}`
                    }
                });
                const user = response.data.find(emp => 
                    emp.EmpPhone === contact
                );
                if (user) {
                    setUserDetails(user);
                    setEditedDetails({
                        EmpFirstName: user.EmpFirstName,
                        EmpLastName: user.EmpLastName,
                        EmpPhone: user.EmpPhone,
                        EmpEmail: user.EmpEmail,
                    });
                    if (user.EmpFirstName !== naam) {
                        localStorage.setItem('name', user.EmpFirstName);
                    }
                }
            } catch (error) {
                console.error('Error fetching user details:', error);
            }
        };
        
        if (contact) {
            fetchUserDetails();
        }
    }, [contact, apiBaseUrl, Token, naam]);

    const getFullName = () => {
        if (!userDetails) return naam || 'User';
        return `${userDetails.EmpFirstName || ''} ${userDetails.EmpLastName || ''}`.trim() || 'User';
    };
    
    const handleEditClick = (e) => {
        e.preventDefault();
        setEditModalOpen(true);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setEditedDetails(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSaveChanges = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const payload = {
                ...editedDetails,
                EmpAuthLevel: userDetails.EmpAuthLevel,
                EmpGroups: userDetails.EmpGroups || '',
                ApproverName: userDetails.ApproverName || '',
                ApproverPhone: userDetails.ApproverPhone || ''
            };
            
            await axios.put(`${apiBaseUrl}/api/visitees/${parseInt(userDetails.id)}`, payload, {
                headers: {
                    Authorization: `Bearer ${Token}`
                }
            });
            
            localStorage.setItem('name', editedDetails.EmpFirstName);
            if (editedDetails.EmpPhone !== contact) {
                localStorage.setItem('phone', editedDetails.EmpPhone);
            }
            
            enqueueSnackbar('Details updated successfully!', { variant: 'success' });
            setUserDetails(prev => ({ ...prev, ...editedDetails }));
            setEditModalOpen(false);
            window.location.reload();
            
        } catch (error) {
            console.error('Error updating details:', error);
            enqueueSnackbar(error.response?.data?.error || 'Failed to update details', { variant: 'error' });
        } finally {
            setIsLoading(false);
        }
    };

    // Toggle functions
    const toggleMasterControls = (e) => {
        e.preventDefault();
        setMasterControls(!MasterControls);
        if (!MasterControls) {
            setProjectTracker(false);
            setBillingModule(false);
        }
    };

    const toggleProjectTracker = (e) => {
        e.preventDefault();
        setProjectTracker(!ProjectTracker);
        if (!ProjectTracker) {
            setMasterControls(false);
            setBillingModule(false);
        }
    };

    const toggleBillingModule = (e) => {
        e.preventDefault();
        setBillingModule(!BillingModule);
        if (!BillingModule) {
            setMasterControls(false);
            setProjectTracker(false);
        }
    };

    const toggleUserControls = (e) => {
        e.preventDefault();
        setUserControls(!UserControls);
    };

    // General functions
    const sendEmail = (e) => {
        e.preventDefault();
        window.location.href = 'mailto:operations@webinn.ltd?subject=Contact%20Us&body=Hello%2C%0D%0A%0D%0A';
    };
    
    const logoutUser = (e) => {
        e.preventDefault();
        enqueueSnackbar('Successfully Logged out!', { variant: 'success'});
        localStorage.removeItem('token');
        localStorage.removeItem('auth');
        localStorage.removeItem('name');
        localStorage.removeItem('phone');
        navigate('/');
    };

    // Navigation functions
    // Master Controls
    const NavMCEmployees = (e) => {
        e.preventDefault();
        navigate('/L1_mc_employees');
    };
    const NavMCOrganisation = (e) => {
        e.preventDefault();
        navigate('/L1_mc_organisation');
    };
    const NavMCClientelle = (e) => {
        e.preventDefault();
        navigate('/L1_mc_clientelle');
    };
    const NavMCVendors = (e) => {
        e.preventDefault();
        navigate('/L1_mc_vendors');
    };

    // Project Tracker
    const NavProjectDashboard = (e) => {
        e.preventDefault();
        navigate('/L1_pt_dashboard');
    };
    const NavProjectEntries = (e) => {
        e.preventDefault();
        navigate('/L1_pt_projects');
    };
    const NavProjectLogbook = (e) => {
        e.preventDefault();
        navigate('/L1_pt_logbook');
    };
    const NavActiveProjects = (e) => {
        e.preventDefault();
        navigate('/L1_pt_active_projects');
    };

    // Billing Module
    const NavBillingDashboard = (e) => {
        e.preventDefault();
        navigate('/L1_bm_dashboard');
    };
    const NavInvoices = (e) => {
        e.preventDefault();
        navigate('/L1_bm_invoices');
    };
    const NavQuotations = (e) => {
        e.preventDefault();
        navigate('/L1_bm_quotations');
    };
    const NavPurchaseOrders = (e) => {
        e.preventDefault();
        navigate('/L1_bm_purchase_orders');
    };

    useEffect(() => {
        if (activePage?.startsWith('L1_MC')) {
            setProjectTracker(false);
            setBillingModule(false);
            setMasterControls(true);
        }
        else if (activePage?.startsWith('L1_PT')) {
            setMasterControls(false);
            setBillingModule(false);
            setProjectTracker(true);
        }
        else if (activePage?.startsWith('L1_BM')) {
            setMasterControls(false);
            setProjectTracker(false);
            setBillingModule(true);
        }
        else {
            setMasterControls(false);
            setProjectTracker(false);
            setBillingModule(false);
        }
    }, [activePage]);

    const isActive = (page) => activePage === page ? 'bg-blue-50 text-blue-600 font-medium' : 'text-gray-700 hover:bg-blue-50 hover:text-blue-600';

    const dropdownAnimation = {
        maxHeight: '0',
        overflow: 'hidden',
        transition: 'max-height 0.3s ease-in-out',
    };

    const dropdownAnimationOpen = {
        maxHeight: '500px',
        transition: 'max-height 0.3s ease-in-out'
    };

    const getDropdownStyle = (isOpen) => ({
        ...(isOpen ? dropdownAnimationOpen : dropdownAnimation)
    });

    return (
        <>
            {editModalOpen && userDetails && (
                <div className="fixed inset-0 bg-gray-900 bg-opacity-30 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md">
                        <h2 className="text-lg font-semibold mb-4 text-gray-800">Edit Personal Details</h2>
                        <hr className='mb-4'/>
                        
                        <form onSubmit={handleSaveChanges}>
                            <div className="mb-4">
                                <label className="block text-sm text-gray-600 mb-1">First Name</label>
                                <input type="text" name="EmpFirstName" value={editedDetails.EmpFirstName} onChange={handleInputChange} className="w-full p-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-200 focus:border-blue-500 outline-none" required />
                            </div>
                            
                            <div className="mb-4">
                                <label className="block text-sm text-gray-600 mb-1">Last Name</label>
                                <input type="text" name="EmpLastName" value={editedDetails.EmpLastName || ''} onChange={handleInputChange} className="w-full p-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-200 focus:border-blue-500 outline-none" />
                            </div>
                            
                            <div className="mb-4">
                                <label className="block text-sm text-gray-600 mb-1">Phone</label>
                                <input type="text" pattern="[0-9]*" minLength={10} maxLength={10} name="EmpPhone" value={editedDetails.EmpPhone} onChange={handleInputChange} className="w-full p-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-200 focus:border-blue-500 outline-none" required />
                            </div>
                            
                            <div className="mb-4">
                                <label className="block text-sm text-gray-600 mb-1">Email</label>
                                <input type="email" name="EmpEmail" value={editedDetails.EmpEmail || ''} onChange={handleInputChange} className="w-full p-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-200 focus:border-blue-500 outline-none" />
                            </div>
                            
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setEditModalOpen(false)} className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 text-sm font-medium transition-colors" disabled={isLoading}>Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium transition-colors" disabled={isLoading}>{isLoading ? 'Saving...' : 'Save Changes'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className='fixed z-20 flex flex-col h-[96vh] w-[17%] bg-white rounded-xl shadow-lg m-3 border border-gray-200 text-gray-700'>
                <div className='overflow-y-auto custom-scrollbar'>
                    <div className='flex justify-center p-6'>
                        <img src={logo} alt="Webinn Logo" className='h-12' />
                    </div>



                    {/* Project Tracker Section */}
                    <div className='px-3 mt-1'>
                        <h1 onClick={toggleProjectTracker} className={`flex items-center p-2 cursor-pointer rounded-md text-sm font-medium transition-colors ${activePage?.startsWith('L1_PT') ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-blue-50 hover:text-blue-600'}`}>
                            <FaProjectDiagram size={14} className="min-w-[20px]" />
                            <span className='ml-2'>Project Tracker</span>
                            <span className='ml-auto'>{ProjectTracker ? <IoIosArrowUp size={16} /> : <IoIosArrowDown size={16} />}</span>
                        </h1>
                        
                        <div className='ml-6 overflow-hidden' style={getDropdownStyle(ProjectTracker)}>
                            {ProjectTracker && (
                                <div className='py-1 space-y-1'>
                                    <h1 onClick={NavProjectDashboard} className={`p-2 text-xs rounded-md cursor-pointer flex items-center ${isActive('L1_PT_Dashboard')}`}><MdDashboard size={14} className="min-w-[20px]" /><span className='ml-2'>Project Dashboard</span></h1>
                                    <h1 onClick={NavProjectEntries} className={`p-2 text-xs rounded-md cursor-pointer flex items-center ${isActive('L1_PT_Projects')}`}><FaEdit size={14} className="min-w-[20px]" /><span className='ml-2'>Add New Project</span></h1>
                                    <h1 onClick={NavActiveProjects} className={`p-2 text-xs rounded-md cursor-pointer flex items-center ${isActive('L1_PT_Active_Projects')}`}><FaProjectDiagram size={14} className="min-w-[20px]" /><span className='ml-2'>Active Projects</span></h1>
                                    <h1 onClick={NavProjectLogbook} className={`p-2 text-xs rounded-md cursor-pointer flex items-center ${isActive('L1_PT_Logbook')}`}><FaBook size={14} className="min-w-[20px]" /><span className='ml-2'>Personal Logbook</span></h1>
                                </div>
                            )}
                        </div>
                    </div>



                    {/* Billing Module Section */}
                    <div className='px-3 mt-1'>
                        <h1 onClick={toggleBillingModule} className={`flex items-center p-2 cursor-pointer rounded-md text-sm font-medium transition-colors ${activePage?.startsWith('L1_BM') ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-blue-50 hover:text-blue-600'}`}>
                            <IoMdPrint size={16} className="min-w-[20px]" />
                            <span className='ml-2'>Billing Module</span>
                            <span className='ml-auto'>{BillingModule ? <IoIosArrowUp size={16} /> : <IoIosArrowDown size={16} />}</span>
                        </h1>

                        <div className='ml-6 overflow-hidden' style={getDropdownStyle(BillingModule)}>
                            {BillingModule && (
                                <div className='py-1 space-y-1'>
                                    <h1 onClick={NavBillingDashboard} className={`p-2 text-xs rounded-md cursor-pointer flex items-center ${isActive('L1_BM_Dashboard')}`}><MdDashboard size={14} className="min-w-[20px]" /><span className='ml-2'>Billing Dashboard</span></h1>
                                    <h1 onClick={NavInvoices} className={`p-2 text-xs rounded-md cursor-pointer flex items-center ${isActive('L1_BM_Invoices')}`}><FaFileInvoiceDollar size={14} className="min-w-[20px]" /><span className='ml-2'>Create Invoices</span></h1>
                                    <h1 onClick={NavQuotations} className={`p-2 text-xs rounded-md cursor-pointer flex items-center ${isActive('L1_BM_Quotations')}`}><FaQuoteLeft size={14} className="min-w-[20px]" /><span className='ml-2'>Create Quotations</span></h1>
                                    <h1 onClick={NavPurchaseOrders} className={`p-2 text-xs rounded-md cursor-pointer flex items-center ${isActive('L1_BM_Purchase_Orders')}`}><FaHammer size={14} className="min-w-[20px]" /><span className='ml-2'>Create Purchase Orders</span></h1>
                                </div>
                            )}
                        </div>
                    </div>



                    {/* Master Controls Section */}
                    <div className='px-3 mt-1'>
                        <h1 onClick={toggleMasterControls} className={`flex items-center p-2 cursor-pointer rounded-md text-sm font-medium transition-colors ${activePage?.startsWith('L1_MC') ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-blue-50 hover:text-blue-600'}`}>
                            <MdDashboard size={16} className="min-w-[20px]" />
                            <span className='ml-2'>Master Controls</span>
                            <span className='ml-auto'>{MasterControls ? <IoIosArrowUp size={16} /> : <IoIosArrowDown size={16} />}</span>
                        </h1>

                        <div className='ml-6 overflow-hidden' style={getDropdownStyle(MasterControls)}>
                            {MasterControls && (
                                <div className='py-1 space-y-1'>
                                    <h1 onClick={NavMCEmployees} className={`p-2 text-xs rounded-md cursor-pointer flex items-center ${isActive('L1_MC_Employees')}`}><FaUsers size={14} className="min-w-[20px]" /><span className='ml-2'>Stakeholders</span></h1>
                                    <h1 onClick={NavMCOrganisation} className={`p-2 text-xs rounded-md cursor-pointer flex items-center ${isActive('L1_MC_Organisation')}`}><FaBuildingUser size={14} className="min-w-[20px]" /><span className='ml-2'>Company Details</span></h1>
                                    <h1 onClick={NavMCClientelle} className={`p-2 text-xs rounded-md cursor-pointer flex items-center ${isActive('L1_MC_Clientelle')}`}><FaUserSecret size={14} className="min-w-[20px]" /><span className='ml-2'>Clientelle Details</span></h1>
                                    <h1 onClick={NavMCVendors} className={`p-2 text-xs rounded-md cursor-pointer flex items-center ${isActive('L1_MC_Vendors')}`}><FaUserSecret size={14} className="min-w-[20px]" /><span className='ml-2'>Vendor Details</span></h1>
                                </div>
                            )}
                        </div>
                    </div>



                    {/* User Controls Section */}
                    <div className='px-3 mt-1'>
                        <h1 onClick={toggleUserControls} className={`flex items-center p-2 cursor-pointer rounded-md text-sm font-medium transition-colors ${UserControls ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-blue-50 hover:text-blue-600'}`}>
                            <FaUserCircle size={16} className="min-w-[20px]" />
                            <span className='ml-2'>{getFullName()}</span>
                            <span className='ml-auto'>{UserControls ? <IoIosArrowUp size={16} /> : <IoIosArrowDown size={16} />}</span>
                        </h1>

                        <div className='ml-6 overflow-hidden' style={getDropdownStyle(UserControls)}>
                            {UserControls && (
                                <div className='py-1 space-y-1'>
                                    <h1 onClick={handleEditClick} className={`p-2 text-xs rounded-md cursor-pointer flex items-center hover:bg-blue-50 hover:text-blue-600`}><MdEdit size={14} className="min-w-[20px]" /><span className='ml-2'>Edit Profile</span></h1>
                                    <h1 onClick={sendEmail} className={`p-2 text-xs rounded-md cursor-pointer flex items-center hover:bg-blue-50 hover:text-blue-600`}>
                                        <IoIosMail size={14} className="min-w-[20px]" /><span className='ml-2'>Contact Us</span></h1>
                                    <h1 onClick={logoutUser} className={`p-2 text-xs rounded-md cursor-pointer flex items-center hover:bg-blue-50 hover:text-blue-600`}><MdLogout size={14} className="min-w-[20px]" /><span className='ml-2'>Logout</span></h1>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default L1Navbar;