const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const cors = require('cors');

//------------Project Tracker----------------
const Projects = require('./models/Project Tracker/Projects');
const { logbookRouter } = require('./models/Project Tracker/Logbook');
const activeProjectsRouter = require('./models/Project Tracker/ActiveProjects');

//------------Project Tracker----------------
const Quotations = require('./models/Billing Module/Quotations');
const Invoices = require('./models/Billing Module/Invoices');


//------------Master Controls----------------
const Employees = require('./models/Master Controls/Employees');
const Clientelle = require('./models/Master Controls/Clientelle');
const Organisation = require('./models/Master Controls/Organisation');
const Vendors = require('./models/Master Controls/Vendors');

require('dotenv').config();

const app = express();
const PORT = 9000;

// Increase payload limit to 5MB (adjust as needed)
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ limit: '5mb', extended: true }));


// Middleware
app.use(cors());
app.use(bodyParser.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log(err));

//------------Master Controls--------------
app.use('/api', Projects);
app.use('/api', logbookRouter);
app.use('/api', activeProjectsRouter);

//------------Master Controls--------------
app.use('/api', Quotations);
app.use('/api', Invoices);

//------------Master Controls--------------
app.use('/api', Employees);
app.use('/api', Organisation);
app.use('/api', Clientelle);
app.use('/api', Vendors);


app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});