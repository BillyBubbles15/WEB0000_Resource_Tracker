import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSnackbar } from 'notistack';
import axios from 'axios';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import Select from 'react-select';

import { IoCaretForwardOutline, IoCaretBack } from "react-icons/io5";
import { MdSearch } from "react-icons/md";

import L1Layout from '../../Navbar/L1/L1Layout';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];
const COLORS1 = ['#FF8042', '#8884D8', '#82CA9D', '#0088FE', '#00C49F', '#FFBB28'];
const COLORS2 = ['#FF5133', '#89AF57', '#3397FF', '#F3FF33', '#FF33F3', '#33FFF3'];

const timeFilters = [
    { value: '1m', label: 'Last 1 Month' },
    { value: '3m', label: 'Last 3 Months' },
    { value: '6m', label: 'Last 6 Months' },
    { value: '1y', label: 'Last 1 Year' },
    { value: 'custom', label: 'Custom Date Range' }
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
    const apiBaseUrl = process.env.REACT_APP_BASE_URL;
    const Token = localStorage.getItem('token');
    
    const [allProjects, setAllProjects] = useState([]);
    const [selectedSource, setSelectedSource] = useState(null);
    const [timeFilter, setTimeFilter] = useState('1y');
    const [availableSources, setAvailableSources] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [projectsPerPage] = useState(20);
    const [searchKeyword, setSearchKeyword] = useState('');
    const [selectedTimeRange, setSelectedTimeRange] = useState(null);
    const [selectedSourceFilter, setSelectedSourceFilter] = useState(null);
    const [selectedStatusFilter, setSelectedStatusFilter] = useState(null);
    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);
    const [showDatePicker, setShowDatePicker] = useState(false);

    const fetchInitialData = useCallback(async () => {
        try {
            const projectsRes = await axios.get(`${apiBaseUrl}/api/project`, {
                headers: { Authorization: `Bearer ${Token}` }
            });
            setAllProjects(projectsRes.data);
            
            // Extract unique sources from projects and format for react-select
            const sources = [...new Set(projectsRes.data.map(project => project.Source).filter(Boolean))];
            
            setAvailableSources(sources.map(source => ({
                value: source,
                label: source
            })));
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
        const now = new Date();
        const createdDate = new Date(LeadDate);
        return (now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24 * 30);
    };

    const filteredProjects = useMemo(() => {
        const filtered = allProjects.filter(project => {
            // Apply source filter
            const sourceMatch = !selectedSource || project.Source === selectedSource.value;
            
            // Apply time filter
            let timeMatch = true;
            if (timeFilter !== 'all') {
                const ageInMonths = getAgeInMonths(project.LeadDate);
                const projectDate = new Date(project.LeadDate);
                
                if (timeFilter === 'custom' && startDate && endDate) {
                    timeMatch = projectDate >= startDate && projectDate <= endDate;
                } else {
                    switch(timeFilter) {
                        case '1m': timeMatch = ageInMonths <= 1; break;
                        case '3m': timeMatch = ageInMonths <= 3; break;
                        case '6m': timeMatch = ageInMonths <= 6; break;
                        case '1y': timeMatch = ageInMonths <= 12; break;
                        case '1-3m': timeMatch = ageInMonths > 1 && ageInMonths <= 3; break;
                        case '3-6m': timeMatch = ageInMonths > 3 && ageInMonths <= 6; break;
                        case '6m-1y': timeMatch = ageInMonths > 6 && ageInMonths <= 12; break;
                        case '1y+': timeMatch = ageInMonths > 12; break;
                        default: timeMatch = true;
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
        return [...filtered].sort((a, b) => {
            const dateA = new Date(a.LeadDate || 0);
            const dateB = new Date(b.LeadDate || 0);
            return dateB - dateA;
        });
    }, [allProjects, selectedSource, timeFilter, selectedStatusFilter, startDate, endDate]);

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

    // Memoized line chart data for QuotedValue and TotalExpenditure over time
    const quotedValueData = useMemo(() => {
        // Group by month and sum quoted values and total expenditure
        const monthlyData = {};
        let globalMax = -Infinity;
        let globalMin = Infinity;
        
        filteredProjects.forEach(project => {
            if (!project.LeadDate) return;
            
            const quotedValue = parseFloat(project.QuotedValue) || 0;
            const totalExpenditure = parseFloat(project.TotalExpenditure) || 0;
            const date = new Date(project.LeadDate);
            const monthYear = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
            
            if (!monthlyData[monthYear]) {
                monthlyData[monthYear] = {
                    month: monthYear,
                    quotedValue: 0,
                    totalExpenditure: 0,
                    count: 0,
                    maxQuoted: -Infinity,
                    minQuoted: Infinity,
                    maxExpenditure: -Infinity,
                    minExpenditure: Infinity
                };
            }
            
            monthlyData[monthYear].quotedValue += quotedValue;
            monthlyData[monthYear].totalExpenditure += totalExpenditure;
            monthlyData[monthYear].count += 1;
            monthlyData[monthYear].maxQuoted = Math.max(monthlyData[monthYear].maxQuoted, quotedValue);
            monthlyData[monthYear].minQuoted = Math.min(monthlyData[monthYear].minQuoted, quotedValue);
            monthlyData[monthYear].maxExpenditure = Math.max(monthlyData[monthYear].maxExpenditure, totalExpenditure);
            monthlyData[monthYear].minExpenditure = Math.min(monthlyData[monthYear].minExpenditure, totalExpenditure);
            
            // Update global max/min
            globalMax = Math.max(globalMax, quotedValue, totalExpenditure);
            globalMin = Math.min(globalMin, quotedValue, totalExpenditure);
        });
        
        // Convert to array and calculate average
        const result = Object.values(monthlyData)
            .map(item => ({
                month: item.month,
                totalQuotedValue: item.quotedValue,
                totalExpenditureValue: item.totalExpenditure,
                averageQuotedValue: item.quotedValue / item.count,
                averageExpenditureValue: item.totalExpenditure / item.count,
                maxQuotedValue: item.maxQuoted,
                minQuotedValue: item.minQuoted,
                maxExpenditureValue: item.maxExpenditure,
                minExpenditureValue: item.minExpenditure
            }))
            .sort((a, b) => a.month.localeCompare(b.month));
        
        return {
            data: result,
            globalMax,
            globalMin
        };
    }, [filteredProjects]);

    // Lead Dates per month
    const projectsPerMonthData = useMemo(() => {
        const monthlyData = {};
        
        filteredProjects.forEach(project => {
            if (!project.LeadDate) return;
            
            const date = new Date(project.LeadDate);
            const monthYear = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
            
            if (!monthlyData[monthYear]) {
                monthlyData[monthYear] = {
                    month: monthYear,
                    Recurring: 0,
                    Completed: 0,
                    Pending: 0,
                    'In-Progress': 0,
                    Total: 0
                };
            }
            
            // Increment the appropriate status count
            const status = project.Status || 'Pending';
            if (monthlyData[monthYear][status] !== undefined) {
                monthlyData[monthYear][status]++;
            } else {
                monthlyData[monthYear]['Pending']++; // Default to Pending if status is unknown
            }
            
            monthlyData[monthYear].Total++;
        });
        
        // Convert to array and sort by date
        return Object.values(monthlyData)
            .sort((a, b) => a.month.localeCompare(b.month));
    }, [filteredProjects]);


    const handleTimeFilterChange = (e) => {
        const value = e.target.value;
        setTimeFilter(value);
        setShowDatePicker(value === 'custom');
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
    const sources = useMemo(() => {
        return [...new Set(allProjects.map(project => project.Source).filter(Boolean))]
            .map(source => ({ value: source, label: source }));
    }, [allProjects]);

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
                        <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Initialization Date:</label>
                        <select className="block w-full px-3 py-2 border border-gray-300 rounded-md outline-none shadow-md focus:ring-blue-500 focus:border-blue-500" value={timeFilter} onChange={handleTimeFilterChange}>
                            {timeFilters.map(option => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </select>
                        
                        {showDatePicker && (
                            <div className="mt-2 grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1">From Date</label>
                                    <input type="date" value={startDate ? startDate.toISOString().split('T')[0] : ''} onChange={(e) => setStartDate(e.target.value ? new Date(e.target.value) : null)} className="block shadow-md w-full px-2 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1">To Date</label>
                                    <input type="date" value={endDate ? endDate.toISOString().split('T')[0] : ''} onChange={(e) => setEndDate(e.target.value ? new Date(e.target.value) : null)} min={startDate ? startDate.toISOString().split('T')[0] : ''}className="block w-full px-2 py-1 border border-gray-300 rounded-md shadow-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm" />
                                </div>
                            </div>
                        )}
                    </div>
                    
                    <div className="w-full">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Vendor:</label>
                        <Select options={availableSources} value={selectedSource} onChange={handleSourceChange} isClearable isSearchable placeholder="Select source..." className="react-select-container shadow-md" classNamePrefix="react-select" />
                    </div>

                    <div className="w-full">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Status:</label>
                        <Select options={statusOptions} value={selectedStatusFilter} onChange={handleStatusFilterChange} isClearable placeholder="Select status..."className="react-select-container shadow-md" classNamePrefix="react-select" />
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
                    <h2 className="text-lg text-left text-gray-950 p-1 font-semibold">Quoted Amount & Total Expenditure Distribution</h2><hr className='mb-4'/>
                    {quotedValueData.data.length > 0 ? (
                        <div>
                            <ResponsiveContainer width="100%" height={320}>
                                <LineChart data={quotedValueData.data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="month" label={{ value: 'Month', position: 'insideBottomLeft', offset: -20 }} />
                                    <YAxis label={{ value: 'Value', angle: -90, position: 'insideBottomLeft', offset: -10 }} domain={['auto', 'auto']} />
                                    <Tooltip formatter={(value, name) => {const formattedValue = `${name}: ₹${value.toLocaleString()}`;return [formattedValue];}} labelFormatter={(label) => `Month: ${label}`}/>
                                    <Legend layout="horizontal" verticalAlign="bottom" align="center"wrapperStyle={{ paddingBottom: 10 }}/>
                                    <Line type="monotone" dataKey="totalQuotedValue" name="Total Quoted Value" stroke="#8884d8" activeDot={{ r: 8 }} strokeWidth={2}/>
                                    <Line type="monotone" dataKey="totalExpenditureValue" name="Total Expenditure" stroke="#ff6b6b" activeDot={{ r: 8 }} strokeWidth={2}/>
                                </LineChart>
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
                        <h2 className="text-lg text-left text-gray-950 p-1 font-semibold">Vendor Distribution</h2><hr className='mb-4'/>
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

                    {/* Line Chart - 2/3 */}
                    <div className="bg-white rounded-lg shadow p-2 col-span-2">
                        <h2 className="text-lg text-left text-gray-950 p-1 font-semibold">Project Frequency Distribution</h2><hr className='mb-4'/>
                        {projectsPerMonthData.length > 0 ? (
                            <div>
                                <ResponsiveContainer width="100%" height={300}>
                                    <LineChart data={projectsPerMonthData} margin={{ top: 20, right: 30, left: 20, bottom: 10 }} >
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="month" label={{ value: 'Month', position: 'insideBottomRight', offset: -10 }} />
                                        <YAxis label={{ value: 'Number of Projects', angle: -90, position: 'insideLeft' }} />
                                        <Tooltip formatter={(value, name) => [`${name}: ${value} projects`]}labelFormatter={(label) => `Month: ${label}`}/>
                                        <Legend layout="horizontal" verticalAlign="bottom" align="center"wrapperStyle={{ paddingBottom: 10 }}/>
                                        <Line type="monotone" dataKey="Total" name="Total Projects" stroke="#0088FE" strokeWidth={2}/>
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <p className="text-center py-10">No project data available for the selected filters</p>
                        )}
                    </div>
                </div>

                <br /><br />
                <div className="grid grid-cols-3 gap-4">
                    {/* Line Chart - 2/3 */}
                    <div className="bg-white rounded-lg shadow p-2 col-span-2">
                        <h2 className="text-lg text-left text-gray-950 p-1 font-semibold">Project Status Distribution</h2><hr className='mb-4'/>
                        {projectsPerMonthData.length > 0 ? (
                            <div>
                                <ResponsiveContainer width="100%" height={300}>
                                    <LineChart data={projectsPerMonthData} margin={{ top: 20, right: 30, left: 20, bottom: 50 }} >
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="month" label={{ value: 'Month', position: 'insideBottomRight', offset: -10 }} />
                                        <YAxis label={{ value: 'Number of Projects', angle: -90, position: 'insideLeft' }} />
                                        <Tooltip formatter={(value, name) => [`${name}: ${value} projects`]}labelFormatter={(label) => `Month: ${label}`}/>
                                        <Legend layout="horizontal" verticalAlign="bottom" align="center"wrapperStyle={{ paddingBottom: 10 }}/>
                                        <Line type="monotone" dataKey="Recurring" name="Recurring" stroke="purple" strokeWidth={0.6} activeDot={{ r: 3 }}/>
                                        <Line type="monotone" dataKey="Completed" name="Completed" stroke="green" strokeWidth={0.6} activeDot={{ r: 3 }}/>
                                        <Line type="monotone" dataKey="Pending" name="Pending" stroke="orange" strokeWidth={0.4} activeDot={{ r: 3 }}/>
                                        <Line type="monotone" dataKey="In-Progress" name="In-Progress" stroke="yellowgreen" strokeWidth={0.4} activeDot={{ r: 3 }}/>
                                    </LineChart>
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
                
                <br /><br />
                {/* Projects Table */}
                <div className="bg-white shadow rounded-lg overflow-hidden p-4">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 space-y-4 md:space-y-0">
                        <h1 className="text-2xl font-semibold">Project List</h1>

                        <div className="flex flex-col space-y-2 md:space-y-0 md:flex-row md:items-center md:space-x-4 w-full md:w-auto">
                            <div className="relative">
                            <input type="text" placeholder="Search projects..." className="border border-gray-300 rounded-md shadow-md pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full md:w-64" value={searchKeyword} onChange={(e) => setSearchKeyword(e.target.value)} />
                            <MdSearch className="absolute left-3 top-3 text-gray-400" size={18} />
                            </div>

                            {/* Filter by vendor */}
                            <div className="w-full md:w-48">
                            <Select className="shadow-md" placeholder="Filter by vendor" options={sources} value={selectedSourceFilter} onChange={setSelectedSourceFilter} isClearable />
                            </div>

                            {filteredProjects.length > projectsPerPage && (
                            <div className="flex items-center space-x-2">
                                <button onClick={() => paginate(currentPage - 1)} disabled={currentPage === 1} className={`px-3 py-1 rounded ${currentPage === 1 ? 'bg-blue-300 text-gray-100 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-800 text-white'}`} > <IoCaretBack size={20} /> </button>
                                <span className="text-sm bg-gray-200 rounded-sm shadow-md px-3 py-1 font-medium">{currentPage} / {totalPages}</span>
                                <button onClick={() => paginate(currentPage + 1)} disabled={currentPage === totalPages} className={`px-3 py-1 rounded ${currentPage === totalPages ? 'bg-blue-300 text-gray-100 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-800 text-white'}`} > <IoCaretForwardOutline size={20} /> </button>
                            </div>
                            )}
                        </div>
                    </div>

                    <hr /><hr /><br />
                    <div className="overflow-x-auto max-h-[500px]">
                        <table className='min-w-full bg-white border border-gray-200'>
                            <thead className='bg-gray-50 sticky top-0'>
                                <tr>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Project Name</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Initialization Date</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Incharge</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Service Type</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Value</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Vendor</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Creation Date</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Status</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Next Follow-up Date</th>
                                    <th className='px-4 py-3 text-xs whitespace-nowrap text-center bg-gray-950 font-medium text-gray-100 border border-gray-400 uppercase tracking-wider'>Team Assigned</th>
                                </tr>
                            </thead>
                            <tbody className='divide-y divide-gray-200'>
                                {currentProjects.map((project) => (
                                    <tr key={project._id || project.projectId} className='odd:bg-gray-200 hover:bg-blue-200'>
                                        <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm font-medium text-gray-900'><h1 className='font-semibold'>{project.ProjectName || '-'}</h1><h1 className='text-xs text-gray-500 mt-1' title={project.ProjectDescription}>{project.ProjectDescription ? `${project.ProjectDescription.substring(0, 30)}${project.ProjectDescription.length > 30 ? '...' : ''}` : '-'}</h1></td>
                                        <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'>{formatDate(project.LeadDate)}</td>
                                        <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'><h1>{project.ProjectIncharge?.name}</h1><h1 className='text-xs text-gray-500'>{project.ProjectIncharge?.phone || '-'}</h1></td>
                                        <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'>{project.TypeService || '-'}</td>
                                        <td className='px-4 py-1 border border-gray-400 whitespace-nowrap text-sm text-gray-900'>{project.QuotedValue ? `₹${formatNumberWithCommas(project.QuotedValue)}` : '-'}</td>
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
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            <br /><br /><br /><br />
        </L1Layout>
    );
};

export default L1PTDashboard;