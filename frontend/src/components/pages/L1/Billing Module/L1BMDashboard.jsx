import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useSnackbar } from 'notistack';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import Select from 'react-select';
import { IoCaretForwardOutline, IoCaretBack } from "react-icons/io5";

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

const getAggregatedDataForInvoices = (invoices, filterType, selectedMonth, selectedYear, selectedDecade) => {
  if (filterType === 'monthly') {
    const [year, month] = selectedMonth.split('-').map(Number);
    const numDays = new Date(year, month, 0).getDate();
    const data = [];
    for (let day = 1; day <= numDays; day++) {
      data.push({
        label: `${day}`,
        grandTotal: 0,
        totalAmount: 0,
        taxAmount: 0,
        draft: 0,
        submitted: 0,
        cleared: 0
      });
    }
    invoices.forEach(inv => {
      if (!inv.invoiceDate) return;
      const d = new Date(inv.invoiceDate);
      if (d.getFullYear() === year && d.getMonth() + 1 === month) {
        const day = d.getDate();
        if (day >= 1 && day <= numDays) {
          const entry = data[day - 1];
          entry.grandTotal += parseFloat(inv.grandTotal) || 0;
          entry.totalAmount += parseFloat(inv.totalAmount) || 0;
          entry.taxAmount += parseFloat(inv.taxAmount) || 0;
          
          const status = (inv.status || 'draft').toLowerCase();
          if (entry[status] !== undefined) {
            entry[status] += parseFloat(inv.totalAmount) || 0;
          }
        }
      }
    });
    return data;
  } else if (filterType === 'yearly') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const data = months.map(m => ({
      label: m,
      grandTotal: 0,
      totalAmount: 0,
      taxAmount: 0,
      draft: 0,
      submitted: 0,
      cleared: 0
    }));
    invoices.forEach(inv => {
      if (!inv.invoiceDate) return;
      const d = new Date(inv.invoiceDate);
      if (d.getFullYear() === selectedYear) {
        const monthIndex = d.getMonth();
        const entry = data[monthIndex];
        entry.grandTotal += parseFloat(inv.grandTotal) || 0;
        entry.totalAmount += parseFloat(inv.totalAmount) || 0;
        entry.taxAmount += parseFloat(inv.taxAmount) || 0;
        
        const status = (inv.status || 'draft').toLowerCase();
        if (entry[status] !== undefined) {
          entry[status] += parseFloat(inv.totalAmount) || 0;
        }
      }
    });
    return data;
  } else {
    const data = [];
    for (let y = selectedDecade; y < selectedDecade + 10; y++) {
      data.push({
        label: `${y}`,
        grandTotal: 0,
        totalAmount: 0,
        taxAmount: 0,
        draft: 0,
        submitted: 0,
        cleared: 0
      });
    }
    invoices.forEach(inv => {
      if (!inv.invoiceDate) return;
      const d = new Date(inv.invoiceDate);
      const y = d.getFullYear();
      if (y >= selectedDecade && y < selectedDecade + 10) {
        const entry = data[y - selectedDecade];
        entry.grandTotal += parseFloat(inv.grandTotal) || 0;
        entry.totalAmount += parseFloat(inv.totalAmount) || 0;
        entry.taxAmount += parseFloat(inv.taxAmount) || 0;
        
        const status = (inv.status || 'draft').toLowerCase();
        if (entry[status] !== undefined) {
          entry[status] += parseFloat(inv.totalAmount) || 0;
        }
      }
    });
    return data;
  }
};

const getAggregatedDataForQuotations = (quotations, filterType, selectedMonth, selectedYear, selectedDecade) => {
  if (filterType === 'monthly') {
    const [year, month] = selectedMonth.split('-').map(Number);
    const numDays = new Date(year, month, 0).getDate();
    const data = [];
    for (let day = 1; day <= numDays; day++) {
      data.push({
        label: `${day}`,
        grandTotal: 0
      });
    }
    quotations.forEach(quo => {
      if (!quo.invoiceDate) return;
      const d = new Date(quo.invoiceDate);
      if (d.getFullYear() === year && d.getMonth() + 1 === month) {
        const day = d.getDate();
        if (day >= 1 && day <= numDays) {
          data[day - 1].grandTotal += parseFloat(quo.grandTotal) || 0;
        }
      }
    });
    return data;
  } else if (filterType === 'yearly') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const data = months.map(m => ({
      label: m,
      grandTotal: 0
    }));
    quotations.forEach(quo => {
      if (!quo.invoiceDate) return;
      const d = new Date(quo.invoiceDate);
      if (d.getFullYear() === selectedYear) {
        data[d.getMonth()].grandTotal += parseFloat(quo.grandTotal) || 0;
      }
    });
    return data;
  } else {
    const data = [];
    for (let y = selectedDecade; y < selectedDecade + 10; y++) {
      data.push({
        label: `${y}`,
        grandTotal: 0
      });
    }
    quotations.forEach(quo => {
      if (!quo.invoiceDate) return;
      const d = new Date(quo.invoiceDate);
      const y = d.getFullYear();
      if (y >= selectedDecade && y < selectedDecade + 10) {
        data[y - selectedDecade].grandTotal += parseFloat(quo.grandTotal) || 0;
      }
    });
    return data;
  }
};

const L1BMDashboard = () => {
  const { enqueueSnackbar } = useSnackbar();
  const apiBaseUrl = process.env.REACT_APP_BASE_URL;
  const Token = localStorage.getItem('token');

  const [invoices, setInvoices] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('monthly');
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
    if (dateFilter === 'monthly') {
      const [year, month] = selectedMonth.split('-').map(Number);
      from = new Date(year, month - 1, 1);
      to = new Date(year, month, 0, 23, 59, 59, 999);
    } else if (dateFilter === 'yearly') {
      from = new Date(selectedYear, 0, 1);
      to = new Date(selectedYear, 11, 31, 23, 59, 59, 999);
    } else if (dateFilter === 'decadewise') {
      from = new Date(selectedDecade, 0, 1);
      to = new Date(selectedDecade + 9, 11, 31, 23, 59, 59, 999);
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
  }, [dateFilter, selectedMonth, selectedYear, selectedDecade, billedToFilter, shippedToFilter]);
  
  // Prepare data for Pie charts (filtered)
  const invoiceStatusData = groupCount(filteredInvoices, 'status');
  const invoiceBilledToData = groupCount(filteredInvoices, 'billedTo', 'organizationName');
  const invoiceShippedToData = groupCount(filteredInvoices, 'shippedTo', 'organizationName');

  const quotationStatusData = groupCount(filteredQuotations, 'status');
  const quotationBilledToData = groupCount(filteredQuotations, 'billedTo', 'organizationName');
  const quotationShippedToData = groupCount(filteredQuotations, 'shippedTo', 'organizationName');

  // Year & Decade options dynamically generated
  const yearOptions = React.useMemo(() => {
    const options = [];
    const currentYear = new Date().getFullYear();
    for (let y = currentYear - 10; y <= currentYear + 10; y++) {
      options.push({ value: y, label: `${y}` });
    }
    return options;
  }, []);

  const decadeOptions = React.useMemo(() => {
    const options = [];
    const currentYear = new Date().getFullYear();
    const currentDecadeStart = Math.floor(currentYear / 10) * 10;
    for (let d = currentDecadeStart - 30; d <= currentDecadeStart + 20; d += 10) {
      options.push({ value: d, label: `${d} - ${d + 9}` });
    }
    return options;
  }, []);

  // Aggregated data for bar charts
  const aggregatedInvoiceData = React.useMemo(() => {
    return getAggregatedDataForInvoices(
      filteredInvoices,
      dateFilter,
      selectedMonth,
      selectedYear,
      selectedDecade
    );
  }, [filteredInvoices, dateFilter, selectedMonth, selectedYear, selectedDecade]);

  const aggregatedQuotationData = React.useMemo(() => {
    return getAggregatedDataForQuotations(
      filteredQuotations,
      dateFilter,
      selectedMonth,
      selectedYear,
      selectedDecade
    );
  }, [filteredQuotations, dateFilter, selectedMonth, selectedYear, selectedDecade]);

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

  // Pagination helper functions
  const paginateInvoices = (pageNumber) => setCurrentInvoicePage(pageNumber);
  const paginateQuotations = (pageNumber) => setCurrentQuotationPage(pageNumber);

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
            <label className="block text-sm font-medium text-blue-700 mb-1">Filter by Date Type:</label>
            <select className="block w-full px-3 py-2 border border-gray-300 rounded-md outline-none shadow-md focus:ring-blue-500 focus:border-blue-500 bg-white" value={dateFilter} onChange={e => setDateFilter(e.target.value)} >
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
              <option value="decadewise">Decadewise</option>
            </select>
            {dateFilter === 'monthly' && (
              <div className="mt-2">
                <label className="block text-xs font-medium text-blue-500 mb-1">Select Month</label>
                <input
                  type="month"
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md outline-none shadow-md focus:ring-blue-500 focus:border-blue-500 text-sm"
                  value={selectedMonth}
                  onChange={e => setSelectedMonth(e.target.value)}
                />
              </div>
            )}
            {dateFilter === 'yearly' && (
              <div className="mt-2">
                <label className="block text-xs font-medium text-blue-500 mb-1">Select Year</label>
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
            {dateFilter === 'decadewise' && (
              <div className="mt-2">
                <label className="block text-xs font-medium text-blue-500 mb-1">Select Decade</label>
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
            {filteredInvoices.length > invoicesPerPage && (
              <div className="flex items-center justify-end space-x-2 mt-4">
                <button 
                  onClick={() => paginateInvoices(currentInvoicePage - 1)} 
                  disabled={currentInvoicePage === 1} 
                  className={`px-3 py-1 rounded ${currentInvoicePage === 1 ? 'bg-blue-300 text-gray-100 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-800 text-white'}`}
                >
                  <IoCaretBack size={20} />
                </button>
                <span className="text-sm bg-gray-200 rounded-sm shadow-md px-3 py-1 font-medium">{currentInvoicePage} / {totalInvoicePages}</span>
                <button 
                  onClick={() => paginateInvoices(currentInvoicePage + 1)} 
                  disabled={currentInvoicePage === totalInvoicePages} 
                  className={`px-3 py-1 rounded ${currentInvoicePage === totalInvoicePages ? 'bg-blue-300 text-gray-100 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-800 text-white'}`}
                >
                  <IoCaretForwardOutline size={20} />
                </button>
              </div>
            )}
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
          {/* Invoice Bar Chart */}
          <div className="bg-white p-4 rounded-lg shadow">
            <h2 className="text-lg font-semibold text-blue-700">Invoice Grand Total</h2><hr className='mb-2'/>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={aggregatedInvoiceData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip formatter={(value) => `₹${value.toLocaleString('en-IN')}`} />
                <Legend />
                <Bar dataKey="grandTotal" fill="#60a5fa" name="Grand Total" />
                <Bar dataKey="totalAmount" fill="#06b6d4" name="Total Amount (Before Tax)" />
                <Bar dataKey="taxAmount" fill="#ec4899" name="Total Tax Amount" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <br />

          {/* Pie Chart and Status-based Line Chart Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            {/* Status Pie Chart */}
            <div className="col-span-1">
              {renderPie(invoiceStatusData, 'Invoices by Status', PIE_CHART_PALETTES.invoiceStatus)}
            </div>
            {/* Status-based Bar Chart */}
            <div className="col-span-2 bg-white p-4 rounded-lg shadow flex flex-col">
              <h2 className="text-lg font-semibold text-cyan-700">Total Amount by Status</h2><hr className='mb-2'/>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={aggregatedInvoiceData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" />
                  <YAxis />
                  <Tooltip formatter={(value) => `₹${value.toLocaleString('en-IN')}`} />
                  <Legend />
                  <Bar dataKey="draft" stackId="statusStack" fill="#fbbf24" name="Draft" />
                  <Bar dataKey="submitted" stackId="statusStack" fill="#60a5fa" name="Submitted" />
                  <Bar dataKey="cleared" stackId="statusStack" fill="#34d399" name="Cleared" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          {/* Billed To and Shipped To Pie Charts Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            {renderPie(invoiceBilledToData, 'Invoices by Billed To', PIE_CHART_PALETTES.invoiceBilledTo)}
            {renderPie(invoiceShippedToData, 'Invoices by Shipped To', PIE_CHART_PALETTES.invoiceShippedTo)}
          </div>
        </div>

        <br /><br /><br />

        {/* QUOTATIONS SECTION */}
        <div className="mb-12">
        <div className="p-6 bg-gradient-to-r from-cyan-600 to-cyan-800 text-white rounded-lg shadow-md mb-6">
          <h1 className="text-3xl font-bold">Quotations Section</h1>
        </div>
          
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
            {filteredQuotations.length > quotationsPerPage && (
              <div className="flex items-center justify-end space-x-2 mt-4">
                <button 
                  onClick={() => paginateQuotations(currentQuotationPage - 1)} 
                  disabled={currentQuotationPage === 1} 
                  className={`px-3 py-1 rounded ${currentQuotationPage === 1 ? 'bg-blue-300 text-gray-100 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-800 text-white'}`}
                >
                  <IoCaretBack size={20} />
                </button>
                <span className="text-sm bg-gray-200 rounded-sm shadow-md px-3 py-1 font-medium">{currentQuotationPage} / {totalQuotationPages}</span>
                <button 
                  onClick={() => paginateQuotations(currentQuotationPage + 1)} 
                  disabled={currentQuotationPage === totalQuotationPages} 
                  className={`px-3 py-1 rounded ${currentQuotationPage === totalQuotationPages ? 'bg-blue-300 text-gray-100 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-800 text-white'}`}
                >
                  <IoCaretForwardOutline size={20} />
                </button>
              </div>
            )}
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
          
          {/* Quotation Bar Chart */}
          <div className="bg-white p-4 rounded-lg shadow mb-8">
            <h2 className="text-lg font-semibold mb-2 text-purple-700">Quoted Value</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={aggregatedQuotationData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip formatter={(value) => `₹${value.toLocaleString('en-IN')}`} />
                <Legend />
                <Bar dataKey="grandTotal" fill="#a78bfa" name="Grand Total" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {/* Quotation Pie Charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {renderPie(quotationStatusData, 'Quotations by Status', PIE_CHART_PALETTES.quotationStatus)}
            {renderPie(quotationBilledToData, 'Quotations by Billed To', PIE_CHART_PALETTES.quotationBilledTo)}
            {renderPie(quotationShippedToData, 'Quotations by Shipped To', PIE_CHART_PALETTES.quotationShippedTo)}
          </div>
        </div>
      </div>
      <br />
    </L1Layout>
  );
};

export default L1BMDashboard;
