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
const mongoUri = process.env.MONGO_URI;
if (!mongoUri) {
  console.error('❌ MONGO_URI not found in environment variables');
  process.exit(1);
}

// Auto-add authSource=admin if not present (common fix for authentication issues)
let connectionUri = mongoUri;
if (!mongoUri.includes('authSource=')) {
  const separator = mongoUri.includes('?') ? '&' : '?';
  connectionUri = `${mongoUri}${separator}authSource=admin`;
}

mongoose.connect(connectionUri, {
  serverSelectionTimeoutMS: 5000,
})
  .then(() => console.log('MongoDB connected successfully'))
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    if (err.message.includes('authentication failed') || err.message.includes('bad auth')) {
      console.error('\n Authentication failed. Common fixes:');
      console.error('1. URL-encode special characters in your password');
      console.error('   Run: node test-connection.js to diagnose');
      console.error('   Or manually encode: @=%40, #=%23, %=%25, &=%26, /=%2F, :=%3A, ?=%3F, ==%3D');
      console.error('2. Check your .env file format:');
      console.error('   Correct: MONGO_URI=mongodb://user:pass@host:port/db?authSource=admin');
      console.error('   Wrong:   MONGO_URI="mongodb://..." (no quotes)');
      console.error('3. Verify your username and password are correct');
    }
  });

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
