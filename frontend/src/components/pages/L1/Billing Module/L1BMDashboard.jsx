import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useSnackbar } from 'notistack';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';
import Select from 'react-select';

import L1Layout from '../../Navbar/L1/L1Layout';

const PIE_CHART_PALETTES = {
  invoiceStatus: [
    '#60a5fa', '#f87171', '#fbbf24', '#34d399', '#6366f1', '#f472b6', '#facc15', '#38bdf8', '#fb7185', '#22d3ee', '#f59e42', '#a78bfa'
  ],
  invoiceBilledTo: [
    '#0ea5e9', '#fde68a', '#f43f5e', '#a3e635', '#f59e42', '#818cf8', '#fcd34d', '#f472b6', '#38bdf8', '#f87171', '#fbbf24', '#a78bfa'
  ],
  invoiceShippedTo: [
    '#f472b6', '#facc15', '#34d399', '#f87171', '#a78bfa', '#60a5fa', '#fbbf24', '#38bdf8', '#6366f1', '#fb7185', '#22d3ee', '#f59e42'
  ],
  quotationStatus: [
    '#a78bfa', '#f472b6', '#f59e42', '#fb7185', '#c084fc', '#fcd34d', '#fda4af', '#fde68a', '#60a5fa', '#f87171', '#fbbf24', '#34d399'
  ],
  quotationBilledTo: [
    '#f43f5e', '#818cf8', '#fcd34d', '#f472b6', '#38bdf8', '#f87171', '#fbbf24', '#a78bfa', '#0ea5e9', '#fde68a', '#a3e635', '#f59e42'
  ],
  quotationShippedTo: [
    '#f59e42', '#a78bfa', '#60a5fa', '#f472b6', '#facc15', '#34d399', '#f87171', '#fbbf24', '#38bdf8', '#6366f1', '#fb7185', '#22d3ee'
  ],
};

const groupCount = (arr, key, subkey) => {
  const counts = {};
  arr.forEach(item => {
    let value = item[key];
    if (subkey && value) value = value[subkey];
    if (!value) value = 'Unknown';
    counts[value] = (counts[value] || 0) + 1;
  });
  return Object.entries(counts).map(([name, value]) => ({ name, value }));
};

const DATE_FILTERS = [
  { label: 'Last 1 Month', value: '1m' },
  { label: 'Last 3 Months', value: '3m' },
  { label: 'Last 6 Months', value: '6m' },
  { label: 'Last 1 Year', value: '1y' },
  { label: 'Custom Range', value: 'custom' },
];

const getDateRange = (filter) => {
  const now = new Date();
  let from;
  switch (filter) {
    case '1m':
      from = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      break;
    case '3m':
      from = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
      break;
    case '6m':
      from = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
      break;
    case '1y':
      from = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
      break;
    default:
      from = null;
  }
  return { from, to: now };
};

const L1BMDashboard = () => {
  const { enqueueSnackbar } = useSnackbar();
  const apiBaseUrl = process.env.REACT_APP_BASE_URL;
  const Token = localStorage.getItem('token');

  const [invoices, setInvoices] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('1y');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [billedToFilter, setBilledToFilter] = useState(null);
  const [shippedToFilter, setShippedToFilter] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Pagination state
  const [currentInvoicePage, setCurrentInvoicePage] = useState(1);
  const [currentQuotationPage, setCurrentQuotationPage] = useState(1);
  const [invoicesPerPage] = useState(10);
  const [quotationsPerPage] = useState(10);

  // Collect unique billedTo and shippedTo organization names from both invoices and quotations
  const billedToOptions = Array.from(new Set([
    ...invoices.map(inv => inv.billedTo?.organizationName),
    ...quotations.map(quo => quo.billedTo?.organizationName)
  ].filter(Boolean))).map(name => ({ value: name, label: name }));

  const shippedToOptions = Array.from(new Set([
    ...invoices.map(inv => inv.shippedTo?.organizationName),
    ...quotations.map(quo => quo.shippedTo?.organizationName)
  ].filter(Boolean))).map(name => ({ value: name, label: name }));

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [invRes, quoRes] = await Promise.all([
          axios.get(`${apiBaseUrl}/api/invoice`, { headers: { Authorization: `Bearer ${Token}` } }),
          axios.get(`${apiBaseUrl}/api/quotation`, { headers: { Authorization: `Bearer ${Token}` } }),
        ]);
        setInvoices(invRes.data.invoices || []);
        setQuotations(quoRes.data || []);
      } catch (err) {
        // handle error
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [apiBaseUrl, Token]);

  // Helper to filter by invoiceDate, billedTo, shippedTo
  const filterByAll = (arr) => {
    let from, to;
    if (dateFilter === 'custom') {
      from = customFrom ? new Date(customFrom) : null;
      to = customTo ? new Date(customTo) : null;
    } else {
      const range = getDateRange(dateFilter);
      from = range.from;
      to = range.to;
    }
    return arr.filter(item => {
      const date = item.invoiceDate ? new Date(item.invoiceDate) : null;
      if (!date) return false;
      if (from && date < from) return false;
      if (to && date > to) return false;
      if (billedToFilter && item.billedTo?.organizationName !== billedToFilter.value) return false;
      if (shippedToFilter && item.shippedTo?.organizationName !== shippedToFilter.value) return false;
      return true;
    });
  };

  const filteredInvoices = filterByAll(invoices);
  const filteredQuotations = filterByAll(quotations);
  
  // Pagination logic
  const indexOfLastInvoice = currentInvoicePage * invoicesPerPage;
  const indexOfFirstInvoice = indexOfLastInvoice - invoicesPerPage;
  const currentInvoices = filteredInvoices.slice(indexOfFirstInvoice, indexOfLastInvoice);
  const totalInvoicePages = Math.ceil(filteredInvoices.length / invoicesPerPage);

  const indexOfLastQuotation = currentQuotationPage * quotationsPerPage;
  const indexOfFirstQuotation = indexOfLastQuotation - quotationsPerPage;
  const currentQuotations = filteredQuotations.slice(indexOfFirstQuotation, indexOfLastQuotation);
  const totalQuotationPages = Math.ceil(filteredQuotations.length / quotationsPerPage);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentInvoicePage(1);
    setCurrentQuotationPage(1);
  }, [dateFilter, customFrom, customTo, billedToFilter, shippedToFilter]);
  
  // Prepare data for Pie charts (filtered)
  const invoiceStatusData = groupCount(filteredInvoices, 'status');
  const invoiceBilledToData = groupCount(filteredInvoices, 'billedTo', 'organizationName');
  const invoiceShippedToData = groupCount(filteredInvoices, 'shippedTo', 'organizationName');

  const quotationStatusData = groupCount(filteredQuotations, 'status');
  const quotationBilledToData = groupCount(filteredQuotations, 'billedTo', 'organizationName');
  const quotationShippedToData = groupCount(filteredQuotations, 'shippedTo', 'organizationName');

  // Prepare data for LineChart: invoiceDate vs grandTotal
  const lineChartData = filteredInvoices
    .map(inv => ({
      invoiceDate: inv.invoiceDate ? new Date(inv.invoiceDate) : null,
      grandTotal: parseFloat(inv.grandTotal) || 0,
      totalAmount: parseFloat(inv.totalAmount) || 0,
      taxAmount: parseFloat(inv.taxAmount) || 0,
    }))
    .filter(d => d.invoiceDate)
    .sort((a, b) => a.invoiceDate - b.invoiceDate)
    .map(d => ({
      ...d,
      invoiceDate: d.invoiceDate.toISOString().split('T')[0] // format as YYYY-MM-DD
    }));

  // Prepare data for status-based line chart (totalAmount by status over time)
  const invoiceStatuses = Array.from(new Set(filteredInvoices.map(inv => inv.status)));
  const invoiceDates = Array.from(new Set(filteredInvoices.map(inv => inv.invoiceDate ? new Date(inv.invoiceDate).toISOString().split('T')[0] : null).filter(Boolean))).sort();
  const statusLineChartData = invoiceDates.map(date => {
    const entry = { invoiceDate: date };
    invoiceStatuses.forEach(status => {
      entry[status] = filteredInvoices
        .filter(inv => inv.status === status && inv.invoiceDate && new Date(inv.invoiceDate).toISOString().split('T')[0] === date)
        .reduce((sum, inv) => sum + (parseFloat(inv.totalAmount) || 0), 0);
    });
    return entry;
  });

  // Prepare data for LineChart: invoiceDate vs grandTotal for quotations
  const quotationLineChartData = filteredQuotations
    .map(quo => ({
      invoiceDate: quo.invoiceDate ? new Date(quo.invoiceDate) : null,
      grandTotal: quo.grandTotal || 0
    }))
    .filter(d => d.invoiceDate)
    .sort((a, b) => a.invoiceDate - b.invoiceDate)
    .map(d => ({
      ...d,
      invoiceDate: d.invoiceDate.toISOString().split('T')[0] // format as YYYY-MM-DD
    }));

  // Handle status change for invoices
  const handleInvoiceStatusChange = async (invoiceId, newStatus) => {
    try {
      setUpdatingStatus(true);
      const response = await axios.put(
        `${apiBaseUrl}/api/invoice/${invoiceId}`,
        { status: newStatus },
        {
          headers: { 'Authorization': `Bearer ${Token}` },
        }
      );
      if (response.status === 200) {
        setInvoices(prev => prev.map(inv => inv._id === invoiceId ? { ...inv, status: newStatus } : inv));
        enqueueSnackbar('Invoice status updated successfully', { variant: 'success' });
      } else {
        enqueueSnackbar('Failed to update invoice status', { variant: 'error' });
      }
    } catch (error) {
      enqueueSnackbar('Failed to update invoice status', { variant: 'error' });
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Handle status change for quotations
  const handleQuotationStatusChange = async (quotationId, newStatus) => {
    try {
      setUpdatingStatus(true);
      const response = await axios.put(
        `${apiBaseUrl}/api/quotation/${quotationId}`,
        { status: newStatus },
        {
          headers: { 'Authorization': `Bearer ${Token}` },
        }
      );
      if (response.status === 200) {
        setQuotations(prev => prev.map(quo => quo._id === quotationId ? { ...quo, status: newStatus } : quo));
        enqueueSnackbar('Quotation status updated successfully', { variant: 'success' });
      } else {
        enqueueSnackbar('Failed to update quotation status', { variant: 'error' });
      }
    } catch (error) {
      enqueueSnackbar('Failed to update quotation status', { variant: 'error' });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const renderPie = (data, title, palette) => (
    <div className="bg-white p-4 rounded-lg shadow flex flex-col items-center">
      <h2 className="text-lg font-semibold mb-2 text-blue-700">{title}</h2>
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120} label >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={palette[index % palette.length]} />
            ))}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );

  // Pagination component
  const Pagination = ({ currentPage, totalPages, onPageChange, itemsPerPage, totalItems }) => {
    const pageNumbers = [];
    const maxVisiblePages = 5;
    
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(i);
    }

    return (
      <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-gray-200 sm:px-6">
        <div className="flex items-center text-sm text-gray-700">
          <span>
            Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} results
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-3 py-1 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          
          {startPage > 1 && (
            <>
              <button
                onClick={() => onPageChange(1)}
                className="px-3 py-1 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                1
              </button>
              {startPage > 2 && (
                <span className="px-2 text-gray-500">...</span>
              )}
            </>
          )}
          
          {pageNumbers.map(number => (
            <button
              key={number}
              onClick={() => onPageChange(number)}
              className={`px-3 py-1 text-sm font-medium rounded-md ${
                currentPage === number
                  ? 'text-white bg-blue-600 border border-blue-600'
                  : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {number}
            </button>
          ))}
          
          {endPage < totalPages && (
            <>
              {endPage < totalPages - 1 && (
                <span className="px-2 text-gray-500">...</span>
              )}
              <button
                onClick={() => onPageChange(totalPages)}
                className="px-3 py-1 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                {totalPages}
              </button>
            </>
          )}
          
          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="px-3 py-1 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      </div>
    );
  };

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <L1Layout activePage="L1_BM_Dashboard">
      <div className="w-[77%] ml-[20%] relative top-8">
        <div className="p-6 bg-gradient-to-r from-blue-600 to-blue-800 text-white rounded-lg shadow-md mb-6">
          <h1 className="text-3xl font-bold">Billing Dashboard</h1>
          <p className="mt-2 opacity-90">Visual summary of your invoices and quotations</p>
        </div>
        {/* Date & Org Filter UI */}
        <div className="flex w-full bg-white gap-4 p-6 rounded-lg shadow-md mb-8">
          <div className="w-full">
            <label className="block text-sm font-medium text-blue-700 mb-1">Filter by Invoice Date:</label>
            <select className="block w-full px-3 py-2 border border-gray-300 rounded-md outline-none shadow-md focus:ring-blue-500 focus:border-blue-500" value={dateFilter} onChange={e => setDateFilter(e.target.value)} >
              {DATE_FILTERS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            {dateFilter === 'custom' && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-blue-500 mb-1">From Date</label>
                  <input type="date" className="block shadow-md w-full px-2 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm" value={customFrom} onChange={e => setCustomFrom(e.target.value)} placeholder="From" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-blue-500 mb-1">To Date</label>
                  <input type="date" className="block w-full px-2 py-1 border border-gray-300 rounded-md shadow-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm" value={customTo} onChange={e => setCustomTo(e.target.value)} placeholder="To" min={customFrom} />
                </div>
              </div>
            )}
          </div>
          <div className="w-full">
            <label className="block text-sm font-medium text-blue-700 mb-1">Billed To:</label>
            <Select options={billedToOptions} value={billedToFilter} onChange={setBilledToFilter} isClearable isSearchable placeholder="All Organizations" className="react-select-container shadow-md" classNamePrefix="react-select" />
          </div>
          <div className="w-full">
            <label className="block text-sm font-medium text-blue-700 mb-1">Shipped To:</label>
            <Select options={shippedToOptions} value={shippedToFilter} onChange={setShippedToFilter} isClearable isSearchable placeholder="All Organizations" className="react-select-container shadow-md" classNamePrefix="react-select" />
          </div>
        </div>

        {/* INVOICES SECTION */}
        <div className="mb-12">
        <div className="p-6 bg-gradient-to-r from-green-600 to-green-800 text-white rounded-lg shadow-md mb-6">
          <h1 className="text-3xl font-bold">Invoicing Section</h1>
        </div>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {/* Total Pending Payment Card */}
            <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-red-500">
              <h3 className="text-sm font-medium text-gray-500">Total Pending Payment</h3>
              <p className="text-2xl font-semibold text-gray-900 mt-2">
                ₹{filteredInvoices.filter(inv => inv.status === 'submitted').reduce((sum, inv) => sum + (parseFloat(inv.grandTotal) || 0), 0).toLocaleString('en-IN')}
              </p>
              <p className="text-sm text-gray-500">
                {filteredInvoices.filter(inv => inv.status === 'submitted').length} Submitted
              </p>
            </div>
            {/* Paid Invoices (Cleared) */}
            <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-green-500">
              <h3 className="text-sm font-medium text-gray-500">Paid Invoices</h3>
              <p className="text-2xl font-semibold text-gray-900 mt-2">
                ₹{filteredInvoices.filter(inv => inv.status === 'cleared').reduce((sum, inv) => sum + (parseFloat(inv.grandTotal) || 0), 0).toLocaleString('en-IN')}
              </p>
              <p className="text-sm text-gray-500">
                {filteredInvoices.filter(inv => inv.status === 'cleared').length} Paid
              </p>
            </div>
            {/* Draft Invoices */}
            <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-yellow-500">
              <h3 className="text-sm font-medium text-gray-500">Draft Invoices</h3>
              <p className="text-2xl font-semibold text-gray-900 mt-2">
                ₹{filteredInvoices.filter(inv => inv.status === 'draft').reduce((sum, inv) => sum + (parseFloat(inv.grandTotal) || 0), 0).toLocaleString('en-IN')}
              </p>
              <p className="text-sm text-gray-500">
                {filteredInvoices.filter(inv => inv.status === 'draft').length} Draft
              </p>
            </div>
            {/* Submitted Invoices */}
            <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-blue-400">
              <h3 className="text-sm font-medium text-gray-500">Submitted Invoices</h3>
              <p className="text-2xl font-semibold text-gray-900 mt-2">
                {filteredInvoices.filter(inv => inv.status === 'submitted').length}
              </p>
              <p className="text-sm text-gray-500">
                Invoices
              </p>
            </div>
          </div>
          {/* New Row: Total Amount & Tax Amount Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            {/* Total Invoice Value */}
            <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-blue-500">
              <h3 className="text-sm font-medium text-gray-500">Total Invoice Value</h3>
              <p className="text-2xl font-semibold text-gray-900 mt-2">
                ₹{filteredInvoices.reduce((sum, inv) => sum + (parseFloat(inv.grandTotal) || 0), 0).toLocaleString('en-IN')}
              </p>
              <p className="text-sm text-gray-500">{filteredInvoices.length} Invoices</p>
            </div>
            {/* Total Amount Card */}
            <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-cyan-500">
              <h3 className="text-sm font-medium text-gray-500">Total Amount (Before Tax)</h3>
              <p className="text-2xl font-semibold text-gray-900 mt-2">
                ₹{filteredInvoices.reduce((sum, inv) => sum + (parseFloat(inv.totalAmount) || 0), 0).toLocaleString('en-IN')}
              </p>
            </div>
            {/* Tax Amount Card */}
            <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-pink-500">
              <h3 className="text-sm font-medium text-gray-500">Total Tax Amount</h3>
              <p className="text-2xl font-semibold text-gray-900 mt-2">
                ₹{filteredInvoices.reduce((sum, inv) => sum + (parseFloat(inv.taxAmount) || 0), 0).toLocaleString('en-IN')}
              </p>
            </div>
          </div>
          {/* Line Chart */}
          <div className="bg-white p-4 rounded-lg shadow">
            <h2 className="text-lg font-semibold text-blue-700">Invoice Grand Total Over Time</h2><hr className='mb-2'/>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={lineChartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="invoiceDate" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="grandTotal" stroke="#60a5fa" name="Grand Total" strokeWidth={4} />
                <Line type="monotone" dataKey="totalAmount" stroke="#06b6d4" name="Total Amount (Before Tax)" strokeDasharray="5 5" strokeWidth={2} />
                <Line type="monotone" dataKey="taxAmount" stroke="#ec4899" name="Total Tax Amount" strokeDasharray="2 2" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <br />

          {/* Pie Chart and Status-based Line Chart Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            {/* Status Pie Chart */}
            <div className="col-span-1">
              {renderPie(invoiceStatusData, 'Invoices by Status', PIE_CHART_PALETTES.invoiceStatus)}
            </div>
            {/* Status-based Line Chart */}
            <div className="col-span-2 bg-white p-4 rounded-lg shadow flex flex-col">
              <h2 className="text-lg font-semibold text-cyan-700">Total Amount by Status Over Time</h2><hr className='mb-2'/>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={statusLineChartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="invoiceDate" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  {invoiceStatuses.map((status, idx) => (
                    <Line key={status} type="monotone" dataKey={status} name={status.charAt(0).toUpperCase() + status.slice(1)} stroke={PIE_CHART_PALETTES.invoiceStatus[idx % PIE_CHART_PALETTES.invoiceStatus.length]} strokeWidth={2} dot={false} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          {/* Billed To and Shipped To Pie Charts Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            {renderPie(invoiceBilledToData, 'Invoices by Billed To', PIE_CHART_PALETTES.invoiceBilledTo)}
            {renderPie(invoiceShippedToData, 'Invoices by Shipped To', PIE_CHART_PALETTES.invoiceShippedTo)}
          </div>

          {/* Invoices Table */}
          <div className="bg-white p-4 rounded-lg shadow mb-8">
            <h2 className="text-lg font-semibold text-blue-700 mb-4">Recent Invoices</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-950">
                  <tr>
                    <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Number</th>
                    <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Billed From</th>
                    <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Invoice Details</th>
                    <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Date</th>
                    <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Amount</th>
                    <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {currentInvoices.map((invoice) => (
                    <tr key={invoice._id} className="hover:bg-blue-50 even:bg-gray-50">
                      <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm text-gray-500">{invoice.invoiceNumber}</td>
                      <td className="px-6 py-2 border border-gray-400 whitespace-nowrap">
                        <h1 className="text-sm text-gray-900">{invoice.billedFrom?.companyName}</h1>
                        <h1 className="text-sm text-gray-500">{invoice.billedFrom?.companyType}</h1>
                      </td>
                      <td className="px-6 py-2 border border-gray-400 whitespace-nowrap">
                        <h1 className="text-sm font-medium text-gray-900">{invoice.invoiceName}</h1>
                        <h1 className="text-sm text-gray-500">{invoice.billedTo?.organizationName}</h1>
                      </td>
                      <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm text-gray-500">
                        {invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm text-gray-500">
                        ₹{invoice.grandTotal?.toFixed(2) || '0.00'}
                      </td>
                      <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm text-gray-500 text-center">
                        <select
                          value={invoice.status || 'draft'}
                          onChange={e => handleInvoiceStatusChange(invoice._id, e.target.value)}
                          className="px-2 py-1 border border-gray-300 rounded text-xs focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                          disabled={updatingStatus}
                        >
                          <option value="draft">Draft</option>
                          <option value="submitted">Submitted</option>
                          <option value="cleared">Cleared</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredInvoices.length === 0 && (
              <div className="text-center py-4 text-gray-500">No invoices found for the selected filters.</div>
            )}
            {filteredInvoices.length > 0 && (
              <Pagination
                currentPage={currentInvoicePage}
                totalPages={totalInvoicePages}
                onPageChange={setCurrentInvoicePage}
                itemsPerPage={invoicesPerPage}
                totalItems={filteredInvoices.length}
              />
            )}
          </div>
        </div>

        <br /><br /><br />

        {/* QUOTATIONS SECTION */}
        <div className="mb-12">
        <div className="p-6 bg-gradient-to-r from-cyan-600 to-cyan-800 text-white rounded-lg shadow-md mb-6">
          <h1 className="text-3xl font-bold">Quotations Section</h1>
        </div>
          {/* Quotation Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {/* Total Quoted Value */}
            <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-purple-500">
              <h3 className="text-sm font-medium text-gray-500">Total Quoted Value</h3>
              <p className="text-2xl font-semibold text-gray-900 mt-2">
                ₹{filteredQuotations.reduce((sum, quo) => sum + (parseFloat(quo.grandTotal) || 0), 0).toLocaleString('en-IN')}
              </p>
              <p className="text-sm text-gray-500">{filteredQuotations.length} Quotations</p>
            </div>
            {/* Submitted Quotations */}
            <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-blue-500">
              <h3 className="text-sm font-medium text-gray-500">Submitted Quotations</h3>
              <p className="text-2xl font-semibold text-gray-900 mt-2">
                ₹{filteredQuotations.filter(quo => quo.status === 'submitted').reduce((sum, quo) => sum + (parseFloat(quo.grandTotal) || 0), 0).toLocaleString('en-IN')}
              </p>
              <p className="text-sm text-gray-500">
                {filteredQuotations.filter(quo => quo.status === 'submitted').length} Submitted
              </p>
            </div>
            {/* Draft Quotations */}
            <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-yellow-500">
              <h3 className="text-sm font-medium text-gray-500">Draft Quotations</h3>
              <p className="text-2xl font-semibold text-gray-900 mt-2">
                ₹{filteredQuotations.filter(quo => quo.status === 'draft').reduce((sum, quo) => sum + (parseFloat(quo.grandTotal) || 0), 0).toLocaleString('en-IN')}
              </p>
              <p className="text-sm text-gray-500">
                {filteredQuotations.filter(quo => quo.status === 'draft').length} Draft
              </p>
            </div>
            {/* Accepted Quotations */}
            <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-green-500">
              <h3 className="text-sm font-medium text-gray-500">Accepted Quotations</h3>
              <p className="text-2xl font-semibold text-gray-900 mt-2">
                ₹{filteredQuotations.filter(quo => quo.status === 'accepted').reduce((sum, quo) => sum + (parseFloat(quo.grandTotal) || 0), 0).toLocaleString('en-IN')}
              </p>
              <p className="text-sm text-gray-500">
                {filteredQuotations.filter(quo => quo.status === 'accepted').length} Accepted
              </p>
            </div>
          </div>
          
          {/* Quotation Line Chart */}
          <div className="bg-white p-4 rounded-lg shadow mb-8">
            <h2 className="text-lg font-semibold mb-2 text-purple-700">Quoted Value Over Time</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={quotationLineChartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="invoiceDate" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="grandTotal" stroke="#a78bfa" name="Grand Total" />
              </LineChart>
            </ResponsiveContainer>
          </div>
          {/* Quotation Pie Charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {renderPie(quotationStatusData, 'Quotations by Status', PIE_CHART_PALETTES.quotationStatus)}
            {renderPie(quotationBilledToData, 'Quotations by Billed To', PIE_CHART_PALETTES.quotationBilledTo)}
            {renderPie(quotationShippedToData, 'Quotations by Shipped To', PIE_CHART_PALETTES.quotationShippedTo)}
          </div>
            <br />
          {/* Quotations Table */}
          <div className="bg-white p-4 rounded-lg shadow mb-8">
            <h2 className="text-lg font-semibold text-cyan-700 mb-4">Recent Quotations</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-950">
                  <tr>
                    <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Number</th>
                    <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Billed From</th>
                    <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Quotation Details</th>
                    <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Date</th>
                    <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Amount</th>
                    <th className="px-3 py-3 border border-gray-400 text-center text-xs font-medium text-gray-100 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {currentQuotations.map((quotation) => (
                    <tr key={quotation._id} className="hover:bg-cyan-50 even:bg-gray-50">
                      <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm text-gray-500">{quotation.quotationNumber}</td>
                      <td className="px-6 py-2 border border-gray-400 whitespace-nowrap">
                        <h1 className="text-sm text-gray-900">{quotation.billedFrom?.companyName}</h1>
                        <h1 className="text-sm text-gray-500">{quotation.billedFrom?.companyType}</h1>
                      </td>
                      <td className="px-6 py-2 border border-gray-400 whitespace-nowrap">
                        <h1 className="text-sm font-medium text-gray-900">{quotation.quotationName}</h1>
                        <h1 className="text-sm text-gray-500">{quotation.billedTo?.organizationName}</h1>
                      </td>
                      <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm text-gray-500">
                        {quotation.invoiceDate ? new Date(quotation.invoiceDate).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm text-gray-500">
                        ₹{quotation.grandTotal?.toFixed(2) || '0.00'}
                      </td>
                      <td className="px-6 py-2 border border-gray-400 whitespace-nowrap text-sm text-gray-500 text-center">
                        <select
                          value={quotation.status || 'draft'}
                          onChange={e => handleQuotationStatusChange(quotation._id, e.target.value)}
                          className="px-3 py-1 border border-gray-300 rounded text-xs focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                          disabled={updatingStatus}
                        >
                          <option value="draft">Draft</option>
                          <option value="submitted">Submitted</option>
                          <option value="accepted">Accepted</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredQuotations.length === 0 && (
              <div className="text-center py-4 text-gray-500">No quotations found for the selected filters.</div>
            )}
            {filteredQuotations.length > 0 && (
              <Pagination
                currentPage={currentQuotationPage}
                totalPages={totalQuotationPages}
                onPageChange={setCurrentQuotationPage}
                itemsPerPage={quotationsPerPage}
                totalItems={filteredQuotations.length}
              />
            )}
          </div>
        </div>
      </div>
      <br />
    </L1Layout>
  );
};

export default L1BMDashboard;
