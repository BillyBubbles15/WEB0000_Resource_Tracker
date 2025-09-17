import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { SnackbarProvider } from 'notistack';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';

import Forgotpw from './components/pages/Forgotpw';
import Resetpw from './components/pages/Resetpw';
import Setpw from './components/pages/Setpw';

// --------------------- L1 Project Tracker ---------------------
import L1PTDashboard from './components/pages/L1/Project Tracker/L1PTDashboard'
import L1PTNewproject from './components/pages/L1/Project Tracker/L1PTNewproject';
import L1PTActiveProjects from './components/pages/L1/Project Tracker/L1PTActiveProjects';
import L1PTLogbook from './components/pages/L1/Project Tracker/L1PTLogbook';

// --------------------- L1 Project Tracker ---------------------
import L1BMDashboard from './components/pages/L1/Billing Module/L1BMDashboard';
import L1BMQuotations from './components/pages/L1/Billing Module/L1BMQuotations';
import L1BMInvoices from './components/pages/L1/Billing Module/L1BMInvoices';

// --------------------- L1 Master Controls ---------------------
import L1MCEmployees from './components/pages/L1/Master Controls/L1MCEmployees';
import L1MCOrganisation from './components/pages/L1/Master Controls/L1MCOrganisation';
import L1MCClientelle from './components/pages/L1/Master Controls/L1MCClientelle';
import L1MCVendors from './components/pages/L1/Master Controls/L1MCVendors';

const root = createRoot(document.getElementById('root'));

root.render(
    <SnackbarProvider 
      anchorOrigin={{
        vertical: 'top',
        horizontal: 'center',
      }}
      >
      <Router>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/forgotpw" element={<Forgotpw />} />
          <Route path="/resetpw" element={<Resetpw />} />
          <Route path="/Setpw" element={<Setpw />} />

          {/* ---------------------- L1 Project Dashboard ----------------------- */}
          <Route path="/L1_PT_Dashboard" element={<L1PTDashboard />} />
          <Route path="/L1_PT_Projects" element={<L1PTNewproject />} />
          <Route path="/L1_pt_active_projects" element={<L1PTActiveProjects />} />
          <Route path="/L1_pt_logbook" element={<L1PTLogbook />} />

          {/* ---------------------- L1 Project Dashboard ----------------------- */}
          <Route path="/L1_BM_Dashboard" element={<L1BMDashboard />} />
          <Route path="/L1_BM_Quotations" element={<L1BMQuotations />} />
          <Route path="/L1_BM_Invoices" element={<L1BMInvoices />} />

          {/* ---------------------- L1 Master Controls ----------------------- */}
          <Route path="/L1_MC_Employees" element={<L1MCEmployees />} />
          <Route path="/L1_MC_Organisation" element={<L1MCOrganisation />} />
          <Route path="/L1_MC_Clientelle" element={<L1MCClientelle />} />
          <Route path="/L1_mc_vendors" element={<L1MCVendors />} />

        </Routes>
      </Router>
    </SnackbarProvider>
);

reportWebVitals();