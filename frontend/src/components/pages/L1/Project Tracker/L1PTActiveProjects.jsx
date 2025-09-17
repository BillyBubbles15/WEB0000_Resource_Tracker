import React, { useState, useEffect, useCallback } from 'react';
import { useSnackbar } from 'notistack';
import axios from 'axios';

import { FaPlus, FaTrash, FaToggleOn, FaToggleOff } from 'react-icons/fa';
import L1Layout from '../../Navbar/L1/L1Layout';

const L1PTActiveProjects = () => {
    const { enqueueSnackbar } = useSnackbar();
    const apiBaseUrl = process.env.REACT_APP_BASE_URL;
    const Token = localStorage.getItem('token');

    const [projects, setProjects] = useState([]);
    const [newProjectName, setNewProjectName] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isCreating, setIsCreating] = useState(false);

    // Fetch all active projects
    const fetchProjects = useCallback(async () => {
        try {
            setIsLoading(true);
            const response = await axios.get(`${apiBaseUrl}/api/active-projects`, {
                headers: {
                    Authorization: `Bearer ${Token}`
                }
            });
            setProjects(response.data);
        } catch (error) {
            console.error('Error fetching projects:', error);
            enqueueSnackbar('Failed to fetch projects', { variant: 'error' });
        } finally {
            setIsLoading(false);
        }
    }, [apiBaseUrl, Token, enqueueSnackbar]);

    useEffect(() => {
        fetchProjects();
    }, [fetchProjects]);

    // Create new project
    const handleCreateProject = async (e) => {
        e.preventDefault();
        
        if (!newProjectName.trim()) {
            enqueueSnackbar('Please enter a project name', { variant: 'error' });
            return;
        }

        try {
            setIsCreating(true);
            const response = await axios.post(`${apiBaseUrl}/api/active-projects`, {
                projectName: newProjectName.trim()
            }, {
                headers: {
                    Authorization: `Bearer ${Token}`
                }
            });
            
            setProjects(prev => [response.data, ...prev]);
            setNewProjectName('');
            enqueueSnackbar('Project created successfully!', { variant: 'success' });
        } catch (error) {
            console.error('Error creating project:', error);
            const errorMessage = error.response?.data?.error || 'Failed to create project';
            enqueueSnackbar(errorMessage, { variant: 'error' });
        } finally {
            setIsCreating(false);
        }
    };

    // Toggle project status
    const handleToggleStatus = async (projectId, currentStatus) => {
        try {
            const newStatus = currentStatus === 1 ? 0 : 1;
            const response = await axios.put(`${apiBaseUrl}/api/active-projects/${projectId}`, {
                isActive: newStatus
            }, {
                headers: {
                    Authorization: `Bearer ${Token}`
                }
            });

            setProjects(prev => 
                prev.map(project => 
                    project._id === projectId 
                        ? { ...project, isActive: newStatus, updatedAt: response.data.updatedAt }
                        : project
                )
            );
            
            const statusText = newStatus === 1 ? 'activated' : 'deactivated';
            enqueueSnackbar(`Project ${statusText} successfully!`, { variant: 'success' });
        } catch (error) {
            console.error('Error updating project status:', error);
            enqueueSnackbar('Failed to update project status', { variant: 'error' });
        }
    };

    // Delete project
    const handleDeleteProject = async (projectId, projectName) => {
        if (!window.confirm(`Are you sure you want to delete "${projectName}"?`)) {
            return;
        }

        try {
            await axios.delete(`${apiBaseUrl}/api/active-projects/${projectId}`, {
                headers: {
                    Authorization: `Bearer ${Token}`
                }
            });

            setProjects(prev => prev.filter(project => project._id !== projectId));
            enqueueSnackbar('Project deleted successfully!', { variant: 'success' });
        } catch (error) {
            console.error('Error deleting project:', error);
            enqueueSnackbar('Failed to delete project', { variant: 'error' });
        }
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <L1Layout activePage="L1_PT_Active_Projects">
            <div className="w-[77%] ml-[20%] relative top-8">
                {/* Header */}
                <div className='p-6 bg-gradient-to-r from-blue-600 to-blue-800 text-white rounded-lg shadow-md mb-6'>
                    <h1 className='text-3xl font-bold'>Active Projects Management</h1>
                    <p className='mt-2 opacity-90'>Create and manage your project status with toggle controls.</p>
                </div>

                {/* Create New Project Form */}
                <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                    <h2 className="text-lg font-semibold text-gray-800 mb-4">Create New Project</h2>
                    <form onSubmit={handleCreateProject} className="flex gap-4">
                        <div className="flex-1">
                            <input
                                type="text"
                                value={newProjectName}
                                onChange={(e) => setNewProjectName(e.target.value)}
                                placeholder="Enter project name..."
                                className="w-full px-4 py-2 border border-gray-300 rounded-md shadow-md focus:ring-blue-500 focus:border-blue-500 outline-none"
                                disabled={isCreating}
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={isCreating || !newProjectName.trim()}
                            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2 transition-colors shadow-md"
                        >
                            <FaPlus size={16} />
                            {isCreating ? 'Creating...' : 'Create Project'}
                        </button>
                    </form>
                </div>

                {/* Projects Table */}
                <div className="bg-white rounded-lg shadow-md overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200">
                        <h2 className="text-lg font-semibold text-gray-800">All Projects ({projects.length})</h2>
                    </div>
                    
                    {isLoading ? (
                        <div className="p-8 text-center">
                            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                            <p className="text-gray-500 mt-2">Loading projects...</p>
                        </div>
                    ) : projects.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">
                            <p>No projects found. Create your first project above!</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border border-gray-400">
                                            Project Name
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border border-gray-400">
                                            Status
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border border-gray-400">
                                            Created
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border border-gray-400">
                                            Last Updated
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border border-gray-400">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {projects.map((project) => (
                                        <tr key={project._id} className="odd:bg-gray-200 hover:bg-blue-200">
                                            <td className="px-4 py-3 border border-gray-400 whitespace-nowrap">
                                                <div className="text-sm font-medium text-gray-900">
                                                    {project.projectName}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 border border-gray-400 whitespace-nowrap">
                                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                                    project.isActive === 1 
                                                        ? 'bg-green-100 text-green-800' 
                                                        : 'bg-red-100 text-red-800'
                                                }`}>
                                                    {project.isActive === 1 ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 border border-gray-400 whitespace-nowrap text-sm text-gray-500">
                                                {formatDate(project.createdAt)}
                                            </td>
                                            <td className="px-4 py-3 border border-gray-400 whitespace-nowrap text-sm text-gray-500">
                                                {formatDate(project.updatedAt)}
                                            </td>
                                            <td className="px-4 py-3 border border-gray-400 whitespace-nowrap text-sm font-medium">
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() => handleToggleStatus(project._id, project.isActive)}
                                                        className={`p-2 rounded-md transition-colors ${
                                                            project.isActive === 1
                                                                ? 'text-green-600 hover:bg-green-100'
                                                                : 'text-red-600 hover:bg-red-100'
                                                        }`}
                                                        title={project.isActive === 1 ? 'Deactivate' : 'Activate'}
                                                    >
                                                        {project.isActive === 1 ? (
                                                            <FaToggleOn size={20} />
                                                        ) : (
                                                            <FaToggleOff size={20} />
                                                        )}
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteProject(project._id, project.projectName)}
                                                        className="p-2 text-red-600 hover:bg-red-100 rounded-md transition-colors"
                                                        title="Delete Project"
                                                    >
                                                        <FaTrash size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
                <br /><br /><br /><br />
            </div>
        </L1Layout>
    );
};

export default L1PTActiveProjects;
