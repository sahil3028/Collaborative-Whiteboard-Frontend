import React, { useState, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import { 
  LogOut, 
  Search, 
  Plus, 
  Users, 
  Calendar, 
  Settings,
  Menu,
  X,
  User,
  Bell,
  LayoutGrid,
  FileText,
  Share2,
  Link,
  Clock,
  CalendarDays
} from 'lucide-react'
import { logout } from '../../store/slices/authSlice.js'
import { createWhiteboard } from '../../store/slices/whiteboardSlice.js'
import { whiteboardAPI } from '../../services/whiteboardAPI.js'
import Logo from '../common/Logo.jsx'
import UserProfileModal from '../common/UserProfileModal.jsx'

const Dashboard = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [newWhiteboardDropdownOpen, setNewWhiteboardDropdownOpen] = useState(false)
  const [profileModalOpen, setProfileModalOpen] = useState(false)
  const [recentWhiteboards, setRecentWhiteboards] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState([])
  const [statsLoading, setStatsLoading] = useState(true)
  const dropdownRef = useRef(null)

  // Function to fetch recent whiteboards
  const fetchRecentWhiteboards = async () => {
    try {
      const response = await whiteboardAPI.getRecentWhiteboards()
      if (response.success) {
        setRecentWhiteboards(response.data.recentWhiteboards)
      } else {
        console.error('Failed to fetch recent whiteboards:', response)
      }
    } catch (error) {
      console.error('Error fetching recent whiteboards:', error)
    }
  }

  // Function to fetch dashboard stats
  const fetchDashboardStats = async () => {
    try {
      const response = await whiteboardAPI.getDashboardStats()
      if (response.success) {
        const statsData = response.data.stats
        const formattedStats = [
          {
            title: 'Total Whiteboards',
            value: statsData.totalWhiteboards.value.toString(),
            icon: LayoutGrid,
            color: 'bg-blue-500',
            change: statsData.totalWhiteboards.change
          },
          {
            title: 'Active Collaborators',
            value: statsData.activeCollaborators.value.toString(),
            icon: Users,
            color: 'bg-green-500',
            change: statsData.activeCollaborators.change
          },
          {
            title: 'Recent Sessions',
            value: statsData.recentSessions.value.toString(),
            icon: Calendar,
            color: 'bg-purple-500',
            change: statsData.recentSessions.change
          },
          {
            title: 'Shared Documents',
            value: statsData.sharedDocuments.value.toString(),
            icon: FileText,
            color: 'bg-orange-500',
            change: statsData.sharedDocuments.change
          }
        ]
        setStats(formattedStats)
      } else {
        console.error('Failed to fetch dashboard stats:', response)
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error)
    }
  }

  // Fetch recent whiteboards and stats
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true)
        setStatsLoading(true)
        
        // Fetch both recent whiteboards and stats in parallel
        await Promise.all([
          fetchRecentWhiteboards(),
          fetchDashboardStats()
        ])
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error)
        toast.error('Failed to load dashboard data')
      } finally {
        setLoading(false)
        setStatsLoading(false)
      }
    }

    fetchDashboardData()
  }, [])

  const handleLogout = async () => {
    try {
      await dispatch(logout()).unwrap()
      toast.success('Logged out successfully')
      navigate('/login')
    } catch (error) {
      toast.error('Logout failed')
    }
  }

  const handleStartInstantWhiteboard = async () => {
    try {
      const response = await dispatch(createWhiteboard('Instant Whiteboard')).unwrap()
      setNewWhiteboardDropdownOpen(false)
      toast.success('Whiteboard created successfully!')
      
      // Refresh recent whiteboards after creating a new one
      await fetchRecentWhiteboards()
      await fetchDashboardStats()
      
      // Dispatch custom event to notify other components
      window.dispatchEvent(new CustomEvent('whiteboard-created', {
        detail: { shareId: response.shareId }
      }));
      
      // Navigate to the whiteboard with the share popup
      navigate(`/whiteboard/${response.shareId}`)
    } catch (error) {
      toast.error('Failed to create whiteboard')
    }
  }

  const handleOpenWhiteboard = (shareId) => {
    navigate(`/whiteboard/${shareId}`)
  }

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setNewWhiteboardDropdownOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  // Listen for whiteboard deletion events and refresh data
  useEffect(() => {
    const handleWhiteboardDeleted = () => {
      // Refresh data when a whiteboard is deleted
      fetchRecentWhiteboards()
      fetchDashboardStats()
    }

    const handleWhiteboardCreated = () => {
      // Refresh data when a whiteboard is created
      fetchRecentWhiteboards()
      fetchDashboardStats()
    }

    // Add event listeners for whiteboard events
    window.addEventListener('whiteboard-deleted', handleWhiteboardDeleted)
    window.addEventListener('whiteboard-created', handleWhiteboardCreated)
    
    return () => {
      window.removeEventListener('whiteboard-deleted', handleWhiteboardDeleted)
      window.removeEventListener('whiteboard-created', handleWhiteboardCreated)
    }
  }, [])


     return (
     <div className="h-screen bg-secondary-50">
      {/* Header */}
             <header className="bg-white shadow-sm border-b border-secondary-200">
         <div className="max-w-7xl mx-auto px-0">
           <div className="flex justify-between items-center h-16">
                         {/* Logo and Menu */}
             <div className="flex items-center">
               <button
                 onClick={() => setSidebarOpen(!sidebarOpen)}
                 className="p-2 rounded-md text-secondary-400 hover:text-secondary-500 hover:bg-secondary-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500 lg:hidden"
               >
                 {sidebarOpen ? (
                   <X className="h-6 w-6" />
                 ) : (
                   <Menu className="h-6 w-6" />
                 )}
               </button>
                               <div className="ml-0">
                  <Logo className="h-8" />
                </div>
             </div>

            {/* Search */}
            <div className="flex-1 max-w-lg mx-4 hidden md:block">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-secondary-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search whiteboards..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 border border-secondary-300 rounded-md leading-5 bg-white placeholder-secondary-500 focus:outline-none focus:placeholder-secondary-400 focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>

            {/* User Menu */}
            <div className="flex items-center space-x-4 mr-0">
              <button className="p-2 text-secondary-400 hover:text-secondary-500 hover:bg-secondary-100 rounded-md">
                <Bell className="h-6 w-6" />
              </button>
              <div className="relative">
                <button 
                  onClick={() => setProfileModalOpen(true)}
                  className="flex items-center space-x-3 hover:bg-secondary-100 rounded-lg p-2 transition-colors duration-200"
                >
                  <div className="flex flex-col items-end">
                    <p className="text-sm font-medium text-secondary-900">
                      {user?.firstName} {user?.lastName}
                    </p>
                    <p className="text-xs text-secondary-500">
                      @{user?.username}
                    </p>
                  </div>
                  <div className="h-8 w-8 rounded-full bg-primary-600 flex items-center justify-center">
                    <User className="h-5 w-5 text-white" />
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
                 {/* Sidebar */}
         <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0`}>
           <div className="h-full flex flex-col">
             <div className="flex-1 flex flex-col pt-3 pb-2 overflow-y-auto">
               <nav className="mt-3 flex-1 px-2 space-y-1">
                <a href="#" className="bg-primary-100 border-primary-500 text-primary-700 group flex items-center px-2 py-2 text-sm font-medium rounded-md border-r-2">
                  <LayoutGrid className="mr-3 h-6 w-6" />
                  Dashboard
                </a>
                <a href="#" className="text-secondary-600 hover:bg-secondary-50 hover:text-secondary-900 group flex items-center px-2 py-2 text-sm font-medium rounded-md">
                  <FileText className="mr-3 h-6 w-6" />
                  My Whiteboards
                </a>
                <a href="#" className="text-secondary-600 hover:bg-secondary-50 hover:text-secondary-900 group flex items-center px-2 py-2 text-sm font-medium rounded-md">
                  <Share2 className="mr-3 h-6 w-6" />
                  Shared with Me
                </a>
                <a href="#" className="text-secondary-600 hover:bg-secondary-50 hover:text-secondary-900 group flex items-center px-2 py-2 text-sm font-medium rounded-md">
                  <Users className="mr-3 h-6 w-6" />
                  Collaborators
                </a>
                <a href="#" className="text-secondary-600 hover:bg-secondary-50 hover:text-secondary-900 group flex items-center px-2 py-2 text-sm font-medium rounded-md">
                  <Settings className="mr-3 h-6 w-6" />
                  Settings
                </a>
              </nav>
            </div>
          </div>
        </div>

                 {/* Main Content */}
         <div className="flex-1 overflow-hidden">
           <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8 h-full overflow-y-auto">
             {/* Welcome Section */}
             <div className="px-4 sm:px-0">
               <h2 className="text-2xl font-bold text-secondary-900">
                 Welcome back, {user?.firstName}! 👋
               </h2>
               <p className="mt-2 text-sm text-secondary-600">
                 Here's what's happening with your whiteboards today.
               </p>
             </div>

             {/* Stats Grid */}
             <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {statsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
                  <span className="ml-2 text-secondary-600">Loading statistics...</span>
                </div>
              ) : stats.length > 0 ? (
                stats.map((stat) => (
                  <div key={stat.title} className="bg-white overflow-hidden shadow rounded-lg">
                    <div className="p-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0">
                          <div className={`inline-flex items-center justify-center h-8 w-8 rounded-md ${stat.color} text-white`}>
                            <stat.icon className="h-5 w-5" />
                          </div>
                        </div>
                        <div className="ml-4 w-0 flex-1">
                          <dl>
                            <dt className="text-sm font-medium text-secondary-500 truncate">
                              {stat.title}
                            </dt>
                            <dd className="flex items-baseline">
                              <div className="text-2xl font-semibold text-secondary-900">
                                {stat.value}
                              </div>
                              <div className="ml-2 flex items-baseline text-sm font-semibold text-green-600">
                                {stat.change}
                              </div>
                            </dd>
                          </dl>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-secondary-500">
                  <p>No statistics data available.</p>
                </div>
              )}
            </div>

                         {/* Quick Actions */}
             <div className="mt-6">
               <div className="bg-white shadow rounded-lg">
                 <div className="px-4 py-5 sm:p-6">
                   <h3 className="text-lg leading-6 font-medium text-secondary-900">
                     Quick Actions
                   </h3>
                   <div className="mt-4 flex space-x-4">
                    {/* New Whiteboard Dropdown */}
                    <div className="relative" ref={dropdownRef}>
                      <button 
                        onClick={() => setNewWhiteboardDropdownOpen(!newWhiteboardDropdownOpen)}
                        className="btn-primary flex items-center"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        New Whiteboard
                        <svg className="ml-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                      
                      {/* Dropdown Menu */}
                      {newWhiteboardDropdownOpen && (
                        <div className="absolute top-full left-0 mt-1 w-64 bg-white rounded-lg shadow-lg border border-secondary-200 z-10">
                          <div className="py-1">
                            <button className="w-full px-4 py-3 text-left hover:bg-secondary-50 flex items-center">
                              <Link className="h-5 w-5 mr-3 text-secondary-600" />
                              <div>
                                <div className="font-medium text-secondary-900">Create a whiteboard for later</div>
                                <div className="text-sm text-secondary-500">Get a link you can share</div>
                              </div>
                            </button>
                            <button 
                              onClick={handleStartInstantWhiteboard}
                              className="w-full px-4 py-3 text-left hover:bg-secondary-50 flex items-center"
                            >
                              <Clock className="h-5 w-5 mr-3 text-secondary-600" />
                              <div>
                                <div className="font-medium text-secondary-900">Start an instant whiteboard</div>
                                <div className="text-sm text-secondary-500">Begin drawing right away</div>
                              </div>
                            </button>
                            <button className="w-full px-4 py-3 text-left hover:bg-secondary-50 flex items-center">
                              <CalendarDays className="h-5 w-5 mr-3 text-secondary-600" />
                              <div>
                                <div className="font-medium text-secondary-900">Schedule in Google Calendar</div>
                                <div className="text-sm text-secondary-500">Plan for a specific time</div>
                              </div>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <button className="btn-outline flex items-center">
                      <Share2 className="h-4 w-4 mr-2" />
                      Share Existing
                    </button>
                    <button className="btn-secondary flex items-center">
                      <Users className="h-4 w-4 mr-2" />
                      Invite Collaborators
                    </button>
                  </div>
                </div>
              </div>
            </div>

                         {/* Recent Whiteboards */}
             <div className="mt-6">
               <div className="bg-white shadow rounded-lg">
                 <div className="px-4 py-5 sm:p-6">
                   <div className="flex justify-between items-center">
                     <h3 className="text-lg leading-6 font-medium text-secondary-900">
                       Recent Whiteboards
                     </h3>
                     <button
                       onClick={() => {
                         fetchRecentWhiteboards()
                         fetchDashboardStats()
                       }}
                       className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                     >
                       Refresh
                     </button>
                   </div>
                   <div className="mt-4 space-y-2">
                     {loading ? (
                       <div className="flex items-center justify-center py-8">
                         <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
                         <span className="ml-2 text-secondary-600">Loading recent whiteboards...</span>
                       </div>
                     ) : recentWhiteboards.length > 0 ? (
                       recentWhiteboards.map((whiteboard) => (
                         <div key={whiteboard.id} className="flex items-center justify-between p-3 border border-secondary-200 rounded-lg hover:bg-secondary-50 transition-colors">
                           <div className="flex items-center space-x-3">
                             <div className="text-xl">📋</div>
                             <div>
                               <h4 className="text-sm font-medium text-secondary-900">
                                 {whiteboard.title}
                               </h4>
                               <p className="text-xs text-secondary-500">
                                 {whiteboard.timeAgo} • {whiteboard.collaboratorCount} collaborators
                               </p>
                             </div>
                           </div>
                           <button 
                             onClick={() => handleOpenWhiteboard(whiteboard.shareId)}
                             className="btn-outline text-xs px-2 py-1"
                           >
                             Open
                           </button>
                         </div>
                       ))
                     ) : (
                       <div className="text-center py-8 text-secondary-500">
                         <p>No recent whiteboards found.</p>
                         <p className="text-sm mt-1">Create your first whiteboard to get started!</p>
                       </div>
                     )}
                   </div>
                 </div>
               </div>
             </div>

            
          </main>
        </div>
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-secondary-600 bg-opacity-75 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* User Profile Modal */}
      <UserProfileModal 
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />
    </div>
  )
}

export default Dashboard 