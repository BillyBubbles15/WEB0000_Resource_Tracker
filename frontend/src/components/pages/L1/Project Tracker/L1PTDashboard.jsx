import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSnackbar } from 'notistack';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import Select from 'react-select';

import { IoCaretForwardOutline, IoCaretBack } from "react-icons/io5";
import { MdSearch, MdEditSquare, MdAdd } from "react-icons/md";
import { FaTrash } from "react-icons/fa";

import L1Layout from '../../Navbar/L1/L1Layout';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];
const COLORS1 = ['#FF8042', '#8884D8', '#82CA9D', '#0088FE', '#00C49F', '#FFBB28'];
const COLORS2 = ['#FF5133', '#89AF57', '#3397FF', '#F3FF33', '#FF33F3', '#33FFF3'];

const timeFilters = [
    { value: 'monthly', label: 'Monthly' },
    { value: 'yearly', label: 'Yearly' },
    { value: 'decadewise', label: 'Decadewise' }
];

const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'Pending', label: 'Pending' },
    { value: 'In-Progress', label: 'In-Progress' },
    { value: 'Completed', label: 'Completed' }
];

const formatNumberWithCommas = (number) => {
    return number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
};

const L1PTDashboard = () => {
    const { enqueueSnackbar } = useSnackbar();
    const navigate = useNavigate();
    const apiBaseUrl = process.env.REACT_APP_BASE_URL;
    const Token = localStorage.getItem('token');
    
    const [allProjects, setAllProjects] = useState([]);
    const [selectedSource, setSelectedSource] = useState(null);
    const [timeFilter, setTimeFilter] = useState('monthly');
    const [selectedMonth, setSelectedMonth] = useState(() => {
        const now = new Date();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        return `${now.getFullYear()}-${mm}`;
    });
    const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
    const [selectedDecade, setSelectedDecade] = useState(() => {
        const currentYear = new Date().getFullYear();
        return Math.floor(currentYear / 10) * 10;
    });
    const [availableSources, setAvailableSources] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [projectsPerPage] = useState(20);
    const [searchKeyword, setSearchKeyword] = useState('');
    const [selectedTimeRange, setSelectedTimeRange] = useState(null);
    const [selectedSourceFilter, setSelectedSourceFilter] = useState(null);
    const [selectedStatusFilter, setSelectedStatusFilter] = useState(null);
    
    const yearOptions = useMemo(() => {
        const options = [];
        const currentYear = new Date().getFullYear();
        for (let y = currentYear - 10; y <= currentYear + 10; y++) {
            options.push({ value: y, label: `${y}` });
        }
        return options;
    }, []);

    const decadeOptions = useMemo(() => {
        const options = [];
        const currentYear = new Date().getFullYear();
        const currentDecadeStart = Math.floor(currentYear / 10) * 10;
        for (let d = currentDecadeStart - 30; d <= currentDecadeStart + 20; d += 10) {
            options.push({ value: d, label: `${d} - ${d + 9}` });
        }
        return options;
    }, []);
    
    // Modal and form states
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [employees, setEmployees] = useState([]);
    const [sources, setSources] = useState([]);
    const [quotations, setQuotations] = useState([]);
    const [invoices, setInvoices] = useState([]);
    const [showProb, setShowProb] = useState(false);
    const [updatingStatusId, setUpdatingStatusId] = useState(null);
    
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
        linkedQuotationNumber: [],
        linkedInvoiceNumber: []
    });

    const fetchInitialData = useCallback(async () => {
        try {
            const [projectsRes, employeesRes, sourcesRes, quotationsRes, invoicesRes] = await Promise.all([
                axios.get(`${apiBaseUrl}/api/project`, {
                    headers: { Authorization: `Bearer ${Token}` }
                }),
                axios.get(`${apiBaseUrl}/api/visitees`, {
                    headers: { Authorization: `Bearer ${Token}` }
                }),
                axios.get(`${apiBaseUrl}/api/source`, {
                    headers: { Authorization: `Bearer ${Token}` }
                }),
                axios.get(`${apiBaseUrl}/api/quotation`, {
                    headers: { Authorization: `Bearer ${Token}` }
                }),
                axios.get(`${apiBaseUrl}/api/invoice`, {
                    headers: { Authorization: `Bearer ${Token}` }
                })
            ]);
            
            setAllProjects(projectsRes.data);
            
            // Extract unique sources from projects and format for react-select
            const sources = [...new Set(projectsRes.data.map(project => project.Source).filter(Boolean))];
            
            setAvailableSources(sources.map(source => ({
                value: source,
                label: source
            })));
            
            // Set employees
            setEmployees(employeesRes.data.filter(emp => !["Security", "Reception"].includes(emp.EmpAuthLevel)).map(emp => ({
                value: emp.id,
                label: `${emp.EmpFirstName} ${emp.EmpLastName}`,
                phone: emp.EmpPhone,
                email: emp.EmpEmail,
                firstName: emp.EmpFirstName,
                lastName: emp.EmpLastName
            })));
            
            // Set sources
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
            
            // Format invoices for react-select
            const invoicesData = invoicesRes.data.invoices || invoicesRes.data;
            const formattedInvoices = Array.isArray(invoicesData) 
                ? invoicesData.map(inv => ({
                    value: inv.invoiceNumber,
                    label: `${inv.invoiceNumber} - ${inv.invoiceName || 'N/A'}`,
                    grandTotal: inv.grandTotal || 0
                }))
                : [];
            setInvoices(formattedInvoices);
        } catch (error) {
            console.error('Error fetching data:', error);
            enqueueSnackbar('Failed to fetch projects data!', { variant: 'error' });
        }
    }, [Token, apiBaseUrl, enqueueSnackbar]);

    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    // Calculate time difference in months
    const getAgeInMonths = (LeadDate) => {
        if (!LeadDate) return Infinity; // Return Infinity for projects without LeadDate so they're included when filtering
        const now = new Date();
        const createdDate = new Date(LeadDate);
        if (isNaN(createdDate.getTime())) return Infinity; // Handle invalid dates
        return (now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24 * 30);
    };

    const filteredProjects = useMemo(() => {
        const filtered = allProjects.filter(project => {
            // Apply source filter
            const sourceMatch = !selectedSource || project.Source === selectedSource.value;
            
            // Apply time filter
            let timeMatch = false;
            if (project.LeadDate) {
                const projectDate = new Date(project.LeadDate);
                if (!isNaN(projectDate.getTime())) {
                    if (timeFilter === 'monthly') {
                        const [year, month] = selectedMonth.split('-').map(Number);
                        timeMatch = projectDate.getFullYear() === year && (projectDate.getMonth() + 1) === month;
                    } else if (timeFilter === 'yearly') {
                        timeMatch = projectDate.getFullYear() === selectedYear;
                    } else if (timeFilter === 'decadewise') {
                        timeMatch = projectDate.getFullYear() >= selectedDecade && projectDate.getFullYear() < (selectedDecade + 10);
                    }
                }
            }
            
            // Apply status filter
            const statusMatch = !selectedStatusFilter || 
                              selectedStatusFilter.value === 'all' || 
                              project.Status === selectedStatusFilter.value;
            
            return sourceMatch && timeMatch && statusMatch;
        });
        
        // Sort by LeadDate in descending order (most recent first)
        // Projects without LeadDate will be sorted to the end
        return [...filtered].sort((a, b) => {
            if (!a.LeadDate && !b.LeadDate) return 0;
            if (!a.LeadDate) return 1; // Projects without date go to end
            if (!b.LeadDate) return -1;
            const dateA = new Date(a.LeadDate);
            const dateB = new Date(b.LeadDate);
            if (isNaN(dateA.getTime()) && isNaN(dateB.getTime())) return 0;
            if (isNaN(dateA.getTime())) return 1;
            if (isNaN(dateB.getTime())) return -1;
            return dateB - dateA;
        });
    }, [allProjects, selectedSource, timeFilter, selectedStatusFilter, selectedMonth, selectedYear, selectedDecade]);

    // Get current projects for pagination
    const currentProjects = useMemo(() => {
        let filtered = filteredProjects;
        
        // Apply search keyword filter
        if (searchKeyword) {
            const keyword = searchKeyword.toLowerCase();
            filtered = filtered.filter(project => 
                (project.ProjectName?.toLowerCase().includes(keyword)) ||
                (project.ProjectDescription?.toLowerCase().includes(keyword)) ||
                (project.projectId?.toLowerCase().includes(keyword)) ||
                (project.Source?.toLowerCase().includes(keyword))
            );
        }
        
        // Apply time range filter
        if (selectedTimeRange?.value && selectedTimeRange.value !== 'all') {
            filtered = filtered.filter(project => {
                const ageInMonths = getAgeInMonths(project.LeadDate);
                switch(selectedTimeRange.value) {
                    case '1m': return ageInMonths <= 1;
                    case '3m': return ageInMonths <= 3;
                    case '6m': return ageInMonths <= 6;
                    case '1y': return ageInMonths <= 12;
                    default: return true;
                }
            });
        }
        
        // Apply source filter
        if (selectedSourceFilter) {
            filtered = filtered.filter(project => project.Source === selectedSourceFilter.value);
            setSelectedTimeRange('');
        }
        
        const indexOfLastProject = currentPage * projectsPerPage;
        const indexOfFirstProject = indexOfLastProject - projectsPerPage;
        return filtered.slice(indexOfFirstProject, indexOfLastProject);
    }, [filteredProjects, searchKeyword, selectedTimeRange, selectedSourceFilter, currentPage, projectsPerPage]);

    const totalFilteredProjects = useMemo(() => {
        let filtered = filteredProjects;
        
        if (searchKeyword) {
            const keyword = searchKeyword.toLowerCase();
            filtered = filtered.filter(project => 
                (project.ProjectName?.toLowerCase().includes(keyword)) ||
                (project.ProjectDescription?.toLowerCase().includes(keyword)) ||
                (project.projectId?.toLowerCase().includes(keyword)) ||
                (project.Source?.toLowerCase().includes(keyword))
            );
        }
        
        if (selectedTimeRange?.value && selectedTimeRange.value !== 'all') {
            filtered = filtered.filter(project => {
                const ageInMonths = getAgeInMonths(project.LeadDate);
                switch(selectedTimeRange.value) {
                    case '1m': return ageInMonths <= 1;
                    case '3m': return ageInMonths <= 3;
                    case '6m': return ageInMonths <= 6;
                    case '1y': return ageInMonths <= 12;
                    default: return true;
                }
            });
        }
        
        if (selectedSourceFilter) {
            filtered = filtered.filter(project => project.Source === selectedSourceFilter.value);
        }
        
        return filtered.length;
    }, [filteredProjects, searchKeyword, selectedTimeRange, selectedSourceFilter]);
    
    const totalPages = Math.ceil(totalFilteredProjects / projectsPerPage);

    // Change page
    const paginate = (pageNumber) => setCurrentPage(pageNumber);

    // Memoized chart data for Type of Service
    const typeServiceData = useMemo(() => {
        const typeServiceCount = {};
        
        filteredProjects.forEach(project => {
            const type = project.TypeService || 'Unknown';
            typeServiceCount[type] = (typeServiceCount[type] || 0) + 1;
        });
        
        return Object.keys(typeServiceCount).map(type => ({
            name: type,
            value: typeServiceCount[type]
        }));
    }, [filteredProjects]);

    // Memoized chart data for Status
    const statusData = useMemo(() => {
        const statusCount = {};
        
        filteredProjects.forEach(project => {
            const status = project.Status || 'Unknown';
            statusCount[status] = (statusCount[status] || 0) + 1;
        });
        
        return Object.keys(statusCount).map(status => ({
            name: status,
            value: statusCount[status]
        }));
    }, [filteredProjects]);

    // Memoized chart data for Project Incharge
    const inchargeData = useMemo(() => {
        const inchargeCount = {};
        
        filteredProjects.forEach(project => {
            const incharge = project.ProjectIncharge?.name || 'Unassigned';
            inchargeCount[incharge] = (inchargeCount[incharge] || 0) + 1;
        });
        
        return Object.keys(inchargeCount).map(incharge => ({
            name: incharge,
            value: inchargeCount[incharge]
        }));
    }, [filteredProjects]);

    // Memoized chart data for Probability of Pending projects
    const probabilityData = useMemo(() => {
        const probabilityCount = {};
        
        filteredProjects.forEach(project => {
            if (project.Status === 'Pending') {
                const probability = project.Probability || 'Unknown';
                probabilityCount[probability] = (probabilityCount[probability] || 0) + 1;
            }
        });
        
        return Object.keys(probabilityCount).map(probability => ({
            name: probability,
            value: probabilityCount[probability]
        }));
    }, [filteredProjects]);

    // Memoized chart data for Source
    const sourceData = useMemo(() => {
        const sourceCount = {};
        
        filteredProjects.forEach(project => {
            const source = project.Source || 'Unknown';
            sourceCount[source] = (sourceCount[source] || 0) + 1;
        });
        
        return Object.keys(sourceCount).map(source => ({
            name: source,
            value: sourceCount[source]
        }));
    }, [filteredProjects]);

    // Memoized chart data for QuotedValue and TotalExpenditure over time
    const quotedValueData = useMemo(() => {
        let data = [];
        let globalMax = -Infinity;
        let globalMin = Infinity;

        if (timeFilter === 'monthly') {
            const [year, month] = selectedMonth.split('-').map(Number);
            const numDays = new Date(year, month, 0).getDate();
            for (let day = 1; day <= numDays; day++) {
                data.push({
                    label: `${day}`,
                    totalQuotedValue: 0,
                    totalExpenditureValue: 0
                });
            }
            filteredProjects.forEach(project => {
                if (!project.LeadDate) return;
                const d = new Date(project.LeadDate);
                if (d.getFullYear() === year && d.getMonth() + 1 === month) {
                    const day = d.getDate();
                    if (day >= 1 && day <= numDays) {
                        const qValue = parseFloat(project.QuotedValue) || 0;
                        const expValue = parseFloat(project.TotalExpenditure) || 0;
                        data[day - 1].totalQuotedValue += qValue;
                        data[day - 1].totalExpenditureValue += expValue;
                        globalMax = Math.max(globalMax, qValue, expValue);
                        globalMin = Math.min(globalMin, qValue, expValue);
                    }
                }
            });
        } else if (timeFilter === 'yearly') {
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            data = months.map(m => ({
                label: m,
                totalQuotedValue: 0,
                totalExpenditureValue: 0
            }));
            filteredProjects.forEach(project => {
                if (!project.LeadDate) return;
                const d = new Date(project.LeadDate);
                if (d.getFullYear() === selectedYear) {
                    const monthIndex = d.getMonth();
                    const qValue = parseFloat(project.QuotedValue) || 0;
                    const expValue = parseFloat(project.TotalExpenditure) || 0;
                    data[monthIndex].totalQuotedValue += qValue;
                    data[monthIndex].totalExpenditureValue += expValue;
                    globalMax = Math.max(globalMax, qValue, expValue);
                    globalMin = Math.min(globalMin, qValue, expValue);
                }
            });
        } else if (timeFilter === 'decadewise') {
            for (let y = selectedDecade; y < selectedDecade + 10; y++) {
                data.push({
                    label: `${y}`,
                    totalQuotedValue: 0,
                    totalExpenditureValue: 0
                });
            }
            filteredProjects.forEach(project => {
                if (!project.LeadDate) return;
                const d = new Date(project.LeadDate);
                const y = d.getFullYear();
                if (y >= selectedDecade && y < selectedDecade + 10) {
                    const qValue = parseFloat(project.QuotedValue) || 0;
                    const expValue = parseFloat(project.TotalExpenditure) || 0;
                    data[y - selectedDecade].totalQuotedValue += qValue;
                    data[y - selectedDecade].totalExpenditureValue += expValue;
                    globalMax = Math.max(globalMax, qValue, expValue);
                    globalMin = Math.min(globalMin, qValue, expValue);
                }
            });
        }

        return {
            data,
            globalMax: globalMax === -Infinity ? 0 : globalMax,
            globalMin: globalMin === Infinity ? 0 : globalMin
        };
    }, [filteredProjects, timeFilter, selectedMonth, selectedYear, selectedDecade]);

    // Lead Dates per month
    const projectsPerMonthData = useMemo(() => {
        if (timeFilter === 'monthly') {
            const [year, month] = selectedMonth.split('-').map(Number);
            const numDays = new Date(year, month, 0).getDate();
            const data = [];
            for (let day = 1; day <= numDays; day++) {
                data.push({
                    label: `${day}`,
                    Recurring: 0,
                    Completed: 0,
                    Pending: 0,
                    'In-Progress': 0,
                    Total: 0
                });
            }
            filteredProjects.forEach(project => {
                if (!project.LeadDate) return;
                const d = new Date(project.LeadDate);
                if (d.getFullYear() === year && d.getMonth() + 1 === month) {
                    const day = d.getDate();
                    if (day >= 1 && day <= numDays) {
                        const entry = data[day - 1];
                        const status = project.Status || 'Pending';
                        if (entry[status] !== undefined) {
                            entry[status]++;
                        } else {
                            entry['Pending']++;
                        }
                        entry.Total++;
                    }
                }
            });
            return data;
        } else if (timeFilter === 'yearly') {
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const data = months.map(m => ({
                label: m,
                Recurring: 0,
                Completed: 0,
                Pending: 0,
                'In-Progress': 0,
                Total: 0
            }));
            filteredProjects.forEach(project => {
                if (!project.LeadDate) return;
                const d = new Date(project.LeadDate);
                if (d.getFullYear() === selectedYear) {
                    const monthIndex = d.getMonth();
                    const entry = data[monthIndex];
                    const status = project.Status || 'Pending';
                    if (entry[status] !== undefined) {
                        entry[status]++;
                    } else {
                        entry['Pending']++;
                    }
                    entry.Total++;
                }
            });
            return data;
        } else { // decadewise
            const data = [];
            for (let y = selectedDecade; y < selectedDecade + 10; y++) {
                data.push({
                    label: `${y}`,
                    Recurring: 0,
                    Completed: 0,
                    Pending: 0,
                    'In-Progress': 0,
                    Total: 0
                });
            }
            filteredProjects.forEach(project => {
                if (!project.LeadDate) return;
                const d = new Date(project.LeadDate);
                const y = d.getFullYear();
                if (y >= selectedDecade && y < selectedDecade + 10) {
                    const entry = data[y - selectedDecade];
                    const status = project.Status || 'Pending';
                    if (entry[status] !== undefined) {
                        entry[status]++;
                    } else {
                        entry['Pending']++;
                    }
                    entry.Total++;
                }
            });
            return data;
        }
    }, [filteredProjects, timeFilter, selectedMonth, selectedYear, selectedDecade]);


    const handleTimeFilterChange = (e) => {
        const value = e.target.value;
        setTimeFilter(value);
        setCurrentPage(1); // Reset to first page when filter changes
    };

    const handleSourceChange = (selectedOption) => {
        setSelectedSource(selectedOption);
        setCurrentPage(1); // Reset to first page when filter changes
    };

    const handleStatusFilterChange = (selectedOption) => {
        setSelectedStatusFilter(selectedOption);
        setCurrentPage(1); // Reset to first page when filter changes
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN');
    };

    // Get sources for filter dropdown
    const sourceOptions = useMemo(() => {
        return [...new Set(allProjects.map(project => project.Source).filter(Boolean))]
            .map(source => ({ value: source, label: source }));
    }, [allProjects]);

    // Form handlers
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

    const handleQuotationChange = (selectedQuotations) => {
        setFormData(prev => {
            const quotations = selectedQuotations || [];
            // Calculate sum of all selected quotations
            const totalValue = quotations.reduce((sum, quote) => {
                return sum + (parseFloat(quote.grandTotal) || 0);
            }, 0);
            
            // Also add invoice totals if any invoices are selected
            const invoiceTotal = (prev.linkedInvoiceNumber || []).reduce((sum, inv) => {
                return sum + (parseFloat(inv.grandTotal) || 0);
            }, 0);
            
            return {
                ...prev,
                linkedQuotationNumber: quotations,
                QuotedValue: (totalValue + invoiceTotal).toString()
            };
        });
    };

    const handleInvoiceChange = (selectedInvoices) => {
        setFormData(prev => {
            const invoices = selectedInvoices || [];
            // Calculate sum of all selected invoices
            const totalValue = invoices.reduce((sum, inv) => {
                return sum + (parseFloat(inv.grandTotal) || 0);
            }, 0);
            
            // Also add quotation totals if any quotations are selected
            const quotationTotal = (prev.linkedQuotationNumber || []).reduce((sum, quote) => {
                return sum + (parseFloat(quote.grandTotal) || 0);
            }, 0);
            
            return {
                ...prev,
                linkedInvoiceNumber: invoices,
                QuotedValue: (totalValue + quotationTotal).toString()
            };
        });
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
            linkedQuotationNumber: [],
            linkedInvoiceNumber: []
        });
        setShowProb(false);
        setEditingId(null);
        setShowModal(false);
    };

    const handleEdit = (project) => {
        setEditingId(project._id || project.projectId);
        
        const formatDateForInput = (dateString) => {
            if (!dateString) return '';
            const date = new Date(dateString);
            return date.toISOString().split('T')[0];
        };

        const incharge = employees.find(emp => 
            emp.email === project.ProjectIncharge?.email || 
            `${emp.firstName} ${emp.lastName}` === project.ProjectIncharge?.name
        );

        const assignedGroup = project.AssignedGroup?.map(member => {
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
        }) || [];

        const source = sources.find(src => src.label === project.Source);

        // Handle both array and single value for backward compatibility
        const quotationNumbers = Array.isArray(project.linkedQuotationNumber) 
            ? project.linkedQuotationNumber 
            : (project.linkedQuotationNumber ? [project.linkedQuotationNumber] : []);
        const invoiceNumbers = Array.isArray(project.linkedInvoiceNumber) 
            ? project.linkedInvoiceNumber 
            : (project.linkedInvoiceNumber ? [project.linkedInvoiceNumber] : []);
        
        const linkedQuotations = quotationNumbers
            .map(qNum => quotations.find(q => q.value === qNum))
            .filter(Boolean);
        const linkedInvoices = invoiceNumbers
            .map(iNum => invoices.find(i => i.value === iNum))
            .filter(Boolean);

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
            linkedQuotationNumber: linkedQuotations,
            linkedInvoiceNumber: linkedInvoices
        });

        setShowProb(project.Status === 'Pending');
        setShowModal(true);
    };

    const handleStatusUpdate = async (projectId, newStatus, currentProbability = '') => {
        setUpdatingStatusId(projectId);
        try {
            const payload = {
                Status: newStatus
            };
            
            // Only include Probability if status is Pending
            if (newStatus === 'Pending' && currentProbability) {
                payload.Probability = currentProbability;
            }
            
            await axios.patch(`${apiBaseUrl}/api/project/${projectId}/status`, payload, {
                headers: { Authorization: `Bearer ${Token}` }
            });
            
            await fetchInitialData();
            enqueueSnackbar('Status updated successfully!', { variant: 'success' });
        } catch (error) {
            console.error('Status update error:', error);
            enqueueSnackbar(error.response?.data?.message || 'Failed to update status!', { variant: 'error' });
        } finally {
            setUpdatingStatusId(null);
        }
    };

    const handleDelete = async (projectId) => {
        if (!window.confirm('Are you sure you want to delete this project?')) return;
        
        setIsLoading(true);
        try {
            await axios.delete(`${apiBaseUrl}/api/project/${projectId}`, {
                headers: { Authorization: `Bearer ${Token}` }
            });
            
            await fetchInitialData();
            enqueueSnackbar('Project deleted successfully!', { variant: 'success' });
        } catch (error) {
            console.error('Deletion error:', error);
            enqueueSnackbar(error.response?.data?.message || 'Failed to delete project!', { variant: 'error' });
        } finally {
            setIsLoading(false);
        }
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

        if (formData.AssignedGroup.some(member => member.value === formData.ProjectIncharge?.value)) {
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
                linkedQuotationNumber: Array.isArray(formData.linkedQuotationNumber)
                    ? formData.linkedQuotationNumber.map(q => 
                        typeof q === 'string' ? q : (q?.value || q)
                      ).filter(Boolean)
                    : (formData.linkedQuotationNumber 
                        ? (typeof formData.linkedQuotationNumber === 'string' 
                            ? [formData.linkedQuotationNumber] 
                            : [(formData.linkedQuotationNumber.value || formData.linkedQuotationNumber)]) 
                        : []),
                linkedInvoiceNumber: Array.isArray(formData.linkedInvoiceNumber)
                    ? formData.linkedInvoiceNumber.map(i => 
                        typeof i === 'string' ? i : (i?.value || i)
                      ).filter(Boolean)
                    : (formData.linkedInvoiceNumber 
                        ? (typeof formData.linkedInvoiceNumber === 'string' 
                            ? [formData.linkedInvoiceNumber] 
                            : [(formData.linkedInvoiceNumber.value || formData.linkedInvoiceNumber)]) 
                        : []),
                AssignedGroup: formData.AssignedGroup.map(member => ({
                    phone: member.phone,
                    email: member.email,
                    firstName: member.firstName,
                    lastName: member.lastName
                }))
            };

            let response;
            if (editingId) {
                response = await axios.put(`${apiBaseUrl}/api/project/${editingId}`, payload, {
                    headers: { Authorization: `Bearer ${Token}` }
                });
            } else {
                response = await axios.post(`${apiBaseUrl}/api/project`, payload, {
                    headers: { Authorization: `Bearer ${Token}` }
                });
            }
            
            if (response.status >= 200 && response.status < 300) {
                enqueueSnackbar(`Project ${editingId ? 'Updated' : 'Added'} Successfully!`, { variant: 'success' });
                resetForm();
                await fetchInitialData();
            }
        } catch (error) {
            console.error('Submission error:', error);
            enqueueSnackbar(error.response?.data?.message || 'Connection Error!', { variant: 'error' });
        } finally {
            setIsLoading(false);
        }
    };

    const filteredEmployees = formData.ProjectIncharge 
        ? employees.filter(emp => emp.value !== formData.ProjectIncharge.value)
        : employees;

    return (
        <L1Layout activePage="L1_PT_Dashboard">
            <div className="w-[77%] ml-[20%] relative top-8">
            <div className='p-6 bg-gradient-to-r from-blue-600 to-blue-800 text-white rounded-lg shadow-md mb-6'>
                <h1 className='text-3xl font-bold'>Project Tracking & Monitoring Dashboard</h1>
                <p className='mt-2 opacity-90'>Drive Project Success with Real-Time Tracking & Insights.</p>
            </div>
                
                {/* Filters */}
                <div className="flex w-full bg-white gap-4 p-6 rounded-lg shadow-md">
                    <div className="w-full">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Date Type:</label>
                        <select className="block w-full px-3 py-2 border border-gray-300 rounded-md outline-none shadow-md focus:ring-blue-500 focus:border-blue-500 bg-white" value={timeFilter} onChange={handleTimeFilterChange}>
                            {timeFilters.map(option => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </select>
                        
                        {timeFilter === 'monthly' && (
                            <div className="mt-2">
                                <label className="block text-xs font-medium text-gray-500 mb-1">Select Month</label>
                                <input
                                    type="month"
                                    className="block w-full px-3 py-2 border border-gray-300 rounded-md outline-none shadow-md focus:ring-blue-500 focus:border-blue-500 text-sm"
                                    value={selectedMonth}
                                    onChange={e => setSelectedMonth(e.target.value)}
                                />
                            </div>
                        )}
                        {timeFilter === 'yearly' && (
                            <div className="mt-2">
                                <label className="block text-xs font-medium text-gray-500 mb-1">Select Year</label>
                                <select
                                    className="block w-full px-3 py-2 border border-gray-300 rounded-md outline-none shadow-md focus:ring-blue-500 focus:border-blue-500 text-sm bg-white"
                                    value={selectedYear}
                                    onChange={e => setSelectedYear(Number(e.target.value))}
                                >
                                    {yearOptions.map(opt => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            </div>
                        )}
                        {timeFilter === 'decadewise' && (
                            <div className="mt-2">
                                <label className="block text-xs font-medium text-gray-500 mb-1">Select Decade</label>
                                <select
                                    className="block w-full px-3 py-2 border border-gray-300 rounded-md outline-none shadow-md focus:ring-blue-500 focus:border-blue-500 text-sm bg-white"
                                    value={selectedDecade}
                                    onChange={e => setSelectedDecade(Number(e.target.value))}
                                >
                                    {decadeOptions.map(opt => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>
                    
                    <div className="w-full">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Client:</label>
                        <Select options={availableSources} value={selectedSource} onChange={handleSourceChange} isClearable isSearchable placeholder="Select source..." className="react-select-container shadow-md" classNamePrefix="react-select" />
                    </div>

                    <div className="w-full">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Status:</label>
                        <Select options={statusOptions} value={selectedStatusFilter} onChange={handleStatusFilterChange} isClearable placeholder="Select status..."className="react-select-container shadow-md" classNamePrefix="react-select" />
                    </div>
                </div>

                <br /><br />
                {/* Projects Table */}
                <div className="bg-white shadow rounded-lg overflow-hidden p-4">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 space-y-4 md:space-y-0">
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-semibold">Project List</h1>
                            <button
                                onClick={() => navigate('/L1_PT_Projects')}
                                className="flex items-center justify-center w-10 h-10 bg-blue-600 hover:bg-blue-800 text-white rounded-full shadow-md transition-colors duration-200"
                                title="Add New Project"
                            >
                                <MdAdd size={24} />
                            </button>
                        </div>

                        <div className="flex flex-col space-y-2 md:space-y-0 md:flex-row md:items-center md:space-x-4 w-full md:w-auto">
                            <div className="relative">
                            <input type="text" placeholder="Search projects..." className="border border-gray-300 rounded-md shadow-md pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full md:w-64" value={searchKeyword} onChange={(e) => setSearchKeyword(e.target.value)} />
                            <MdSearch className="absolute left-3 top-3 text-gray-400" size={18} />
                            </div>

                            {/* Filter by Client */}
                            <div className="w-full md:w-48">
                            <Select className="shadow-md" placeholder="Filter by Client" options={sourceOptions} value={selectedSourceFilter} onChange={setSelectedSourceFilter} isClearable />
                            </div>

                            {totalFilteredProjects > projectsPerPage && (
                            <div className="flex items-center space-x-2">
                                <button onClick={() => paginate(currentPage - 1)} disabled={currentPage === 1} className={`px-3 py-1 rounded ${currentPage === 1 ? 'bg-blue-300 text-gray-100 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-800 text-white'}`} > <IoCaretBack size={20} /> </button>
                                <span className="text-sm bg-gray-200 rounded-sm shadow-md px-3 py-1 font-medium">{currentPage} / {totalPages}</span>
                                <button onClick={() => paginate(currentPage + 1)} disabled={currentPage === totalPages} className={`px-3 py-1 rounded ${currentPage === totalPages ? 'bg-blue-300 text-gray-100 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-800 text-white'}`} > <IoCaretForwardOutline size={20} /> </button>
                            </div>
                            )}
                        </div>
                    </div>

                    <hr /><hr /><br />
                    <div className="overflow-x-auto max-h-[800px]">
                        <table className='min-w-full bg-white border border-gray-200'>
                            <thead className='bg-gray-50 sticky top-0'>
                                <tr>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Project Name</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Incharge</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Value</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Client</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Status</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Init Date</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Creation Date</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Follow-up Date</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Service Type</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Team Assigned</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Edit</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Delete</th>
                                </tr>
                            </thead>
                            <tbody className='divide-y divide-gray-200'>
                                {currentProjects.map((project) => (
                                    <tr key={project._id || project.projectId} className='odd:bg-gray-200 hover:bg-blue-200'>
                                        <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm font-medium text-gray-900'><h1 className='font-semibold'>{project.ProjectName || '-'}</h1><h1 className='text-xs text-gray-500 mt-1' title={project.ProjectDescription}>{project.ProjectDescription ? `${project.ProjectDescription.substring(0, 30)}${project.ProjectDescription.length > 30 ? '...' : ''}` : '-'}</h1></td>
                                        <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'><h1>{project.ProjectIncharge?.name}</h1><h1 className='text-xs text-gray-500'>{project.ProjectIncharge?.phone || '-'}</h1></td>
                                        <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'>
                                            <h1>{project.QuotedValue ? `₹${formatNumberWithCommas(project.QuotedValue)}` : '-'}</h1>
                                            {(() => {
                                                const quotationNumbers = Array.isArray(project.linkedQuotationNumber) 
                                                    ? project.linkedQuotationNumber 
                                                    : (project.linkedQuotationNumber ? [project.linkedQuotationNumber] : []);
                                                const invoiceNumbers = Array.isArray(project.linkedInvoiceNumber) 
                                                    ? project.linkedInvoiceNumber 
                                                    : (project.linkedInvoiceNumber ? [project.linkedInvoiceNumber] : []);
                                                
                                                return (
                                                    <>
                                                        {quotationNumbers.length > 0 && quotationNumbers.map((quoteNum, idx) => (
                                                            <h1 
                                                                key={`quote-${idx}`}
                                                                className='text-xs text-blue-600 hover:text-blue-800 hover:underline cursor-pointer mt-1'
                                                                onClick={() => navigate(`/L1_BM_Quotations?search=${quoteNum}`)}
                                                                title="Click to view quotation"
                                                            >
                                                                Quote: {quoteNum}
                                                            </h1>
                                                        ))}
                                                        {invoiceNumbers.length > 0 && invoiceNumbers.map((invNum, idx) => (
                                                            <h1 
                                                                key={`invoice-${idx}`}
                                                                className='text-xs text-green-600 hover:text-green-800 hover:underline cursor-pointer mt-1'
                                                                onClick={() => navigate(`/L1_BM_Invoices?search=${invNum}`)}
                                                                title="Click to view invoice"
                                                            >
                                                                Invoice: {invNum}
                                                            </h1>
                                                        ))}
                                                    </>
                                                );
                                            })()}
                                        </td>
                                        <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'>
                                            <h1>{project.Source || '-'}</h1>
                                            <h1 className='text-xs text-gray-500'>
                                                {project.ClientContactName || '-'}
                                                {project.ClientEmail && (
                                                    <span className='ml-2 text-gray-600'>- {project.ClientEmail}</span>
                                                )}
                                            </h1>
                                        </td>
                                        <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm'>
                                            {updatingStatusId === (project._id || project.projectId) ? (
                                                <div className="flex items-center justify-center">
                                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                                                </div>
                                            ) : (
                                                <select
                                                    value={project.Status || ''}
                                                    onChange={(e) => handleStatusUpdate(project._id || project.projectId, e.target.value, project.Probability)}
                                                    className={`px-2 py-1 text-xs font-semibold rounded-full border-0 outline-none cursor-pointer ${
                                                        project.Status === 'Completed' 
                                                            ? 'bg-green-100 text-green-800 hover:bg-green-200' 
                                                            : project.Status === 'In-Progress' 
                                                            ? 'bg-blue-100 text-blue-800 hover:bg-blue-200' 
                                                            : project.Status === 'Pending' 
                                                            ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200' 
                                                            : 'bg-purple-100 text-purple-800 hover:bg-purple-200'
                                                    }`}
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <option value="Pending">Pending</option>
                                                    <option value="In-Progress">In-Progress</option>
                                                    <option value="Completed">Completed</option>
                                                    <option value="Recurring">Recurring</option>
                                                </select>
                                            )}
                                            {project.Probability && project.Status === 'Pending' && (
                                                <span className='ml-1 text-xs text-gray-600'>({project.Probability})</span>
                                            )}
                                        </td>
                                        <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'>{formatDate(project.LeadDate)}</td>
                                        <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-500'>{project.CreatedAt ? new Date(project.CreatedAt).toLocaleDateString('en-GB') : '-'}</td>
                                        <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'>{formatDate(project.FollowupDate)}</td>
                                        <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'>{project.TypeService || '-'}</td>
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
                </div>

                <br /><br />
                {/* First Row Summary Boxes */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

                    {/* Total Projects Count */}
                    <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-indigo-500">
                        <h3 className="text-sm font-medium text-gray-500">Total Projects</h3>
                        <div className="mt-2 flex justify-between items-center">
                            <div>
                                <p className="text-2xl font-semibold text-gray-900">{filteredProjects.length}</p>
                                <p className="text-sm text-gray-500">All Projects</p>
                            </div>
                            <div className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded-full text-xs font-medium">
                                100%
                            </div>
                        </div>
                    </div>


                    {/* Total Quoted Value */}
                    <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-blue-500">
                        <h3 className="text-sm font-medium text-gray-500">Total Quoted Value</h3>
                        <div className="mt-2 flex justify-between items-center">
                            <div>
                                <p className="text-2xl font-semibold text-gray-900">₹{filteredProjects.reduce((sum, project) => sum + (parseFloat(project.QuotedValue) || 0), 0).toLocaleString('en-IN')}</p>
                                <p className="text-sm text-gray-500">{filteredProjects.filter(p => p.QuotedValue).length} Projects</p>
                            </div>
                            <div className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
                                {filteredProjects.length > 0 ? `${Math.round((filteredProjects.filter(p => p.QuotedValue).length / filteredProjects.length) * 100)}%` : '0%'}
                            </div>
                        </div>
                    </div>

                    {/* Total Expenditure */}
                    <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-red-500">
                        <h3 className="text-sm font-medium text-gray-500">Total Expenditure</h3>
                        <div className="mt-2 flex justify-between items-center">
                            <div>
                                <p className="text-2xl font-semibold text-gray-900">₹{filteredProjects.reduce((sum, project) => sum + (parseFloat(project.TotalExpenditure) || 0), 0).toLocaleString('en-IN')}</p>
                                <p className="text-sm text-gray-500">{filteredProjects.filter(p => p.TotalExpenditure).length} Projects</p>
                            </div>
                            <div className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-medium">
                                {filteredProjects.length > 0 ? `${Math.round((filteredProjects.filter(p => p.TotalExpenditure).length / filteredProjects.length) * 100)}%` : '0%'}
                            </div>
                        </div>
                    </div>

                    {/* Final Payout */}
                    <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-emerald-500">
                        <h3 className="text-sm font-medium text-gray-500">Final Payout</h3>
                        <div className="mt-2 flex justify-between items-center">
                            <div>
                                <p className="text-2xl font-semibold text-gray-900">₹{(filteredProjects.reduce((sum, project) => sum + (parseFloat(project.QuotedValue) || 0), 0) - filteredProjects.reduce((sum, project) => sum + (parseFloat(project.TotalExpenditure) || 0), 0)).toLocaleString('en-IN')}</p>
                                <p className="text-sm text-gray-500">Net Profit/Loss</p>
                            </div>
                            <div className="bg-emerald-100 text-emerald-800 px-2 py-1 rounded-full text-xs font-medium">
                                {filteredProjects.reduce((sum, project) => sum + (parseFloat(project.QuotedValue) || 0), 0) > filteredProjects.reduce((sum, project) => sum + (parseFloat(project.TotalExpenditure) || 0), 0) ? 'Profit' : 'Loss'}
                            </div>
                        </div>
                    </div>
                </div>

                <br /><br />
                {/* Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="bg-white rounded-lg shadow p-2">
                        <h2 className="text-lg text-left text-gray-950 p-1 font-semibold">Type of Service Distribution</h2><hr className='mb-4'/>
                        {typeServiceData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie data={typeServiceData} cx="50%" cy="50%" labelLine={false} outerRadius={120} fill="#8884d8" dataKey="value" label={({ percent }) => `${(percent * 100).toFixed(0)}%`}>
                                        {typeServiceData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <p className="text-center py-10">No data available for the selected filters</p>
                        )}
                    </div>
                    
                    <div className="bg-white rounded-lg shadow p-2">
                        <h2 className="text-lg text-left text-gray-950 p-1 font-semibold">Status Distribution</h2><hr className='mb-4'/>
                        {statusData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie data={statusData} cx="50%" cy="50%" labelLine={false} outerRadius={120} fill="#8884d8" dataKey="value" label={({ percent }) => `${(percent * 100).toFixed(0)}%`}>
                                        {statusData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS1[index % COLORS1.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <p className="text-center py-10">No data available for the selected filters</p>
                        )}
                    </div>

                    <div className="bg-white rounded-lg shadow p-2">
                        <h2 className="text-lg text-left text-gray-950 p-1 font-semibold">Project Incharge Distribution</h2><hr className='mb-4'/>
                        {inchargeData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie data={inchargeData} cx="50%" cy="50%" labelLine={false} outerRadius={120} fill="#8884d8" dataKey="value" label={({ percent }) => `${(percent * 100).toFixed(0)}%`}>
                                        {inchargeData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS2[index % COLORS2.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <p className="text-center py-10">No data available for the selected filters</p>
                        )}
                    </div>
                </div>

                <br /><br />
                {/* Second Row Summary Boxes */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

                    {/* Completed Projects */}
                    <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-green-500">
                        <h3 className="text-sm font-medium text-gray-500">Completed Projects</h3>
                        <div className="mt-2 flex justify-between items-center">
                            <div>
                                <p className="text-2xl font-semibold text-gray-900">
                                    ₹{filteredProjects.filter(p => p.Status === 'Completed').reduce((sum, project) => sum + (parseFloat(project.QuotedValue) || 0), 0).toLocaleString('en-IN')}
                                </p>
                                <p className="text-sm text-gray-500">{filteredProjects.filter(p => p.Status === 'Completed' && p.QuotedValue).length} Projects</p>
                            </div>
                            <div className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
                                {filteredProjects.length > 0 ? `${Math.round((filteredProjects.filter(p => p.Status === 'Completed' && p.QuotedValue).length / filteredProjects.length) * 100)}%` : '0%'}
                            </div>
                        </div>
                    </div>

                    {/* Pending Projects */}
                    <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-orange-500">
                        <h3 className="text-sm font-medium text-gray-500">Pending Projects</h3>
                        <div className="mt-2 flex justify-between items-center">
                            <div>
                                <p className="text-2xl font-semibold text-gray-900">
                                    ₹{filteredProjects.filter(p => p.Status === 'Pending').reduce((sum, project) => sum + (parseFloat(project.QuotedValue) || 0), 0).toLocaleString('en-IN')}
                                </p>
                                <p className="text-sm text-gray-500">{filteredProjects.filter(p => p.Status === 'Pending' && p.QuotedValue).length} Projects</p>
                            </div>
                            <div className="bg-orange-100 text-orange-800 px-2 py-1 rounded-full text-xs font-medium">
                                {filteredProjects.length > 0 ? `${Math.round((filteredProjects.filter(p => p.Status === 'Pending' && p.QuotedValue).length / filteredProjects.length) * 100)}%` : '0%'}
                            </div>
                        </div>
                    </div>

                    {/* In-Progress Projects */}
                    <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-pink-500">
                        <h3 className="text-sm font-medium text-gray-500">In-Progress Projects</h3>
                        <div className="mt-2 flex justify-between items-center">
                            <div>
                                <p className="text-2xl font-semibold text-gray-900">
                                    ₹{filteredProjects.filter(p => p.Status === 'In-Progress').reduce((sum, project) => sum + (parseFloat(project.QuotedValue) || 0), 0).toLocaleString('en-IN')}
                                </p>
                                <p className="text-sm text-gray-500">{filteredProjects.filter(p => p.Status === 'In-Progress' && p.QuotedValue).length} Projects</p>
                            </div>
                            <div className="bg-pink-100 text-pink-800 px-2 py-1 rounded-full text-xs font-medium">
                                {filteredProjects.length > 0 ? `${Math.round((filteredProjects.filter(p => p.Status === 'In-Progress' && p.QuotedValue).length / filteredProjects.length) * 100)}%` : '0%'}
                            </div>
                        </div>
                    </div>

                    {/* Recurring Projects */}
                    <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-purple-500">
                        <h3 className="text-sm font-medium text-gray-500">Recurring Projects</h3>
                        <div className="mt-2 flex justify-between items-center">
                            <div>
                                <p className="text-2xl font-semibold text-gray-900">
                                    ₹{filteredProjects.filter(p => p.Status === 'Recurring').reduce((sum, project) => sum + (parseFloat(project.QuotedValue) || 0), 0).toLocaleString('en-IN')}
                                </p>
                                <p className="text-sm text-gray-500">{filteredProjects.filter(p => p.Status === 'Recurring' && p.QuotedValue).length} Projects</p>
                            </div>
                            <div className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs font-medium">
                                {filteredProjects.length > 0 ? `${Math.round((filteredProjects.filter(p => p.Status === 'Recurring' && p.QuotedValue).length / filteredProjects.length) * 100)}%` : '0%'}
                            </div>
                        </div>
                    </div>
                </div>

                <br /><br />
                {/* Quoted Value and Total Expenditure Chart */}
                <div className="bg-white rounded-lg shadow p-2">
                    <h2 className="text-lg text-left text-gray-950 p-1 font-semibold">Quoted Amount & Total Expenditure</h2><hr className='mb-4'/>
                    {quotedValueData.data && quotedValueData.data.length > 0 ? (
                        <div>
                            <ResponsiveContainer width="100%" height={320}>
                                <BarChart data={quotedValueData.data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="label" />
                                    <YAxis />
                                    <Tooltip formatter={(value) => `₹${value.toLocaleString('en-IN')}`} />
                                    <Legend layout="horizontal" verticalAlign="bottom" align="center" wrapperStyle={{ paddingBottom: 10 }}/>
                                    <Bar dataKey="totalQuotedValue" name="Total Quoted Value" fill="#8884d8"/>
                                    <Bar dataKey="totalExpenditureValue" name="Total Expenditure" fill="#ff6b6b"/>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <p className="text-center py-10">No quoted value data available for the selected filters</p>
                    )}
                </div>

                <br /><br />
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {/* Pie Chart - 1/3 */}
                    <div className="bg-white rounded-lg shadow p-2 col-span-1">
                        <h2 className="text-lg text-left text-gray-950 p-1 font-semibold">Client Distribution</h2><hr className='mb-4'/>
                        {sourceData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie    data={sourceData}  cx="50%"     cy="50%"    labelLine={false}  outerRadius={120}    fill="#8884d8"     dataKey="value"     label={({ percent }) => `${(percent * 100).toFixed(0)}%`}   >
                                        {sourceData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <p className="text-center py-10">No data available for the selected filters</p>
                        )}
                    </div>

                    {/* Bar Chart - 2/3 */}
                    <div className="bg-white rounded-lg shadow p-2 col-span-2">
                        <h2 className="text-lg text-left text-gray-950 p-1 font-semibold">Project Frequency</h2><hr className='mb-4'/>
                        {projectsPerMonthData && projectsPerMonthData.length > 0 ? (
                            <div>
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={projectsPerMonthData} margin={{ top: 20, right: 30, left: 20, bottom: 10 }} >
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="label" />
                                        <YAxis />
                                        <Tooltip formatter={(value) => `${value} projects`} />
                                        <Legend layout="horizontal" verticalAlign="bottom" align="center" wrapperStyle={{ paddingBottom: 10 }}/>
                                        <Bar dataKey="Total" name="Total Projects" fill="#0088FE" />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <p className="text-center py-10">No project data available for the selected filters</p>
                        )}
                    </div>
                </div>

                <br /><br />
                <div className="grid grid-cols-3 gap-4">
                    {/* Bar Chart - 2/3 */}
                    <div className="bg-white rounded-lg shadow p-2 col-span-2">
                        <h2 className="text-lg text-left text-gray-950 p-1 font-semibold">Project Status Distribution</h2><hr className='mb-4'/>
                        {projectsPerMonthData && projectsPerMonthData.length > 0 ? (
                            <div>
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={projectsPerMonthData} margin={{ top: 20, right: 30, left: 20, bottom: 50 }} >
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="label" />
                                        <YAxis />
                                        <Tooltip formatter={(value) => `${value} projects`} />
                                        <Legend layout="horizontal" verticalAlign="bottom" align="center" wrapperStyle={{ paddingBottom: 10 }}/>
                                        <Bar dataKey="Completed" name="Completed" stackId="statusStack" fill="green" />
                                        <Bar dataKey="In-Progress" name="In-Progress" stackId="statusStack" fill="yellowgreen" />
                                        <Bar dataKey="Pending" name="Pending" stackId="statusStack" fill="orange" />
                                        <Bar dataKey="Recurring" name="Recurring" stackId="statusStack" fill="purple" />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <p className="text-center py-10">No project data available for the selected filters</p>
                        )}
                    </div>

                    {/* Pie Chart - 1/3 */}
                    <div className="bg-white rounded-lg shadow p-2 col-span-1">
                        <h2 className="text-lg text-left text-gray-950 p-1 font-semibold">Probability of Pending Projects</h2><hr className='mb-4'/>
                        {probabilityData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie data={probabilityData} cx="50%" cy="50%" labelLine={false} outerRadius={120} fill="#8884d8" dataKey="value" label={({ percent }) => `${(percent * 100).toFixed(0)}%`}>
                                        {probabilityData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <p className="text-center py-10">No probability data available</p>
                        )}
                    </div>
                </div>
            </div>
            <br /><br /><br /><br />
            
            {/* Modal for Edit/Add Project */}
            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center">
                            <h2 className="text-2xl font-semibold">{editingId ? 'Edit Project Details' : 'Add Project Details'}</h2>
                            <button onClick={resetForm} className="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
                        </div>
                        
                        <div className="p-6">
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
                                        <label className='block mb-1'>Project Client:</label>
                                        <Select className='border border-gray-400 rounded-md shadow-md' options={sources} value={formData.Source} onChange={(value) => handleSelectChange('Source', value)} placeholder="Select Client" isSearchable isLoading={isLoading} classNamePrefix="select" />
                                    </div>
                                </div>

                                <div className='flex justify-start w-full mb-4'>
                                    <div className='mx-4 w-1/3'>
                                        <label className='block mb-1'>Client Contact Person Name:</label>
                                        <input className='border w-full border-gray-400 rounded-md p-2 shadow-md outline-none' type="text" name="ClientContactName" placeholder='Enter Name' value={formData.ClientContactName} onChange={handleChange} required />
                                    </div>
                                    <div className='mx-4 w-1/3'>
                                        <label className='block mb-1'>Client Mobile Number:</label>
                                        <input className='border w-full border-gray-400 rounded-md p-2 shadow-md outline-none' type="tel" name="ClientPhone" placeholder='Enter Mobile Number' minLength={10} maxLength={10} value={formData.ClientPhone} onChange={handleChange} required />
                                    </div>
                                    <div className='mx-4 w-1/3'>
                                        <label className='block mb-1'>Client Email ID:</label>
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
                                        <label className='block mb-1'>Link Quotations:</label>
                                        <Select 
                                            className='border border-gray-400 rounded-md shadow-md' 
                                            options={quotations} 
                                            value={formData.linkedQuotationNumber} 
                                            onChange={handleQuotationChange} 
                                            placeholder="Select Quotations (Multiple)" 
                                            isSearchable 
                                            isClearable
                                            isMulti
                                            isLoading={isLoading} 
                                            classNamePrefix="select" 
                                        />
                                    </div>
                                    <div className='mx-3 w-full'>
                                        <label className='block mb-1'>Link Invoices:</label>
                                        <Select 
                                            className='border border-gray-400 rounded-md shadow-md' 
                                            options={invoices} 
                                            value={formData.linkedInvoiceNumber} 
                                            onChange={handleInvoiceChange} 
                                            placeholder="Select Invoices (Multiple)" 
                                            isSearchable 
                                            isClearable
                                            isMulti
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

                                <div className='flex justify-start w-full mb-4'>
                                    <div className='mx-3 w-full'>
                                        <label className='block mb-1'>Project Description:</label>
                                        <textarea className='border w-full border-gray-400 rounded-md p-2 shadow-md outline-none min-h-[100px]' name="ProjectDescription" placeholder='Enter detailed project description...' value={formData.ProjectDescription} onChange={handleChange}/>
                                    </div>
                                </div>

                                <div className='flex mt-8 justify-center'>
                                    <button type="submit" className='mx-2 py-2 px-5 bg-blue-600 hover:bg-blue-800 shadow-md text-white rounded-sm disabled:opacity-50' disabled={isLoading}>{isLoading ? editingId ? 'Updating...' : 'Submitting...' : editingId ? 'Update' : 'Submit'}</button>
                                    <button type="button" onClick={resetForm} className='mx-2 py-2 px-5 bg-pink-600 hover:bg-pink-800 shadow-md text-white rounded-sm'>Cancel</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </L1Layout>
    );
};

export default L1PTDashboard;