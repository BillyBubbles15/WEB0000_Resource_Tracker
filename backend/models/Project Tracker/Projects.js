const mongoose = require('mongoose');
const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
require('dotenv').config();
const cron = require('node-cron');

const verifyToken = require('../../middleware/verifyToken');

// Project Schema with proper ID handling
const projectSchema = new mongoose.Schema({
    projectId: { 
        type: String, 
        unique: true,
        default: function() {
            const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
            const randomPart = Math.floor(1000 + Math.random() * 9000);
            const timestamp = Date.now().toString().slice(-4);
            return `PROJ-${datePart}-${randomPart}-${timestamp}`;
        }
    },
    ProjectIncharge: {
        name: { type: String, required: true },
        email: { type: String, required: true },
        phone: { type: String }
    },
    TypeService: { type: String, required: true },
    AssignedGroup: [{
        name: { type: String },
        email: { type: String },
        phone: { type: String }
    }],
    QuotedValue: { type: Number, required: true },
    TotalExpenditure: { type: Number, default: 0 },
    ProjectName: { type: String, required: true, index: true },
    LeadDate: { type: Date, required: true },
    ClientPhone: { type: String, required: true },
    ProjectDescription: { type: String, required: true },
    ClientContactName: { type: String, required: true },
    ClientEmail: { type: String },
    Status: { type: String, required: true },
    Source: { type: String, required: true },
    FollowupDate: { type: Date, required: true },
    Probability: { type: String },
    linkedQuotationNumber: [{ type: String }],
    linkedInvoiceNumber: [{ type: String }],
    lastWeeklyEmailSent: { type: Date },
    CreatedAt: { type: Date, default: Date.now },
    UpdatedAt: { type: Date, default: Date.now }
}, {
    timestamps: { createdAt: 'CreatedAt',updatedAt: 'UpdatedAt' },
    versionKey: false,
    _id: true
});

// Middleware to update UpdatedAt before saving
projectSchema.pre('save', function(next) {
    this.UpdatedAt = Date.now();
    next();
});

const Project = mongoose.model('pt_project_details', projectSchema);

// Email transporter configuration
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Enhanced helper function to send emails to entire team including incharge
async function sendProjectNotification(project, action = 'created') {
    try {
        // Get all unique emails (incharge + assigned group)
        const emails = new Set([
            project.ProjectIncharge.email,
            ...project.AssignedGroup.map(member => member.email)
        ]);

        // Remove any undefined/null emails
        emails.delete(undefined);
        emails.delete(null);

        if (emails.size === 0) {
            console.log('No valid emails found for notification');
            return;
        }

        const actionMap = {
            'created': 'created',
            'updated': 'updated',
            'deleted': 'deleted'
        };

        const actionVerb = actionMap[action] || 'modified';

        const mailOptions = {
            from: `Webinn Resource Tracker <${process.env.EMAIL_USER}>`,
            to: Array.from(emails).join(', '),
            subject: `Project ${project.ProjectName} has been ${actionVerb}`,
            html: `
                <div style="font-family: Arial, sans-serif; line-height: 1.6; max-width: 800px; margin: 0 auto;">
                    <h2 style="color: #2c3e50;">Project ${actionVerb.toUpperCase()} Notification</h2>
                    <p style="font-size: 16px;">The following project has been ${actionVerb} in the system:</p>
                    
                    <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
                        <h3 style="color: #3498db; margin-top: 0;">Project Details</h3>
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd; width: 30%;"><strong>Project ID:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${project.projectId}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Project Name:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${project.ProjectName}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Type of Service:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${project.TypeService}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Status:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${project.Status}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Quoted Value:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${project.QuotedValue.toLocaleString()}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Total Expenditure:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${project.TotalExpenditure ? project.TotalExpenditure.toLocaleString() : '0'}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Probability:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${project.Probability || 'Not specified'}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Project Description:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${project.ProjectDescription}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Client Contact:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">
                                    ${project.ClientContactName}<br>
                                    ${project.ClientPhone}<br>
                                    ${project.ClientEmail || 'No email provided'}
                                </td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Lead Date:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(project.LeadDate).toLocaleDateString()}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Next Follow-up:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(project.FollowupDate).toLocaleDateString()}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Source:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${project.Source || 'Not specified'}</td>
                            </tr>
                        </table>
                    </div>
                    
                    <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
                        <h3 style="color: #3498db; margin-top: 0;">Team Information</h3>
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd; width: 30%;"><strong>Project Incharge:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">
                                    ${project.ProjectIncharge.name}<br>
                                    ${project.ProjectIncharge.email}<br>
                                    ${project.ProjectIncharge.phone || 'No phone provided'}
                                </td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Assigned Team:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">
                                    <ul style="margin: 0; padding-left: 20px;">
                                        ${project.AssignedGroup.map(member => `
                                            <li>
                                                ${member.name}<br>
                                                ${member.email}<br>
                                                ${member.phone || 'No phone provided'}
                                            </li>
                                        `).join('')}
                                    </ul>
                                </td>
                            </tr>
                        </table>
                    </div>
                    
                    <div style="margin-top: 30px; font-size: 14px; color: #7f8c8d;">
                        <p>This is an automated notification. Please do not reply to this email.</p>
                        <p>If you believe you received this email in error or have any questions, please contact your system administrator.</p>
                    </div>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
    } catch (error) {
        console.error('Error sending notification emails:', error);
    }
}

router.post('/project', verifyToken, async (req, res) => {
    try {
        const { ProjectIncharge, TypeService, AssignedGroup, QuotedValue, TotalExpenditure, ProjectName, 
                LeadDate, ClientPhone, ProjectDescription, ClientContactName, ClientEmail, Status, 
                Source, FollowupDate, Probability, linkedQuotationNumber, linkedInvoiceNumber } = req.body;

        // Enhanced validation
        if (!ProjectIncharge || !TypeService || !QuotedValue || !ProjectName || 
            !LeadDate || !ClientPhone || !ClientContactName || !Status || !Source || 
            !FollowupDate || !ProjectDescription) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        // Create the project document
        const newProject = new Project({
            ProjectIncharge: {
                name: `${ProjectIncharge.firstName} ${ProjectIncharge.lastName}`,
                email: ProjectIncharge.email,
                phone: ProjectIncharge.phone
            },
            TypeService,
            AssignedGroup: AssignedGroup.map(member => ({
                name: `${member.firstName} ${member.lastName}`,
                email: member.email,
                phone: member.phone
            })),
            QuotedValue: parseFloat(QuotedValue.toString().replace(/,/g, '')),
            TotalExpenditure: TotalExpenditure ? parseFloat(TotalExpenditure.toString().replace(/,/g, '')) : 0,
            ProjectName,
            LeadDate: new Date(LeadDate),
            ClientPhone,
            ProjectDescription,
            ClientContactName,
            ClientEmail,
            Status,
            Source,
            FollowupDate: new Date(FollowupDate),
            Probability,
            linkedQuotationNumber: Array.isArray(linkedQuotationNumber) 
                ? linkedQuotationNumber.filter(Boolean) 
                : (linkedQuotationNumber ? [linkedQuotationNumber] : []),
            linkedInvoiceNumber: Array.isArray(linkedInvoiceNumber) 
                ? linkedInvoiceNumber.filter(Boolean) 
                : (linkedInvoiceNumber ? [linkedInvoiceNumber] : [])
        });

        // Save with error handling
        let savedProject;
        try {
            savedProject = await newProject.save();
        } catch (saveError) {
            if (saveError.code === 11000) {
                // If duplicate key error, retry once with new projectId
                newProject.projectId = undefined; // Let it generate a new one
                savedProject = await newProject.save();
            } else {
                throw saveError;
            }
        }

        // Send notifications
        await sendProjectNotification(savedProject, 'created');

        res.status(201).json(savedProject);
    } catch (error) {
        console.error('Error creating project:', error);
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({ 
                message: 'Validation error', 
                errors 
            });
        }
        res.status(500).json({ 
            message: 'Server error', 
            error: error.message 
        });
    }
});

// Get all projects with optional filtering
router.get('/project', verifyToken, async (req, res) => {
    try {
        const { status, search } = req.query;
        const query = {};

        if (status) {
            query.Status = status;
        }

        if (search) {
            query.$or = [
                { ProjectName: { $regex: search, $options: 'i' } },
                { projectId: { $regex: search, $options: 'i' } },
                { ClientContactName: { $regex: search, $options: 'i' } },
                { ProjectDescription: { $regex: search, $options: 'i' } }
            ];
        }

        const projects = await Project.find(query).sort({ CreatedAt: -1 });
        res.json(projects);
    } catch (error) {
        console.error('Error fetching projects:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get a single project by ID
router.get('/project/:id', verifyToken, async (req, res) => {
    try {
        const project = await Project.findOne({ 
            $or: [
                { _id: req.params.id },
                { projectId: req.params.id }
            ] 
        });
        
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }
        res.json(project);
    } catch (error) {
        console.error('Error fetching project:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Update a project
router.put('/project/:id', verifyToken, async (req, res) => {
    try {
        const { ProjectIncharge, TypeService, AssignedGroup, QuotedValue, TotalExpenditure, ProjectName, 
               LeadDate, ClientPhone, ProjectDescription, ClientContactName, ClientEmail, 
               Status, Source, FollowupDate, Probability, linkedQuotationNumber, linkedInvoiceNumber } = req.body;

        // Validate assigned group members
        if (AssignedGroup && AssignedGroup.length > 0) {
            for (const member of AssignedGroup) {
                if (!member.email) {
                    return res.status(400).json({ 
                        message: 'All assigned group members must have an email' 
                    });
                }
            }
        }

        const updateData = {
            ProjectIncharge: {
                name: `${ProjectIncharge.firstName} ${ProjectIncharge.lastName}`,
                email: ProjectIncharge.email,
                phone: ProjectIncharge.phone
            },
            TypeService,
            AssignedGroup: AssignedGroup.map(member => ({
                name: `${member.firstName} ${member.lastName}`,
                email: member.email,
                phone: member.phone
            })),
            QuotedValue: parseFloat(QuotedValue.toString().replace(/,/g, '')),
            TotalExpenditure: TotalExpenditure ? parseFloat(TotalExpenditure.toString().replace(/,/g, '')) : 0,
            ProjectName,
            LeadDate: new Date(LeadDate),
            ClientPhone,
            ProjectDescription,
            ClientContactName,
            ClientEmail,
            Status,
            Source,
            FollowupDate: new Date(FollowupDate),
            Probability,
            linkedQuotationNumber: Array.isArray(linkedQuotationNumber) 
                ? linkedQuotationNumber.filter(Boolean) 
                : (linkedQuotationNumber ? [linkedQuotationNumber] : []),
            linkedInvoiceNumber: Array.isArray(linkedInvoiceNumber) 
                ? linkedInvoiceNumber.filter(Boolean) 
                : (linkedInvoiceNumber ? [linkedInvoiceNumber] : []),
            UpdatedAt: Date.now()
        };

        const updatedProject = await Project.findOneAndUpdate(
            { 
                $or: [
                    { _id: req.params.id },
                    { projectId: req.params.id }
                ] 
            },
            updateData,
            { new: true, runValidators: true }
        );

        if (!updatedProject) {
            return res.status(404).json({ message: 'Project not found' });
        }

        // Email notification removed for PUT updates to avoid spam

        res.json(updatedProject);
    } catch (error) {
        console.error('Error updating project:', error);
        if (error.code === 11000) {
            res.status(400).json({ message: 'Project with this name already exists' });
        } else {
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
});

// Update project status only (no email notification)
router.patch('/project/:id/status', verifyToken, async (req, res) => {
    try {
        const { Status, Probability } = req.body;

        if (!Status) {
            return res.status(400).json({ message: 'Status is required' });
        }

        const updateData = {
            Status,
            UpdatedAt: Date.now()
        };

        // Only add Probability if Status is Pending
        if (Status === 'Pending' && Probability) {
            updateData.Probability = Probability;
        } else if (Status !== 'Pending') {
            // Clear Probability if status is not Pending
            updateData.Probability = '';
        }

        // Reset lastWeeklyEmailSent if status changes from In-Progress to something else
        const currentProject = await Project.findOne({
            $or: [
                { _id: req.params.id },
                { projectId: req.params.id }
            ]
        });

        if (currentProject && currentProject.Status === 'In-Progress' && Status !== 'In-Progress') {
            updateData.lastWeeklyEmailSent = null;
        }

        const updatedProject = await Project.findOneAndUpdate(
            { 
                $or: [
                    { _id: req.params.id },
                    { projectId: req.params.id }
                ] 
            },
            updateData,
            { new: true, runValidators: true }
        );

        if (!updatedProject) {
            return res.status(404).json({ message: 'Project not found' });
        }

        res.json(updatedProject);
    } catch (error) {
        console.error('Error updating project status:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Delete a project
router.delete('/project/:id', verifyToken, async (req, res) => {
    try {
        const projectToDelete = await Project.findOne({ 
            $or: [
                { _id: req.params.id },
                { projectId: req.params.id }
            ] 
        });
        
        if (!projectToDelete) {
            return res.status(404).json({ message: 'Project not found' });
        }

        await Project.deleteOne({ _id: projectToDelete._id });
        
        // Send deletion notification to entire team including incharge
        await sendProjectNotification(projectToDelete, 'deleted');
        
        res.json({ message: 'Project deleted successfully' });
    } catch (error) {
        console.error('Error deleting project:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});


// Add this function to your backend code (routes file)
async function checkAndHandleFollowups() {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        // Find projects where followup date is today and status is not "Completed"
        const projects = await Project.find({
            FollowupDate: {
                $gte: today,
                $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000) // Next day
            },
            Status: { $ne: "Completed" }
        });

        for (const project of projects) {
            // Send notification email
            await sendFollowupNotification(project);
            
            // Push followup date 7 days ahead
            const newFollowupDate = new Date(project.FollowupDate);
            newFollowupDate.setDate(newFollowupDate.getDate() + 7);
            
            // Update the project
            await Project.updateOne(
                { _id: project._id },
                { $set: { FollowupDate: newFollowupDate } }
            );
        }
    } catch (error) {
        console.error('Error in followup handling:', error);
    }
}

// Add this email sending function
async function sendFollowupNotification(project) {
    try {
        // Get all unique emails (incharge + assigned group)
        const emails = new Set([
            project.ProjectIncharge.email,
            ...project.AssignedGroup.map(member => member.email)
        ]);

        // Remove any undefined/null emails
        emails.delete(undefined);
        emails.delete(null);

        if (emails.size === 0) {
            console.log('No valid emails found for followup notification');
            return;
        }

        const mailOptions = {
            from: `Webinn Resource Tracker <${process.env.EMAIL_USER}>`,
            to: Array.from(emails).join(', '),
            subject: `Followup Reminder for Project: ${project.ProjectName}`,
            html: `
                <div style="font-family: Arial, sans-serif; line-height: 1.6; max-width: 800px; margin: 0 auto;">
                    <h2 style="color: #2c3e50;">Project Followup Reminder</h2>
                    <p style="font-size: 16px;">This is a reminder that today is the followup date for the following project:</p>
                    
                    <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
                        <h3 style="color: #3498db; margin-top: 0;">Project Details</h3>
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd; width: 30%;"><strong>Project ID:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${project.projectId}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Project Name:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${project.ProjectName}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Status:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${project.Status}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Next Follow-up:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(project.FollowupDate).toLocaleDateString()}</td>
                            </tr>
                        </table>
                    </div>
                    
                    <div style="margin-top: 20px; padding: 15px; background-color: #e8f4fd; border-radius: 5px;">
                        <p style="margin: 0;">The followup date has been automatically extended by 7 days. Please update the project status if needed.</p>
                    </div>
                    
                    <div style="margin-top: 30px; font-size: 14px; color: #7f8c8d;">
                        <p>This is an automated notification. Please do not reply to this email.</p>
                    </div>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
    } catch (error) {
        console.error('Error sending followup notification:', error);
    }
}

// Function to send weekly emails for In-Progress projects
async function sendWeeklyInProgressEmails() {
    try {
        const today = new Date();
        const sevenDaysAgo = new Date(today);
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        
        // Find all In-Progress projects that either:
        // 1. Have never received a weekly email (lastWeeklyEmailSent is null/undefined)
        // 2. Last received a weekly email more than 7 days ago
        const projects = await Project.find({
            Status: 'In-Progress',
            $or: [
                { lastWeeklyEmailSent: { $exists: false } },
                { lastWeeklyEmailSent: null },
                { lastWeeklyEmailSent: { $lt: sevenDaysAgo } }
            ]
        });

        console.log(`Found ${projects.length} In-Progress projects for weekly email notification`);

        for (const project of projects) {
            await sendWeeklyInProgressNotification(project);
            
            // Update lastWeeklyEmailSent to today
            await Project.updateOne(
                { _id: project._id },
                { $set: { lastWeeklyEmailSent: today } }
            );
        }
    } catch (error) {
        console.error('Error in weekly In-Progress email check:', error);
    }
}

// Function to send weekly email for a single In-Progress project
async function sendWeeklyInProgressNotification(project) {
    try {
        // Get all unique emails (incharge + assigned group)
        const emails = new Set([
            project.ProjectIncharge.email,
            ...project.AssignedGroup.map(member => member.email)
        ]);

        // Remove any undefined/null emails
        emails.delete(undefined);
        emails.delete(null);

        if (emails.size === 0) {
            console.log('No valid emails found for weekly In-Progress notification');
            return;
        }

        const mailOptions = {
            from: `Webinn Resource Tracker <${process.env.EMAIL_USER}>`,
            to: Array.from(emails).join(', '),
            subject: `Weekly Update: Project ${project.ProjectName} - In-Progress Status`,
            html: `
                <div style="font-family: Arial, sans-serif; line-height: 1.6; max-width: 800px; margin: 0 auto;">
                    <h2 style="color: #2c3e50;">Weekly In-Progress Project Update</h2>
                    <p style="font-size: 16px;">This is a weekly reminder that the following project is still in progress:</p>
                    
                    <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
                        <h3 style="color: #3498db; margin-top: 0;">Project Details</h3>
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd; width: 30%;"><strong>Project ID:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${project.projectId}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Project Name:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${project.ProjectName}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Type of Service:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${project.TypeService}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Status:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><span style="background-color: #3498db; color: white; padding: 4px 8px; border-radius: 3px;">In-Progress</span></td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Quoted Value:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">₹${project.QuotedValue?.toLocaleString('en-IN') || 'N/A'}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Total Expenditure:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">₹${project.TotalExpenditure?.toLocaleString('en-IN') || '0'}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Project Incharge:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${project.ProjectIncharge.name}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>Next Follow-up:</strong></td>
                                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(project.FollowupDate).toLocaleDateString('en-IN')}</td>
                            </tr>
                        </table>
                    </div>
                    
                    <div style="margin-top: 20px; padding: 15px; background-color: #fff3cd; border-left: 4px solid #ffc107; border-radius: 5px;">
                        <p style="margin: 0; font-weight: bold; color: #856404;">Action Required:</p>
                        <p style="margin: 5px 0 0 0;">Please review the project status and update if necessary. This is an automated weekly reminder for all In-Progress projects.</p>
                    </div>
                    
                    <div style="margin-top: 30px; font-size: 14px; color: #7f8c8d;">
                        <p>This is an automated weekly notification. Please do not reply to this email.</p>
                    </div>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`Weekly In-Progress email sent for project: ${project.ProjectName}`);
    } catch (error) {
        console.error('Error sending weekly In-Progress notification:', error);
    }
}

// Schedule the followup check to run every day at 8 AM
cron.schedule('0 8 * * *', () => {
    console.log('Running daily followup check...');
    checkAndHandleFollowups();
});

// Schedule weekly In-Progress email check to run every Monday at 9 AM
cron.schedule('0 9 * * 1', () => {
    console.log('Running weekly In-Progress email check...');
    sendWeeklyInProgressEmails();
});

router.use((req, res, next) => { 
    const acceptHeader = req.headers.accept || ''; 
   
    if (acceptHeader.includes('text/html')) { 
      return res.send(`
        <html>
          <head>
            <title>Access Restricted</title>
            <style>
              body {
                font-family: 'Arial', sans-serif;
                background-color: #f5f5f5;
                margin: 0;
                padding: 0;
                display: flex;
                justify-content: center;
                align-items: center;
                height: 100vh;
                text-align: center;
              }
              .container {
                background-color: black;
                padding: 2rem;
                border-radius: 8px;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
                max-width: 500px;
              }
              h1 {
                color: #e74c3c;
                margin-bottom: 1rem;
              }
              p {
                color: #f5f5f5;
                margin-bottom: 1.5rem;
              }
              img {
                max-width: 200px;
                margin-bottom: 1.5rem;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <img src="data:image/png;base64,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" alt="Access Restricted">
              <h1>Access Restricted</h1>
              <p>This endpoint is for API access only. Please use the appropriate client application to interact with this service.</p>
              <p>If you believe you're seeing this message in error, please contact your system administrator.</p>
            </div>
          </body>
        </html>
      `); 
    }
    next();
  });

module.exports = router;