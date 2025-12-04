import React, { useState, useEffect, useCallback } from 'react';
import { useSnackbar } from 'notistack';
import axios from 'axios';
import Select from 'react-select';

import { FaTrash } from "react-icons/fa";
import { MdEditSquare, MdSearch } from "react-icons/md";
import { IoCaretForwardOutline, IoCaretBack } from "react-icons/io5";

import L1Layout from '../../Navbar/L1/L1Layout';

const L1PTNewproject = () => {
    const { enqueueSnackbar } = useSnackbar();
    const apiBaseUrl = process.env.REACT_APP_BASE_URL;
    const Token = localStorage.getItem('token');

    const [isLoading, setIsLoading] = useState(false);
    const [allProjects, setAllProjects] = useState([]);
    const [filteredProjects, setFilteredProjects] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [sources, setSources] = useState([]);
    const [quotations, setQuotations] = useState([]);
    const [invoices, setInvoices] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [showProb, setShowProb] = useState(false);

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 20;

    // Filter states
    const [searchKeyword, setSearchKeyword] = useState('');
    const [selectedTimeRange, setSelectedTimeRange] = useState(null);
    const [selectedSourceFilter, setSelectedSourceFilter] = useState(null);
    const [customDateRange, setCustomDateRange] = useState({
        startDate: '',
        endDate: ''
    });

    const [formData, setFormData] = useState({
        ProjectIncharge: null,
        TypeService: '',
        AssignedGroup: [],
        QuotedValue: '',
        TotalExpenditure: '',
        ProjectName: '',
        ProjectDescription: '',
        LeadDate: '',
        ClientPhone: '',
        ClientContactName: '',
        ClientEmail: '',
        Status: '',
        Source: null,
        FollowupDate: '',
        Probability: '',
        linkedQuotationNumber: null,
        linkedInvoiceNumber: null
    });

    const timeRangeOptions = [
        { value: '1m', label: 'Last 1 Month' },
        { value: '3m', label: '1-3 Months' },
        { value: '6m', label: '3-6 Months' },
        { value: '1y', label: '6-12 Months' },
        { value: 'custom', label: 'Custom Date Range' }
    ];

    const fetchInitialData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [employeesRes, sourcesRes, projectsRes, quotationsRes, invoicesRes] = await Promise.all([
                axios.get(`${apiBaseUrl}/api/visitees`, {
                    headers: { Authorization: `Bearer ${Token}` }
                }),
                axios.get(`${apiBaseUrl}/api/source`, {
                    headers: { Authorization: `Bearer ${Token}` }
                }),
                axios.get(`${apiBaseUrl}/api/project`, {
                    headers: { Authorization: `Bearer ${Token}` }
                }),
                axios.get(`${apiBaseUrl}/api/quotation`, {
                    headers: { Authorization: `Bearer ${Token}` }
                }),
                axios.get(`${apiBaseUrl}/api/invoice`, {
                    headers: { Authorization: `Bearer ${Token}` }
                })
            ]);

            setEmployees(employeesRes.data.filter(emp => !["Security", "Reception"].includes(emp.EmpAuthLevel)).map(emp => ({
                value: emp.id,
                label: `${emp.EmpFirstName} ${emp.EmpLastName}`,
                phone: emp.EmpPhone,
                email: emp.EmpEmail,
                firstName: emp.EmpFirstName,
                lastName: emp.EmpLastName
            })));

            setSources(sourcesRes.data.map(source => ({
                value: source.id,
                label: source.newSource
            })));

            // Format quotations for react-select
            const formattedQuotations = Array.isArray(quotationsRes.data) 
                ? quotationsRes.data.map(quote => ({
                    value: quote.quotationNumber,
                    label: `${quote.quotationNumber} - ${quote.quotationName || 'N/A'}`,
                    grandTotal: quote.grandTotal || 0
                }))
                : [];
            setQuotations(formattedQuotations);

            // Format invoices for react-select - check if it's an object with invoices property or direct array
            const invoicesData = invoicesRes.data.invoices || invoicesRes.data;
            const formattedInvoices = Array.isArray(invoicesData) 
                ? invoicesData.map(inv => ({
                    value: inv.invoiceNumber,
                    label: `${inv.invoiceNumber} - ${inv.invoiceName || 'N/A'}`,
                    grandTotal: inv.grandTotal || 0
                }))
                : [];
            setInvoices(formattedInvoices);

            projectsRes.data.sort((a, b) => {
                const dateA = new Date(a.LeadDate);
                const dateB = new Date(b.LeadDate);
                return dateB - dateA; // For ascending order, it would be dateA - dateB
            });

            setAllProjects(projectsRes.data);
            setFilteredProjects(projectsRes.data);

        } catch (error) {
            console.error('Error fetching data:', error);
            enqueueSnackbar('Failed to fetch required data!', { variant: 'error' });
        } finally {
            setIsLoading(false);
        }
    }, [Token, apiBaseUrl, enqueueSnackbar]);

    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    // Apply filters whenever filter criteria change
    useEffect(() => {
        let results = [...allProjects];
        
        // Apply keyword search
        if (searchKeyword) {
            const keyword = searchKeyword.toLowerCase();
            results = results.filter(project => 
                (project.ProjectName && project.ProjectName.toLowerCase().includes(keyword)) ||
                (project.ProjectDescription && project.ProjectDescription.toLowerCase().includes(keyword)) ||
                (project.TypeService && project.TypeService.toLowerCase().includes(keyword)) ||
                (project.ProjectIncharge?.name && project.ProjectIncharge.name.toLowerCase().includes(keyword)) ||
                (project.Source && project.Source.toLowerCase().includes(keyword)) ||
                (project.ClientContactName && project.ClientContactName.toLowerCase().includes(keyword))
    )}
        
        // Apply time range filter
        if (selectedTimeRange) {
            const now = new Date();
            results = results.filter(project => {
                if (!project.CreatedAt) return false;
                const projectDate = new Date(project.LeadDate);
                
                if (selectedTimeRange.value === 'custom') {
                    if (!customDateRange.startDate || !customDateRange.endDate) return true;
                    
                    const startDate = new Date(customDateRange.startDate);
                    const endDate = new Date(customDateRange.endDate);
                    return projectDate >= startDate && projectDate <= endDate;
                } else {
                    const diffInMonths = (now.getFullYear() - projectDate.getFullYear()) * 12 + 
                                        (now.getMonth() - projectDate.getMonth());
                    
                    switch(selectedTimeRange.value) {
                        case '1m': return diffInMonths <= 1;
                        case '3m': return diffInMonths > 1 && diffInMonths <= 3;
                        case '6m': return diffInMonths > 3 && diffInMonths <= 6;
                        case '1y': return diffInMonths > 6 && diffInMonths <= 12;
                        default: return true;
                    }
                }
            });
        }
        
        // Apply source filter
        if (selectedSourceFilter) {
            results = results.filter(project => 
                project.Source === selectedSourceFilter.label
            );
        }
        
        setFilteredProjects(results);
        setCurrentPage(1); // Reset to first page when filters change
    }, [allProjects, searchKeyword, selectedTimeRange, selectedSourceFilter, customDateRange]);

    // Pagination logic
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredProjects.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredProjects.length / itemsPerPage);

    const paginate = (pageNumber) => setCurrentPage(pageNumber);

    const handleChange = (e) => {
        const { name, value } = e.target;
        
        if (name === 'Status') {
            const wasPending = formData.Status === 'Pending';
            const isNoLongerPending = wasPending && value !== 'Pending';
            
            setShowProb(value === 'Pending');
            
            setFormData(prev => ({
                ...prev,
                [name]: value,
                ...(isNoLongerPending && { Probability: '' })
            }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleSelectChange = (name, value) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleQuotationChange = (selectedQuotation) => {
        setFormData(prev => {
            // If selecting a quotation, clear invoice selection and update QuotedValue
            if (selectedQuotation) {
                return {
                    ...prev,
                    linkedQuotationNumber: selectedQuotation,
                    linkedInvoiceNumber: null, // Clear invoice if quotation is selected
                    QuotedValue: selectedQuotation.grandTotal.toString()
                };
            } else {
                // If clearing quotation, keep QuotedValue as is
                return {
                    ...prev,
                    linkedQuotationNumber: null
                };
            }
        });
    };

    const handleInvoiceChange = (selectedInvoice) => {
        setFormData(prev => {
            // If selecting an invoice, clear quotation selection and update QuotedValue
            if (selectedInvoice) {
                return {
                    ...prev,
                    linkedInvoiceNumber: selectedInvoice,
                    linkedQuotationNumber: null, // Clear quotation if invoice is selected
                    QuotedValue: selectedInvoice.grandTotal.toString()
                };
            } else {
                // If clearing invoice, keep QuotedValue as is
                return {
                    ...prev,
                    linkedInvoiceNumber: null
                };
            }
        });
    };

    const formatNumberWithCommas = (number) => {
        if (!number) return '';
        const parts = number.toString().split('.');
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
        return parts.join('.');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        const requiredFields = [
            'ProjectIncharge', 'LeadDate', 'FollowupDate', 
            'Source', 'ClientPhone', 'ClientContactName', 
            'TypeService', 'Status', 'ProjectName', 'QuotedValue'
        ];
        
        const isEmpty = requiredFields.some(field => 
            !formData[field] || 
            (Array.isArray(formData[field]) && formData[field].length === 0)
        );

        if (formData.AssignedGroup.some(member => member.value === formData.ProjectIncharge.value)) {
            return enqueueSnackbar('Project Incharge cannot be in the assigned team!', { variant: 'error' });
        }
        
        if (isEmpty) {
            return enqueueSnackbar('Please fill all required fields!', { variant: 'error' });
        }

        setIsLoading(true);
        try {
            const payload = {
                ProjectIncharge: {
                    phone: formData.ProjectIncharge.phone,
                    email: formData.ProjectIncharge.email,
                    firstName: formData.ProjectIncharge.firstName,
                    lastName: formData.ProjectIncharge.lastName
                },
                TypeService: formData.TypeService,
                ProjectName: formData.ProjectName,
                ProjectDescription: formData.ProjectDescription,
                QuotedValue: formData.QuotedValue,
                TotalExpenditure: formData.TotalExpenditure,
                LeadDate: formData.LeadDate,
                ClientPhone: formData.ClientPhone,
                ClientContactName: formData.ClientContactName,
                ClientEmail: formData.ClientEmail,
                Status: formData.Status,
                Source: formData.Source.label,
                FollowupDate: formData.FollowupDate,
                Probability: formData.Probability,
                linkedQuotationNumber: formData.linkedQuotationNumber?.value || null,
                linkedInvoiceNumber: formData.linkedInvoiceNumber?.value || null,
                AssignedGroup: formData.AssignedGroup.map(member => ({
                    phone: member.phone,
                    email: member.email,
                    firstName: member.firstName,
                    lastName: member.lastName
                }))
            };

            let response;
            if (editingId) {
                // Update existing project
                response = await axios.put(`${apiBaseUrl}/api/project/${editingId}`, payload, {
                    headers: { Authorization: `Bearer ${Token}` }
                });
            } else {
                // Create new project
                response = await axios.post(`${apiBaseUrl}/api/project`, payload, {
                    headers: { Authorization: `Bearer ${Token}` }
                });
            }
            
            if (response.status >= 200 && response.status < 300) {
                enqueueSnackbar(`Project ${editingId ? 'Updated' : 'Added'} Successfully!`, { variant: 'success' });
                resetForm();
                
                // Refresh and maintain sorting
                const projectsRes = await axios.get(`${apiBaseUrl}/api/project`, {
                    headers: { Authorization: `Bearer ${Token}` }
                });
                
                const sortedProjects = projectsRes.data.sort((a, b) => {
                    const dateA = new Date(a.LeadDate);
                    const dateB = new Date(b.LeadDate);
                    return dateB - dateA;
                });
                
                setAllProjects(sortedProjects);
                setFilteredProjects(sortedProjects);
            }
        } catch (error) {
            console.error('Submission error:', error);
            enqueueSnackbar(error.response?.data?.message || 'Connection Error!', { variant: 'error' });
        } finally {
            setIsLoading(false);
        }
    };

    const handleEdit = (project) => {
        setEditingId(project._id || project.projectId);
        
        // Format dates for input fields
        const formatDateForInput = (dateString) => {
            if (!dateString) return '';
            const date = new Date(dateString);
            return date.toISOString().split('T')[0];
        };

        // Find project incharge in employees
        const incharge = employees.find(emp => 
            emp.email === project.ProjectIncharge.email || 
            `${emp.firstName} ${emp.lastName}` === project.ProjectIncharge.name
        );

        // Find assigned group members in employees
        const assignedGroup = project.AssignedGroup.map(member => {
            const emp = employees.find(e => 
                e.email === member.email || 
                `${e.firstName} ${e.lastName}` === member.name
            );
            return emp || {
                value: member.email,
                label: member.name,
                phone: member.phone,
                email: member.email,
                firstName: member.name.split(' ')[0],
                lastName: member.name.split(' ').slice(1).join(' ')
            };
        });

        // Find source in sources
        const source = sources.find(src => src.label === project.Source);

        // Find linked quotation and invoice in the lists
        const linkedQuotation = project.linkedQuotationNumber 
            ? quotations.find(q => q.value === project.linkedQuotationNumber)
            : null;
        const linkedInvoice = project.linkedInvoiceNumber 
            ? invoices.find(i => i.value === project.linkedInvoiceNumber)
            : null;

        setFormData({
            ProjectIncharge: incharge || null,
            TypeService: project.TypeService || '',
            AssignedGroup: assignedGroup,
            QuotedValue: project.QuotedValue?.toString() || '',
            TotalExpenditure: project.TotalExpenditure?.toString() || '',
            ProjectName: project.ProjectName || '',
            ProjectDescription: project.ProjectDescription || '',
            LeadDate: formatDateForInput(project.LeadDate),
            ClientPhone: project.ClientPhone || '',
            ClientContactName: project.ClientContactName || '',
            ClientEmail: project.ClientEmail || '',
            Status: project.Status || '',
            Source: source || null,
            FollowupDate: formatDateForInput(project.FollowupDate),
            Probability: project.Status === 'Pending' ? project.Probability || '' : '',
            linkedQuotationNumber: linkedQuotation || null,
            linkedInvoiceNumber: linkedInvoice || null
        });

        setShowProb(project.Status === 'Pending');
        
        // Scroll to form
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDelete = async (projectId) => {
        if (!window.confirm('Are you sure you want to delete this project?')) return;
        
        setIsLoading(true);
        try {
            await axios.delete(`${apiBaseUrl}/api/project/${projectId}`, {
                headers: { Authorization: `Bearer ${Token}` }
            });
            // Refresh and maintain sorting
            const projectsRes = await axios.get(`${apiBaseUrl}/api/project`, {
                headers: { Authorization: `Bearer ${Token}` }
            });

            const sortedProjects = projectsRes.data.sort((a, b) => {
                const dateA = new Date(a.LeadDate);
                const dateB = new Date(b.LeadDate);
                return dateB - dateA;
            });

            setAllProjects(sortedProjects);
            setFilteredProjects(sortedProjects);

            enqueueSnackbar('Project deleted successfully!', { variant: 'success' });
        } catch (error) {
            console.error('Deletion error:', error);
            enqueueSnackbar(error.response?.data?.message || 'Failed to delete project!', { variant: 'error' });
        } finally {
            setIsLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({
            ProjectIncharge: null,
            TypeService: '',
            AssignedGroup: [],
            QuotedValue: '',
            TotalExpenditure: '',
            ProjectName: '',
            ProjectDescription: '',
            LeadDate: '',
            ClientPhone: '',
            ClientContactName: '',
            ClientEmail: '',
            Status: '',
            Source: null,
            FollowupDate: '',
            Probability: '',
            linkedQuotationNumber: null,
            linkedInvoiceNumber: null
        });
        setShowProb(false);
        setEditingId(null);
    };

    const filteredEmployees = formData.ProjectIncharge 
        ? employees.filter(emp => emp.value !== formData.ProjectIncharge.value)
        : employees;

    // Format date for display
    const formatDate = (dateString) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN');
    };

    const handleCustomDateChange = (e) => {
        const { name, value } = e.target;
        setCustomDateRange(prev => ({
            ...prev,
            [name]: value
        }));
    };

    return (
        <L1Layout activePage="L1_PT_Projects">

            <div className='p-6 ml-[20%] w-[77%] relative top-8 bg-gradient-to-r from-orange-600 to-orange-800 text-white rounded-lg shadow-md mb-6'>
              <h1 className='text-3xl font-bold'>Project Details</h1>
              <p className='mt-2 opacity-90'>View, add & edit all the details about ongoing projects</p>
            </div>

            <div className='ml-[20%] rounded-md p-4 bg-white border border-gray-200 relative shadow-lg w-[77%] justify-center top-8'>
                <h1 className='text-2xl mb-2 font-semibold'>{editingId ? 'Edit Project Details' : 'Enter Project Details'}</h1>
                <hr/><hr /><br /><br />
                
                <form onSubmit={handleSubmit}>
                    <div className='flex justify-start w-full mb-4'>
                        <div className='mx-3 w-full'>
                            <label className='block mb-1'>Project Incharge:</label>
                            <Select className='border border-gray-400 rounded-md shadow-md' options={employees} value={formData.ProjectIncharge} onChange={(value) => handleSelectChange('ProjectIncharge', value)} placeholder="Select Project Incharge" isSearchable isLoading={isLoading} classNamePrefix="select" />
                        </div>
                        <div className='mx-3 w-full'>
                            <label className='block mb-1'>Project Initialization Date:</label>
                            <input className='border w-full border-gray-400 rounded-md p-2 shadow-md outline-none' type="date" name="LeadDate" value={formData.LeadDate} onChange={handleChange} required />
                        </div>
                        <div className='mx-3 w-full'>
                            <label className='block mb-1'>Project Vendor:</label>
                            <Select className='border border-gray-400 rounded-md shadow-md' options={sources} value={formData.Source} onChange={(value) => handleSelectChange('Source', value)} placeholder="Select Vendor" isSearchable isLoading={isLoading} classNamePrefix="select" />
                        </div>
                    </div>

                    <div className='flex justify-start w-full mb-4'>
                        <div className='mx-4 w-1/3'>
                            <label className='block mb-1'>Vendor Contact Person Name:</label>
                            <input className='border w-full border-gray-400 rounded-md p-2 shadow-md outline-none' type="text" name="ClientContactName" placeholder='Enter Name' value={formData.ClientContactName} onChange={handleChange} required />
                        </div>
                        <div className='mx-4 w-1/3'>
                            <label className='block mb-1'>Vendor Mobile Number:</label>
                            <input className='border w-full border-gray-400 rounded-md p-2 shadow-md outline-none' type="tel" name="ClientPhone" placeholder='Enter Mobile Number' minLength={10} maxLength={10} value={formData.ClientPhone} onChange={handleChange} required />
                        </div>
                        <div className='mx-4 w-1/3'>
                            <label className='block mb-1'>Vendor Email ID:</label>
                            <input className='border w-full border-gray-400 rounded-md p-2 shadow-md outline-none' type="email" name="ClientEmail" placeholder='Enter Email ID' value={formData.ClientEmail} onChange={handleChange} />
                        </div>
                    </div>

                    <div className='flex justify-start w-full mb-4'>
                        <div className='mx-3 w-full'>
                            <label className='block mb-1'>Project Name:</label>
                            <input className='border w-full border-gray-400 rounded-md p-2 shadow-md outline-none' type="text" name="ProjectName" placeholder='Enter Project Name' value={formData.ProjectName} onChange={handleChange} required />
                        </div>
                        <div className='mx-3 w-full'>
                            <label className='block mb-1'>Type of Service:</label>
                            <select className='border w-full border-gray-400 rounded-md p-2 shadow-md outline-none' name="TypeService" value={formData.TypeService} onChange={handleChange} required >
                                <option value="" disabled>Select Service Type</option>
                                <option value="Facility Management Service">Facility Management Service</option>
                                <option value="Equipment & Asset Maintenance">Equipment & Asset Maintenance</option>
                                <option value="IoT & Sensor Services">IoT & Sensor Services</option>
                                <option value="IT & Software Services">IT & Software Services</option>
                                <option value="Logistics & Supply Chain">Logistics & Supply Chain</option>
                                <option value="Manpower & Staffing">Manpower & Staffing</option>
                                <option value="Marketing & Branding">Marketing & Branding</option>
                            </select>
                        </div>
                        <div className='mx-3 w-full'>
                            <label className='block mb-1'>Link Quotation:</label>
                            <Select 
                                className='border border-gray-400 rounded-md shadow-md' 
                                options={quotations} 
                                value={formData.linkedQuotationNumber} 
                                onChange={handleQuotationChange} 
                                placeholder="Select Quotation*" 
                                isSearchable 
                                isClearable
                                isLoading={isLoading} 
                                classNamePrefix="select" 
                            />
                        </div>
                        <div className='mx-3 w-full'>
                            <label className='block mb-1'>Link Invoice:</label>
                            <Select 
                                className='border border-gray-400 rounded-md shadow-md' 
                                options={invoices} 
                                value={formData.linkedInvoiceNumber} 
                                onChange={handleInvoiceChange} 
                                placeholder="Select Invoice*" 
                                isSearchable 
                                isClearable
                                isLoading={isLoading} 
                                classNamePrefix="select" 
                            />
                        </div>
                    </div>

                    <div className='flex justify-start w-full mb-4'>
                        <div className='mx-3 w-full'>
                            <label className='block mb-1'>Quoted Value:</label>
                            <input className='border w-full border-gray-400 rounded-md p-2 shadow-md outline-none' type="text" name="QuotedValue" placeholder='Enter Quoted Value' inputMode="numeric" value={formatNumberWithCommas(formData.QuotedValue)} onChange={(e) => handleChange({
                                target: {
                                    name: 'QuotedValue',
                                    value: e.target.value.replace(/,/g, '').replace(/\D/g, '')
                                }
                            })} required/>
                        </div>
                        <div className='mx-3 w-full'>
                            <label className='block mb-1'>Total Expenditure:</label>
                            <input className='border w-full border-gray-400 rounded-md p-2 shadow-md outline-none' type="text" name="TotalExpenditure" placeholder='Enter Total Expenditure' inputMode="numeric" value={formatNumberWithCommas(formData.TotalExpenditure)} onChange={(e) => handleChange({
                                target: {
                                    name: 'TotalExpenditure',
                                    value: e.target.value.replace(/,/g, '').replace(/\D/g, '')
                                }
                            })} />
                        </div>
                    </div>

                    <div className='flex justify-start w-full mb-4'>
                        <div className='mx-3 w-full'>
                            <label className='block mb-1'>Assign Team:</label>
                            <Select options={filteredEmployees} className='border border-gray-400 rounded-md shadow-md' value={formData.AssignedGroup} onChange={(value) => handleSelectChange('AssignedGroup', value)} placeholder="Select Team Members" isMulti isSearchable classNamePrefix="select" />
                        </div>
                        <div className='mx-3 w-full'>
                            <label className='block mb-1'>Status:</label>
                            <select className='border w-full border-gray-400 rounded-md p-2 shadow-md outline-none' name="Status" value={formData.Status} onChange={handleChange} required >
                                <option value="" disabled>Select Current Status</option>
                                <option value="Pending">Pending</option>
                                <option value="In-Progress">In-Progress</option>
                                <option value="Completed">Completed</option>
                                <option value="Recurring">Recurring</option>
                            </select>
                        </div>
                        {showProb && (
                            <div className='mx-3 w-full'>
                                <label className='block mb-1'>Probability:</label>
                                <select className='border w-full border-gray-400 rounded-md p-2 shadow-md outline-none' name="Probability" value={formData.Probability} onChange={handleChange} >
                                    <option value="" disabled>Select Probability</option>
                                    <option value="High">High</option>
                                    <option value="Medium">Medium</option>
                                    <option value="Low">Low</option>
                                </select>
                            </div>
                        )}
                        <div className='mx-3 w-full'>
                            <label className='block mb-1'>Next Follow-up Date:</label>
                            <input className='border w-full border-gray-400 rounded-md p-2 shadow-md outline-none' type="date" name="FollowupDate" value={formData.FollowupDate} onChange={handleChange} required />
                        </div>
                    </div>

                    {/* Added Project Description Textarea */}
                    <div className='flex justify-start w-full mb-4'>
                        <div className='mx-3 w-full'>
                            <label className='block mb-1'>Project Description:</label>
                            <textarea className='border w-full border-gray-400 rounded-md p-2 shadow-md outline-none min-h-[100px]'name="ProjectDescription"placeholder='Enter detailed project description...'value={formData.ProjectDescription}onChange={handleChange}/>
                        </div>
                    </div>

                    <div className='flex mt-8 justify-center'>
                        <button type="submit" className='mx-2 py-2 px-5 bg-blue-600 hover:bg-blue-800 shadow-md text-white rounded-sm disabled:opacity-50' disabled={isLoading}>{isLoading ? editingId ? 'Updating...' : 'Submitting...' : editingId ? 'Update' : 'Submit'}</button>
                        <button type="button" onClick={resetForm} className='mx-2 py-2 px-5 bg-pink-600 hover:bg-pink-800 shadow-md text-white rounded-sm'>Cancel</button>
                    </div>
                </form> 
            </div>

            <br /><br />
            {/* Projects Table with Filters */}
            <div className='ml-[20%] rounded-md p-4 bg-white border border-gray-200 relative top-8 shadow-lg w-[77%] justify-center'>
                <div className="flex justify-between items-center mb-4">
                    <h1 className='text-2xl font-semibold'>Existing Projects</h1>
                    
                    <div className="flex items-center space-x-2">
                        {/* Keyword Search */}
                        <div className="relative">
                            <input type="text" placeholder="Search projects..." className="border border-gray-300 rounded-md  shadow-md pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" value={searchKeyword} onChange={(e) => setSearchKeyword(e.target.value)} />
                            <MdSearch className="absolute left-3 top-3 text-gray-400" size={18} />
                        </div>
                        
                        {/* Time Range Filter */}
                        <Select className="w-56 shadow-md" placeholder="Filter by creation date" options={timeRangeOptions} value={selectedTimeRange} onChange={setSelectedTimeRange} isClearable />
                        
                        {/* Source Filter */}
                        <Select className="w-48 shadow-md" placeholder="Filter by vendor" options={sources} value={selectedSourceFilter} onChange={setSelectedSourceFilter} isClearable />
                    </div>
                </div>
                
                {/* Custom Date Range Picker (shown only when custom range is selected) */}
                {selectedTimeRange?.value === 'custom' && (
                    <div className="flex items-center space-x-2 mb-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                            <input type="date" name="startDate" value={customDateRange.startDate} onChange={handleCustomDateChange} className="border border-gray-300 rounded-md p-2 shadow-md" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                            <input type="date" name="endDate" value={customDateRange.endDate} onChange={handleCustomDateChange} className="border border-gray-300 rounded-md p-2 shadow-md" />
                        </div>
                    </div>
                )}
                
                <hr/><hr /><br />
                
                {isLoading && !filteredProjects.length ? (
                    <div className='text-center py-8'>Loading projects...</div>
                ) : filteredProjects.length === 0 ? (
                    <div className='text-center py-8'>No projects found</div>
                ) : (
                    <>
                        <div className='overflow-x-auto max-h-[500px]'>
                            <table className='min-w-full bg-white  border border-gray-200'>
                                <thead className='bg-gray-50 sticky top-0'>
                                    <tr>
                                        <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Project ID</th>
                                        <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Initialization Date</th>
                                        <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Project Name</th>
                                        <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Incharge</th>
                                        <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Service Type</th>
                                        <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Value</th>
                                        <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Expenditure</th>
                                        <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Vendor</th>
                                        <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Creation Date</th>
                                        <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Status</th>
                                        <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Next Follow-up Date</th>
                                        <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Team Assigned</th>
                                        <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Edit</th>
                                        <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Delete</th>
                                    </tr>
                                </thead>
                                <tbody className='divide-y divide-gray-200'>
                                    {currentItems.map((project) => (
                                        <tr key={project._id || project.projectId} className='odd:bg-gray-200 hover:bg-blue-200'>
                                            <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-500'>{project.projectId || '-'}</td>
                                            <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'>{formatDate(project.LeadDate)}</td>
                                            <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm font-medium text-gray-900'><h1 className='font-semibold'>{project.ProjectName || '-'}</h1><h1 className='text-xs text-gray-500 mt-1' title={project.ProjectDescription}>{project.ProjectDescription ? `${project.ProjectDescription.substring(0, 30)}${project.ProjectDescription.length > 30 ? '...' : ''}` : '-'}</h1></td>
                                            <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'><h1>{project.ProjectIncharge?.name}</h1><h1 className='text-xs text-gray-500'>{project.ProjectIncharge?.phone || '-'}</h1></td>
                                            <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'>{project.TypeService || '-'}</td>
                                            <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'>{project.QuotedValue ? `₹${formatNumberWithCommas(project.QuotedValue)}` : '-'}</td>
                                            <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'>{project.TotalExpenditure ? `₹${formatNumberWithCommas(project.TotalExpenditure)}` : '-'}</td>
                                            <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'><h1>{project.Source || '-'}</h1><h1 className='text-xs text-gray-500'>{project.ClientContactName || '-'}</h1></td>
                                            <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-500'>{project.CreatedAt ? new Date(project.CreatedAt).toLocaleDateString('en-GB') : '-'}</td>
                                            <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm'><span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${project.Status === 'Completed' ? 'bg-green-100 text-green-800' : project.Status === 'In-Progress' ? 'bg-blue-100 text-blue-800' : project.Status === 'Pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-purple-100 text-purple-800'}`}>{project.Status || '-'}{project.Probability && project.Status === 'Pending' && (<span className='ml-1'>({project.Probability})</span>)}</span></td>
                                            <td className='px-4 py-1 whitespace-nowrap text-sm text-gray-900'>{formatDate(project.FollowupDate)}</td>
                                            <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'>
                                                {project.AssignedGroup?.length > 0 ? (
                                                    project.AssignedGroup.map((member, index) => (
                                                        <span key={index}>
                                                            {member.name}
                                                            {index < project.AssignedGroup.length - 1 ? ', ' : ''}
                                                        </span>
                                                    ))
                                                ) : (   
                                                    <span className="text-gray-400">-</span>
                                                )}
                                            </td>
                                            <td onClick={() => handleEdit(project)} className='px-4 py-1 cursor-pointer border border-gray-400 text-blue-600 hover:bg-blue-600 hover:text-gray-100 whitespace-nowrap text-center'><button className='flex'> <MdEditSquare size={20}/>&nbsp; Edit </button></td>
                                            <td onClick={() => handleDelete(project._id || project.projectId)} className='px-4 py-1 cursor-pointer border border-gray-400 text-pink-600 hover:bg-pink-600 hover:text-gray-100 text-center whitespace-nowrap'><button className='flex'> <FaTrash size={18}/>&nbsp; Delete </button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        
                        {/* Pagination Controls */}
                        <div className="flex justify-between items-center mt-4">
                            <div className="text-sm text-gray-500">
                                {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredProjects.length)} of {filteredProjects.length} projects
                            </div>
                            <div className="flex space-x-1">
                                <button onClick={() => paginate(1)} disabled={currentPage === 1} className="px-3 py-1 border rounded-md disabled:opacity-50 bg-blue-600 text-white hover:bg-blue-800 disabled:cursor-not-allowed" > First </button>
                                <button onClick={() => paginate(currentPage - 1)} disabled={currentPage === 1} className="px-3 py-1 border rounded-md disabled:opacity-50 bg-blue-600 text-white hover:bg-blue-800 disabled:cursor-not-allowed" > <IoCaretBack/> </button>
                                
                                {/* Current page indicator */}
                                <div className="px-3 py-1 border rounded-md bg-gray-100 shadow-md flex items-center">{currentPage} / {totalPages}</div>
                                
                                <button onClick={() => paginate(currentPage + 1)} disabled={currentPage === totalPages} className="px-3 py-1 border rounded-md disabled:opacity-50 bg-blue-600 text-white hover:bg-blue-800 disabled:cursor-not-allowed" > <IoCaretForwardOutline/> </button>
                                <button onClick={() => paginate(totalPages)} disabled={currentPage === totalPages} className="px-3 py-1 border rounded-md disabled:opacity-50 bg-blue-600 text-white hover:bg-blue-800 disabled:cursor-not-allowed" > Last </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
            <br /><br /><br /><br /><br /><br /><br /><br />
        </L1Layout>
    );
};

export default L1PTNewproject;