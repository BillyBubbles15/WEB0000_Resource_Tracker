import React, { useEffect, useState } from 'react';
import axios from 'axios';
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
                ₹{(
                  filteredInvoices.filter(inv => inv.status === 'submitted').reduce((sum, inv) => sum + (parseFloat(inv.grandTotal) || 0), 0)
                  -
                  filteredInvoices.filter(inv => inv.status === 'cleared').reduce((sum, inv) => sum + (parseFloat(inv.grandTotal) || 0), 0)
                ).toLocaleString('en-IN')}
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
                ₹{filteredInvoices.filter(inv => inv.status === 'submitted').reduce((sum, inv) => sum + (parseFloat(inv.grandTotal) || 0), 0).toLocaleString('en-IN')}
              </p>
              <p className="text-sm text-gray-500">
                {filteredInvoices.filter(inv => inv.status === 'submitted').length} Submitted
              </p>
            </div>
          </div>
          {/* Line Chart */}
          <div className="bg-white p-4 rounded-lg shadow">
            <h2 className="text-lg font-semibold mb-2 text-blue-700">Invoice Grand Total Over Time</h2>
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
          {/* Pie Chart and Status-based Line Chart Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            {/* Status Pie Chart */}
            <div className="col-span-1">
              {renderPie(invoiceStatusData, 'Invoices by Status', PIE_CHART_PALETTES.invoiceStatus)}
            </div>
            {/* Status-based Line Chart */}
            <div className="col-span-2 bg-white p-4 rounded-lg shadow flex flex-col items-center">
              <h2 className="text-lg font-semibold mb-2 text-cyan-700">Total Amount by Status Over Time</h2>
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
        </div>
      </div>
      <br />
    </L1Layout>
  );
};

export default L1BMDashboard;
